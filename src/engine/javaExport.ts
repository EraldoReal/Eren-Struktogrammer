// Struktogramm → Java converter (one `Main.java`).
//
// Works directly on the structogram (not on generated Python): every element text is read into a
// small statement tree, the types of all variables are collected, declarations are placed where
// Java needs them, and the tree is written as Java.
//
// Operators (German, English, own ones) are resolved before: own operators by
// `applyCustomOperators`, everything inside an expression by `translateExpression` of the Python
// export, which reads the same operator lists. This file never changes the Python export.
import { normalizeAnweisung } from './anweisung.ts';
import type { DiagramNode, ProjectDocument, StruktogrammDocument } from '../model/types.ts';
import { applyCustomOperators } from './customOperators.ts';
import {
  findAssignment,
  sanitizePythonIdentifier,
  splitTopLevel,
  translateExpression,
  diagramNeedsFunction,
  type TranslateOptions,
} from './pythonExport.ts';
import { stringEndAt } from './stringLiterals.ts';
import { extractDiagramFunctionName, parseDiagramParameters } from './variableContext.ts';
import {
  GROWING_METHODS,
  JavaUnsupported,
  T,
  arrayType,
  checkAssignable,
  defaultOf,
  emit,
  emitMethodStatement,
  hasUnknown,
  javaName,
  javaString,
  parseExpr,
  settle,
  typeName,
  typeOfExpr,
  textOfDouble,
  unify,
  withDoubleText,
  type Expr,
  type ExprEnv,
  type FnSig,
  type JT,
} from './javaExpr.ts';

export interface JavaExportOptions {
  /** Add the `main` code that runs the active structogram (default true). */
  includeMainCall?: boolean;
  /** Language of generated comments. */
  lang?: 'de' | 'en';
  /** Helper that turns a double into text the Java way (`36.0`); used by the C# export. */
  doubleText?: string;
}

export interface JavaExportWarning {
  diagram: string;
  kind: 'statement' | 'condition' | 'loop' | 'switch' | 'flow' | 'type';
  text: string;
  /** why the line could not be written (German, for the hint box) */
  reason?: string;
  diagramId?: string;
  nodeId?: string;
}

export interface JavaTodoLine {
  line: number;
  diagramId: string;
  nodeId: string;
}

export interface JavaExportResult {
  code: string;
  warnings: JavaExportWarning[];
  todos?: JavaTodoLine[];
}

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

const LB = '(?<![\\p{L}\\p{Nd}_])';
const RB = '(?![\\p{L}\\p{Nd}_])';
const IDENT = '[\\p{L}_][\\p{L}\\p{Nd}_]*';
const IDENT_RE = new RegExp(`^${IDENT}$`, 'u');

const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function mapOutsideStrings(text: string, fn: (chunk: string) => string): string {
  let out = '';
  let plain = 0;
  let i = 0;
  while (i < text.length) {
    const end = stringEndAt(text, i);
    if (end !== -1) {
      if (i > plain) out += fn(text.slice(plain, i));
      out += text.slice(i, end);
      i = end;
      plain = i;
    } else i += 1;
  }
  if (plain < text.length) out += fn(text.slice(plain));
  return out;
}

/** Java reads \\uXXXX escapes even inside comments: a lone backslash before "u" would stop the compiler. */
const commentText = (text: string): string => text.replace(/\s+/g, ' ').trim().replace(/\\(?=u)/g, '\\ ');

const oneLine = (text: string): string => mapOutsideStrings(text, (c) => c.replace(/\s+/g, ' ')).trim();

function stripOuterParens(text: string): string {
  let t = text.trim();
  while (t.startsWith('(') && t.endsWith(')')) {
    let depth = 0;
    let encloses = true;
    for (let i = 0; i < t.length; i++) {
      const end = stringEndAt(t, i);
      if (end !== -1) {
        i = end - 1;
        continue;
      }
      if (t[i] === '(') depth += 1;
      else if (t[i] === ')') {
        depth -= 1;
        if (depth === 0 && i < t.length - 1) {
          encloses = false;
          break;
        }
      }
    }
    if (!encloses) break;
    t = t.slice(1, -1).trim();
  }
  return t;
}

/** Control characters have no place in code (same cleaning as the Python export). */
function cleanText(text: string): string {
  return text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
}

function splitTrailingComment(line: string): { code: string; comment: string } {
  let depth = 0;
  let i = 0;
  while (i < line.length) {
    const end = stringEndAt(line, i);
    if (end !== -1) {
      i = end;
      continue;
    }
    const ch = line[i];
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    else if (ch === '#') return { code: line.slice(0, i).trimEnd(), comment: line.slice(i + 1).trim() };
    else if (ch === '/' && line[i + 1] === '/' && depth === 0) {
      const code = line.slice(0, i).trimEnd();
      const restFull = line.slice(i + 2);
      const hash = restFull.indexOf('#');
      const rest = (hash === -1 ? restFull : restFull.slice(0, hash)).trim();
      const singleOperand = rest !== '' && !/\s/.test(rest) && /^[\p{L}\p{Nd}_.()[\]+-]+$/u.test(rest);
      const endsWithString = /["'“”„‘’«»]$/.test(code);
      if (!(singleOperand && !endsWithString && code !== '' && !/[=:]$/.test(code))) {
        return { code, comment: restFull.trim() };
      }
      i += 2;
      continue;
    }
    i += 1;
  }
  return { code: line.trim(), comment: '' };
}

function statementsOf(text: string): { code: string; comment: string }[] {
  const out: { code: string; comment: string }[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('//') || line.startsWith('#')) {
      out.push({ code: '', comment: line.replace(/^(?:\/\/|#)\s*/, '') });
      continue;
    }
    const { code, comment } = splitTrailingComment(line);
    const pieces = splitTopLevel(code, ';').map((p) => p.trim()).filter(Boolean);
    if (pieces.length === 0) {
      if (comment) out.push({ code: '', comment });
      continue;
    }
    pieces.forEach((piece, idx) => out.push({ code: piece, comment: idx === pieces.length - 1 ? comment : '' }));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Statement tree
// ---------------------------------------------------------------------------

interface DeclInfo {
  type: JT;
  /** Dimensions given in the declaration ("Ganzzahl[3][4]"). */
  sizes: Expr[];
  /** "Liste" / "Array" without a size: grows. */
  listy: boolean;
}

type Label =
  | { kind: 'eq'; value: Expr }
  | { kind: 'test'; operands: Expr[]; test: (subject: Expr) => Expr };

type SBody =
  | { k: 'assign'; target: Expr; op: string; value: Expr; decl?: DeclInfo }
  | { k: 'decl'; names: string[]; decl: DeclInfo }
  | { k: 'print'; args: Expr[]; end: Expr | null; sep: Expr | null }
  | { k: 'input'; target: Expr; prompt: Expr | null; decl?: DeclInfo; bare: boolean }
  | { k: 'return'; value: Expr | null }
  | { k: 'jump'; kind: 'break' | 'continue' }
  | { k: 'call'; expr: Expr }
  | { k: 'swap'; a: Expr; b: Expr }
  | { k: 'comment'; text: string }
  | { k: 'todo'; text: string }
  | { k: 'if'; cond: Expr | null; text: string; then: S[]; else: S[] }
  | { k: 'while'; cond: Expr | null; text: string; body: S[] }
  | { k: 'dowhile'; cond: Expr | null; until: boolean; text: string; body: S[] }
  | { k: 'for'; spec: ForSpec | null; text: string; body: S[] }
  | { k: 'switch'; subject: Expr | null; text: string; cases: { labels: Label[] | null; raw: string; body: S[] }[]; def: S[] | null };

type S = SBody & { nodeId: string; /** the text of the line it came from (for messages) */ src?: string };

type ForSpec =
  | { kind: 'count'; variable: string; start: Expr; end: Expr; step: Expr }
  | { kind: 'while'; variable: string; start: Expr; cond: Expr; step: Expr }
  | { kind: 'each'; variable: string; iterable: Expr }
  | { kind: 'times'; count: Expr };

interface FnInfo {
  placeholder: string;
  pyName: string;
  javaName: string;
}

interface PCtx {
  diagram: string;
  diagramId: string;
  nodeId: string;
  lang: 'de' | 'en';
  funcs: Map<string, FnInfo>; // lower-case structogram name -> info
  warnings: JavaExportWarning[];
  loopDepth: number;
  inSubroutine: boolean;
}

function warn(ctx: PCtx, kind: JavaExportWarning['kind'], text: string): void {
  const origin = ctx.nodeId ? { diagramId: ctx.diagramId, nodeId: ctx.nodeId } : {};
  ctx.warnings.push({ diagram: ctx.diagram, kind, text, ...origin });
}

const LEN_WORDS = /^$/;
void LEN_WORDS;

/** Own structograms keep their name even if it is also a built-in function ("länge", "max", …). */
function protectCalls(text: string, ctx: PCtx): string {
  if (ctx.funcs.size === 0) return text;
  return mapOutsideStrings(text, (chunk) => {
    let c = chunk;
    for (const [lower, info] of ctx.funcs) {
      const pattern = escapeRegex(lower).replace(/ +/g, '\\s+');
      c = c.replace(new RegExp(`${LB}${pattern}(?=\\s*\\()`, 'giu'), info.placeholder);
    }
    return c;
  });
}

function ex(raw: string, ctx: PCtx, opts: TranslateOptions = {}): Expr | null {
  const text = oneLine(raw);
  if (!text) return null;
  try {
    const e = parseExpr(translateExpression(protectCalls(text, ctx), opts));
    return exprDepth(e) > MAX_EXPR_DEPTH ? null : e;
  } catch (err) {
    if (err instanceof JavaUnsupported || err instanceof RangeError) return null;
    throw err;
  }
}

/** Expressions deeper than this are not translated (the writer works recursively). */
const MAX_EXPR_DEPTH = 150;

function exprDepth(root: Expr): number {
  let max = 0;
  const stack: { e: Expr; d: number }[] = [{ e: root, d: 1 }];
  while (stack.length > 0) {
    const { e, d } = stack.pop()!;
    if (d > max) max = d;
    if (max > MAX_EXPR_DEPTH) return max;
    const next = (x: Expr) => stack.push({ e: x, d: d + 1 });
    switch (e.k) {
      case 'bin':
        next(e.l);
        next(e.r);
        break;
      case 'un':
        next(e.e);
        break;
      case 'cmp':
        next(e.first);
        e.rest.forEach((r) => next(r.e));
        break;
      case 'bool':
      case 'list':
      case 'tuple':
      case 'set':
        e.es.forEach(next);
        break;
      case 'call':
        next(e.f);
        e.args.forEach(next);
        break;
      case 'attr':
        next(e.o);
        break;
      case 'sub':
        next(e.o);
        next(e.i);
        break;
      case 'slice':
        next(e.o);
        if (e.lo) next(e.lo);
        if (e.hi) next(e.hi);
        break;
      case 'comp':
        next(e.elt);
        next(e.iter);
        break;
      case 'ifexp':
        next(e.c);
        next(e.a);
        next(e.b);
        break;
      default:
        break;
    }
  }
  return max;
}

function exTarget(raw: string, ctx: PCtx): Expr | null {
  const e = ex(raw, ctx);
  if (!e) return null;
  return isTarget(e) ? e : null;
}

function isTarget(e: Expr): boolean {
  if (e.k === 'name') return true;
  if (e.k === 'sub') return isTarget(e.o);
  return false;
}

// --- types ------------------------------------------------------------------

const TYPE_WORDS =
  'ganzzahl|integer|int|long|short|byte|zahl|dezimalzahl|decimal|kommazahl|gleitkommazahl|fließkommazahl|fliesskommazahl|double|float|real|zeichenkette|string|text|str|zeichen|character|char|wahrheitswert|boolean|bool|array|liste|list|feld';

function scalarOf(lower: string): JT {
  if (/(?:ganzzahl|integer|\bint\b|\blong\b|\bshort\b|\bbyte\b|ganze\s*zahl)/u.test(lower)) return T.int;
  if (/(?:dezimal|\bdecimal\b|kommazahl|gleitkomma|fließkomma|fliesskomma|\bdouble\b|\bfloat\b|\breal\b)/u.test(lower)) return T.double;
  if (/(?:zeichenkette|\bstring\b|\btext\b|\bstr\b|\bzeichen\b|\bcharacter\b|\bchar\b|\bwort\b)/u.test(lower)) return T.String;
  if (/(?:wahrheitswert|boolean|\bbool\b|logisch)/u.test(lower)) return T.boolean;
  return T.unknown; // "Zahl": int or double, decided by what is assigned
}

interface ParsedType {
  base: 'array' | 'scalar';
  elem: JT;
  sizeTexts: string[];
  label: string;
}

function parseTypeText(typeText: string): ParsedType {
  const label = typeText.trim();
  const lower = label.toLowerCase();
  const isArray = /(?:array|liste|list|feld|\[)/u.test(lower);
  const brackets = [...label.matchAll(/\[([^[\]]*)\]/g)].map((m) => m[1].split(',').map((d) => d.trim()));
  let sizeTexts = brackets.flat().filter(Boolean);
  if (isArray && sizeTexts.length === 0) {
    const wordSize = label.match(/(?:länge|laenge|größe|groesse|grösse|size|length)\s+(\S+)/i);
    const withElems = label.match(/mit\s+(\S+)\s+(?:elementen|feldern|plätzen|elements)/i);
    const paren = label.match(/\(\s*([^)\s]+)\s*\)/);
    const one = wordSize?.[1] ?? withElems?.[1] ?? paren?.[1];
    if (one) sizeTexts = [one];
  }
  return {
    base: isArray ? 'array' : 'scalar',
    elem: scalarOf(lower.replace(/array|liste|list|feld/gu, ' ')),
    sizeTexts,
    label,
  };
}

function declOf(p: ParsedType, ctx: PCtx): DeclInfo | null {
  if (p.base === 'scalar') return { type: p.elem, sizes: [], listy: false };
  const sizes: Expr[] = [];
  for (const t of p.sizeTexts) {
    const e = ex(t, ctx);
    if (!e) return null;
    sizes.push(e);
  }
  return { type: p.elem, sizes, listy: sizes.length === 0 };
}

interface TypedTarget {
  text: string;
  names: string[];
  type?: ParsedType;
}

const JAVA_TYPE_RE = new RegExp(
  `^(${TYPE_WORDS})((?:\\s*\\[\\s*[^\\]]*\\s*\\])*)\\s+(${IDENT}(?:\\s*,\\s*${IDENT})*)$`,
  'iu',
);

function parseTypedTarget(lhs: string, ctx: PCtx): TypedTarget | null {
  const text = lhs.trim();
  let namesPart = text;
  let type: ParsedType | undefined;
  const als = text.match(/^(.+?)\s+(?:als|vom\s+typ|vom\s+datentyp|of\s+type|as)\s+(.+)$/i);
  const colon = text.match(/^([^:[\]()]+?)\s*:\s*(.+)$/);
  const java = text.match(JAVA_TYPE_RE);
  if (als) {
    namesPart = als[1];
    type = parseTypeText(als[2]);
  } else if (java) {
    namesPart = java[3];
    type = parseTypeText(`${java[1]}${java[2] ?? ''}`);
  } else if (colon && splitTopLevel(colon[1], ',').every((n) => IDENT_RE.test(n.trim()))) {
    namesPart = colon[1];
    type = parseTypeText(colon[2]);
  }
  const names = splitTopLevel(namesPart, ',').map((n) => n.trim()).filter(Boolean);
  if (names.length === 0) return null;
  const translated: string[] = [];
  for (const n of names) {
    const e = exTarget(n, ctx);
    if (!e) return null;
    translated.push(n);
  }
  return { text: namesPart, names: translated, type };
}

// --- statements ---------------------------------------------------------------

const KW_ALT =
  'deklaration|declaration|declare|initialisierung|initialization|initialisation|initialise|initialize|zuweisung|assignment|assign|einlesen|eingabe|lesen|read|input|aufruf|call|ausgabe|output|print|zeilenweise\\s+ausgabe|rückgabe|rueckgabe|return|berechnung';
const KW_PREFIX_RE = new RegExp(`^((?:${KW_ALT})(?:\\s*(?:und|and|&|,|/|\\+)\\s*(?:${KW_ALT}))*)\\s*:\\s*(.*)$`, 'iu');

const isOutputKw = (k: string): boolean => /ausgabe|output|print/i.test(k);
const isReadKw = (k: string): boolean => /einlesen|eingabe|lesen|read|input/i.test(k);
const isReturnKw = (k: string): boolean => /rückgabe|rueckgabe|return/i.test(k);

const INPUT_RHS_RE = /^(?:einlesen|eingabe|input|read|lies|lese|benutzereingabe)\s*\(\s*\)$|^einlesen$/i;

type Parsed = SBody[] | null;

function parseStatement(rawStmt: string, ctx: PCtx): Parsed {
  const line0 = normalizeAnweisung(rawStmt.trim().replace(/;+\s*$/, '').trim());
  if (/^(?:[-–—/.∅]+|leer|nichts(?:\s+tun)?|pass|keine\s+aktion|-\s*)$/iu.test(line0)) return [];
  if (line0.startsWith('//')) return [{ k: 'comment', text: line0.slice(2).trim() }];
  if (line0.startsWith('#')) return [{ k: 'comment', text: line0.replace(/^#\s*/, '') }];
  if (/^(?:break|abbruch|abbrechen|schleife\s+verlassen|verlasse\s+(?:die\s+)?schleife)$/i.test(line0)) {
    if (ctx.loopDepth > 0) return [{ k: 'jump', kind: 'break' }];
    return null;
  }
  if (/^(?:continue|weiter|nächster\s+durchlauf|naechster\s+durchlauf)$/i.test(line0)) {
    if (ctx.loopDepth > 0) return [{ k: 'jump', kind: 'continue' }];
    return null;
  }
  if (/^(?:ende|end|stopp?|programmende|ende\s+des\s+programms)$/i.test(line0)) return [];

  const line = protectCalls(line0, ctx);

  const javaOut = line.match(/^system\s*\.\s*out\s*\.\s*print(ln)?\s*\((.*)\)$/i);
  if (javaOut) {
    const printed = javaOut[2].trim() ? parsePrint(javaOut[2], ctx) : { k: 'print' as const, args: [], end: null, sep: null };
    if (!printed) return null;
    if (!javaOut[1] && printed.args.length > 0 && !printed.end) printed.end = { k: 'str', v: '' };
    return [printed];
  }

  const setTo =
    line.match(/^setze\s+(.+?)\s+(?:auf(?:\s+den\s+wert)?|gleich)\s+(.+)$/iu) ??
    line.match(/^weise\s+(.+?)\s+den\s+wert\s+(.+?)\s+zu$/iu);
  if (setTo) return parseAssignment(`${setTo[1]} = ${setTo[2]}`, ctx, false);

  const addTo = line.match(
    new RegExp(
      `^(?:füge|fuege)\\s+(.+?)\\s+(?:zu|zur|an|in)\\s+(?:(?:der|die|das|dem|den)\\s+)?(?:(?:liste|array|feld)\\s+)?(${IDENT})\\s+(?:hinzu|an|ein)$`,
      'iu',
    ),
  );
  if (addTo) {
    const item = ex(addTo[1], ctx);
    const target = exTarget(addTo[2], ctx);
    if (!item || !target) return null;
    return [{ k: 'call', expr: { k: 'call', f: { k: 'attr', o: target, name: 'append' }, args: [item] } }];
  }

  const kw = line.match(KW_PREFIX_RE);
  if (kw) {
    const [, kws, body] = kw;
    if (isReturnKw(kws)) return parseReturn(body, ctx);
    if (isOutputKw(kws)) {
      const p = parsePrint(body, ctx);
      return p ? [p] : null;
    }
    if (isReadKw(kws)) {
      if (/aufruf|call/i.test(kws) || !body.trim()) return null;
      return parseInput(body, ctx);
    }
    if (/aufruf|call/i.test(kws)) {
      if (findAssignment(body)) return parseAssignment(body, ctx, true);
      return parseCall(body, ctx, true);
    }
    return parseAssignment(body, ctx, /deklaration|declaration|declare|initial/i.test(kws));
  }

  const ret = line.match(/^(?:rückgabe|rueckgabe|return|zurückgeben)\b\s*(.*)$/iu);
  if (ret && !ret[1].trim().startsWith('=')) return parseReturn(ret[1], ctx);
  const giveBack = line.match(/^gib\s+(.+?)\s+zurück$/iu);
  if (giveBack) return parseReturn(giveBack[1], ctx);
  const giveOut = line.match(/^gib\s+(.+?)\s+aus$/iu);
  if (giveOut) {
    const p = parsePrint(giveOut[1], ctx);
    return p ? [p] : null;
  }
  const out = line.match(/^(?:ausgabe|output|print|schreibe|drucke)\b\s*(.*)$/iu);
  if (out && !/^[=[.]/.test(out[1].trim()) && !/^(?:\+|-|\*|\/)?=/.test(out[1].trim())) {
    const p = parsePrint(out[1], ctx);
    return p ? [p] : null;
  }
  const read = line.match(/^(?:lies|lese|einlesen|eingabe|input|read)\s+(.+?)(?:\s+ein)?$/iu);
  if (read && !/^[=[.(]/.test(read[1].trim()) && !/^\s*(?:\+|-|\*|\/)?=/.test(read[1])) return parseInput(read[1], ctx);

  const swap = line.match(/^(?:tausche|vertausche|swap)\s*\(?\s*(.+?)\s*(?:,|\s+und\s+|\s+mit\s+|\s+and\s+|\s+with\s+)\s*(.+?)\s*\)?$/iu);
  if (swap) {
    const a = exTarget(swap[1], ctx);
    const b = exTarget(swap[2], ctx);
    return a && b ? [{ k: 'swap', a, b }] : null;
  }

  const inc = line.match(/^(.+?)\s*(\+\+|--)$/) ?? line.match(/^(\+\+|--)\s*(.+)$/);
  if (inc) {
    const [a, b] = inc[1] === '++' || inc[1] === '--' ? [inc[2], inc[1]] : [inc[1], inc[2]];
    const t = exTarget(a, ctx);
    return t ? [{ k: 'assign', target: t, op: b === '++' ? '+=' : '-=', value: { k: 'num', v: '1' } }] : null;
  }
  const verb = line.match(
    /^(erhöhe|erhoehe|inkrementiere|increment|increase|verringere|vermindere|verkleinere|dekrementiere|decrement|decrease)\s+(.+?)(?:\s+um\s+(.+))?$/iu,
  );
  if (verb) {
    const up = /^(?:erh|inkr|increase|increment)/i.test(verb[1]);
    const t = exTarget(verb[2], ctx);
    const amount = verb[3] ? ex(verb[3], ctx) : ({ k: 'num', v: '1' } as Expr);
    return t && amount ? [{ k: 'assign', target: t, op: up ? '+=' : '-=', value: amount }] : null;
  }
  const verbAfter = line.match(/^(.+?)\s+um\s+(.+?)\s+(erhöhen|erhoehen|verringern|vermindern)$/iu);
  if (verbAfter) {
    const t = exTarget(verbAfter[1], ctx);
    const amount = ex(verbAfter[2], ctx);
    return t && amount ? [{ k: 'assign', target: t, op: /erh/i.test(verbAfter[3]) ? '+=' : '-=', value: amount }] : null;
  }

  if (findAssignment(line)) {
    const r = parseAssignment(line, ctx, false);
    if (r) return r;
  }
  if (/\s(?:als|as)\s/i.test(line) || JAVA_TYPE_RE.test(line)) {
    const r = parseAssignment(line, ctx, true);
    if (r) return r;
  }
  return parseCall(line, ctx, ctx.inSubroutine);
}

function parseReturn(bodyRaw: string, ctx: PCtx): Parsed {
  const body = bodyRaw.trim();
  if (!body) return [{ k: 'return', value: null }];
  const value = ex(body, ctx, { allowTuple: true });
  return value ? [{ k: 'return', value }] : null;
}

function parsePrint(bodyRaw: string, ctx: PCtx): Extract<SBody, { k: 'print' }> | null {
  let body = bodyRaw.trim();
  body = body.replace(/\s*(?:\+|,)\s*(?:zeilenumbruch|newline|neue\s+zeile)\s*$/i, '');
  if (/^(?:zeilenumbruch|newline|neue\s+zeile)?$/i.test(body)) return { k: 'print', args: [], end: null, sep: null };
  body = mapOutsideStrings(body, (chunk) => chunk.replace(new RegExp(`${LB}(?:zeilenumbruch|newline)${RB}`, 'giu'), '"\\n"'));
  const unwrapped = stripOuterParens(body);
  if (unwrapped !== body && unwrapped) body = unwrapped;
  const parts = splitTopLevel(body, ',').map((a) => a.trim());
  if (parts.some((a) => !a)) return null;
  const args: Expr[] = [];
  let end: Expr | null = null;
  let sep: Expr | null = null;
  for (const a of parts) {
    const kwArg = a.match(/^(end|sep)\s*=\s*(.+)$/i);
    if (kwArg) {
      const v = ex(kwArg[2], ctx);
      if (!v) return null;
      if (kwArg[1].toLowerCase() === 'end') end = v;
      else sep = v;
      continue;
    }
    const v = ex(a, ctx, { allowTuple: true });
    if (!v) return null;
    args.push(v);
  }
  return { k: 'print', args, end, sep };
}

function parseInput(targetText: string, ctx: PCtx): Parsed {
  const results: SBody[] = [];
  let prompt: Expr | null = null;
  for (const piece of splitTopLevel(targetText, ',')) {
    const text = piece.trim();
    if (prompt === null && text.length > 1 && stringEndAt(text, 0) === text.length) {
      const p = ex(text, ctx);
      if (!p || p.k !== 'str') return null;
      prompt = p;
      continue;
    }
    const typed = parseTypedTarget(piece, ctx);
    if (!typed || typed.names.length !== 1) return null;
    const target = exTarget(typed.names[0], ctx);
    if (!target) return null;
    const decl = typed.type ? declOf(typed.type, ctx) ?? undefined : undefined;
    results.push({ k: 'input', target, prompt, decl, bare: false });
    prompt = null;
  }
  return prompt === null && results.length > 0 ? results : null;
}

function parseAssignment(body: string, ctx: PCtx, declMode: boolean): Parsed {
  const pieces = splitTopLevel(body, ',');
  if (pieces.length > 1 && pieces.every((p) => findAssignment(p) !== null)) {
    const all: SBody[] = [];
    for (const p of pieces) {
      const r = parseAssignment(p, ctx, declMode);
      if (!r) return null;
      all.push(...r);
    }
    return all;
  }
  const assigned = findAssignment(body);
  if (assigned) {
    if (assigned.op === '=') {
      const inner = findAssignment(assigned.rhs);
      if (inner && inner.op === '=') {
        const chain: string[] = [assigned.lhs];
        let rest = assigned.rhs;
        for (let guard = 0; guard < 20; guard++) {
          const next = findAssignment(rest);
          if (!next || next.op !== '=') break;
          chain.push(next.lhs);
          rest = next.rhs;
        }
        const value = ex(rest, ctx, { allowTuple: true });
        if (!value) return null;
        const out: SBody[] = [];
        for (const t of chain.reverse()) {
          const typedT = parseTypedTarget(t, ctx);
          const target = typedT && typedT.names.length === 1 ? exTarget(typedT.names[0], ctx) : null;
          if (!target) return null;
          out.push({ k: 'assign', target, op: '=', value: out.length === 0 ? value : (out[out.length - 1] as { target: Expr }).target });
        }
        return out;
      }
    }
    const typed = parseTypedTarget(assigned.lhs, ctx);
    if (!typed) return null;
    const rhsRaw = assigned.rhs.trim();
    if (!rhsRaw) return null;
    const decl = typed.type ? declOf(typed.type, ctx) ?? undefined : undefined;
    if (typed.type && !decl) return null;

    // Java: "int[] a = new int[5]"
    const javaNew = rhsRaw.match(new RegExp(`^new\\s+((?:${TYPE_WORDS})(?:\\s*\\[[^\\]]*\\])+)$`, 'iu'));
    if (javaNew && assigned.op === '=' && typed.names.length === 1) {
      const created = declOf(parseTypeText(javaNew[1]), ctx);
      const target = exTarget(typed.names[0], ctx);
      if (!created || !target) return null;
      return [{ k: 'decl', names: [typed.names[0]], decl: { ...created, listy: false } }];
    }

    const ownFunction = ctx.funcs.has(rhsRaw.replace(/\s*\(.*$/s, '').toLowerCase());
    if (!ownFunction && INPUT_RHS_RE.test(rhsRaw) && typed.names.length === 1 && assigned.op === '=') {
      const target = exTarget(typed.names[0], ctx);
      return target ? [{ k: 'input', target, prompt: null, decl, bare: true }] : null;
    }
    const value = ex(rhsRaw, ctx, { allowTuple: true });
    if (!value) return null;
    const out: SBody[] = [];
    for (const n of typed.names) {
      const target = exTarget(n, ctx);
      if (!target) return null;
      out.push({ k: 'assign', target, op: assigned.op, value, decl });
    }
    return out;
  }
  const typed = parseTypedTarget(body, ctx);
  if (typed && (typed.type || declMode)) {
    for (const n of typed.names) if (!IDENT_RE.test(n)) return null;
    if (!typed.type) return [{ k: 'decl', names: typed.names, decl: { type: T.unknown, sizes: [], listy: false } }];
    const decl = declOf(typed.type, ctx);
    return decl ? [{ k: 'decl', names: typed.names, decl }] : null;
  }
  return null;
}

function parseCall(text: string, ctx: PCtx, allowBare: boolean): Parsed {
  let raw = text.trim();
  if (!raw) return null;
  raw = raw.replace(/^rufe\s+(.+?)\s+auf$/i, '$1');
  const hasParens = /\)\s*$/.test(raw);
  let expr: Expr | null;
  if (!hasParens && allowBare) {
    const known = ctx.funcs.get(raw.replace(/\s+/g, ' ').toLowerCase());
    if (!known) return null;
    expr = { k: 'call', f: { k: 'name', v: known.placeholder }, args: [] };
  } else {
    expr = ex(raw, ctx);
  }
  if (!expr || expr.k !== 'call') return null;
  return [{ k: 'call', expr }];
}

// --- nodes ---------------------------------------------------------------------

const FOREVER_RE = /^(?:wiederhole\s+)?(?:endlos(?:schleife)?|immer|forever|for\s*ever|dauerschleife|ewig)$/i;

function parseBlock(nodes: readonly DiagramNode[], ctx: PCtx): S[] {
  const out: S[] = [];
  for (const n of nodes) out.push(...parseNode(n, ctx));
  return out;
}

function parseNode(node: DiagramNode, ctx: PCtx): S[] {
  const outer = ctx.nodeId;
  ctx.nodeId = node.id;
  const id = node.id;
  const tag = (list: SBody[]): S[] => list.map((s) => ({ ...s, nodeId: id }) as S);
  try {
    switch (node.type) {
      case 'sequence':
      case 'subroutine': {
        const inSub = ctx.inSubroutine;
        ctx.inSubroutine = node.type === 'subroutine';
        const out: S[] = [];
        for (const part of statementsOf(node.text)) {
          if (!part.code) {
            out.push(...tag([{ k: 'comment', text: part.comment }]));
            continue;
          }
          const parsed = parseStatement(part.code, ctx);
          if (parsed !== null) {
            for (const p of parsed) out.push({ ...p, nodeId: id, src: part.code } as S);
            if (part.comment && parsed.length > 0) out.push(...tag([{ k: 'comment', text: part.comment }]));
            continue;
          }
          if (parsed === null) {
            warn(ctx, /^(?:break|abbruch|continue|weiter)/i.test(part.code) ? 'flow' : 'statement', part.code);
            out.push(...tag([{ k: 'todo', text: part.comment ? `${part.code} // ${part.comment}` : part.code }]));
          }
        }
        ctx.inSubroutine = inSub;
        return out;
      }
      case 'if': {
        const cond = parseCondition(node.text, ctx);
        return tag([{ k: 'if', cond, text: oneLine(node.text), then: parseBlock(node.thenBranch, ctx), else: parseBlock(node.elseBranch, ctx) }]);
      }
      case 'while': {
        const text = oneLine(node.text);
        let cond: Expr | null = { k: 'const', v: 'True' };
        let bad = false;
        if (!FOREVER_RE.test(text)) {
          const stripped = text
            .replace(/^(?:wiederhole\s+)?(?:solange|so\s+lange|while)\s*/i, '')
            .replace(/\s+(?:wiederhole|do|tue|mache)\s*:?$/i, '');
          if (stripped) {
            cond = parseCondition(stripped, ctx, text);
            bad = cond === null;
          }
        }
        ctx.loopDepth += 1;
        const body = parseBlock(node.body, ctx);
        ctx.loopDepth -= 1;
        void bad;
        return tag([{ k: 'while', cond, text, body }]);
      }
      case 'doWhile': {
        const text = oneLine(node.text);
        ctx.loopDepth += 1;
        const body = parseBlock(node.body, ctx);
        ctx.loopDepth -= 1;
        if (FOREVER_RE.test(text)) return tag([{ k: 'while', cond: { k: 'const', v: 'True' }, text, body }]);
        const until = /^(?:wiederhole\s+)?(?:bis(?:\s+dass)?|until)\s+/i.test(text);
        const condRaw = text
          .replace(/^(?:wiederhole\s+)?(?:solange|so\s+lange|while|bis(?:\s+dass)?|until)\s+/i, '')
          .replace(/\s+(?:wiederhole|do)\s*$/i, '');
        return tag([{ k: 'dowhile', cond: parseCondition(condRaw, ctx, text), until, text, body }]);
      }
      case 'for': {
        const spec = parseFor(node.text, ctx);
        if (!spec) warn(ctx, 'loop', node.text);
        ctx.loopDepth += 1;
        const body = parseBlock(node.body, ctx);
        ctx.loopDepth -= 1;
        return tag([{ k: 'for', spec, text: oneLine(node.text), body }]);
      }
      case 'switch': {
        let subjectRaw = oneLine(node.text)
          .replace(/^(?:fallunterscheidung|auswahl|switch|match|wert\s+von)\s*(?:nach|über|ueber|von|:)?\s*/i, '')
          .replace(/[?:]+$/, '')
          .trim();
        if (!subjectRaw) subjectRaw = 'auswahl';
        const subject = ex(subjectRaw, ctx);
        if (!subject) warn(ctx, 'switch', node.text);
        const cases = node.cases.map((c) => {
          const labels = splitTopLevel(c.label, ',').map((l) => parseCaseLabel(l, ctx)).filter((l): l is Label => l !== null);
          if (labels.length === 0) warn(ctx, 'switch', c.label);
          return { labels: labels.length > 0 ? labels : null, raw: c.label, body: parseBlock(c.body, ctx) };
        });
        const def = node.hasDefault ? parseBlock(node.defaultBranch, ctx) : null;
        return tag([{ k: 'switch', subject, text: oneLine(node.text), cases, def }]);
      }
    }
  } finally {
    ctx.nodeId = outer;
  }
}

function parseCondition(raw: string, ctx: PCtx, whole?: string): Expr | null {
  let t = oneLine(raw);
  t = t.replace(/^(?:wenn|falls|if)\s+/i, '').replace(/\s+(?:dann|then)$/i, '').replace(/\s*[?:]+$/, '');
  t = stripOuterParens(t);
  const e = ex(t, ctx, { conditionMode: true });
  if (!e) warn(ctx, 'condition', whole ?? raw);
  return e;
}

function normalizeNumber(n: string): string {
  const t = n.replace(',', '.');
  if (/^-?\d+$/.test(t)) return String(Number.parseInt(t, 10));
  if (/^-?\d+\.\d+$/.test(t)) return t.replace(/^(-?)0+(?=\d)/, '$1');
  return t;
}

function numExpr(text: string): Expr {
  const n = normalizeNumber(text);
  return n.startsWith('-') ? { k: 'un', op: '-', e: { k: 'num', v: n.slice(1) } } : { k: 'num', v: n };
}

function parseCaseLabel(raw: string, ctx: PCtx): Label | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^(?:wahr|true)$/i.test(t)) return { kind: 'eq', value: { k: 'const', v: 'True' } };
  if (/^(?:falsch|false)$/i.test(t)) return { kind: 'eq', value: { k: 'const', v: 'False' } };
  if (/^-?\d+(?:[.,]\d+)?$/.test(t)) return { kind: 'eq', value: numExpr(t) };
  const lit = ex(t, ctx);
  if (lit && lit.k === 'str') return { kind: 'eq', value: lit };
  const range = t.match(/^(-?\d+(?:[.,]\d+)?)\s*(?:\.\.|bis|to|-|–)\s*(-?\d+(?:[.,]\d+)?)$/i);
  if (range) {
    const lo = numExpr(range[1]);
    const hi = numExpr(range[2]);
    return { kind: 'test', operands: [lo, hi], test: (s) => ({ k: 'cmp', first: lo, rest: [{ op: '<=', e: s }, { op: '<=', e: hi }] }) };
  }
  const cmp = t.match(/^(<=|>=|<|>|==|!=|<>|≠|≤|≥)\s*(.+)$/);
  if (cmp) {
    const op = cmp[1] === '<>' || cmp[1] === '≠' ? '!=' : cmp[1] === '≤' ? '<=' : cmp[1] === '≥' ? '>=' : cmp[1];
    const operand = ex(cmp[2], ctx);
    return operand ? { kind: 'test', operands: [operand], test: (s) => ({ k: 'cmp', first: s, rest: [{ op, e: operand }] }) } : null;
  }
  // anything else is a text constant ("Fall 1", rot, A …)
  return { kind: 'eq', value: { k: 'str', v: t } };
}

function parseFor(rawText: string, ctx: PCtx): ForSpec | null {
  const text = oneLine(rawText).replace(/\s+(?:wiederhole|do|tue|mache)\s*:?$/i, '').replace(/:\s*$/, '').trim();
  const one: Expr = { k: 'num', v: '1' };

  const times =
    text.match(/^(?:wiederhole\s+)?(.+?)\s*[- ]?(?:mal|times)(?:\s+wiederholen)?$/iu) ??
    text.match(/^(?:repeat|wiederhole)\s+(.+?)\s+(?:times|mal)$/iu);
  if (times) {
    const count = ex(times[1], ctx);
    if (count) return { kind: 'times', count };
  }

  const cStyle = text.match(/^for\s*\(\s*(.*?)\s*;\s*(.*?)\s*;\s*(.*?)\s*\)$/i);
  if (cStyle) {
    const init = findAssignment(cStyle[1].replace(new RegExp(`^(?:${TYPE_WORDS})\\s+`, 'iu'), ''));
    const stepM = cStyle[3].match(/^(.+?)\s*(\+\+|--)$/) ?? cStyle[3].match(/^(\+\+|--)\s*(.+)$/);
    const stepAssign = findAssignment(cStyle[3]);
    if (init && init.op === '=' && IDENT_RE.test(init.lhs.trim())) {
      const variable = init.lhs.trim();
      const start = ex(init.rhs, ctx);
      const cond = ex(cStyle[2], ctx, { conditionMode: true });
      let step: Expr | null = null;
      if (stepM) step = stepM[2] === '--' || stepM[1] === '--' ? { k: 'un', op: '-', e: one } : one;
      else if (stepAssign) {
        const amountText = stepAssign.rhs.replace(new RegExp(`^${escapeRegex(variable)}\\s*[+-]\\s*`), (m) => (m.includes('-') ? '-' : ''));
        const amount = ex(amountText, ctx);
        if (amount && (stepAssign.op === '+=' || stepAssign.op === '-=' || stepAssign.op === '=')) {
          step = stepAssign.op === '-=' ? { k: 'un', op: '-', e: amount } : amount;
        }
      }
      if (start && cond && step) return { kind: 'while', variable, start, cond, step };
    }
  }

  const eachRe = (nounForm: boolean) =>
    new RegExp(
      nounForm
        ? `^(?:wiederhole\\s+)?(?:für|fuer|for)\\s+(?:jede[sn]?|alle|each)\\s+(?:\\S+\\s+)?(${IDENT})\\s+(?:in|aus|von|of)\\s+(.+)$`
        : `^(?:wiederhole\\s+)?(?:für|fuer|for)\\s+(?:(?:jede[sn]?|alle|each)\\s+)?(${IDENT})\\s+(?:in|aus|von|of)\\s+(.+)$`,
      'iu',
    );
  const each = text.match(eachRe(false)) ?? text.match(eachRe(true));
  if (each && !/\s(?:bis|to)\s/iu.test(each[2])) {
    const iterable = ex(each[2], ctx, { allowTuple: true });
    // Python style: `for i in range(a, b, s)` is a counting loop (the end is not included)
    if (iterable && iterable.k === 'call' && iterable.f.k === 'name' && iterable.f.v === 'range' && iterable.args.length >= 1 && iterable.args.length <= 3) {
      const [x, y, z] = iterable.args;
      const zero: Expr = { k: 'num', v: '0' };
      const one: Expr = { k: 'num', v: '1' };
      const start = iterable.args.length === 1 ? zero : x;
      const stop = iterable.args.length === 1 ? x : y;
      const step = iterable.args.length === 3 ? z : one;
      const neg = step.k === 'un' && step.op === '-' && step.e.k === 'num';
      if (step.k === 'num' || neg) return { kind: 'count', variable: each[1], start, end: { k: 'bin', op: neg ? '+' : '-', l: stop, r: one }, step };
    }
    if (iterable) return { kind: 'each', variable: each[1], iterable };
  }

  const whileForm = text.match(
    new RegExp(
      `^(?:wiederhole\\s+)?(?:von|from|für|fuer|for)\\s+(${IDENT})\\s*(?:=|:=|←|<-|von|from)\\s*(.+?)\\s+(?:solange|while)\\s+(.+?)(?:\\s*[,;]?\\s*(?:mit\\s+)?(?:schrittweite|step|schritt|schrittgröße)\\s*[:=]?\\s*(.+))?$`,
      'iu',
    ),
  );
  if (whileForm) {
    const start = ex(whileForm[2], ctx);
    const cond = ex(whileForm[3], ctx, { conditionMode: true });
    const step = whileForm[4] ? ex(whileForm[4], ctx) : one;
    if (start && cond && step) {
      // "von i = 6 solange i > 0" without a step can only mean counting down
      const down = !whileForm[4] && cond.k === 'cmp' && cond.rest.length === 1 && (cond.rest[0].op === '>' || cond.rest[0].op === '>=');
      return { kind: 'while', variable: whileForm[1], start, cond, step: down ? { k: 'un', op: '-', e: one } : step };
    }
  }

  const count = text.match(
    new RegExp(
      `^(?:wiederhole\\s+)?(?:(?:zähle|zaehle|für|fuer|for|von)\\s+)?(${IDENT})\\s*(?:=|:=|←|<-|von|from)?\\s*(.+?)\\s+(?:bis(?:\\s+einschließlich)?|to|downto)\\s+(.+?)(?:\\s*[,;(]?\\s*(?:mit\\s+)?(?:schrittweite|step|schritt|schrittgröße)\\s*[:=]?\\s*(.+?)\\)?)?$`,
      'iu',
    ),
  );
  if (count) {
    const start = ex(count[2], ctx);
    const end = ex(count[3], ctx);
    let step: Expr | null = count[4] ? ex(count[4], ctx) : null;
    if (/\sdownto\s/i.test(text) && !step) step = { k: 'un', op: '-', e: one };
    if (start && end && (step ?? one)) return { kind: 'count', variable: count[1], start, end, step: step ?? one };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Analysis: names, list variables, types
// ---------------------------------------------------------------------------

function namesIn(e: Expr, out: Set<string>): void {
  switch (e.k) {
    case 'name':
      out.add(e.v);
      return;
    case 'bin':
      namesIn(e.l, out);
      namesIn(e.r, out);
      return;
    case 'un':
      namesIn(e.e, out);
      return;
    case 'cmp':
      namesIn(e.first, out);
      e.rest.forEach((r) => namesIn(r.e, out));
      return;
    case 'bool':
    case 'list':
    case 'tuple':
    case 'set':
      e.es.forEach((x) => namesIn(x, out));
      return;
    case 'call':
      if (e.f.k !== 'name') namesIn(e.f, out);
      e.args.forEach((x) => namesIn(x, out));
      return;
    case 'attr':
      if (!(e.o.k === 'name' && (e.o.v === 'math' || e.o.v === 'random'))) namesIn(e.o, out);
      return;
    case 'sub':
      namesIn(e.o, out);
      namesIn(e.i, out);
      return;
    case 'slice':
      namesIn(e.o, out);
      if (e.lo) namesIn(e.lo, out);
      if (e.hi) namesIn(e.hi, out);
      return;
    case 'comp':
      namesIn(e.iter, out);
      return;
    case 'ifexp':
      namesIn(e.c, out);
      namesIn(e.a, out);
      namesIn(e.b, out);
      return;
    default:
      return;
  }
}

function baseName(e: Expr): string | null {
  if (e.k === 'name') return e.v;
  if (e.k === 'sub') return baseName(e.o);
  return null;
}

/** All expressions of a statement (not of its sub-blocks). */
function exprsOf(s: S): Expr[] {
  switch (s.k) {
    case 'assign':
      return [s.target, s.value, ...(s.decl?.sizes ?? [])];
    case 'decl':
      return s.decl.sizes;
    case 'print':
      return [...s.args, ...(s.end ? [s.end] : []), ...(s.sep ? [s.sep] : [])];
    case 'input':
      return [s.target];
    case 'return':
      return s.value ? [s.value] : [];
    case 'call':
      return [s.expr];
    case 'swap':
      return [s.a, s.b];
    case 'if':
    case 'while':
    case 'dowhile':
      return s.cond ? [s.cond] : [];
    case 'for': {
      const sp = s.spec;
      if (!sp) return [];
      if (sp.kind === 'count') return [sp.start, sp.end, sp.step];
      if (sp.kind === 'while') return [sp.start, sp.cond, sp.step];
      if (sp.kind === 'each') return [sp.iterable];
      return [sp.count];
    }
    case 'switch':
      return [
        ...(s.subject ? [s.subject] : []),
        ...s.cases.flatMap((c) => (c.labels ?? []).flatMap((l) => (l.kind === 'eq' ? [l.value] : l.operands))),
      ];
    default:
      return [];
  }
}

function childBlocks(s: S): S[][] {
  switch (s.k) {
    case 'if':
      return [s.then, s.else];
    case 'while':
    case 'dowhile':
    case 'for':
      return [s.body];
    case 'switch':
      return [...s.cases.map((c) => c.body), ...(s.def ? [s.def] : [])];
    default:
      return [];
  }
}

function eachStmt(block: S[], fn: (s: S) => void): void {
  for (const s of block) {
    fn(s);
    for (const b of childBlocks(s)) eachStmt(b, fn);
  }
}

interface FnPlan {
  name: string; // Java name
  pyName: string;
  placeholder: string;
  doc: StruktogrammDocument;
  params: { name: string; jname: string; type: JT; declared: boolean }[];
  body: S[];
  ret: JT;
  isMain: boolean;
  asFunction: boolean;
  vars: Map<string, JT>;
  declared: Map<string, JT>; // declared types (fixed)
  lists: Set<string>;
  hints: Map<string, JT>;
  inputTargets: Set<string>;
  guessed: Set<string>;
}

/** The name the body uses for a parameter (same rule as the Python export). */
function pyParamName(raw: string): string {
  const name = sanitizePythonIdentifier(raw, 'arg');
  return PY_RESERVED.has(name) ? `${name}_` : name;
}
const PY_RESERVED = new Set(['len', 'print', 'input', 'int', 'float', 'str', 'range', 'math', 'random', 'bool']);

function declaredType(d: DeclInfo): JT {
  const dims = d.sizes.length > 0 ? d.sizes.length : 0;
  if (d.listy) return { k: 'list', e: d.type };
  return dims > 0 ? arrayType(d.type, dims) : d.type;
}

function makeEnv(plan: FnPlan, fns: Map<string, FnSig>): ExprEnv {
  return {
    vars: plan.vars,
    hints: plan.hints,
    fns,
    needs: new Set(),
    pre: [],
    hint: (name, t) => {
      if (!plan.vars.has(name) || plan.vars.get(name)!.k === 'unknown' || ('e' in t && hasUnknown(plan.vars.get(name)!))) {
        plan.hints.set(name, unify(plan.hints.get(name) ?? T.unknown, t));
      }
    },
  };
}

function inferPlan(plan: FnPlan, fns: Map<string, FnSig>, sigOf: (placeholder: string) => FnPlan | undefined): void {
  const env = makeEnv(plan, fns);
  // lists: grown by append, assigned `[]`, declared without a size
  eachStmt(plan.body, (s) => {
    if (s.k === 'call' && s.expr.k === 'call' && s.expr.f.k === 'attr' && GROWING_METHODS.has(s.expr.f.name)) {
      const b = baseName(s.expr.f.o);
      if (b) plan.lists.add(b);
    }
    if (s.k === 'assign' && s.op === '=' && s.target.k === 'name' && s.value.k === 'list' && s.value.es.length === 0) plan.lists.add(s.target.v);
    if (s.k === 'assign' && s.decl?.listy && s.target.k === 'name') plan.lists.add(s.target.v);
    if (s.k === 'decl' && s.decl.listy) s.names.forEach((n) => plan.lists.add(n));
  });
  // growing "a[i] = x" on a list variable keeps the list a list; nothing to add here

  const setVar = (name: string, t: JT, force = false): void => {
    const fixed = plan.declared.get(name);
    if (fixed && !force) {
      if (hasUnknown(fixed)) plan.declared.set(name, unify(fixed, t));
      else return;
    }
    plan.vars.set(name, fixed && !hasUnknown(fixed) ? fixed : unify(plan.vars.get(name) ?? T.unknown, t));
  };

  for (const [name, t] of plan.declared) plan.vars.set(name, t);
  for (const p of plan.params) plan.vars.set(p.name, p.type);

  const kindFor = (name: string): 'arr' | 'list' => (plan.lists.has(name) ? 'list' : 'arr');
  const valueType = (e: Expr, name: string | null): JT => {
    const t = typeOfExpr(e, env);
    // a literal list gets the kind of its variable
    if ((t.k === 'arr' || t.k === 'list') && name && (e.k === 'list' || e.k === 'set' || e.k === 'tuple')) return { k: kindFor(name), e: t.e };
    return t;
  };

  const assignTo = (target: Expr, t: JT, op: string): void => {
    if (target.k === 'name') {
      const cur = plan.vars.get(target.v);
      if (op === '=' || cur === undefined || cur.k === 'unknown') setVar(target.v, t);
      else if (cur.k === 'String' || t.k === 'String') setVar(target.v, T.String);
      else setVar(target.v, op === '/=' ? cur : t);
      return;
    }
    // a[i] = v : the element type of a
    const name = baseName(target);
    if (!name) return;
    let depth = 0;
    for (let e: Expr = target; e.k === 'sub'; e = e.o) depth += 1;
    let elem: JT = t;
    for (let i = 0; i < depth; i++) elem = { k: i === depth - 1 ? kindFor(name) : 'arr', e: elem };
    const cur = plan.vars.get(name) ?? T.unknown;
    if (plan.declared.has(name) && !hasUnknown(plan.declared.get(name)!)) return;
    plan.vars.set(name, unify(cur, elem));
  };

  for (let round = 0; round < 4; round++) {
    const before = JSON.stringify([...plan.vars]) + JSON.stringify([...plan.hints]);
    eachStmt(plan.body, (s) => {
      switch (s.k) {
        case 'assign': {
          if (s.decl && s.target.k === 'name') {
            const dt = declaredType(s.decl);
            plan.declared.set(s.target.v, dt);
            plan.vars.set(s.target.v, dt);
          }
          const name = baseName(s.target);
          const t = valueType(s.value, s.target.k === 'name' ? s.target.v : name);
          if (s.op === '=' || s.op === '+=' || s.op === '-=' || s.op === '*=' || s.op === '%=') assignTo(s.target, t, s.op);
          else if (s.op === '/=' || s.op === '//=') assignTo(s.target, T.unknown, s.op);
          else assignTo(s.target, t, s.op);
          break;
        }
        case 'decl':
          for (const n of s.names) {
            const dt = s.decl.type.k === 'unknown' && s.decl.sizes.length === 0 && !s.decl.listy ? T.unknown : declaredType(s.decl);
            if (dt.k !== 'unknown') plan.declared.set(n, dt);
            if (!plan.vars.has(n) || dt.k !== 'unknown') plan.vars.set(n, dt.k === 'unknown' ? plan.vars.get(n) ?? T.unknown : dt);
          }
          break;
        case 'input': {
          const name = baseName(s.target);
          if (name) plan.inputTargets.add(name);
          if (s.decl && s.target.k === 'name') {
            const dt = declaredType(s.decl);
            plan.declared.set(s.target.v, dt);
            plan.vars.set(s.target.v, dt);
          }
          break;
        }
        case 'call': {
          const call = s.expr;
          if (call.k === 'call' && call.f.k === 'attr' && GROWING_METHODS.has(call.f.name)) {
            const b = baseName(call.f.o);
            if (b && call.f.name === 'append' && call.args.length === 1) {
              const at = typeOfExpr(call.args[0], env);
              plan.vars.set(b, unify(plan.vars.get(b) ?? { k: 'list', e: T.unknown }, { k: 'list', e: at }));
            } else if (b && !plan.vars.has(b)) plan.vars.set(b, { k: 'list', e: T.unknown });
          }
          break;
        }
        case 'for': {
          const sp = s.spec;
          if (!sp) break;
          if (sp.kind === 'count') {
            const t = unify(unify(typeOfExpr(sp.start, env), typeOfExpr(sp.end, env)), typeOfExpr(sp.step, env));
            setVar(sp.variable, t.k === 'unknown' ? T.int : t);
          } else if (sp.kind === 'while') setVar(sp.variable, typeOfExpr(sp.start, env).k === 'unknown' ? T.int : typeOfExpr(sp.start, env));
          else if (sp.kind === 'each') {
            const it = typeOfExpr(sp.iterable, env);
            setVar(sp.variable, it.k === 'String' ? T.String : 'e' in it ? it.e : T.unknown);
          }
          break;
        }
        case 'switch': {
          // the labels tell what the subject is
          if (s.subject && s.subject.k === 'name' && typeOfExpr(s.subject, env).k === 'unknown') {
            const labelTypes = s.cases.flatMap((c) => (c.labels ?? []).map((l) => (l.kind === 'eq' ? typeOfExpr(l.value, env) : T.unknown)));
            const t = labelTypes.reduce<JT>((acc, x) => unify(acc, x), T.unknown);
            if (t.k !== 'unknown') env.hint(s.subject.v, t);
          }
          break;
        }
        case 'return':
          if (s.value) plan.ret = unify(plan.ret, valueType(s.value, null));
          else if (plan.ret.k === 'unknown') plan.ret = T.void;
          break;
        default:
          break;
      }
      // every expression gives hints about the variables in it (a condition `!ok` makes ok a boolean)
      for (const e of exprsOf(s)) {
        typeOfExpr(e, env);
        feedCalls(e, env, sigOf);
      }
    });
    // return types of this function for the callers
    const sig = fns.get(plan.placeholder);
    if (sig) {
      sig.ret = plan.ret.k === 'unknown' ? T.void : plan.ret;
      sig.params = plan.params.map((p) => p.type);
    }
    if (before === JSON.stringify([...plan.vars]) + JSON.stringify([...plan.hints])) break;
  }
}

function feedCalls(e: Expr, env: ExprEnv, sigOf: (placeholder: string) => FnPlan | undefined): void {
  switch (e.k) {
    case 'call': {
      if (e.f.k === 'name') {
        const callee = sigOf(e.f.v);
        if (callee) {
          e.args.forEach((a, i) => {
            const p = callee.params[i];
            if (!p || p.declared) return;
            const t = typeOfExpr(a, env);
            if (t.k !== 'unknown') p.type = unify(p.type, t);
            else if (a.k === 'name') {
              // the other way round: a variable that only goes into a parameter takes the parameter's type
              const known = p.type.k !== 'unknown' ? p.type : callee.hints.get(p.name) ?? T.unknown;
              if (known.k !== 'unknown') env.hint(a.v, known);
            }
          });
        }
      }
      e.args.forEach((a) => feedCalls(a, env, sigOf));
      if (e.f.k === 'attr') feedCalls(e.f.o, env, sigOf);
      return;
    }
    case 'bin':
      feedCalls(e.l, env, sigOf);
      feedCalls(e.r, env, sigOf);
      return;
    case 'un':
      feedCalls(e.e, env, sigOf);
      return;
    case 'cmp':
      feedCalls(e.first, env, sigOf);
      e.rest.forEach((r) => feedCalls(r.e, env, sigOf));
      return;
    case 'bool':
    case 'list':
    case 'tuple':
    case 'set':
      e.es.forEach((x) => feedCalls(x, env, sigOf));
      return;
    case 'sub':
      feedCalls(e.o, env, sigOf);
      feedCalls(e.i, env, sigOf);
      return;
    default:
      return;
  }
}

/** Variables whose type is still open: take the hints, then String for input, then int. */
function settleVars(plan: FnPlan, ctx: PCtx, fns: Map<string, FnSig>): void {
  const all = new Set<string>(plan.vars.keys());
  for (const h of plan.hints.keys()) all.add(h);
  // every name that occurs: one that nothing told the type of is a guess (int)
  eachStmt(plan.body, (st) => {
    const names = new Set<string>();
    for (const e of exprsOf(st)) namesIn(e, names);
    if (st.k === 'swap') {
      namesIn(st.a, names);
      namesIn(st.b, names);
    }
    if (st.k === 'decl') st.names.forEach((n) => names.add(n));
    if (st.k === 'for' && st.spec && 'variable' in st.spec) names.add(st.spec.variable);
    for (const n of names) all.add(n);
  });
  for (const n of plan.inputTargets) all.add(n);
  for (const [name, t] of [...all].map((n) => [n, plan.vars.get(n) ?? T.unknown] as const)) {
    let type = t;
    if (hasUnknown(type)) {
      const hint = plan.hints.get(name);
      if (hint && type.k === 'unknown') type = hint;
      else if (hint && type.k !== 'unknown') type = unify(type, hint);
      if (hasUnknown(type) && plan.inputTargets.has(name) && type.k === 'unknown') type = T.String;
      if (hasUnknown(type)) {
        plan.guessed.add(name);
        type = settle(type);
      }
    }
    plan.vars.set(name, type);
  }
  for (const p of plan.params) {
    if (p.type.k === 'unknown' || hasUnknown(p.type)) {
      const hint = plan.hints.get(p.name);
      p.type = settle(hint ? unify(p.type, hint) : p.type);
      if (!hint || hasUnknown(hint)) plan.guessed.add(p.name);
    }
    plan.vars.set(p.name, p.type);
  }
  // the return type again, now with the final types of the variables
  const env = makeEnv(plan, fns);
  let ret: JT = T.unknown;
  let valueReturn = false;
  eachStmt(plan.body, (s) => {
    if (s.k === 'return' && s.value) {
      valueReturn = true;
      ret = unify(ret, typeOfExpr(s.value, env));
    }
  });
  plan.ret = !valueReturn ? T.void : settle(ret);
  void ctx;
}

// ---------------------------------------------------------------------------
// Declaration placement
// ---------------------------------------------------------------------------

interface DeclPlan {
  /** blockId -> statement index -> variables to declare in front of it */
  hoist: Map<S[], Map<number, string[]>>;
  /** statements that declare their own target (`int x = 5;`) */
  inline: Set<S>;
  /** loop variables declared in the loop header */
  loopLocal: Set<string>;
}

function planDeclarations(plan: FnPlan): DeclPlan {
  const occ = new Map<string, { chain: { block: S[]; idx: number }[]; stmt: S }[]>();
  const forVars = new Map<string, { covered: boolean }[]>();
  const stack: string[] = [];
  const visit = (block: S[], chain: { block: S[]; idx: number }[]): void => {
    block.forEach((s, idx) => {
      const here = [...chain, { block, idx }];
      const names = new Set<string>();
      for (const e of exprsOf(s)) namesIn(e, names);
      if (s.k === 'decl') s.names.forEach((n) => names.add(n));
      if (s.k === 'swap') {
        namesIn(s.a, names);
        namesIn(s.b, names);
      }
      if (s.k === 'for' && s.spec && 'variable' in s.spec) names.add(s.spec.variable);
      for (const n of names) {
        const list = occ.get(n) ?? [];
        list.push({ chain: here, stmt: s });
        occ.set(n, list);
        const f = forVars.get(n) ?? [];
        f.push({ covered: stack.includes(n) || (s.k === 'for' && !!s.spec && 'variable' in s.spec && s.spec.variable === n && names.size >= 0) });
        forVars.set(n, f);
      }
      if (s.k === 'for' && s.spec && 'variable' in s.spec) stack.push(s.spec.variable);
      for (const b of childBlocks(s)) visit(b, here);
      if (s.k === 'for' && s.spec && 'variable' in s.spec) stack.pop();
    });
  };
  visit(plan.body, []);

  const params = new Set(plan.params.map((p) => p.name));
  const loopLocal = new Set<string>();
  const result: DeclPlan = { hoist: new Map(), inline: new Set(), loopLocal };
  for (const [name, list] of occ) {
    if (params.has(name)) continue;
    const covered = forVars.get(name) ?? [];
    const isForVar = list.some((o) => o.stmt.k === 'for' && o.stmt.spec && 'variable' in o.stmt.spec && o.stmt.spec.variable === name);
    if (isForVar && covered.every((c) => c.covered)) {
      loopLocal.add(name);
      continue;
    }
    // innermost block that contains every occurrence
    const first = list[0].chain;
    let depth = first.length;
    for (const o of list) {
      let d = 0;
      while (d < depth && d < o.chain.length && o.chain[d].block === first[d].block) d += 1;
      depth = d;
    }
    const lca = depth - 1; // index into the chain of the first occurrence
    const block = first[lca].block;
    const idx = Math.min(...list.filter((o) => o.chain[lca]?.block === block).map((o) => o.chain[lca].idx));
    const stmt = block[idx];
    const direct = list.find((o) => o.stmt === stmt && o.chain.length === lca + 1);
    const selfUse = stmt.k === 'assign' && (() => { const n = new Set<string>(); namesIn(stmt.value, n); return n.has(name); })();
    const plainAssign = direct && stmt.k === 'assign' && stmt.op === '=' && stmt.target.k === 'name' && stmt.target.v === name && !selfUse;
    const plainInput = direct && stmt.k === 'input' && stmt.target.k === 'name' && stmt.target.v === name;
    const plainDecl = direct && stmt.k === 'decl' && stmt.names.includes(name);
    if (plainAssign || plainInput) {
      result.inline.add(stmt);
      continue;
    }
    if (plainDecl) {
      // declared in place (the statement itself writes the declaration)
      continue;
    }
    const m = result.hoist.get(block) ?? new Map<number, string[]>();
    m.set(idx, [...(m.get(idx) ?? []), name]);
    result.hoist.set(block, m);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------

interface WCtx {
  plan: FnPlan;
  env: ExprEnv;
  decls: DeclPlan;
  pctx: PCtx;
  todoMarks: boolean;
  declared: Set<string>;
  active: Set<string>;
  fresh: Set<string>;
  usesLoopJumpInSwitch: number;
}

const TODO_OPEN = '\u0003';
const TODO_SEP = '\u0004';

function todoLine(w: WCtx, s: S, text: string): string {
  const msg = w.pctx.lang === 'de' ? 'nicht übersetzt' : 'not translated';
  return `// TODO (${msg}): ${commentText(text)}${TODO_OPEN}${w.pctx.diagramId}${TODO_SEP}${s.nodeId}${TODO_OPEN}`;
}

function failStatement(w: WCtx, s: S, text: string, kind: JavaExportWarning['kind'] = 'statement', reason?: string): string[] {
  w.pctx.warnings.push({ diagram: w.pctx.diagram, kind, text, ...(reason ? { reason } : {}), diagramId: w.pctx.diagramId, nodeId: s.nodeId });
  return [todoLine(w, s, text)];
}

function ind(lines: string[], level = 1): string[] {
  const p = '    '.repeat(level);
  return lines.map((l) => (l ? p + l : l));
}

function freshName(w: WCtx, base: string): string {
  let n = base;
  let i = 2;
  while (w.fresh.has(n) || w.plan.vars.has(n)) n = `${base}${i++}`;
  w.fresh.add(n);
  return n;
}

function coerce(value: { code: string; t: JT; p: number }, target: JT): string {
  if (value.code !== 'null') checkAssignable(value.t, target);
  if (value.code === 'null' && ['int', 'long', 'double', 'boolean'].includes(target.k)) return defaultOf(target);
  const wrapIf = (min: number) => (value.p >= min ? value.code : `(${value.code})`);
  if ((target.k === 'int' || target.k === 'long') && value.t.k === 'double') return `(${target.k}) ${wrapIf(8)}`;
  if (target.k === 'int' && value.t.k === 'long') return `(int) ${wrapIf(8)}`;
  if (target.k === 'String' && value.t.k === 'double' && textOfDouble(value) !== value) return textOfDouble(value).code;
  if (target.k === 'String' && value.t.k !== 'String' && value.t.k !== 'unknown') return `String.valueOf(${value.code})`;
  return value.code;
}

function valueFor(w: WCtx, value: Expr, target: JT, name: string | null): { code: string; t: JT; p: number } {
  const want: 'arr' | 'list' = name && w.plan.lists.has(name) ? 'list' : 'arr';
  // `[0] * n` / `[5, 2, 9]` as a value of a list variable
  const r = emit(value, w.env, want);
  if (target.k === 'list' && (value.k === 'bin' || value.k === 'comp') && r.t.k === 'arr') {
    w.env.needs.add('ArrayList');
    w.env.needs.add('Arrays');
    // `new int[n]` (default values) -> list with n zeros
    const m = r.code.match(/^new (\w+)\[(.+)\]$/);
    if (m) {
      w.env.needs.add('Collections');
      return { code: `new ArrayList<>(Collections.nCopies(${m[2]}, ${defaultOf(r.t.e)}))`, t: target, p: 9 };
    }
  }
  return r;
}

function declarationLine(w: WCtx, name: string, init?: string): string {
  const t = settle(w.plan.vars.get(name) ?? T.int);
  const type = typeName(t);
  w.declared.add(name);
  if (t.k === 'list') w.env.needs.add('ArrayList');
  const jn = javaName(name);
  if (init !== undefined) return `${type} ${jn} = ${init};`;
  return `${type} ${jn} = ${t.k === 'list' ? 'new ArrayList<>()' : defaultOf(t)};`;
}

function writeTarget(w: WCtx, target: Expr): { code: string; t: JT; list?: { obj: string; index: string } } {
  if (target.k === 'name') return { code: javaName(target.v), t: w.plan.vars.get(target.v) ?? T.unknown };
  const r = emit(target, w.env);
  if (target.k === 'sub') {
    const o = emit(target.o, w.env);
    if (o.t.k === 'list') return { code: r.code, t: r.t, list: { obj: o.code, index: emit(target.i, w.env).code } };
  }
  return { code: r.code, t: r.t };
}

/** Java does not allow statements after one that can never finish normally ("unreachable statement"). */
function neverCompletes(s: S): boolean {
  switch (s.k) {
    case 'return':
    case 'jump':
      return true;
    case 'if':
      return s.else.length > 0 && blockNeverCompletes(s.then) && blockNeverCompletes(s.else);
    case 'while':
      // a loop whose condition could not be read runs once: `do { … } while (false);`
      if (s.cond === null) return blockNeverCompletes(s.body) && !hasBreak(s.body) && !hasContinue(s.body);
      return isTrue(s.cond) && !hasBreak(s.body);
    case 'dowhile':
      // a do-while cannot be left when its body never completes and nothing jumps to the condition or out of it
      if (blockNeverCompletes(s.body) && !hasContinue(s.body)) return !hasBreak(s.body);
      if (s.cond === null) return false;
      return isTrue(s.cond) && !s.until && !hasBreak(s.body);
    case 'switch':
      // with a default branch and no way out of any branch, nothing after the switch can run
      if (s.cases.length === 0) return !!s.def && blockNeverCompletes(s.def);
      // written as an if/else-if chain: a break inside leaves the enclosing loop, so every branch ends in a jump
      if (chainSwitches.has(s)) return !!s.def && s.def.length > 0 && blockNeverCompletes(s.def) && s.cases.every((c) => blockNeverCompletes(c.body));
      return !!s.def && s.def.length > 0 && blockNeverCompletes(s.def) && s.cases.every((c) => blockNeverCompletes(c.body)) && !s.cases.some((c) => hasBreak(c.body)) && !hasBreak(s.def);
    case 'for':
      return s.spec === null && blockNeverCompletes(s.body) && !hasBreak(s.body) && !hasContinue(s.body);
    default:
      return false;
  }
}

const isTrue = (e: Expr | null): boolean => !!e && e.k === 'const' && e.v === 'True';

function blockNeverCompletes(block: S[]): boolean {
  return block.some(neverCompletes);
}

/** The statements of a block that are really written as code: everything after one that never completes is a comment. */
function reachable(block: S[]): S[] {
  const i = block.findIndex(neverCompletes);
  return i < 0 ? block : block.slice(0, i + 1);
}

/** Statements that could not be written: only a TODO line stands for them, so their inner jumps do not exist. */
const failedStatements = new WeakSet<S>();
/** Switches written as if / else-if chains (set while writing, before the statements after them are looked at). */
const chainSwitches = new WeakSet<S>();

/** A `break` that ends this loop (not one of an inner loop). */
function hasBreak(block: S[]): boolean {
  return reachable(block).some((s) => {
    if (failedStatements.has(s)) return false;
    if (s.k === 'jump') return s.kind === 'break';
    if (s.k === 'while' || s.k === 'dowhile' || s.k === 'for') return false;
    return childBlocks(s).some(hasBreak);
  });
}

function hasContinue(block: S[]): boolean {
  return reachable(block).some((s) => {
    if (failedStatements.has(s)) return false;
    if (s.k === 'jump') return s.kind === 'continue';
    if (s.k === 'while' || s.k === 'dowhile' || s.k === 'for') return false;
    return childBlocks(s).some(hasContinue);
  });
}

function writeBlock(block: S[], w: WCtx): string[] {
  const lines: string[] = [];
  const hoisted = w.decls.hoist.get(block);
  for (let idx = 0; idx < block.length; idx++) {
    const s = block[idx];
    for (const name of hoisted?.get(idx) ?? []) lines.push(declarationLine(w, name));
    lines.push(...writeStatement(s, w));
    if (neverCompletes(s) && idx < block.length - 1) {
      // what follows could never run: keep it as a comment, not as code
      for (const rest of block.slice(idx + 1)) {
        const t = statementText(rest);
        if (rest.k !== 'comment' && t) lines.push(`// ${w.pctx.lang === 'de' ? 'nie erreicht' : 'never reached'}: ${commentText(t)}`);
      }
      break;
    }
  }
  return lines;
}

function writeBody(block: S[], w: WCtx): string[] {
  return ind(writeBlock(block, w));
}

function withPre(w: WCtx, lines: string[]): string[] {
  const pre = w.env.pre.splice(0);
  return [...pre, ...lines];
}

function writeStatement(s: S, w: WCtx): string[] {
  try {
    return writeStatementUnsafe(s, w);
  } catch (err) {
    if (err instanceof JavaUnsupported || err instanceof RangeError) {
      w.env.pre.length = 0;
      failedStatements.add(s);
      const failed = failStatement(w, s, statementText(s), 'statement', err instanceof JavaUnsupported ? err.message : undefined);
      // the failed statement was meant to declare something: later lines still need the variable
      const wanted: string[] = [];
      if (s.k === 'decl') wanted.push(...s.names);
      else if ((s.k === 'assign' || s.k === 'input') && s.target.k === 'name' && w.decls.inline.has(s)) wanted.push(s.target.v);
      for (const n of wanted) if (!w.declared.has(n)) failed.push(declarationLine(w, n));
      // a return that could not be written still ends the method (so the code around it stays valid)
      if (neverCompletes(s) && s.k !== 'jump') failed.push(w.plan.asFunction && w.plan.ret.k !== 'void' ? `return ${defaultOf(w.plan.ret)};` : 'return;');
      return failed;
    }
    throw err;
  }
}

function statementText(s: S): string {
  if (s.src) return s.src;
  switch (s.k) {
    case 'if':
    case 'while':
    case 'dowhile':
    case 'for':
    case 'switch':
      return s.text;
    case 'todo':
      return s.text;
    default:
      return oneLineStatement(s);
  }
}

function oneLineStatement(s: S): string {
  return `${s.k}`;
}

function exprContainsLoopJump(block: S[]): boolean {
  let found = false;
  const walk = (b: S[], inLoop: boolean): void => {
    for (const s of b) {
      if (s.k === 'jump' && !inLoop) found = true;
      const nested = s.k === 'while' || s.k === 'dowhile' || s.k === 'for';
      for (const c of childBlocks(s)) walk(c, inLoop || nested);
    }
  };
  walk(block, false);
  return found;
}

function writeStatementUnsafe(s: S, w: WCtx): string[] {
  const env = w.env;
  switch (s.k) {
    case 'comment':
      return s.text ? [`// ${commentText(s.text)}`] : [];
    case 'todo':
      return failStatement(w, s, s.text, 'statement').slice(0, 1).concat([]);
    case 'jump':
      return [`${s.kind};`];
    case 'return': {
      if (!s.value) return [w.plan.asFunction && w.plan.ret.k !== 'void' ? `return ${defaultOf(w.plan.ret)};` : 'return;'];
      const r = emit(s.value, env);
      if (w.plan.ret.k === 'int' && (r.t.k === 'double' || r.t.k === 'long')) throw new JavaUnsupported('Rückgabe hat einen anderen Typ');
      return withPre(w, [`return ${coerce(r, w.plan.ret)};`]);
    }
    case 'decl': {
      const lines: string[] = [];
      for (const n of s.names) {
        const t = settle(w.plan.vars.get(n) ?? T.int);
        if (w.plan.params.some((p) => p.name === n) || w.declared.has(n)) continue;
        if (s.decl.sizes.length > 0) {
          for (const d of s.decl.sizes) {
            const dt = emit(d, env).t.k;
            if (dt !== 'int' && dt !== 'unknown') throw new JavaUnsupported('Länge ist keine Ganzzahl');
          }
          const dims = s.decl.sizes.map((d) => `[${emit(d, env).code}]`).join('');
          const base = typeName(settle(s.decl.type.k === 'unknown' ? T.int : s.decl.type));
          if (t.k === 'list') {
            env.needs.add('ArrayList');
            env.needs.add('Collections');
            const size = emit(s.decl.sizes[0], env).code;
            lines.push(`${typeName(t)} ${javaName(n)} = new ArrayList<>(Collections.nCopies(${size}, ${defaultOf(t.e)}));`);
          } else lines.push(`${typeName(t)} ${javaName(n)} = new ${base}${dims};`);
          w.declared.add(n);
        } else if (w.decls.hoist.size >= 0) {
          lines.push(declarationLine(w, n));
        }
      }
      return withPre(w, lines);
    }
    case 'input':
      return writeInput(s, w);
    case 'print':
      return writePrint(s, w);
    case 'assign':
      return writeAssign(s, w);
    case 'swap': {
      const a = emit(s.a, env);
      const b = emit(s.b, env);
      checkAssignable(a.t, b.t, true);
      checkAssignable(b.t, a.t, true);
      if (a.t.k === 'String' !== (b.t.k === 'String')) throw new JavaUnsupported('Typ passt nicht');
      const tmp = freshName(w, 'tausch');
      const ta = writeTarget(w, s.a);
      const tb = writeTarget(w, s.b);
      const get = (x: typeof a): string => x.code;
      const setA = ta.list ? `${ta.list.obj}.set(${ta.list.index}, ${get(b)});` : `${ta.code} = ${get(b)};`;
      const setB = tb.list ? `${tb.list.obj}.set(${tb.list.index}, ${tmp});` : `${tb.code} = ${tmp};`;
      return withPre(w, [`${typeName(settle(a.t))} ${tmp} = ${get(a)};`, setA, setB]);
    }
    case 'call': {
      const call = s.expr;
      if (call.k === 'call' && call.f.k === 'attr') {
        const lines = emitMethodStatement(call.f.o, call.f.name, call.args, env);
        return withPre(w, lines);
      }
      // only a call of an own structogram is a statement in Java (len(x); or 3 + 4; are not)
      if (!(call.k === 'call' && call.f.k === 'name' && env.fns.has(call.f.v))) throw new JavaUnsupported('Aufruf ohne Wirkung');
      const r = emit(call, env);
      return withPre(w, [`${r.code};`]);
    }
    case 'if': {
      if (s.cond === null) {
        const lines = ['if (true) { ' + todoLine(w, s, s.text), ...writeBody(s.then, w)];
        w.pctx.warnings.length;
        if (s.else.length > 0) lines.push('} else {', ...writeBody(s.else, w));
        lines.push('}');
        return lines;
      }
      const c = emit(s.cond, env);
      if (c.t.k !== 'boolean') throw new JavaUnsupported('Bedingung');
      const head = withPre(w, []);
      const lines = [...head, `if (${c.code}) {`, ...writeBody(s.then, w)];
      if (s.else.length > 0) lines.push('} else {', ...writeBody(s.else, w));
      lines.push('}');
      return lines;
    }
    case 'while': {
      if (s.cond === null) return ['do { ' + todoLine(w, s, s.text), ...writeBody(s.body, w), '} while (false);'];
      const c = emit(s.cond, env);
      if (c.t.k !== 'boolean') throw new JavaUnsupported('Bedingung');
      // javac rejects the body of `while (1 > 5)` as unreachable
      if (c.code !== 'true' && !/[A-Za-z_]/.test(c.code.replace(/\b(?:true|false)\b/g, ''))) throw new JavaUnsupported('Bedingung ist konstant');
      return [...withPre(w, []), `while (${c.code}) {`, ...writeBody(s.body, w), '}'];
    }
    case 'dowhile': {
      if (s.cond === null) return ['do { ' + todoLine(w, s, s.text), ...writeBody(s.body, w), '} while (false);'];
      const c = emit(s.cond, env);
      if (c.t.k !== 'boolean') throw new JavaUnsupported('Bedingung');
      // a condition like `7 > 5` is a constant for javac: the code after the loop would be unreachable
      if (c.code !== 'true' && c.code !== 'false' && !/[A-Za-z_]/.test(c.code.replace(/\b(?:true|false)\b/g, ''))) throw new JavaUnsupported('Bedingung ist konstant');
      const code = s.until ? (c.p >= 8 ? `!${c.code}` : `!(${c.code})`) : c.code;
      return [...withPre(w, []), 'do {', ...writeBody(s.body, w), `} while (${code});`];
    }
    case 'for':
      return writeFor(s, w);
    case 'switch':
      return writeSwitch(s, w);
  }
}

function writeInput(s: Extract<S, { k: 'input' }>, w: WCtx): string[] {
  const env = w.env;
  env.needs.add('Scanner');
  const name = s.target.k === 'name' ? s.target.v : null;
  const t = name ? w.plan.vars.get(name) ?? T.String : emit(s.target, env).t;
  const promptText = s.prompt && s.prompt.k === 'str' ? s.prompt.v : `${name ?? 'eingabe'}: `;
  const lines = [`System.out.print(${javaString(promptText)});`];
  const read = 'scanner.nextLine()';
  let value: string;
  switch (t.k) {
    case 'int':
      value = `Integer.parseInt(${read}.trim())`;
      break;
    case 'long':
      value = `Long.parseLong(${read}.trim())`;
      break;
    case 'double':
      value = `Double.parseDouble(${read}.trim().replace(',', '.'))`;
      break;
    case 'boolean':
      env.needs.add('List');
      value = `List.of("wahr", "true", "ja", "1").contains(${read}.trim().toLowerCase())`;
      break;
    case 'String':
      value = read;
      break;
    default:
      throw new JavaUnsupported('Einlesen in einen Wert dieser Art');
  }
  if (name && w.decls.inline.has(s) && !w.declared.has(name)) {
    lines.push(declarationLine(w, name, value));
  } else {
    lines.push(`${writeTarget(w, s.target).code} = ${value};`);
  }
  return withPre(w, lines);
}

function printArg(w: WCtx, e: Expr, joined: boolean): string {
  const r = emit(e, w.env);
  if (r.t.k === 'arr') {
    w.env.needs.add('Arrays');
    return r.t.e.k === 'arr' ? `Arrays.deepToString(${r.code})` : `Arrays.toString(${r.code})`;
  }
  if (r.code === 'null') return '"None"';
  if (r.t.k === 'double') {
    const d = textOfDouble(r);
    if (d !== r) return d.code;
  }
  // inside "a + b" a comparison or a conditional needs parentheses
  return joined && r.p < 7 ? `(${r.code})` : r.code;
}

function writePrint(s: Extract<S, { k: 'print' }>, w: WCtx): string[] {
  const newline = !(s.end && s.end.k === 'str' && s.end.v === '');
  if (s.end && !(s.end.k === 'str')) throw new JavaUnsupported('end=');
  const fn = newline ? 'println' : 'print';
  if (s.args.length === 0) return [newline ? 'System.out.println();' : 'System.out.print("");'];
  const sepCode = s.sep ? emit(s.sep, w.env).code : '" "';
  const parts = s.args.map((a) => printArg(w, a, s.args.length > 1));
  let arg: string;
  if (parts.length === 1) arg = parts[0];
  else arg = `${parts.map((p, i) => (i === 0 && !/^"/.test(p) && s.args.length > 1 ? `String.valueOf(${p})` : p)).join(` + ${sepCode} + `)}`;
  if (s.end && s.end.k === 'str' && s.end.v !== '' && s.end.v !== '\n') {
    arg = `${parts.length === 1 ? `String.valueOf(${arg})` : arg} + ${javaString(s.end.v)}`;
    return withPre(w, [`System.out.print(${arg});`]);
  }
  return withPre(w, [`System.out.${fn}(${arg});`]);
}

function writeAssign(s: Extract<S, { k: 'assign' }>, w: WCtx): string[] {
  const env = w.env;
  const name = s.target.k === 'name' ? s.target.v : baseName(s.target);
  const tt = s.target.k === 'name' ? w.plan.vars.get(s.target.v) ?? T.unknown : emit(s.target, env).t;
  const op = s.op === '//=' ? '/=' : s.op;
  if (s.op === '**=') {
    const t = writeTarget(w, s.target);
    const r = emit({ k: 'bin', op: '**', l: s.target, r: s.value }, env);
    return withPre(w, [`${t.code} = ${coerce(r, tt)};`]);
  }
  // a whole-number division stored in a Dezimalzahl keeps its fraction (as in the Python export)
  const promoted: Expr =
    tt.k === 'double' && (op === '=') && s.value.k === 'bin' && s.value.op === '/'
      ? { ...s.value, l: { k: 'call', f: { k: 'name', v: 'float' }, args: [s.value.l] } }
      : s.value;
  const value = valueFor(w, promoted, tt, name);
  const code = coerce(value, tt);
  if (s.target.k === 'name') {
    const jn = javaName(s.target.v);
    if (s.op === '=' && w.decls.inline.has(s) && !w.declared.has(s.target.v)) {
      const t = settle(w.plan.vars.get(s.target.v) ?? value.t);
      w.declared.add(s.target.v);
      if (t.k === 'list') env.needs.add('ArrayList');
      // array initialiser: `int[] a = {1, 2, 3};`
      const init = t.k === 'arr' && /^new [\w[\]]+\[\]\{/.test(code) ? code.replace(/^new [\w[\]]+\[\]/, '') : code;
      return withPre(w, [`${typeName(t)} ${jn} = ${init === 'null' && !['String', 'arr', 'list'].includes(t.k) ? defaultOf(t) : init};`]);
    }
    const targetName = s.target.v;
    if (s.op === '=' && !w.declared.has(targetName) && w.plan.params.every((p) => p.name !== targetName) && !w.decls.loopLocal.has(targetName) && !isPlanned(w, targetName)) {
      throw new JavaUnsupported('Variable ohne Deklaration');
    }
    if (op !== '=' && value.code === 'null') throw new JavaUnsupported('Rechnen mit None');
    if (op !== '=' && op !== '+=' && ['String', 'arr', 'list', 'boolean'].some((k) => k === tt.k || k === value.t.k)) throw new JavaUnsupported('Rechnen mit Text oder Liste');
    if (op === '+=' && (tt.k === 'arr' || tt.k === 'list' || tt.k === 'boolean' || value.t.k === 'arr' || value.t.k === 'list')) throw new JavaUnsupported('Rechnen mit Liste');
    const compound = op === '=' ? '=' : op;
    if (op !== '=' && tt.k === 'String' && op !== '+=') throw new JavaUnsupported('Rechnen mit Text');
    // x += 1.5 on an int variable would not compile without the cast Java adds itself – keep Java's rule
    return withPre(w, [`${jn} ${compound} ${op === '=' ? code : value.code};`]);
  }
  const target = writeTarget(w, s.target);
  if (target.list) {
    if (op !== '=') {
      const cur = `${target.list.obj}.get(${target.list.index})`;
      return withPre(w, [`${target.list.obj}.set(${target.list.index}, ${cur} ${op.slice(0, -1)} ${value.code});`]);
    }
    // a list grows when the index is one past the end (like the Python export)
    return withPre(w, [
      `if (${target.list.index} < ${target.list.obj}.size()) {`,
      `    ${target.list.obj}.set(${target.list.index}, ${code});`,
      '} else {',
      `    ${target.list.obj}.add(${code});`,
      '}',
    ]);
  }
  if (op !== '=') {
    const et = typeOfExpr(s.target, env);
    if (et.k === 'String' && op !== '+=') throw new JavaUnsupported('Rechnen mit Text');
    if (!(op === '+=' && et.k === 'String') && !(['int', 'long', 'double', 'unknown'].includes(et.k) && ['int', 'long', 'double', 'unknown'].includes(value.t.k))) throw new JavaUnsupported('Rechnen mit Text');
  }
  return withPre(w, [`${target.code} ${op} ${op === '=' ? code : value.code};`]);
}

function isPlanned(w: WCtx, name: string): boolean {
  return w.declared.has(name);
}

function writeFor(s: Extract<S, { k: 'for' }>, w: WCtx): string[] {
  const env = w.env;
  const sp = s.spec;
  if (!sp) return ['do { ' + todoLine(w, s, s.text), ...writeBody(s.body, w), '} while (false);'];
  if (sp.kind === 'times') {
    const n = emit(sp.count, env);
    if (n.t.k !== 'int' && n.t.k !== 'unknown') throw new JavaUnsupported('Anzahl ist keine Ganzzahl');
    const i = freshName(w, 'zaehler');
    return [...withPre(w, []), `for (int ${i} = 0; ${i} < ${n.p >= 6 ? n.code : `(${n.code})`}; ${i}++) {`, ...writeBody(s.body, w), '}'];
  }
  const v = sp.kind === 'each' ? sp.variable : sp.variable;
  const jv = javaName(v);
  const local = w.decls.loopLocal.has(v) && !w.active.has(v) && !w.declared.has(v);
  const bodyOf = (body: S[]): string[] => {
    // the variable of the header is only visible inside the loop
    if (local) w.active.add(v);
    try {
      return writeBody(body, w);
    } finally {
      if (local) w.active.delete(v);
    }
  };
  const vt = settle(w.plan.vars.get(v) ?? T.int);
  const decl = local ? `${typeName(vt)} ` : '';
  if (!local && !w.active.has(v) && !w.declared.has(v)) w.declared.add(v);
  if (sp.kind === 'each') {
    const it = emit(sp.iterable, env);
    let source = it.code;
    let elem = it.t.k === 'arr' || it.t.k === 'list' ? it.t.e : T.unknown;
    if (it.t.k === 'String') {
      source = `${it.p >= 9 ? it.code : `(${it.code})`}.split("")`;
      elem = T.String;
    } else if (it.t.k !== 'arr' && it.t.k !== 'list') throw new JavaUnsupported('for-each über etwas ohne Elemente');
    const et = typeName(settle(elem));
    if (!local) {
      const tmp = freshName(w, `${jv}__e`);
      const given = coerce({ code: tmp, t: settle(elem), p: 9 }, vt);
      return [...withPre(w, []), `for (${et} ${tmp} : ${source}) {`, ...ind([`${jv} = ${given};`]), ...bodyOf(s.body), '}'];
    }
    return [...withPre(w, []), `for (${et} ${jv} : ${source}) {`, ...bodyOf(s.body), '}'];
  }
  if (sp.kind === 'count') {
    const start = emit(sp.start, env);
    const end = emit(sp.end, env);
    const step = emit(sp.step, env);
    if (!(vt.k === 'int' || vt.k === 'long' || vt.k === 'double')) throw new JavaUnsupported('Schleifenvariable ist keine Zahl');
    for (const x of [start, end, step]) if (x.code === 'null') throw new JavaUnsupported('None als Schleifengrenze');
    if (decl) {
      // `for (int x = x; …)` reads the variable it declares
      const used = new Set<string>();
      namesIn(sp.start, used);
      if (used.has(sp.variable)) throw new JavaUnsupported('Startwert benutzt die Schleifenvariable');
    }
    for (const x of [start, end, step]) if (!(x.t.k === 'int' || x.t.k === 'long' || x.t.k === 'double' || x.t.k === 'unknown')) throw new JavaUnsupported('Schleifengrenze ist keine Zahl');
    const neg = sp.step.k === 'un' && sp.step.op === '-';
    const wrapC = (x: { code: string; p: number }) => (x.p >= 6 ? x.code : `(${x.code})`);
    let cond: string;
    if (sp.step.k === 'num' || neg) cond = `${jv} ${neg ? '>=' : '<='} ${wrapC(end)}`;
    else cond = `(${step.code} > 0 ? ${jv} <= ${wrapC(end)} : ${jv} >= ${wrapC(end)})`;
    let update: string;
    if (sp.step.k === 'num' && sp.step.v === '1') update = `${jv}++`;
    else if (neg && sp.step.k === 'un' && sp.step.e.k === 'num' && sp.step.e.v === '1') update = `${jv}--`;
    else update = `${jv} += ${step.code}`;
    const initType = vt.k === 'double' ? '' : '';
    void initType;
    return [...withPre(w, []), `for (${decl}${jv} = ${coerce(start, vt)}; ${cond}; ${update}) {`, ...bodyOf(s.body), '}'];
  }
  // "von i = 0 solange cond, Schrittweite s"
  const start = emit(sp.start, env);
  const cond = emit(sp.cond, env);
  if (cond.t.k !== 'boolean') throw new JavaUnsupported('Bedingung');
  const step = emit(sp.step, env);
  if (!(vt.k === 'int' || vt.k === 'long' || vt.k === 'double')) throw new JavaUnsupported('Schleifenvariable ist keine Zahl');
  if (!(step.t.k === 'int' || step.t.k === 'long' || step.t.k === 'double' || step.t.k === 'unknown')) throw new JavaUnsupported('Schrittweite ist keine Zahl');
  const neg = sp.step.k === 'un' && sp.step.op === '-';
  const update = neg && sp.step.k === 'un' && sp.step.e.k === 'num' && sp.step.e.v === '1' ? `${jv}--` : sp.step.k === 'num' && sp.step.v === '1' ? `${jv}++` : `${jv} += ${step.code}`;
  return [...withPre(w, []), `for (${decl}${jv} = ${coerce(start, vt)}; ${cond.code}; ${update}) {`, ...bodyOf(s.body), '}'];
}

function writeSwitch(s: Extract<S, { k: 'switch' }>, w: WCtx): string[] {
  const env = w.env;
  if (!s.subject) throw new JavaUnsupported('Fallauswahl ohne Ausdruck');
  const subj = emit(s.subject, env);
  if (subj.code === 'null') throw new JavaUnsupported('Fallauswahl über None');
  const lines: string[] = [];
  const cases = s.cases;
  if (cases.length === 0) {
    return s.def ? ['{', ...writeBody(s.def, w), '}'] : [];
  }
  const allEq = cases.every((c) => c.labels && c.labels.every((l) => l.kind === 'eq'));
  const literalOk = (l: Label): boolean => l.kind === 'eq' && (l.value.k === 'str' || (l.value.k === 'num' && /^\d+$/.test(l.value.v)) || (l.value.k === 'un' && l.value.e.k === 'num' && /^\d+$/.test(l.value.e.v)));
  const keys = cases.flatMap((c) => (c.labels ?? []).map((l) => (l.kind === 'eq' ? JSON.stringify(l.value) : '')));
  const unique = new Set(keys).size === keys.length;
  const noJump = cases.every((c) => !exprContainsLoopJump(c.body)) && (!s.def || !exprContainsLoopJump(s.def));
  const typeOk = subj.t.k === 'int' || subj.t.k === 'String';
  const kindMatches = cases.every((c) => (c.labels ?? []).every((l) => l.kind === 'eq' && (subj.t.k === 'String' ? l.value.k === 'str' : l.value.k !== 'str')));
  if (allEq && cases.every((c) => c.labels!.every(literalOk)) && unique && noJump && typeOk && kindMatches) {
    lines.push(...withPre(w, []), `switch (${subj.code}) {`);
    for (const c of cases) {
      for (const l of c.labels!) lines.push(`    case ${emit((l as { value: Expr }).value, env).code}:`);
      lines.push('    {', ...ind(writeBody(c.body, w), 1), ...(blockNeverCompletes(c.body) ? [] : ['        break;']), '    }');
    }
    if (s.def && s.def.length > 0) lines.push('    default:', '    {', ...ind(writeBody(s.def, w), 1), ...(blockNeverCompletes(s.def) ? [] : ['        break;']), '    }');
    lines.push('}');
    return lines;
  }
  // if / else if chain; a subject that is not a plain name is evaluated once
  chainSwitches.add(s);
  let subject: Expr = s.subject;
  if (s.subject.k !== 'name') {
    const tmp = freshName(w, 'auswahl');
    w.plan.vars.set(tmp, settle(subj.t));
    lines.push(...withPre(w, []), `${typeName(settle(subj.t))} ${javaName(tmp)} = ${subj.code};`);
    subject = { k: 'name', v: tmp };
  }
  cases.forEach((c, i) => {
    let cond: string;
    if (!c.labels) {
      warnBad(w, s, c.raw);
      cond = 'false';
    } else {
      const tests = c.labels.map((l) => {
        const e: Expr = l.kind === 'eq' ? { k: 'cmp', first: subject, rest: [{ op: '==', e: l.value }] } : l.test(subject);
        const r = emit(e, env);
        if (r.t.k !== 'boolean') throw new JavaUnsupported('Fall');
        return r.p >= 4 ? r.code : `(${r.code})`;
      });
      cond = tests.join(' || ');
    }
    lines.push(`${i === 0 ? '' : '} else '}if (${cond}) {`, ...writeBody(c.body, w));
  });
  if (s.def && s.def.length > 0) lines.push('} else {', ...writeBody(s.def, w));
  lines.push('}');
  return lines;
}

function warnBad(w: WCtx, s: S, text: string): void {
  w.pctx.warnings.push({ diagram: w.pctx.diagram, kind: 'switch', text, diagramId: w.pctx.diagramId, nodeId: s.nodeId });
}

// ---------------------------------------------------------------------------
// Project assembly
// ---------------------------------------------------------------------------

interface Prepared {
  doc: StruktogrammDocument;
  plan: FnPlan;
  ctx: PCtx;
}

function cleanNodes(nodes: readonly DiagramNode[]): DiagramNode[] {
  return nodes.map((n): DiagramNode => {
    const text = cleanText(n.text);
    switch (n.type) {
      case 'if':
        return { ...n, text, thenBranch: cleanNodes(n.thenBranch), elseBranch: cleanNodes(n.elseBranch) };
      case 'switch':
        return { ...n, text, cases: n.cases.map((c) => ({ ...c, label: cleanText(c.label), body: cleanNodes(c.body) })), defaultBranch: cleanNodes(n.defaultBranch) };
      case 'while':
      case 'doWhile':
      case 'for':
        return { ...n, text, body: cleanNodes(n.body) };
      default:
        return { ...n, text };
    }
  });
}

function pyFunctionName(doc: StruktogrammDocument): string {
  const raw = extractDiagramFunctionName(cleanText(doc.name)).replace(/\s+/g, ' ').trim();
  const name = sanitizePythonIdentifier(raw, 'programm');
  return PY_RESERVED.has(name) ? `${name}_` : name;
}

function hasReturnNode(nodes: readonly DiagramNode[]): boolean {
  return nodes.some((n) => {
    if ((n.type === 'sequence' || n.type === 'subroutine') && /(?:^|\n|;)\s*(?:rückgabe|rueckgabe|return|gib\b)/i.test(n.text)) return true;
    if (n.type === 'if') return hasReturnNode(n.thenBranch) || hasReturnNode(n.elseBranch);
    if (n.type === 'switch') return n.cases.some((c) => hasReturnNode(c.body)) || hasReturnNode(n.defaultBranch);
    if (n.type === 'while' || n.type === 'doWhile' || n.type === 'for') return hasReturnNode(n.body);
    return false;
  });
}

function convert(project: ProjectDocument, activeDiagramId: string | null, options: JavaExportOptions): JavaExportResult {
  const lang = options.lang ?? 'de';
  const includeMain = options.includeMainCall ?? true;
  const diagrams = project.diagrams.map(applyCustomOperators).map((d) => ({ ...d, name: cleanText(d.name), nodes: cleanNodes(d.nodes) }));
  if (diagrams.length === 0) return { code: lang === 'de' ? '// Leeres Projekt' : '// Empty project', warnings: [] };
  const mainId = activeDiagramId ?? project.activeDiagramId ?? diagrams[0].id;
  const mainDoc = diagrams.find((d) => d.id === mainId) ?? diagrams[0];

  const funcs = new Map<string, FnInfo>(); // lower-case name -> the first structogram of that name
  const infos: (FnInfo | undefined)[] = [];
  const usedJava = new Set<string>();
  diagrams.forEach((d, i) => {
    const raw = extractDiagramFunctionName(d.name).replace(/\s+/g, ' ').trim();
    const py = pyFunctionName(d);
    let jn = javaName(py);
    while (usedJava.has(jn)) jn += '_';
    usedJava.add(jn);
    const info: FnInfo = { placeholder: `strukto_fn${i}x`, pyName: py, javaName: jn };
    infos.push(info);
    if (raw && !funcs.has(raw.toLowerCase())) funcs.set(raw.toLowerCase(), info);
  });

  const warnings: JavaExportWarning[] = [];
  const prepared: Prepared[] = [];
  for (const [docIndex, doc] of diagrams.entries()) {
    const isMain = doc.id === mainDoc.id;
    const info = infos[docIndex];
    const needsFunction = diagramNeedsFunction(doc) || hasReturnNode(doc.nodes);
    const asFunction = !isMain || needsFunction;
    const ctx: PCtx = {
      diagram: doc.name || 'Struktogramm',
      diagramId: doc.id,
      nodeId: '',
      lang,
      funcs,
      warnings,
      loopDepth: 0,
      inSubroutine: false,
    };
    const params = parseDiagramParameters(doc).map((p) => {
      const parsed = p.typeHint ? parseTypeText(p.typeHint) : undefined;
      const decl = parsed ? declOf(parsed, ctx) : null;
      const hinted = decl ? (decl.sizes.length > 0 ? arrayType(decl.type, decl.sizes.length) : decl.listy ? ({ k: 'arr', e: decl.type } as JT) : decl.type) : T.unknown;
      const pyName = pyParamName(p.name);
      return { name: pyName, jname: javaName(pyName), type: hinted, declared: hinted.k !== 'unknown' && !hasUnknown(hinted) };
    });
    const body = parseBlock(doc.nodes, ctx);
    const plan: FnPlan = {
      name: info?.javaName ?? 'programm',
      pyName: info?.pyName ?? 'programm',
      placeholder: info?.placeholder ?? '',
      doc,
      params,
      body,
      ret: T.unknown,
      isMain,
      asFunction,
      vars: new Map(),
      declared: new Map(),
      lists: new Set(),
      hints: new Map(),
      inputTargets: new Set(),
      guessed: new Set(),
    };
    prepared.push({ doc, plan, ctx });
  }

  // function signatures, refined while the bodies are typed
  const sigs = new Map<string, FnSig>();
  const planOfPlaceholder = (ph: string): FnPlan | undefined => prepared.find((p) => p.plan.placeholder === ph)?.plan;
  for (const { plan } of prepared) {
    // the main structogram is the body of main(): there is no method to call
    if (!plan.asFunction) continue;
    sigs.set(plan.placeholder, { name: plan.name, params: plan.params.map((p) => p.type), ret: T.unknown });
  }
  const sigByPlaceholder = (ph: string): FnPlan | undefined => planOfPlaceholder(ph);
  for (let round = 0; round < 3; round++) {
    for (const { plan, ctx } of prepared) {
      inferPlan(plan, sigsView(sigs, funcs), sigByPlaceholder);
      void ctx;
    }
  }
  for (const { plan, ctx } of prepared) {
    settleVars(plan, ctx, sigsView(sigs, funcs));
    const sig = sigs.get(plan.placeholder);
    if (sig) {
      sig.params = plan.params.map((p) => p.type);
      sig.ret = plan.ret;
    }
    for (const g of plan.guessed) {
      warnings.push({
        diagram: ctx.diagram,
        kind: 'type',
        text: lang === 'de' ? `Typ von „${g}“ geraten (int): bitte prüfen` : `Type of "${g}" guessed (int): please check`,
        diagramId: ctx.diagramId,
      });
    }
  }

  // write
  const needs = new Set<string>();
  const methods: string[][] = [];
  const mainBody: string[] = [];
  for (const { plan, ctx } of prepared) {
    const env = makeEnv(plan, sigsView(sigs, funcs));
    const decls = planDeclarations(plan);
    const w: WCtx = {
      plan,
      env,
      decls,
      pctx: ctx,
      todoMarks: true,
      declared: new Set(plan.params.map((p) => p.name)),
      active: new Set(),
      fresh: new Set(),
      usesLoopJumpInSwitch: 0,
    };
    let body = writeBlock(plan.body, w);
    if (plan.asFunction && plan.ret.k !== 'void' && !blockNeverCompletes(plan.body)) {
      // Python returns None at the end; Java needs a value on every path
      body.push(`return ${defaultOf(plan.ret)};`);
    }
    for (const n of env.needs) needs.add(n);
    if (!plan.asFunction) {
      mainBody.push(...(prepared.length > 1 ? [`// ${commentText(plan.doc.name) || 'Struktogramm'}`] : []), ...body);
      continue;
    }
    if (body.length === 0) body = [];
    const retType = typeName(plan.ret.k === 'unknown' ? T.void : plan.ret);
    const header = `static ${retType} ${plan.name}(${plan.params.map((p) => `${typeName(p.type)} ${p.jname}`).join(', ')}) {`;
    methods.push([header, ...ind(body), '}']);
    if (plan.isMain && includeMain) mainBody.push(...mainCall(plan, needs));
  }

  const imports = [...needs]
    .map((n) => ({ Scanner: 'java.util.Scanner', Random: 'java.util.Random', Arrays: 'java.util.Arrays', ArrayList: 'java.util.ArrayList', Collections: 'java.util.Collections', List: 'java.util.List' })[n])
    .filter((x): x is string => !!x)
    .sort();
  const out: string[] = [];
  for (const i of imports) out.push(`import ${i};`);
  if (imports.length) out.push('');
  out.push('public class Main {');
  const fields: string[] = [];
  if (needs.has('Scanner')) fields.push('    static Scanner scanner = new Scanner(System.in);');
  if (needs.has('Random')) fields.push('    static Random random = new Random();');
  if (fields.length) out.push(...fields, '');
  for (const m of methods) out.push(...ind(m), '');
  out.push('    public static void main(String[] args) {', ...ind(mainBody, 2), '    }', '}');

  // todo marks -> line numbers
  const todos: JavaTodoLine[] = [];
  const code = out
    .join('\n')
    .split('\n')
    .map((line, index) =>
      line.replace(/\u0003([^\u0003\u0004]*)\u0004([^\u0003\u0004]*)\u0003/g, (_a, diagramId: string, nodeId: string) => {
        todos.push({ line: index + 1, diagramId, nodeId });
        return '';
      }),
    )
    .join('\n');
  return { code: `${code}\n`, warnings, todos };
}

/** `fns` as the expressions see it: keyed by the placeholder that protectCalls wrote. */
function sigsView(sigs: Map<string, FnSig>, _funcs: Map<string, FnInfo>): Map<string, FnSig> {
  return sigs;
}

/** `main` code that asks for the parameters of the main structogram and calls it. */
function mainCall(plan: FnPlan, needs: Set<string>): string[] {
  const lines: string[] = [];
  const names: string[] = [];
  const read = 'scanner.nextLine()';
  for (const p of plan.params) {
    const t = p.type;
    needs.add('Scanner');
    lines.push(`System.out.print(${javaString(`${p.name}: `)});`);
    const v = `${p.jname}Wert`;
    const decl = `${typeName(t)} ${v} =`;
    if (t.k === 'int') lines.push(`${decl} Integer.parseInt(${read}.trim());`);
    else if (t.k === 'long') lines.push(`${decl} Long.parseLong(${read}.trim());`);
    else if (t.k === 'double') lines.push(`${decl} Double.parseDouble(${read}.trim().replace(',', '.'));`);
    else if (t.k === 'boolean') {
      needs.add('List');
      lines.push(`${decl} List.of("wahr", "true", "ja", "1").contains(${read}.trim().toLowerCase());`);
    } else if (t.k === 'arr' && t.e.k === 'String') {
      lines.push(`${decl} ${read}.trim().isEmpty() ? new String[0] : ${read}.trim().split("\\\\s+");`.replace(`${read}.trim().isEmpty() ? new String[0] : ${read}.trim()`, `(${read}).trim()`));
    } else if (t.k === 'arr' && (t.e.k === 'int' || t.e.k === 'long' || t.e.k === 'double')) {
      needs.add('Arrays');
      const [conv, stream] = t.e.k === 'double' ? ['Double::parseDouble', 'mapToDouble'] : t.e.k === 'long' ? ['Long::parseLong', 'mapToLong'] : ['Integer::parseInt', 'mapToInt'];
      lines.push(`${decl} Arrays.stream(${read}.trim().split("\\\\s+")).filter(s_ -> !s_.isEmpty()).${stream}(${conv}).toArray();`);
    } else if (t.k === 'String') lines.push(`${decl} ${read};`);
    else lines.push(`${decl} null; // TODO`);
    names.push(v);
  }
  const call = `${plan.name}(${names.join(', ')})`;
  if (plan.ret.k !== 'void' && plan.ret.k !== 'unknown') {
    needs.add('Arrays');
    lines.push(plan.ret.k === 'arr' ? `System.out.println(Arrays.toString(${call}));` : `System.out.println(${call});`);
  } else lines.push(`${call};`);
  return lines;
}

/** Converts a single structogram into `Main.java`. */
export function convertDiagramToJavaDetailed(doc: StruktogrammDocument, options: JavaExportOptions = {}): JavaExportResult {
  const project: ProjectDocument = { id: 'single', name: doc.name, diagrams: [doc], activeDiagramId: doc.id } as unknown as ProjectDocument;
  return withDoubleText(options.doubleText, () => convert(project, doc.id, options));
}

export function convertDiagramToJava(doc: StruktogrammDocument, options: JavaExportOptions = {}): string {
  return convertDiagramToJavaDetailed(doc, options).code;
}

/** Converts a project: helper structograms become `static` methods, the active one is the main program. */
export function convertProjectToJavaDetailed(
  project: ProjectDocument,
  activeDiagramId: string | null,
  options: JavaExportOptions = {},
): JavaExportResult {
  return withDoubleText(options.doubleText, () => convert(project, activeDiagramId, options));
}

export function convertProjectToJava(project: ProjectDocument, activeDiagramId: string | null, options: JavaExportOptions = {}): string {
  return convertProjectToJavaDetailed(project, activeDiagramId, options).code;
}
