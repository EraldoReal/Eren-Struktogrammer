// Struktogramm → Python converter.
//
// Translates DIN 66261 structograms written in school pseudo-code (BW Abitur
// operators, HuS Struktogrammer syntax, plain assignments, English variants)
// into runnable Python 3.
//
// Design rules:
//  * Output is ALWAYS syntactically valid Python. Every translated expression is
//    checked with the validator in pythonSyntax.ts; whatever cannot be translated
//    becomes a `# TODO:` comment plus an entry in `warnings` (shown in the UI).
//  * String literals are never touched (apart from normalising German quotes).
//  * Exam mode / UI gating happens outside this file (pure engine, no store access).
import { normalizeAnweisung } from './anweisung.ts';
import { applyCustomOperators } from './customOperators.ts';
import type { DiagramNode, ProjectDocument, StruktogrammDocument } from '../model/types.ts';
import { extractDiagramFunctionName, parseDiagramParameters } from './variableContext.ts';
import {
  PYTHON_KEYWORDS,
  isValidCallStatement,
  isValidPythonExpression,
  isValidPythonTarget,
  isValidSingleExpression,
  isValidSingleTarget,
  lexPython,
} from './pythonSyntax.ts';

export type SwitchPythonStyle = 'if' | 'match';

export interface PythonExportOptions {
  /** Render as `def name(...):` function. Defaults to true if parameters or a return exist. */
  asFunction?: boolean;
  /** Append an `if __name__ == "__main__":` block that runs the function. */
  includeMainCall?: boolean;
  /** Render `switch` nodes as `if / elif / else` (all Python 3) or `match / case` (3.10+). */
  switchStyle?: SwitchPythonStyle;
  /** Language of generated comments. */
  lang?: 'de' | 'en';
  /**
   * Desk check: before every element (and at the start of every loop pass / branch) call
   * `__strukto_step__(diagramId, nodeId, locals(), branch)`, provided by runner.py.
   */
  trace?: boolean;
}

export interface PythonExportWarning {
  diagram: string;
  /** What kind of element could not be translated. */
  kind: 'statement' | 'condition' | 'loop' | 'switch' | 'flow';
  /** The original structogram text. */
  text: string;
  /** Element that caused the warning, so the UI can jump to it. */
  diagramId?: string;
  nodeId?: string;
}

/** A line of the generated code that carries a "# TODO". */
export interface PythonTodoLine {
  /** 1-based line number in `code`. */
  line: number;
  diagramId: string;
  nodeId: string;
}

export interface PythonExportResult {
  code: string;
  warnings: PythonExportWarning[];
  todos?: PythonTodoLine[];
}

// ---------------------------------------------------------------------------
// Lexical helpers
// ---------------------------------------------------------------------------

/** Placeholder for the builtin len() produced by phrase operators (never clashes with a user function named len). */
const LEN_MARK = '__STRUKTO_LEN__';

const LB = '(?<![\\p{L}\\p{Nd}_])'; // left word boundary (unicode aware, \b is ASCII only)
const RB = '(?![\\p{L}\\p{Nd}_])'; // right word boundary
const IDENT = '[\\p{L}_][\\p{L}\\p{Nd}_]*';
const IDENT_RE = new RegExp(`^${IDENT}$`, 'u');
const ID_CONT_RE = /[\p{L}\p{Nd}_]/u;

const QUOTE_CLOSERS: Record<string, string[]> = {
  '"': ['"'],
  "'": ["'"],
  '„': ['“', '”', '"'],
  '“': ['”', '“', '"'],
  '”': ['”', '“', '"'],
  '‚': ['‘', '’', "'"],
  '‘': ['’', '‘', "'"],
  '«': ['»'],
  '»': ['«'],
};

/** Index just after the string literal starting at `i`, text.length if unclosed, -1 if none starts here. */
function stringEnd(text: string, i: number): number {
  const ch = text[i];
  const closers = QUOTE_CLOSERS[ch];
  if (!closers) return -1;
  // Apostrophe inside a word ("geht's") is plain text.
  if ((ch === "'" || ch === '‘') && i > 0 && ID_CONT_RE.test(text[i - 1])) return -1;
  for (let j = i + 1; j < text.length; j++) {
    if (closers.includes(text[j]) && text[j - 1] !== '\\') return j + 1;
  }
  return text.length;
}

/** Escapes Python understands everywhere without surprises. Everything else keeps its backslash literally. */
const SAFE_ESCAPES = new Set(['\\', 'n', 't', 'r', '"', "'"]);

function toPythonString(raw: string): string {
  const opener = raw[0];
  const closers = QUOTE_CLOSERS[opener] ?? [opener];
  let inner = raw.slice(1);
  if (raw.length > 1 && inner.length > 0 && closers.includes(inner[inner.length - 1])) {
    // only strip a real closing quote (an escaped one belongs to the text)
    if (inner[inner.length - 2] !== '\\' || inner.length === 1) inner = inner.slice(0, -1);
  }
  inner = inner.replace(/\r?\n/g, '\\n');
  const single = opener === "'" || opener === '‚' || opener === '‘';
  const quote = single ? "'" : '"';
  let escaped = '';
  for (let k = 0; k < inner.length; k++) {
    const c = inner[k];
    if (c === '\\') {
      const next = inner[k + 1];
      if (next !== undefined && SAFE_ESCAPES.has(next)) {
        escaped += c + next;
        k += 1;
      } else {
        // "C:\users" / "\x" / trailing backslash: keep the backslash as a literal character
        escaped += '\\\\';
      }
    } else if (c === quote) {
      escaped += `\\${c}`;
    } else {
      escaped += c;
    }
  }
  return `${quote}${escaped}${quote}`;
}

/** Applies `fn` to the text between string literals; literals are passed through unchanged. */
function mapOutsideStrings(text: string, fn: (chunk: string) => string): string {
  let out = '';
  let plainStart = 0;
  let i = 0;
  while (i < text.length) {
    const end = stringEnd(text, i);
    if (end !== -1) {
      if (i > plainStart) out += fn(text.slice(plainStart, i));
      out += text.slice(i, end);
      i = end;
      plainStart = i;
    } else {
      i += 1;
    }
  }
  if (plainStart < text.length) out += fn(text.slice(plainStart));
  return out;
}

/** Splits at top-level occurrences of `sep` (outside strings and brackets). */
export function splitTopLevel(text: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  let i = 0;
  while (i < text.length) {
    const end = stringEnd(text, i);
    if (end !== -1) {
      current += text.slice(i, end);
      i = end;
      continue;
    }
    const ch = text[i];
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && text.startsWith(sep, i)) {
      parts.push(current);
      current = '';
      i += sep.length;
      continue;
    }
    current += ch;
    i += 1;
  }
  parts.push(current);
  return parts;
}

/** Removes one pair of parentheses only if it encloses the whole text. */
function stripOuterParens(text: string): string {
  let t = text.trim();
  while (t.startsWith('(') && t.endsWith(')')) {
    let depth = 0;
    let encloses = true;
    for (let i = 0; i < t.length; i++) {
      const end = stringEnd(t, i);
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

export function sanitizePythonIdentifier(raw: string, fallback = 'programm'): string {
  const cleaned = raw
    .trim()
    .replace(/[^\p{L}\p{Nd}_]+/gu, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  const prefixed = /^\p{Nd}/u.test(cleaned) ? `_${cleaned}` : cleaned;
  return PYTHON_KEYWORDS.has(prefixed) ? `${prefixed}_` : prefixed;
}

// ---------------------------------------------------------------------------
// Types & conversion context
// ---------------------------------------------------------------------------

type BaseType = 'int' | 'float' | 'str' | 'bool' | 'array' | 'unknown';

interface ParsedType {
  base: BaseType;
  elem: BaseType;
  size?: string;
  /** All dimensions of a multi-dimensional array ("Ganzzahl[3][4]"). */
  sizes?: string[];
  label: string;
}

interface Ctx {
  diagram: string;
  diagramId: string;
  nodeId: string; // element that is being converted right now
  lang: 'de' | 'en';
  types: Map<string, BaseType>;
  declaredInt: Set<string>; // variables / arrays explicitly declared as "Ganzzahl"
  elemTypes: Map<string, BaseType>;
  growable: Set<string>;
  funcs: Map<string, string>; // lower-case structogram name -> python name
  imports: Set<string>;
  warnings: PythonExportWarning[];
  loopDepth: number;
  texts: string[]; // every raw text of the diagram (for type inference)
  readTargets: Set<string>; // variables filled by "Einlesen" (a parameter that is read again needs no prompt)
  joinedTexts?: string; // all texts in one string (cached) – one regex run instead of one per node
  inferred: Map<string, BaseType>;
  /** desk check: the next emitBlock is the body of this loop and ends with an "end" marker */
  traceLoopEnd?: string;
}

function newCtx(
  diagram: string,
  lang: 'de' | 'en',
  funcs: Map<string, string> = new Map(),
  imports: Set<string> = new Set(),
): Ctx {
  return {
    diagram,
    diagramId: '',
    nodeId: '',
    lang,
    types: new Map(),
    declaredInt: new Set(),
    elemTypes: new Map(),
    growable: new Set(),
    funcs,
    imports,
    warnings: [],
    loopDepth: 0,
    texts: [],
    readTargets: new Set(),
    inferred: new Map(),
  };
}

function warn(ctx: Ctx, kind: PythonExportWarning['kind'], text: string): void {
  const origin = ctx.nodeId ? { diagramId: ctx.diagramId, nodeId: ctx.nodeId } : {};
  ctx.warnings.push({ diagram: ctx.diagram, kind, text, ...origin });
}

// Invisible marker behind each TODO that remembers the element; removed from the final code.
// (Structogram texts cannot contain it: cleanText strips control characters.)
const TODO_MARK = /\u0003([^\u0003\u0004]*)\u0004([^\u0003\u0004]*)\u0003/g;

const TODO = (ctx: Ctx, text: string): string =>
  `# TODO${ctx.lang === 'de' ? ' (nicht übersetzt)' : ' (not translated)'}: ${text.replace(/\s+/g, ' ').trim()}` +
  (ctx.nodeId ? `\u0003${ctx.diagramId}\u0004${ctx.nodeId}\u0003` : '');

function takeTodoMarks(marked: string): { code: string; todos: PythonTodoLine[] } {
  const todos: PythonTodoLine[] = [];
  const code = marked
    .split('\n')
    .map((line, index) =>
      line.replace(TODO_MARK, (_all, diagramId: string, nodeId: string) => {
        todos.push({ line: index + 1, diagramId, nodeId });
        return '';
      }),
    )
    .join('\n');
  return { code, todos };
}

// ---------------------------------------------------------------------------
// Expression translation
// ---------------------------------------------------------------------------

const WORD_OPS: Record<string, string> = {
  and: 'and', und: 'and',
  or: 'or', oder: 'or',
  not: 'not', nicht: 'not',
  div: '//', mod: '%',
  xor: '!=',
  wahr: 'True', true: 'True',
  falsch: 'False', false: 'False',
  null: 'None', nil: 'None', none: 'None', nichts: 'None',
  in: 'in', is: 'is',
  if: 'if', else: 'else',
};

const FUNC_MAP: Record<string, { py: string; imp?: string }> = {
  laenge: { py: 'len' }, länge: { py: 'len' }, length: { py: 'len' },
  size: { py: 'len' }, len: { py: 'len' },
  wurzel: { py: 'math.sqrt', imp: 'math' }, sqrt: { py: 'math.sqrt', imp: 'math' },
  runden: { py: 'round' }, round: { py: 'round' },
  abrunden: { py: 'math.floor', imp: 'math' }, floor: { py: 'math.floor', imp: 'math' },
  aufrunden: { py: 'math.ceil', imp: 'math' }, ceil: { py: 'math.ceil', imp: 'math' },
  potenz: { py: 'pow' }, pow: { py: 'pow' },
  zufallszahl: { py: 'random.randint', imp: 'random' },
  zufall: { py: 'random.randint', imp: 'random' },
  random: { py: 'random.randint', imp: 'random' },
  randint: { py: 'random.randint', imp: 'random' },
  ganzzahl: { py: 'int' }, int: { py: 'int' }, integer: { py: 'int' },
  dezimalzahl: { py: 'float' }, kommazahl: { py: 'float' }, float: { py: 'float' }, double: { py: 'float' }, decimal: { py: 'float' },
  text: { py: 'str' }, zeichenkette: { py: 'str' }, string: { py: 'str' }, str: { py: 'str' },
};

/** Names our generated code relies on – user variables with the same name are renamed. */
const RESERVED_NAMES = new Set(['len', 'print', 'input', 'int', 'float', 'str', 'range', 'math', 'random', 'bool']);

const NEVER_RENAME = new Set(['True', 'False', 'None', 'and', 'or', 'not', 'in', 'is', 'if', 'else']);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function prePass(chunk: string, ctx: Ctx | null): string {
  let c = chunk;
  c = c.replace(/\[\s+\]/g, '[]');
  const target = `(${IDENT}(?:\\s*\\[[^\\]]*\\])*)`;
  // "Anzahl der Elemente des Arrays x"
  c = c.replace(
    new RegExp(
      `${LB}anzahl\\s+(?:der\\s+)?elemente\\s+(?:(?:des|im|in|von|vom)\\s+(?:arrays?|feld(?:es)?|liste|listen)\\s+|(?:von|in|des|der|vom)\\s+)?${target}`,
      'giu',
    ),
    `${LEN_MARK}($1)`,
  );
  // "Länge des Arrays x" / "Länge von x"
  c = c.replace(
    new RegExp(
      `${LB}(?:die\\s+)?(?:länge|laenge|length)\\s+(?:des\\s+(?:arrays?|feldes|textes|wortes|strings?)|der\\s+(?:liste|zeichenkette)|von|vom|of)\\s+${target}`,
      'giu',
    ),
    `${LEN_MARK}($1)`,
  );
  // Java style: arr.length, arr.length(), list.size()
  c = c.replace(
    new RegExp(
      `(${IDENT}(?:\\s*\\[[^\\[\\]]*\\]|\\([^()]*\\))*)\\.(?:length|size|count|länge|laenge)${RB}(?:\\s*\\(\\s*\\))?`,
      'giu',
    ),
    `${LEN_MARK}($1)`,
  );
  // verbal comparisons
  const rep = (re: string, to: string) => {
    c = c.replace(new RegExp(`${LB}${re}${RB}`, 'giu'), ` ${to} `);
  };
  rep('(?:ist\\s+)?(?:größer|groesser)\\s+(?:als\\s+)?(?:oder\\s+gleich|gleich)(?:\\s+als)?', '>=');
  rep('(?:ist\\s+)?kleiner\\s+(?:als\\s+)?(?:oder\\s+gleich|gleich)(?:\\s+als)?', '<=');
  rep('(?:ist\\s+)?(?:größer|groesser)\\s+als', '>');
  rep('(?:ist\\s+)?kleiner\\s+als', '<');
  rep('(?:ist\\s+)?ungleich', '!=');
  rep('ist\\s+gleich(?:\\s+wie)?', '==');
  // "x ist durch 3 teilbar", "x ist gerade" – only when the left side is clearly one operand
  const operand = `(?:\\d+|${IDENT}(?:\\[[^\\[\\]]*\\])*)`;
  const start = `(^\\s*|\\(\\s*|(?<![\\p{L}\\p{Nd}_])(?:und|oder|and|or|nicht|not)\\s+)`;
  const end = `(?=\\s*$|\\s*\\)|\\s+(?:und|oder|and|or|dann)(?![\\p{L}\\p{Nd}_]))`;
  const divisible = (re: string, divisor: (m: string[]) => string) => {
    c = c.replace(new RegExp(`${start}(${operand})\\s+${re}${end}`, 'giu'), (...m: string[]) =>
      `${m[1]}${m[2]} % ${divisor(m)} ${m[3] ? '!=' : '=='} 0`,
    );
  };
  divisible(`(?:ist\\s+)?(nicht\\s+)?(?:(?:ohne\\s+rest\\s+)?durch\\s+(${operand})\\s+teilbar)`, (m) => m[4]);
  divisible(`(?:ist\\s+)?(nicht\\s+)?teilbar\\s+durch\\s+(${operand})`, (m) => m[4]);
  c = c.replace(new RegExp(`${start}(${operand})\\s+ist\\s+(nicht\\s+)?(gerade|ungerade)${end}`, 'giu'), (...m: string[]) =>
    `${m[1]}${m[2]} % 2 ${Boolean(m[3]) !== (m[4].toLowerCase() === 'ungerade') ? '!=' : '=='} 0`,
  );
  // "Zufallszahl zwischen 1 und 6"
  c = c.replace(
    new RegExp(`${LB}(?:eine\\s+)?zufallszahl\\s+(?:zwischen|von)\\s+(-?[\\p{L}\\p{Nd}_]+)\\s+(?:und|bis)\\s+(-?[\\p{L}\\p{Nd}_]+)(?=\\s*(?:$|[),]))`, 'giu'),
    'zufallszahl($1, $2)',
  );
  // Java spellings of maths, string and list methods
  c = c.replace(/(?<![\p{L}\p{Nd}_.])Math\s*\.\s*(sqrt|floor|ceil|PI)(?![\p{L}\p{Nd}_])/gu, (_, f: string) => {
    ctx?.imports.add('math');
    return `math.${f === 'PI' ? 'pi' : f}`;
  });
  c = c.replace(/(?<![\p{L}\p{Nd}_.])Math\s*\.\s*random\s*\(\s*\)/gu, () => {
    ctx?.imports.add('random');
    return 'random.random()';
  });
  c = c.replace(/(?<![\p{L}\p{Nd}_.])Math\s*\.\s*(abs|max|min|round|pow)(?=\s*\()/gu, '$1');
  c = c.replace(/\.\s*charAt\s*\(((?:[^()]|\([^()]*\))+)\)/gu, '[$1]');
  c = c.replace(/\.\s*toUpperCase(?=\s*\()/gu, '.upper').replace(/\.\s*toLowerCase(?=\s*\()/gu, '.lower');
  // structogram names containing spaces: "Daten einlesen(" -> Daten_einlesen(
  if (ctx) {
    for (const [lower, py] of ctx.funcs) {
      if (!/\s/.test(lower)) continue;
      const pattern = escapeRegex(lower).replace(/ +/g, '\\s+');
      c = c.replace(new RegExp(`${LB}${pattern}\\s*(?=\\()`, 'giu'), py);
    }
  }
  return c;
}

interface SrcTok {
  k: 'ws' | 'str' | 'num' | 'name' | 'op';
  v: string;
}

const SRC_OPS = [
  '**', '//', '==', '!=', '<=', '>=', '<>', '=<', '=>', ':=', '<-', '&&', '||',
  '+=', '-=', '*=', '/=', '%=', '++', '--',
];

function lexSource(text: string): SrcTok[] {
  const out: SrcTok[] = [];
  let i = 0;
  let depth = 0;
  const NUM = /(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/y;
  const NAME = /[\p{L}_][\p{L}\p{Nd}_]*/uy;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      while (i < text.length && /\s/.test(text[i])) i += 1;
      out.push({ k: 'ws', v: ' ' });
      continue;
    }
    const se = stringEnd(text, i);
    if (se !== -1) {
      // `""` directly followed by `"…"` would fuse into a triple-quoted string
      if (out.length > 0 && out[out.length - 1].k === 'str') out.push({ k: 'ws', v: ' ' });
      out.push({ k: 'str', v: toPythonString(text.slice(i, se)) });
      i = se;
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(text[i + 1] ?? ''))) {
      NUM.lastIndex = i;
      const m = NUM.exec(text);
      if (m) {
        let num = m[0];
        i += num.length;
        // German decimal comma at top level: 12,50 -> 12.50
        if (depth === 0 && !num.includes('.') && text[i] === ',' && /^,\d+(?![\d,])/.test(text.slice(i))) {
          const dm = /^,(\d+)/.exec(text.slice(i));
          if (dm) {
            num = `${num}.${dm[1]}`;
            i += dm[0].length;
          }
        }
        out.push({ k: 'num', v: num });
        continue;
      }
    }
    NAME.lastIndex = i;
    const nm = NAME.exec(text);
    if (nm) {
      out.push({ k: 'name', v: nm[0] });
      i += nm[0].length;
      continue;
    }
    const two = text.slice(i, i + 2);
    if (SRC_OPS.includes(two)) {
      out.push({ k: 'op', v: two });
      i += 2;
      continue;
    }
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    out.push({ k: 'op', v: ch });
    i += 1;
  }
  return out;
}

function nextSignificant(toks: SrcTok[], idx: number): SrcTok | undefined {
  for (let j = idx + 1; j < toks.length; j++) if (toks[j].k !== 'ws') return toks[j];
  return undefined;
}

/** Number of arguments of the call whose name is at `idx`. */
function argumentCount(toks: SrcTok[], idx: number): number {
  let depth = 0;
  let commas = 0;
  let empty = true;
  for (let j = idx + 1; j < toks.length; j++) {
    const { k, v } = toks[j];
    if (k === 'ws') continue;
    if (k === 'op' && '([{'.includes(v)) depth += 1;
    else if (k === 'op' && ')]}'.includes(v)) {
      depth -= 1;
      if (depth === 0) break;
    } else {
      if (k === 'op' && v === ',' && depth === 1) commas += 1;
      empty = false;
      continue;
    }
    if (depth > 1) empty = false;
  }
  return empty ? 0 : commas + 1;
}

/** Java "a.equals(b)" -> "(a == b)": parenthesised, so a following "== falsch" cannot chain. */
function rewriteEquals(toks: SrcTok[]): SrcTok[] {
  const sig = (list: SrcTok[], from: number, dir: 1 | -1): number => {
    let j = from + dir;
    while (j >= 0 && j < list.length && list[j].k === 'ws') j += dir;
    return j >= 0 && j < list.length ? j : -1;
  };
  const matching = (list: SrcTok[], from: number, dir: 1 | -1): number => {
    let depth = 0;
    for (let j = from; j >= 0 && j < list.length; j += dir) {
      const t = list[j];
      if (t.k !== 'op') continue;
      if ('([{'.includes(t.v)) depth += dir;
      else if (')]}'.includes(t.v)) depth -= dir;
      if (depth === 0) return j;
    }
    return -1;
  };
  /** Start of the operand ("a", "x.name", "liste[i]", "f(1)") that ends at `end`. */
  const operandStart = (list: SrcTok[], end: number): number => {
    let j = end;
    for (;;) {
      const t = list[j];
      if (t.k === 'op' && (t.v === ')' || t.v === ']')) {
        const open = matching(list, j, -1);
        if (open === -1) return -1;
        const before = sig(list, open, -1);
        if (before !== -1 && (list[before].k === 'name' ? !WORD_OPS[list[before].v.toLowerCase()] : list[before].v === ']')) {
          j = before;
          continue;
        }
        return open;
      }
      if (t.k !== 'name' && t.k !== 'str') return -1;
      const dot = sig(list, j, -1);
      if (dot === -1 || list[dot].v !== '.') return j;
      j = sig(list, dot, -1);
      if (j === -1) return -1;
    }
  };

  let list = toks;
  for (let guard = 0; guard < 50; guard++) {
    let changed = false;
    for (let i = 0; i < list.length && !changed; i++) {
      if (list[i].v !== '.') continue;
      const name = sig(list, i, 1);
      if (name === -1 || list[name].v !== 'equals') continue;
      const open = sig(list, name, 1);
      const last = sig(list, i, -1);
      if (open === -1 || list[open].v !== '(' || last === -1) continue;
      const close = matching(list, open, 1);
      const start = operandStart(list, last);
      if (close === -1 || start === -1) continue;
      const argument = list.slice(open + 1, close);
      if (!argument.some((t) => t.k !== 'ws')) continue;
      const single = argument.filter((t) => t.k !== 'ws').length === 1;
      const op = (v: string): SrcTok => ({ k: 'op', v });
      const space: SrcTok = { k: 'ws', v: ' ' };
      list = [
        ...list.slice(0, start),
        op('('),
        ...list.slice(start, last + 1),
        space,
        op('=='),
        space,
        ...(single ? argument : [op('('), ...argument, op(')')]),
        op(')'),
        ...list.slice(close + 1),
      ];
      changed = true;
    }
    if (!changed) break;
  }
  return list;
}

export interface TranslateOptions {
  /** Treat a single "=" as comparison ("==") – for conditions. */
  conditionMode?: boolean;
  /** Allow an unparenthesised tuple ("a, b") as result (assignment values, return, for-each). */
  allowTuple?: boolean;
}

function translateWithCtx(expr: string, opts: TranslateOptions, ctx: Ctx | null): string {
  const cond = opts.conditionMode ?? false;
  const pre = mapOutsideStrings(expr.trim(), (chunk) => prePass(chunk, ctx));
  const toks = rewriteEquals(lexSource(pre));
  const out: string[] = [];
  const brackets: boolean[] = []; // open brackets; true = subscript "name[…]"

  toks.forEach((tok, idx) => {
    switch (tok.k) {
      case 'ws':
        out.push(' ');
        return;
      case 'str':
        out.push(tok.v);
        return;
      case 'num': {
        out.push(/^0\d+$/.test(tok.v) ? String(Number.parseInt(tok.v, 10)) : tok.v);
        return;
      }
      case 'name': {
        if (tok.v === LEN_MARK) {
          out.push('len');
          return;
        }
        const lower = tok.v.toLowerCase();
        const wordOp = WORD_OPS[lower];
        // in / is / if / else only count as operators when written in lower case
        const lowerOnly = ['in', 'is', 'if', 'else'].includes(lower);
        if (wordOp && !(lowerOnly && tok.v !== lower)) {
          const spaced = !['True', 'False', 'None'].includes(wordOp);
          out.push(spaced ? ` ${wordOp} ` : wordOp);
          return;
        }
        const next = nextSignificant(toks, idx);
        const isCall = next?.k === 'op' && next.v === '(';
        const prevSig = (() => {
          for (let j = idx - 1; j >= 0; j--) if (toks[j].k !== 'ws') return toks[j];
          return undefined;
        })();
        const afterDot = prevSig?.k === 'op' && prevSig.v === '.';
        if (isCall && !afterDot) {
          const known = ctx?.funcs.get(lower);
          if (known) {
            out.push(known);
            return;
          }
          const mapped = FUNC_MAP[lower];
          if (mapped) {
            if (mapped.imp && ctx) ctx.imports.add(mapped.imp);
            out.push(mapped.py);
            return;
          }
        }
        // list.add(x) / list.push(x) on a variable known to be a list
        if (afterDot && isCall && ctx && (lower === 'add' || lower === 'push')) {
          const [owner] = toks.slice(0, idx).filter((t) => t.k !== 'ws').slice(-2);
          if (owner?.k === 'name' && (ctx.types.get(owner.v) === 'array' || ctx.growable.has(owner.v)) && argumentCount(toks, idx) === 1) {
            out.push('append');
            return;
          }
        }
        if (afterDot || (next?.k === 'op' && next.v === '.' && ['math', 'random'].includes(tok.v))) {
          out.push(tok.v);
          return;
        }
        if (PYTHON_KEYWORDS.has(tok.v) && !NEVER_RENAME.has(tok.v)) {
          out.push(`${tok.v}_`);
          return;
        }
        if (RESERVED_NAMES.has(tok.v) && !isCall) {
          out.push(`${tok.v}_`);
          return;
        }
        out.push(tok.v);
        return;
      }
      case 'op': {
        const v = tok.v;
        if (v === '(' || v === '{') brackets.push(false);
        else if (v === '[') {
          let j = idx - 1;
          while (j >= 0 && toks[j].k === 'ws') j -= 1;
          const before = toks[j];
          brackets.push(
            Boolean(before) &&
              ((before.k === 'name' && !WORD_OPS[before.v.toLowerCase()]) || before.v === ']' || before.v === ')'),
          );
        } else if (v === ')' || v === ']' || v === '}') brackets.pop();
        else if (v === ',' && brackets[brackets.length - 1] && nextSignificant(toks, idx)?.v !== ']') {
          out.push('][');
          return;
        }
        if (v === '=' || v === ':=' || v === '←') out.push(cond ? '==' : '=');
        else if (v === '<-') out.push('< -');
        else if (v === '<>' || v === '≠') out.push('!=');
        else if (v === '≤' || v === '=<') out.push('<=');
        else if (v === '≥' || v === '=>') out.push('>=');
        else if (v === '&&' || v === '&') out.push(' and ');
        else if (v === '||' || v === '|') out.push(' or ');
        else if (v === '!') out.push(' not ');
        else if (v === '^') out.push('**');
        else if (v === '×' || v === '·' || v === '∙' || v === '⋅') out.push('*');
        else if (v === '÷') out.push('/');
        else if (v === '−' || v === '–' || v === '—') out.push('-');
        else if (v === '²') out.push(' ** 2');
        else if (v === '³') out.push(' ** 3');
        else out.push(v);
        return;
      }
    }
  });

  return out.join('').replace(/\s{2,}/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s*\]\[\s*/g, '][').trim();
}

/**
 * Translates school pseudo-code expressions into Python syntax while preserving
 * string literals (apart from normalising German quotes).
 */
export function translateExpression(expr: string, opts: TranslateOptions = {}): string {
  return translateWithCtx(expr, opts, null);
}

/** Translate + validate. Returns null if the result is not a valid Python expression. */
function pyExpr(expr: string, ctx: Ctx, opts: TranslateOptions = {}): string | null {
  const text = oneLine(expr);
  if (!text) return null;
  const py = translateWithCtx(text, opts, ctx);
  const valid = opts.allowTuple ? isValidPythonExpression(py) : isValidSingleExpression(py);
  return valid ? py : null;
}

/** Splits a (python) expression at top-level binary "+" operators. */
function splitPythonPlus(py: string): string[] | null {
  const toks = lexPython(py);
  if (!toks) return null;
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let prev: (typeof toks)[number] | undefined;
  for (const t of toks) {
    if (t.k === 'op') {
      if ('([{'.includes(t.v)) depth += 1;
      else if (')]}'.includes(t.v)) depth -= 1;
      else if (
        depth === 0 &&
        t.v === '+' &&
        prev &&
        (prev.k === 'name' || prev.k === 'num' || prev.k === 'str' || prev.v === ')' || prev.v === ']')
      ) {
        parts.push(py.slice(start, t.start).trim());
        start = t.end;
      }
    }
    prev = t;
  }
  parts.push(py.slice(start).trim());
  return parts;
}

function isStringLiteralOnly(part: string): boolean {
  const toks = lexPython(part);
  return !!toks && toks.length > 0 && toks.every((t) => t.k === 'str');
}

/**
 * Java/school semantics for "+" with strings: `"a" + n` means text concatenation.
 * Python needs str() around non-text operands; operands in front of the first
 * string literal are added numerically first.
 */
function fixConcatenation(py: string, ctx: Ctx): string {
  const parts = splitPythonPlus(py);
  if (!parts || parts.length < 2) return py;
  const firstLiteral = parts.findIndex(isStringLiteralOnly);
  if (firstLiteral === -1) return py;

  const wrap = (p: string): string => {
    if (isStringLiteralOnly(p)) return p;
    if (/^str\(.*\)$/.test(p) && isValidPythonExpression(p)) return p;
    if (IDENT_RE.test(p) && ctx.types.get(p) === 'str') return p;
    return `str(${p})`;
  };

  const result: string[] = [];
  if (firstLiteral > 0) {
    const prefix = parts.slice(0, firstLiteral).join(' + ');
    result.push(wrap(prefix));
  }
  for (let k = firstLiteral; k < parts.length; k++) result.push(wrap(parts[k]));
  const joined = result.join(' + ');
  return isValidPythonExpression(joined) ? joined : py;
}

function valueExpr(expr: string, ctx: Ctx): string | null {
  const py = pyExpr(expr, ctx, { allowTuple: true });
  return py === null ? null : fixConcatenation(py, ctx);
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

const TYPE_WORDS =
  'ganzzahl|integer|int|long|short|byte|zahl|dezimalzahl|decimal|kommazahl|gleitkommazahl|fließkommazahl|fliesskommazahl|double|float|real|zeichenkette|string|text|str|zeichen|character|char|wahrheitswert|boolean|bool|array|liste|list|feld';

function scalarOf(lower: string): BaseType {
  if (/(?:ganzzahl|integer|\bint\b|\blong\b|\bshort\b|\bbyte\b|ganze\s*zahl|\bzahl\b)/u.test(lower)) return 'int';
  if (/(?:dezimal|\bdecimal\b|kommazahl|gleitkomma|fließkomma|fliesskomma|\bdouble\b|\bfloat\b|\breal\b)/u.test(lower)) return 'float';
  if (/(?:zeichenkette|\bstring\b|\btext\b|\bstr\b|\bzeichen\b|\bcharacter\b|\bchar\b|\bwort\b)/u.test(lower)) return 'str';
  if (/(?:wahrheitswert|boolean|\bbool\b|logisch)/u.test(lower)) return 'bool';
  return 'unknown';
}

function parseTypeText(typeText: string): ParsedType {
  const label = typeText.trim();
  const lower = label.toLowerCase();
  const isArray = /(?:array|liste|list|feld|\[)/u.test(lower);
  let size: string | undefined;
  const bracket = label.match(/\[\s*([^\]]+?)\s*\]/);
  const wordSize = label.match(/(?:länge|laenge|größe|groesse|grösse|size|length)\s+(\S+)/i);
  const withElems = label.match(/mit\s+(\S+)\s+(?:elementen|feldern|plätzen|elements)/i);
  const paren = label.match(/\(\s*([^)\s]+)\s*\)/);
  if (isArray) size = bracket?.[1] ?? wordSize?.[1] ?? withElems?.[1] ?? paren?.[1];
  const scalar = scalarOf(lower.replace(/array|liste|list|feld/gu, ' '));
  const sizes = [...label.matchAll(/\[([^[\]]*)\]/g)].flatMap((m) => m[1].split(',')).map((d) => d.trim());
  return {
    base: isArray ? 'array' : scalar,
    elem: scalar,
    size,
    sizes: sizes.length > 1 && sizes.every(Boolean) ? sizes : undefined,
    label,
  };
}

function defaultValue(t: ParsedType, ctx: Ctx): string {
  const scalarDefault = (b: BaseType): string =>
    b === 'int' ? '0' : b === 'float' ? '0.0' : b === 'str' ? '""' : b === 'bool' ? 'False' : 'None';
  if (t.base === 'array') {
    if (t.sizes) {
      const sizes = t.sizes.map((d) => pyExpr(d, ctx));
      if (sizes.every((d): d is string => d !== null)) {
        // one independent list per row ("[[0] * 3] * 3" would repeat the same row)
        const inner = sizes[sizes.length - 1];
        let nested = `[${scalarDefault(t.elem)}] * ${/^[\p{L}\p{Nd}_]+$/u.test(inner) ? inner : `(${inner})`}`;
        for (let k = sizes.length - 2; k >= 0; k--) nested = `[${nested} for _ in range(${sizes[k]})]`;
        return nested; // every part was validated above (the validator knows no comprehensions)
      }
    }
    if (t.size) {
      const size = pyExpr(t.size, ctx);
      const atomic = size && /^(?:\d+|[\p{L}_][\p{L}\p{Nd}_]*)$/u.test(size) ? size : size ? `(${size})` : null;
      const product = atomic ? `[${scalarDefault(t.elem)}] * ${atomic}` : null;
      if (product && isValidSingleExpression(product)) return product;
    }
    return '[]';
  }
  return scalarDefault(t.base);
}

interface TypedTarget {
  /** Python target text(s), comma separated. */
  target: string;
  names: string[];
  type?: ParsedType;
}

const JAVA_TYPE_RE = new RegExp(
  `^(${TYPE_WORDS})((?:\\s*\\[\\s*[^\\]]*\\s*\\])*)\\s+(${IDENT}(?:\\s*,\\s*${IDENT})*)$`,
  'iu',
);

/** Splits "x als Ganzzahl", "x: Ganzzahl", "int x" and plain targets. */
function parseTypedTarget(lhs: string, ctx: Ctx): TypedTarget | null {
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

  const translated = translateWithCtx(namesPart, {}, ctx);
  if (!isValidPythonTarget(translated)) return null;
  const names = splitTopLevel(translated, ',')
    .map((n) => n.trim())
    .filter(Boolean);
  return { target: translated, names, type };
}

function rememberType(ctx: Ctx, name: string, type: ParsedType | undefined): void {
  if (!type || !IDENT_RE.test(name)) return;
  if (type.base !== 'unknown') ctx.types.set(name, type.base);
  const wholeNumbers = (type.base === 'int' || (type.base === 'array' && type.elem === 'int')) &&
    /ganzzahl|ganze\s*zahl|integer|\bint\b|\blong\b|\bshort\b|\bbyte\b/iu.test(type.label);
  if (wholeNumbers) ctx.declaredInt.add(name);
  else if (type.base !== 'unknown') ctx.declaredInt.delete(name);
  if (type.base === 'array') {
    if (type.elem !== 'unknown') ctx.elemTypes.set(name, type.elem);
    if (!type.size) ctx.growable.add(name);
  }
}

// ---------------------------------------------------------------------------
// Type inference for untyped input (e.g. "Einlesen: punkte" followed by "punkte >= 50")
// ---------------------------------------------------------------------------

const NAME_MARK = '\u0002';

/**
 * Text snippets around every whole-word occurrence of `name`, with the occurrence itself replaced by
 * NAME_MARK. That lets the type-inference patterns be fixed, pre-compiled regexes (building a new
 * unicode regex per variable name would cost ~0.25 ms each).
 */
function contextWindows(haystack: string, name: string): string {
  const lowerHay = haystack.toLowerCase();
  const needle = name.toLowerCase();
  const windows: string[] = [];
  let from = 0;
  while (windows.length < 300) {
    const at = lowerHay.indexOf(needle, from);
    if (at === -1) break;
    from = at + needle.length;
    const before = at > 0 ? lowerHay[at - 1] : '';
    const after = from < lowerHay.length ? lowerHay[from] : '';
    if ((before && ID_CONT_RE.test(before)) || (after && ID_CONT_RE.test(after))) continue;
    const left = haystack.slice(Math.max(0, at - 48), at).split('\u0001').pop() ?? '';
    const right = haystack.slice(from, from + 48).split('\u0001')[0] ?? '';
    windows.push(`${left}${NAME_MARK}${right}`);
  }
  return windows.join('\u0001');
}

function inferType(name: string, ctx: Ctx): BaseType {
  const known = ctx.types.get(name);
  if (known) return known;
  const cached = ctx.inferred.get(name);
  if (cached) return cached;
  const result = inferTypeUncached(name, ctx);
  ctx.inferred.set(name, result);
  return result;
}

const OP_RE = '(?:<=|>=|==|!=|<>|=<|=>|[<>≤≥≠=+\\-*/%^×÷]|div|mod)';
const ARITH_RE = '(?:[+\\-*/%^×÷]|div|mod)';
const N_RE = NAME_MARK;
const INFER = {
  strAfter: new RegExp(`${N_RE}\\s*${OP_RE}\\s*["„“'‚]`, 'iu'),
  strBefore: new RegExp(`["“”'‘’]\\s*${OP_RE}\\s*${N_RE}`, 'iu'),
  strConcat: new RegExp(`${N_RE}\\s*\\+\\s*["„“']`, 'iu'),
  boolCmp: new RegExp(`${N_RE}\\s*(?:==|!=|=|<>|≠)\\s*(?:wahr|falsch|true|false)${RB}`, 'iu'),
  boolNot: new RegExp(`${LB}(?:nicht|not)\\s+${N_RE}`, 'iu'),
  arrayIndex: new RegExp(`${N_RE}\\s*\\[`, 'iu'),
  arrayLen: new RegExp(`(?:länge|laenge|length|len|size)\\s*\\(\\s*${N_RE}`, 'iu'),
  arrayElems: new RegExp(`elemente\\s+(?:des\\s+arrays\\s+)?${N_RE}`, 'iu'),
  floatAfter: new RegExp(`${N_RE}\\s*${OP_RE}\\s*\\(?\\s*-?\\d+[.,]\\d`, 'iu'),
  floatBefore: new RegExp(`-?\\d+[.,]\\d\\d*\\s*\\)?\\s*${OP_RE}\\s*${N_RE}`, 'iu'),
  numAfter: new RegExp(`${N_RE}\\s*${OP_RE}\\s*\\(?\\s*-?\\d`, 'iu'),
  numBefore: new RegExp(`\\d\\s*\\)?\\s*${OP_RE}\\s*${N_RE}`, 'iu'),
  divMod: new RegExp(`${N_RE}\\s*(?:div|mod)${RB}`, 'iu'),
  divModBefore: new RegExp(`${LB}(?:div|mod)\\s+${N_RE}`, 'iu'),
  bound: new RegExp(`(?:bis|to|von|from|step|schrittweite)\\s+${N_RE}`, 'iu'),
  indexUse: new RegExp(`\\[\\s*${N_RE}\\s*\\]`, 'iu'),
  elemCmpAfter: new RegExp(`${N_RE}\\s*${OP_RE}\\s*${IDENT}\\s*\\[`, 'iu'),
  elemCmpBefore: new RegExp(`${IDENT}\\s*\\[[^\\]]*\\]\\s*${OP_RE}\\s*${N_RE}`, 'iu'),
  arithAfter: new RegExp(`${N_RE}\\s*${ARITH_RE}\\s*[\\p{L}_(]`, 'iu'),
  arithBefore: new RegExp(`[\\p{L}_\\d)]\\s*${ARITH_RE}\\s*${N_RE}`, 'iu'),
  nonPlusAfter: new RegExp(`${N_RE}\\s*(?:[-*/%^×÷]|div|mod)`, 'iu'),
  nonPlusBefore: new RegExp(`(?:[-*/%^×÷]|div|mod)\\s*${N_RE}`, 'iu'),
  arrFloat: new RegExp(`${N_RE}\\s*\\[[^\\]]*\\]\\s*[<>=!+\\-*/]+\\s*-?\\d+[.,]\\d`, 'iu'),
  arrStr: new RegExp(`${N_RE}\\s*\\[[^\\]]*\\]\\s*(?:==|!=|=)\\s*["„“']`, 'iu'),
};

function inferTypeUncached(name: string, ctx: Ctx): BaseType {
  // "\u0001" is not whitespace, so patterns can never match across two node texts
  if (ctx.joinedTexts === undefined) ctx.joinedTexts = ctx.texts.join('\u0001');
  const w = contextWindows(ctx.joinedTexts, name);
  const has = (re: RegExp) => re.test(w);

  if (has(INFER.strAfter) || has(INFER.strBefore) || has(INFER.strConcat)) return 'str';
  if (has(INFER.boolCmp) || has(INFER.boolNot)) return 'bool';
  if (has(INFER.arrayIndex) || has(INFER.arrayLen) || has(INFER.arrayElems)) return 'array';
  if (has(INFER.floatAfter) || has(INFER.floatBefore)) return 'float';
  if (
    has(INFER.numAfter) ||
    has(INFER.numBefore) ||
    has(INFER.divMod) ||
    has(INFER.divModBefore) ||
    has(INFER.bound) ||
    has(INFER.indexUse)
  ) {
    return 'int';
  }
  // compared with an element of an array whose elements we can guess ("liste[i] == ziel")
  if (has(INFER.elemCmpAfter) || has(INFER.elemCmpBefore)) return 'int';
  // operand of -, *, /, %, div, mod next to another variable: numeric, unknown flavour
  if (has(INFER.arithAfter) || has(INFER.arithBefore)) {
    return has(INFER.nonPlusAfter) || has(INFER.nonPlusBefore) ? 'float' : 'unknown';
  }
  return 'unknown';
}

function inputCall(target: string, base: BaseType, text?: string): string {
  const prompt = text ?? JSON.stringify(`${target}: `);
  const raw = `input(${prompt})`;
  if (base === 'int') return `int(${raw})`;
  if (base === 'float') return `float(${raw})`;
  if (base === 'bool') return `${raw}.strip().lower() in ("wahr", "true", "ja", "1")`;
  return raw;
}

// ---------------------------------------------------------------------------
// Statements
// ---------------------------------------------------------------------------

const KW_ALT =
  'deklaration|declaration|declare|initialisierung|initialization|initialisation|initialise|initialize|zuweisung|assignment|assign|einlesen|eingabe|lesen|read|input|aufruf|call|ausgabe|output|print|zeilenweise\\s+ausgabe|rückgabe|rueckgabe|return|berechnung';
const KW_PREFIX_RE = new RegExp(
  `^((?:${KW_ALT})(?:\\s*(?:und|and|&|,|/|\\+)\\s*(?:${KW_ALT}))*)\\s*:\\s*(.*)$`,
  'iu',
);

type StmtResult = string[] | null;

function isOutputKw(kws: string): boolean {
  return /ausgabe|output|print/i.test(kws);
}
function isReadKw(kws: string): boolean {
  return /einlesen|eingabe|lesen|read|input/i.test(kws);
}
function isReturnKw(kws: string): boolean {
  return /rückgabe|rueckgabe|return/i.test(kws);
}

/** Translate the output argument list into a print(...) call. */
function buildPrint(bodyRaw: string, ctx: Ctx): string | null {
  let body = bodyRaw.trim();
  // newline markers: trailing ones are print's default, inner ones become "\n"
  body = body.replace(/\s*(?:\+|,)\s*(?:zeilenumbruch|newline|neue\s+zeile)\s*$/i, '');
  if (/^(?:zeilenumbruch|newline|neue\s+zeile)?$/i.test(body)) return 'print()';
  body = mapOutsideStrings(body, (chunk) =>
    chunk.replace(new RegExp(`${LB}(?:zeilenumbruch|newline)${RB}`, 'giu'), '"\\n"'),
  );
  // "Ausgabe(x, y)" style
  const unwrapped = stripOuterParens(body);
  if (unwrapped !== body && unwrapped) body = unwrapped;

  const args = splitTopLevel(body, ',').map((a) => a.trim());
  if (args.some((a) => !a)) return null;
  const translated: string[] = [];
  for (const a of args) {
    // keyword args like end="" / sep="" pass through
    const kw = a.match(/^(end|sep)\s*=\s*(.+)$/i);
    if (kw) {
      const v = pyExpr(kw[2], ctx);
      if (!v) return null;
      translated.push(`${kw[1].toLowerCase()}=${v}`);
      continue;
    }
    const v = valueExpr(a, ctx);
    if (!v) return null;
    translated.push(v);
  }
  const call = `print(${translated.join(', ')})`;
  return isValidPythonExpression(call) ? call : null;
}

function emitInput(targetText: string, ctx: Ctx): StmtResult {
  const results: string[] = [];
  let prompt: string | undefined;
  for (const piece of splitTopLevel(targetText, ',')) {
    // 'Einlesen: "Gib eine Zahl ein", x' – the text becomes the prompt of the next variable
    const text = piece.trim();
    if (prompt === undefined && stringEnd(text, 0) === text.length && text.length > 1) {
      prompt = toPythonString(text);
      continue;
    }
    const typed = parseTypedTarget(piece, ctx);
    if (!typed || typed.names.length !== 1) return null;
    const name = typed.names[0];
    ctx.readTargets.add(name);
    if (typed.type) rememberType(ctx, name, typed.type);
    const base = typed.type?.base ?? (IDENT_RE.test(name) ? inferType(name, ctx) : 'unknown');
    if (IDENT_RE.test(name) && !ctx.types.has(name) && base !== 'unknown' && base !== 'array') {
      ctx.types.set(name, base);
    }
    results.push(...assignLines(name, inputCall(name, base === 'array' ? 'unknown' : base, prompt), ctx));
    prompt = undefined;
  }
  return prompt === undefined && results.length > 0 ? results : null;
}

/** Java semantics: dividing into a variable declared as "Ganzzahl" drops the fraction. */
function truncatesDivision(target: string, value: string, op: string, ctx: Ctx): boolean {
  const m = target.match(new RegExp(`^(${IDENT})\\s*(\\[.*\\])?$`, 'u'));
  if (!m || !ctx.declaredInt.has(m[1])) return false;
  // a whole array is only affected element by element
  if (!m[2] && ctx.types.get(m[1]) === 'array') return false;
  if (op === '/=') return true;
  return op === '=' && !/^int\(/.test(value) && Boolean(lexPython(value)?.some((t) => t.k === 'op' && t.v === '/'));
}

/** `target = value`; appends instead for growable arrays when index == len. */
function assignLines(target: string, value: string, ctx: Ctx, op = '='): string[] {
  const m = op === '=' ? target.match(new RegExp(`^(${IDENT})\\s*\\[(.+)\\]$`, 'u')) : null;
  if (m && ctx.growable.has(m[1]) && isValidSingleExpression(m[2]) && isValidSingleExpression(value)) {
    const [, arr, idx] = m;
    return [`if ${idx} < len(${arr}):`, `    ${target} = ${value}`, 'else:', `    ${arr}.append(${value})`];
  }
  return [`${target} ${op} ${value}`];
}

const COMPOUND_OPS = ['//=', '**=', '+=', '-=', '*=', '/=', '%='];

/** Finds the top-level assignment operator. */
export function findAssignment(text: string): { lhs: string; op: string; rhs: string } | null {
  let depth = 0;
  let i = 0;
  while (i < text.length) {
    const end = stringEnd(text, i);
    if (end !== -1) {
      i = end;
      continue;
    }
    const ch = text[i];
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      const compound = COMPOUND_OPS.find((op) => text.startsWith(op, i));
      if (compound) return { lhs: text.slice(0, i), op: compound, rhs: text.slice(i + compound.length) };
      if (ch === '←') return { lhs: text.slice(0, i), op: '=', rhs: text.slice(i + 1) };
      if (text.startsWith('<-', i) || text.startsWith(':=', i)) {
        return { lhs: text.slice(0, i), op: '=', rhs: text.slice(i + 2) };
      }
      if (
        ch === '=' &&
        text[i + 1] !== '=' &&
        !'!<>=:'.includes(text[i - 1] ?? ' ')
      ) {
        return { lhs: text.slice(0, i), op: '=', rhs: text.slice(i + 1) };
      }
      // skip == != <= >= together
      if ('=!<>'.includes(ch) && text[i + 1] === '=') {
        i += 2;
        continue;
      }
    }
    i += 1;
  }
  return null;
}

const INPUT_RHS_RE = /^(?:einlesen|eingabe|input|read|lies|lese|benutzereingabe)\s*\(\s*\)$|^einlesen$/i;

function translateAssignment(body: string, ctx: Ctx, declMode: boolean): StmtResult {
  // Several declarations on one line: "a = 1, b = 2"
  const pieces = splitTopLevel(body, ',');
  if (pieces.length > 1 && pieces.every((p) => findAssignment(p) !== null)) {
    const all: string[] = [];
    for (const p of pieces) {
      const r = translateAssignment(p, ctx, declMode);
      if (!r) return null;
      all.push(...r);
    }
    return all;
  }

  const assigned = findAssignment(body);
  if (assigned) {
    // chained assignment: a = b = 0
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
        const targets: string[] = [];
        for (const t of chain) {
          const typedT = parseTypedTarget(t, ctx);
          if (!typedT || !isValidSingleTarget(typedT.target)) return null;
          targets.push(typedT.target);
        }
        const chainValue = valueExpr(rest, ctx);
        return chainValue ? [`${targets.join(' = ')} = ${chainValue}`] : null;
      }
    }
    const typed = parseTypedTarget(assigned.lhs, ctx);
    if (!typed) return null;
    if (assigned.op !== '=' && !isValidSingleTarget(typed.target)) return null;
    const rhsRaw = assigned.rhs.trim();
    if (!rhsRaw) return null;

    // Java: "int[] a = new int[5]"
    const javaNew = rhsRaw.match(new RegExp(`^new\\s+((?:${TYPE_WORDS})(?:\\s*\\[[^\\]]*\\])+)$`, 'iu'));
    if (javaNew && assigned.op === '=' && typed.names.length === 1) {
      const created = parseTypeText(javaNew[1]);
      rememberType(ctx, typed.names[0], created);
      return assignLines(typed.target, defaultValue(created, ctx), ctx);
    }

    // x = Einlesen / x = eingabe()
    // (a structogram of the same name wins: "x = lies()" then calls it)
    const ownFunction = ctx.funcs.has(rhsRaw.replace(/\s*\(.*$/s, '').toLowerCase());
    if (!ownFunction && INPUT_RHS_RE.test(rhsRaw) && typed.names.length === 1 && assigned.op === '=') {
      if (typed.type) rememberType(ctx, typed.names[0], typed.type);
      const base = typed.type?.base ?? inferType(typed.names[0], ctx);
      return assignLines(typed.target, inputCall(typed.names[0], base === 'array' ? 'unknown' : base), ctx);
    }

    const value = valueExpr(rhsRaw, ctx);
    if (!value) return null;
    if (typed.type) {
      for (const n of typed.names) rememberType(ctx, n, typed.type);
    } else if (typed.names.length === 1 && IDENT_RE.test(typed.names[0]) && assigned.op === '=') {
      if (/^\[\s*\]$/.test(value)) ctx.growable.add(typed.names[0]);
      else if (/^-?\d+$/.test(value)) ctx.types.set(typed.names[0], ctx.types.get(typed.names[0]) ?? 'int');
      else if (/^-?\d+\.\d+$/.test(value)) ctx.types.set(typed.names[0], 'float');
      else if (/^(?:"|')/.test(value) && isStringLiteralOnly(value)) ctx.types.set(typed.names[0], 'str');
      else if (/^\[.*\]$/.test(value)) ctx.types.set(typed.names[0], 'array');
    }
    if (typed.type && typed.type.base === 'array' && /^\[\s*\]$/.test(value) && typed.names.length === 1) {
      ctx.growable.add(typed.names[0]);
    }
    if (typed.names.length === 1 && truncatesDivision(typed.target, value, assigned.op, ctx)) {
      const divided = assigned.op === '/=' ? `${typed.target} / ${operandOf(value)}` : value;
      const whole = `int(${divided})`;
      if (isValidSingleExpression(whole)) return assignLines(typed.target, whole, ctx);
    }
    return assignLines(typed.target, value, ctx, assigned.op);
  }

  // Declaration without a value: "alter als Ganzzahl", "a, b als Dezimalzahl"
  const typed = parseTypedTarget(body, ctx);
  if (typed && (typed.type || declMode)) {
    const lines: string[] = [];
    for (const n of typed.names) {
      if (!IDENT_RE.test(n)) return null;
      rememberType(ctx, n, typed.type);
      if (typed.type) {
        const def = defaultValue(typed.type, ctx);
        const note = typed.type.label.replace(/\s+/g, ' ');
        lines.push(`${n} = ${def}  # ${note}`);
      } else {
        lines.push(`${n} = None`);
      }
    }
    return lines;
  }
  return null;
}

function translateCall(text: string, ctx: Ctx, allowBare: boolean): StmtResult {
  let raw = text.trim();
  if (!raw) return null;
  // "rufe berechne(x) auf"
  raw = raw.replace(/^rufe\s+(.+?)\s+auf$/i, '$1');
  const hasParens = /\)\s*$/.test(raw);
  const candidate = hasParens ? raw : allowBare ? `${raw.replace(/\s+/g, ' ')}()` : raw;
  let py: string | null = null;
  if (!hasParens && allowBare) {
    // free text like "Daten einlesen" -> Daten_einlesen()
    const known = ctx.funcs.get(raw.replace(/\s+/g, ' ').toLowerCase());
    const name = known ?? sanitizePythonIdentifier(raw, '');
    py = name ? `${name}()` : null;
  } else {
    py = pyExpr(candidate, ctx);
  }
  return py && isValidCallStatement(py) ? [py] : null;
}

function translateStatement(rawStmt: string, ctx: Ctx, inSubroutine = false): StmtResult {
  const line = normalizeAnweisung(rawStmt.trim().replace(/;+\s*$/, '').trim());
  if (!line) return [];

  // placeholders for "nothing happens here"
  if (/^(?:[-–—/.∅]+|leer|nichts(?:\s+tun)?|pass|keine\s+aktion|-\s*)$/iu.test(line)) return [];
  if (line.startsWith('//')) return [`# ${line.slice(2).trim()}`];
  if (line.startsWith('#')) return [line];

  // control flow keywords
  if (/^(?:break|abbruch|abbrechen|schleife\s+verlassen|verlasse\s+(?:die\s+)?schleife)$/i.test(line)) {
    if (ctx.loopDepth > 0) return ['break'];
    warn(ctx, 'flow', line);
    return [TODO(ctx, line)];
  }
  if (/^(?:continue|weiter|nächster\s+durchlauf|naechster\s+durchlauf)$/i.test(line)) {
    if (ctx.loopDepth > 0) return ['continue'];
    warn(ctx, 'flow', line);
    return [TODO(ctx, line)];
  }
  if (/^(?:ende|end|stopp?|programmende|ende\s+des\s+programms)$/i.test(line)) return [];

  // a structogram of that name wins over keywords such as "ausgabe(...)" or "drucke(...)"
  const leadingCall = line.match(/^([\p{L}_][\p{L}\p{Nd}_]*)\s*\(.*\)$/u);
  if (leadingCall && ctx.funcs.has(leadingCall[1].toLowerCase())) {
    const own = translateCall(line, ctx, inSubroutine);
    if (own) return own;
  }

  // Java: System.out.println(...) / System.out.print(...)
  const javaOut = line.match(/^system\s*\.\s*out\s*\.\s*print(ln)?\s*\((.*)\)$/i);
  if (javaOut) {
    const printed = javaOut[2].trim() ? buildPrint(javaOut[2], ctx) : 'print()';
    if (!printed || javaOut[1]) return printed ? [printed] : null;
    const open = printed.slice(0, -1);
    return [`${open}${open.endsWith('(') ? '' : ', '}end="")`];
  }

  // "Setze x auf 5", "Weise x den Wert 5 zu"
  const setTo =
    line.match(/^setze\s+(.+?)\s+(?:auf(?:\s+den\s+wert)?|gleich)\s+(.+)$/iu) ??
    line.match(/^weise\s+(.+?)\s+den\s+wert\s+(.+?)\s+zu$/iu);
  if (setTo) return translateAssignment(`${setTo[1]} = ${setTo[2]}`, ctx, false);

  // "Füge 4 zu liste hinzu", "Füge x an die Liste namen an"
  const addTo = line.match(
    new RegExp(
      `^(?:füge|fuege)\\s+(.+?)\\s+(?:zu|zur|an|in)\\s+(?:(?:der|die|das|dem|den)\\s+)?(?:(?:liste|array|feld)\\s+)?(${IDENT})\\s+(?:hinzu|an|ein)$`,
      'iu',
    ),
  );
  if (addTo) {
    const item = valueExpr(addTo[1], ctx);
    const target = translateWithCtx(addTo[2], {}, ctx);
    if (!item || !isValidSingleTarget(target)) return null;
    const type = ctx.types.get(target);
    if (type === 'int' || type === 'float') return [`${target} += ${item}`];
    const isList = type === 'array' || ctx.growable.has(target) || inferType(target, ctx) === 'array';
    const appended = `${target}.append(${item})`;
    return isList && isValidCallStatement(appended) ? [appended] : null;
  }

  // "Keyword: body"
  const kw = line.match(KW_PREFIX_RE);
  if (kw) {
    const [, kws, body] = kw;
    if (isReturnKw(kws)) return buildReturn(body, ctx);
    if (isOutputKw(kws)) {
      const p = buildPrint(body, ctx);
      return p ? [p] : null;
    }
    if (isReadKw(kws)) {
      if (/aufruf|call/i.test(kws) || !body.trim()) return null;
      return emitInput(body, ctx);
    }
    if (/aufruf|call/i.test(kws)) {
      // "Deklaration und Initialisierung und Aufruf: x = f(y)" or plain "Aufruf: f(y)"
      if (findAssignment(body)) return translateAssignment(body, ctx, true);
      return translateCall(body, ctx, true);
    }
    return translateAssignment(body, ctx, /deklaration|declaration|declare|initial/i.test(kws));
  }

  // keyword forms without a colon
  const ret = line.match(/^(?:rückgabe|rueckgabe|return|zurückgeben)\b\s*(.*)$/iu);
  if (ret && !ret[1].trim().startsWith('=')) return buildReturn(ret[1], ctx);
  const giveBack = line.match(/^gib\s+(.+?)\s+zurück$/iu);
  if (giveBack) return buildReturn(giveBack[1], ctx);
  const giveOut = line.match(/^gib\s+(.+?)\s+aus$/iu);
  if (giveOut) {
    const p = buildPrint(giveOut[1], ctx);
    return p ? [p] : null;
  }
  const out = line.match(/^(?:ausgabe|output|print|schreibe|drucke)\b\s*(.*)$/iu);
  if (out && !/^[=[.]/.test(out[1].trim()) && !/^(?:\+|-|\*|\/)?=/.test(out[1].trim())) {
    const p = buildPrint(out[1], ctx);
    return p ? [p] : null;
  }
  const read = line.match(/^(?:lies|lese|einlesen|eingabe|input|read)\s+(.+?)(?:\s+ein)?$/iu);
  if (read && !/^[=[.(]/.test(read[1].trim()) && !/^\s*(?:\+|-|\*|\/)?=/.test(read[1])) {
    return emitInput(read[1], ctx);
  }

  // swap
  const swap = line.match(
    /^(?:tausche|vertausche|swap)\s*\(?\s*(.+?)\s*(?:,|\s+und\s+|\s+mit\s+|\s+and\s+|\s+with\s+)\s*(.+?)\s*\)?$/iu,
  );
  if (swap) {
    const a = translateWithCtx(swap[1], {}, ctx);
    const b = translateWithCtx(swap[2], {}, ctx);
    if (isValidSingleTarget(a) && isValidSingleTarget(b)) return [`${a}, ${b} = ${b}, ${a}`];
    return null;
  }

  // increment / decrement
  const inc = line.match(/^(.+?)\s*(\+\+|--)$/) ?? line.match(/^(\+\+|--)\s*(.+)$/);
  if (inc) {
    const [a, b] = inc[1] === '++' || inc[1] === '--' ? [inc[2], inc[1]] : [inc[1], inc[2]];
    const t = translateWithCtx(a, {}, ctx);
    if (isValidSingleTarget(t)) return [`${t} ${b === '++' ? '+=' : '-='} 1`];
    return null;
  }
  const verb = line.match(
    /^(erhöhe|erhoehe|inkrementiere|increment|increase|verringere|vermindere|verkleinere|dekrementiere|decrement|decrease)\s+(.+?)(?:\s+um\s+(.+))?$/iu,
  );
  if (verb) {
    const up = /^(?:erh|inkr|increase|increment)/i.test(verb[1]);
    const t = translateWithCtx(verb[2], {}, ctx);
    const amount = verb[3] ? pyExpr(verb[3], ctx) : '1';
    if (isValidSingleTarget(t) && amount) return [`${t} ${up ? '+=' : '-='} ${amount}`];
    return null;
  }
  const verbAfter = line.match(/^(.+?)\s+um\s+(.+?)\s+(erhöhen|erhoehen|verringern|vermindern)$/iu);
  if (verbAfter) {
    const t = translateWithCtx(verbAfter[1], {}, ctx);
    const amount = pyExpr(verbAfter[2], ctx);
    if (isValidSingleTarget(t) && amount) {
      return [`${t} ${/erh/i.test(verbAfter[3]) ? '+=' : '-='} ${amount}`];
    }
    return null;
  }

  // plain assignment: "summe = summe + 1", "x ← 0", "x := 3", "int x = 5", "x += 2"
  if (findAssignment(line)) {
    const r = translateAssignment(line, ctx, false);
    if (r) return r;
  }

  // typed declaration without keyword: "int x", "alter als Ganzzahl"
  if (/\s(?:als|as)\s/i.test(line) || JAVA_TYPE_RE.test(line)) {
    const r = translateAssignment(line, ctx, true);
    if (r) return r;
  }

  // plain call: "sortiere(daten)", "liste.append(5)"
  const call = translateCall(line, ctx, inSubroutine);
  if (call) return call;

  return null;
}

function buildReturn(bodyRaw: string, ctx: Ctx): StmtResult {
  const body = bodyRaw.trim();
  if (!body) return ['return'];
  const val = valueExpr(body, ctx);
  return val ? [`return ${val}`] : null;
}

/**
 * Splits "code // comment" / "code # comment". `#` is always a comment. `//` is a comment too,
 * except when it clearly is a floor division ("a // b", "x // 2" with a single operand after it).
 */
function splitTrailingComment(line: string): { code: string; comment: string } {
  let depth = 0;
  let i = 0;
  while (i < line.length) {
    const end = stringEnd(line, i);
    if (end !== -1) {
      i = end;
      continue;
    }
    const ch = line[i];
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    else if (ch === '#') {
      return { code: line.slice(0, i).trimEnd(), comment: line.slice(i + 1).trim() };
    } else if (ch === '/' && line[i + 1] === '/' && depth === 0) {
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

interface StatementPart {
  code: string;
  comment: string;
}

/** Splits a node text into individual statements (lines and top-level ";"), keeping trailing comments. */
function statementsOf(text: string): StatementPart[] {
  const out: StatementPart[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('//') || line.startsWith('#')) {
      out.push({ code: '', comment: line.replace(/^(?:\/\/|#)\s*/, '') });
      continue;
    }
    const { code, comment } = splitTrailingComment(line);
    const pieces = splitTopLevel(code, ';')
      .map((p) => p.trim())
      .filter(Boolean);
    if (pieces.length === 0) {
      if (comment) out.push({ code: '', comment });
      continue;
    }
    pieces.forEach((piece, idx) => {
      out.push({ code: piece, comment: idx === pieces.length - 1 ? comment : '' });
    });
  }
  return out;
}

function withComment(lines: string[], comment: string): string[] {
  if (!comment) return lines;
  const clean = comment.replace(/\s+/g, ' ');
  if (lines.length === 1 && !lines[0].includes('#')) return [`${lines[0]}  # ${clean}`];
  return [`# ${clean}`, ...lines];
}

function emitStatements(text: string, ctx: Ctx, inSubroutine: boolean): string[] {
  const lines: string[] = [];
  for (const part of statementsOf(text)) {
    if (!part.code) {
      lines.push(`# ${part.comment}`);
      continue;
    }
    const res = translateStatement(part.code, ctx, inSubroutine);
    if (res === null) {
      warn(ctx, 'statement', part.code);
      lines.push(TODO(ctx, part.comment ? `${part.code} // ${part.comment}` : part.code));
    } else {
      lines.push(...withComment(res, part.comment));
    }
  }
  return lines;
}

/** Translates a single line (used by the "operator examples" table). */
export function translateSequenceLine(rawLine: string): string[] {
  const ctx = newCtx('', 'de');
  const line = cleanText(rawLine);
  ctx.texts.push(line);
  return emitStatements(line, ctx, false); // no element, therefore no TODO markers
}

// ---------------------------------------------------------------------------
// Control structures
// ---------------------------------------------------------------------------

function indentLines(lines: string[], level: number): string[] {
  const prefix = '    '.repeat(level);
  return lines.map((l) => (l ? `${prefix}${l}` : ''));
}

function hasExecutableLine(lines: string[]): boolean {
  return lines.some((l) => {
    const t = l.trim();
    return t !== '' && !t.startsWith('#');
  });
}

function emitBlock(nodes: readonly DiagramNode[], level: number, ctx: Ctx, opts: Required<PythonExportOptions>): string[] {
  const loopEnd = ctx.traceLoopEnd;
  ctx.traceLoopEnd = undefined;
  const body: string[] = [];
  for (const n of nodes) body.push(...emitNode(n, ctx, opts));
  // values right after the last element, before the loop counts on
  if (loopEnd) body.push(traceCall(ctx, loopEnd, 'end'));
  if (!hasExecutableLine(body)) body.push('pass');
  return indentLines(body, level);
}

/** Joins lines and collapses whitespace outside of string literals (keeps regexes fast on huge input). */
function oneLine(text: string): string {
  return mapOutsideStrings(text, (chunk) => chunk.replace(/\s+/g, ' ')).trim();
}

function conditionOf(raw: string, ctx: Ctx, kind: 'if' | 'loop'): string | null {
  let t = oneLine(raw);
  t = t.replace(/^(?:wenn|falls|if)\s+/i, '').replace(/\s+(?:dann|then)$/i, '').replace(/\s*[?:]+$/, '');
  t = stripOuterParens(t);
  const py = pyExpr(t, ctx, { conditionMode: true });
  if (!py) {
    warn(ctx, 'condition', raw);
    void kind;
    return null;
  }
  return py;
}

function negate(cond: string): string {
  const simple = /^[\p{L}_][\p{L}\p{Nd}_.]*(?:\([^()]*\))?(?:\[[^\]]*\])*$/u.test(cond);
  return simple ? `not ${cond}` : `not (${cond})`;
}

const FOREVER_RE = /^(?:wiederhole\s+)?(?:endlos(?:schleife)?|immer|forever|for\s*ever|dauerschleife|ewig)$/i;

function emitWhile(node: Extract<DiagramNode, { type: 'while' }>, ctx: Ctx, opts: Required<PythonExportOptions>): string[] {
  const text = oneLine(node.text);
  let cond: string | null = 'True';
  if (!FOREVER_RE.test(text)) {
    const stripped = text
      .replace(/^(?:wiederhole\s+)?(?:solange|so\s+lange|while)\s*/i, '')
      .replace(/\s+(?:wiederhole|do|tue|mache)\s*:?$/i, '');
    cond = stripped ? conditionOf(stripped, ctx, 'loop') : 'True';
  }
  ctx.loopDepth += 1;
  const body = emitBlock(node.body, 1, ctx, opts);
  ctx.loopDepth -= 1;
  if (cond === null) {
    return [`while True:  ${TODO(ctx, text)}`, ...body];
  }
  return [`while ${cond}:`, ...body];
}

function emitDoWhile(node: Extract<DiagramNode, { type: 'doWhile' }>, ctx: Ctx, opts: Required<PythonExportOptions>): string[] {
  const text = oneLine(node.text);
  ctx.loopDepth += 1;
  const body = emitBlock(node.body, 1, ctx, opts);
  ctx.loopDepth -= 1;
  if (FOREVER_RE.test(text)) return ['while True:', ...body];

  const isUntil = /^(?:wiederhole\s+)?(?:bis(?:\s+dass)?|until)\s+/i.test(text);
  const condRaw = text
    .replace(/^(?:wiederhole\s+)?(?:solange|so\s+lange|while|bis(?:\s+dass)?|until)\s+/i, '')
    .replace(/\s+(?:wiederhole|do)\s*$/i, '');
  const cond = conditionOf(condRaw, ctx, 'loop');
  if (cond === null) {
    return ['while True:', ...body, ...indentLines([`break  ${TODO(ctx, text)}`], 1)];
  }
  const exitCond = isUntil ? cond : negate(cond);
  return ['while True:', ...body, ...indentLines([`if ${exitCond}:`, '    break'], 1)];
}

function bodyAssigns(nodes: readonly DiagramNode[], name: string): boolean {
  const n = escapeRegex(name);
  const re = new RegExp(
    `(?:^|;|\\n)\\s*(?:(?:zuweisung|assignment)\\s*:\\s*)?${n}\\s*(?:=(?!=)|←|<-|:=|\\+=|-=|\\*=|/=|\\+\\+|--)|(?:erhöhe|verringere|vermindere|inkrementiere|dekrementiere)\\s+${n}${RB}`,
    'iu',
  );
  const visit = (list: readonly DiagramNode[]): boolean =>
    list.some((node) => {
      if ((node.type === 'sequence' || node.type === 'subroutine') && re.test(node.text)) return true;
      if (node.type === 'if') return visit(node.thenBranch) || visit(node.elseBranch);
      if (node.type === 'switch') return node.cases.some((c) => visit(c.body)) || visit(node.defaultBranch);
      if (node.type === 'while' || node.type === 'doWhile' || node.type === 'for') return visit(node.body);
      return false;
    });
  return visit(nodes);
}

function bodyContainsContinue(nodes: readonly DiagramNode[]): boolean {
  const visit = (list: readonly DiagramNode[]): boolean =>
    list.some((node) => {
      if (node.type === 'sequence' && /(?:^|\n|;)\s*(?:continue|weiter)\s*(?:$|\n|;)/i.test(node.text)) return true;
      if (node.type === 'if') return visit(node.thenBranch) || visit(node.elseBranch);
      if (node.type === 'switch') return node.cases.some((c) => visit(c.body)) || visit(node.defaultBranch);
      // nested loops own their `continue`
      return false;
    });
  return visit(nodes);
}

type ForSpec =
  | { kind: 'count'; variable: string; start: string; end: string; step: string }
  | { kind: 'while'; variable: string; start: string; cond: string; step: string; stepGiven: boolean }
  | { kind: 'each'; variable: string; iterable: string }
  | { kind: 'times'; count: string };

const VAR = IDENT;

function parseFor(rawText: string, ctx: Ctx): ForSpec | null {
  let text = oneLine(rawText)
    .replace(/\s+(?:wiederhole|do|tue|mache)\s*:?$/i, '')
    .replace(/:\s*$/, '')
    .trim();

  // "Wiederhole 5 mal" / "5 mal" / "repeat 5 times"
  const times = text.match(/^(?:wiederhole\s+)?(.+?)\s*[- ]?(?:mal|times)(?:\s+wiederholen)?$/iu)
    ?? text.match(/^(?:repeat|wiederhole)\s+(.+?)\s+(?:times|mal)$/iu);
  if (times) {
    const count = pyExpr(times[1], ctx);
    if (count) return { kind: 'times', count };
  }

  // C style: for (i = 0; i < n; i++)
  const cStyle = text.match(/^for\s*\(\s*(.*?)\s*;\s*(.*?)\s*;\s*(.*?)\s*\)$/i);
  if (cStyle) {
    const init = findAssignment(cStyle[1].replace(new RegExp(`^(?:${TYPE_WORDS})\\s+`, 'iu'), ''));
    const stepM =
      cStyle[3].match(/^(.+?)\s*(\+\+|--)$/) ??
      cStyle[3].match(/^(\+\+|--)\s*(.+)$/);
    const stepAssign = findAssignment(cStyle[3]);
    if (init && init.op === '=' && IDENT_RE.test(init.lhs.trim())) {
      const variable = sanitizeVar(init.lhs, ctx);
      const start = pyExpr(init.rhs, ctx);
      const cond = pyExpr(cStyle[2], ctx, { conditionMode: true });
      let step: string | null = null;
      if (stepM) {
        const sign = stepM[2] === '--' || stepM[1] === '--' ? '-1' : '1';
        step = sign;
      } else if (stepAssign) {
        const amount = pyExpr(stepAssign.rhs.replace(new RegExp(`^${escapeRegex(init.lhs.trim())}\\s*[+-]\\s*`), (m) => (m.includes('-') ? '-' : '')), ctx);
        if (amount && (stepAssign.op === '+=' || stepAssign.op === '-=' || stepAssign.op === '=')) {
          step = stepAssign.op === '-=' ? `-${amount}` : amount;
        }
      }
      if (start && cond && step) return { kind: 'while', variable, start, cond, step, stepGiven: true };
    }
  }

  // for each: "Für jedes x in liste", "for each x in list", "für alle x aus liste", "Für jede Zahl z aus zahlen"
  const eachRe = (nounForm: boolean) =>
    new RegExp(
      nounForm
        ? `^(?:wiederhole\\s+)?(?:für|fuer|for)\\s+(?:jede[sn]?|alle|each)\\s+(?:\\S+\\s+)?(${VAR})\\s+(?:in|aus|von|of)\\s+(.+)$`
        : `^(?:wiederhole\\s+)?(?:für|fuer|for)\\s+(?:(?:jede[sn]?|alle|each)\\s+)?(${VAR})\\s+(?:in|aus|von|of)\\s+(.+)$`,
      'iu',
    );
  const each = text.match(eachRe(false)) ?? text.match(eachRe(true));
  if (each && !/\s(?:bis|to)\s/iu.test(each[2])) {
    const iterable = pyExpr(each[2], ctx, { allowTuple: true });
    if (iterable) return { kind: 'each', variable: sanitizeVar(each[1], ctx), iterable };
  }

  // Variant 1: "Wiederhole von i = 0 solange i < 5, Schrittweite 1"
  const whileForm = text.match(
    new RegExp(
      `^(?:wiederhole\\s+)?(?:von|from|für|fuer|for)\\s+(${VAR})\\s*(?:=|:=|←|<-|von|from)\\s*(.+?)\\s+(?:solange|while)\\s+(.+?)(?:\\s*[,;]?\\s*(?:mit\\s+)?(?:schrittweite|step|schritt|schrittgröße)\\s*[:=]?\\s*(.+))?$`,
      'iu',
    ),
  );
  if (whileForm) {
    const variable = sanitizeVar(whileForm[1], ctx);
    const start = pyExpr(whileForm[2], ctx);
    const cond = pyExpr(whileForm[3], ctx, { conditionMode: true });
    const step = whileForm[4] ? pyExpr(whileForm[4], ctx) : '1';
    if (start && cond && step) {
      return { kind: 'while', variable, start, cond, step, stepGiven: Boolean(whileForm[4]) };
    }
  }

  // Variant 2 and friends: "Zähle i von 0 bis 4, Schrittweite 1", "i = 0 bis n", "for i ← 0 to n step 2"
  const count = text.match(
    new RegExp(
      `^(?:wiederhole\\s+)?(?:(?:zähle|zaehle|für|fuer|for|von)\\s+)?(${VAR})\\s*(?:=|:=|←|<-|von|from)?\\s*(.+?)\\s+(?:bis(?:\\s+einschließlich)?|to|downto)\\s+(.+?)(?:\\s*[,;(]?\\s*(?:mit\\s+)?(?:schrittweite|step|schritt|schrittgröße)\\s*[:=]?\\s*(.+?)\\)?)?$`,
      'iu',
    ),
  );
  if (count) {
    const variable = sanitizeVar(count[1], ctx);
    const start = pyExpr(count[2], ctx);
    const end = pyExpr(count[3], ctx);
    let step = count[4] ? pyExpr(count[4], ctx) : null;
    if (/\sdownto\s/i.test(text) && !step) step = '-1';
    if (start && end && (step ?? '1')) return { kind: 'count', variable, start, end, step: step ?? '1' };
  }
  return null;
}

function sanitizeVar(name: string, ctx: Ctx): string {
  const translated = translateWithCtx(name, {}, ctx);
  return isValidPythonTarget(translated) ? translated : sanitizePythonIdentifier(name, 'i');
}

/** Folds numeric constants of a sum at the top level and adds `delta` (e.g. "n - 2 - i" + 1 -> "n - i - 1"). */
function foldConstants(expr: string, delta: number): string | null {
  const toks = lexPython(expr);
  if (!toks || toks.length === 0) return null;
  const terms: { sign: 1 | -1; text: string; num: number | null }[] = [];
  let depth = 0;
  let sign: 1 | -1 = 1;
  let start = 0;
  let afterOperand = false; // true when the previous token ended an operand (so +/- is binary)
  const flush = (end: number) => {
    const text = expr.slice(start, end).trim();
    if (text) terms.push({ sign, text, num: /^\d+$/.test(text) ? Number.parseInt(text, 10) : null });
  };
  for (const t of toks) {
    if (depth === 0 && t.k === 'name' && LOW_PRECEDENCE_WORDS.has(t.v)) return null;
    if (depth === 0 && t.k === 'op' && ['<', '>', '==', '!=', '<=', '>='].includes(t.v)) return null;
    if (t.k === 'op') {
      if ('([{'.includes(t.v)) {
        depth += 1;
        afterOperand = false;
        continue;
      }
      if (')]}'.includes(t.v)) {
        depth -= 1;
        afterOperand = true;
        continue;
      }
      if (depth === 0 && (t.v === '+' || t.v === '-') && afterOperand) {
        flush(t.start);
        sign = t.v === '-' ? -1 : 1;
        start = t.end;
        afterOperand = false;
        continue;
      }
      afterOperand = false; // any other operator (also unary +/-) expects an operand next
      continue;
    }
    afterOperand = true;
  }
  flush(expr.length);
  let constant = delta;
  const rest: typeof terms = [];
  for (const term of terms) {
    if (term.num !== null) constant += term.sign * term.num;
    else rest.push(term);
  }
  if (rest.length === 0) return String(constant);
  let out = '';
  rest.forEach((term, i) => {
    out += i === 0 ? (term.sign < 0 ? `-${term.text}` : term.text) : ` ${term.sign < 0 ? '-' : '+'} ${term.text}`;
  });
  if (constant !== 0) out += ` ${constant > 0 ? '+' : '-'} ${Math.abs(constant)}`;
  return isValidSingleExpression(out) ? out : null;
}

const LOW_PRECEDENCE_WORDS = new Set(['and', 'or', 'not', 'if', 'else', 'in', 'is']);

/** True if embedding `expr` next to a comparison/arithmetic operator needs parentheses ("not 1", "a and b", "a < b"). */
function needsParens(expr: string): boolean {
  const toks = lexPython(expr);
  if (!toks) return true;
  let depth = 0;
  for (const t of toks) {
    if (t.k === 'op') {
      if ('([{'.includes(t.v)) depth += 1;
      else if (')]}'.includes(t.v)) depth -= 1;
      else if (depth === 0 && ['<', '>', '==', '!=', '<=', '>='].includes(t.v)) return true;
    } else if (depth === 0 && t.k === 'name' && LOW_PRECEDENCE_WORDS.has(t.v)) {
      return true;
    }
  }
  return false;
}

const operandOf = (expr: string): string => (needsParens(expr) ? `(${expr})` : expr);

function inclusiveStop(end: string, negative: boolean): string {
  const delta = negative ? -1 : 1;
  const folded = foldConstants(end, delta);
  if (folded !== null) return folded;
  return `(${end}) ${negative ? '-' : '+'} 1`;
}

function isNegativeStep(step: string): boolean {
  return /^-/.test(step.trim());
}

function hasFloat(...parts: string[]): boolean {
  return parts.some((p) => /\d\.\d/.test(p));
}

function emitFor(node: Extract<DiagramNode, { type: 'for' }>, ctx: Ctx, opts: Required<PythonExportOptions>): string[] {
  const spec = parseFor(node.text, ctx);
  const text = oneLine(node.text);
  if (!spec) {
    warn(ctx, 'loop', node.text);
    const body = emitBlock(node.body, 1, ctx, opts);
    return [`if True:  ${TODO(ctx, text)}`, ...body];
  }

  const loopBody = (): string[] => {
    ctx.loopDepth += 1;
    const body = emitBlock(node.body, 1, ctx, opts);
    ctx.loopDepth -= 1;
    return body;
  };

  if (spec.kind === 'times') return [`for _ in range(${spec.count}):`, ...loopBody()];
  if (spec.kind === 'each') return [`for ${spec.variable} in ${spec.iterable}:`, ...loopBody()];

  const modifiesVar = bodyAssigns(node.body, spec.variable);
  const needsWhile = modifiesVar || bodyContainsContinue(node.body);

  if (spec.kind === 'count') {
    const negative = isNegativeStep(spec.step);
    if (hasFloat(spec.start, spec.end, spec.step) || modifiesVar) {
      const cmp = negative ? '>=' : '<=';
      const stepLine = negative ? `${spec.variable} -= ${spec.step.replace(/^-\s*/, '')}` : `${spec.variable} += ${spec.step}`;
      return [
        `${spec.variable} = ${spec.start}`,
        `while ${spec.variable} ${cmp} ${operandOf(spec.end)}:`,
        ...loopBody(),
        ...indentLines([stepLine], 1),
      ];
    }
    const stop = inclusiveStop(spec.end, negative);
    const range = spec.step === '1' ? `range(${spec.start}, ${stop})` : `range(${spec.start}, ${stop}, ${spec.step})`;
    // keep the semantics, but point out a loop that can never run ("von 10 bis 1" without a step)
    const neverRuns = spec.step === '1' && /^-?\d+$/.test(spec.start) && /^-?\d+$/.test(spec.end) && Number(spec.start) > Number(spec.end);
    const hint = neverRuns
      ? ctx.lang === 'de'
        ? '  # läuft nie: zum Abwärtszählen Schrittweite -1 angeben'
        : '  # never runs: add step -1 to count down'
      : '';
    return [`for ${spec.variable} in ${range}:${hint}`, ...loopBody()];
  }

  // Variant 1 ("solange")
  const cmpMatch = spec.cond.match(new RegExp(`^${escapeRegex(spec.variable)}\\s*(<=|<|>=|>)\\s*(.+)$`));
  const negativeStep = isNegativeStep(spec.step);
  if (cmpMatch && !needsWhile && !hasFloat(spec.start, spec.step, cmpMatch[2])) {
    const [, op, limit] = cmpMatch;
    const countsUp = op === '<' || op === '<=';
    if (countsUp !== negativeStep || (!countsUp && !spec.stepGiven && spec.step === '1')) {
      const stop = op === '<' || op === '>' ? limit : inclusiveStop(limit, op === '>=');
      // "Wiederhole von i = 6 solange i > 0" without a step can only mean counting down
      const step = spec.step === '1' && !countsUp && !spec.stepGiven ? '-1' : spec.step;
      const range = step === '1' ? `range(${spec.start}, ${stop})` : `range(${spec.start}, ${stop}, ${step})`;
      return [`for ${spec.variable} in ${range}:`, ...loopBody()];
    }
  }
  const stepLine = negativeStep ? `${spec.variable} -= ${spec.step.replace(/^-\s*/, '')}` : `${spec.variable} += ${spec.step}`;
  return [`${spec.variable} = ${spec.start}`, `while ${spec.cond}:`, ...loopBody(), ...indentLines([stepLine], 1)];
}

interface CaseLabel {
  /** Python literal usable in `in (...)` / `case ...`, or null for conditional labels. */
  literal: string | null;
  /** Full Python condition given the subject. */
  test: (subject: string) => string;
}

function normalizeNumber(n: string): string {
  const t = n.replace(',', '.');
  if (/^-?\d+$/.test(t)) return String(Number.parseInt(t, 10));
  if (/^-?\d+\.\d+$/.test(t)) return t.replace(/^(-?)0+(?=\d)/, '$1');
  return t;
}

function parseCaseLabel(raw: string, ctx: Ctx): CaseLabel | null {
  const t = raw.trim();
  if (!t) return null;
  const make = (literal: string | null, test: (s: string) => string): CaseLabel | null =>
    isValidSingleExpression(test('x')) ? { literal, test } : null;

  if (/^(?:wahr|true)$/i.test(t)) return make('True', (s) => `${s} == True`);
  if (/^(?:falsch|false)$/i.test(t)) return make('False', (s) => `${s} == False`);
  if (/^-?\d+(?:[.,]\d+)?$/.test(t)) {
    const n = normalizeNumber(t);
    return make(n, (s) => `${s} == ${n}`);
  }
  const lit = translateWithCtx(t, {}, ctx);
  if (lit && /^(?:"|')/.test(lit) && isStringLiteralOnly(lit) && isValidSingleExpression(lit)) {
    return make(lit, (s) => `${s} == ${lit}`);
  }

  const range = t.match(/^(-?\d+(?:[.,]\d+)?)\s*(?:\.\.|bis|to|-|–)\s*(-?\d+(?:[.,]\d+)?)$/i);
  if (range) {
    const a = normalizeNumber(range[1]);
    const b = normalizeNumber(range[2]);
    return make(null, (s) => `${a} <= ${s} <= ${b}`);
  }
  const cmp = t.match(/^(<=|>=|<|>|==|!=|<>|≠|≤|≥)\s*(.+)$/);
  if (cmp) {
    const op = cmp[1] === '<>' || cmp[1] === '≠' ? '!=' : cmp[1] === '≤' ? '<=' : cmp[1] === '≥' ? '>=' : cmp[1];
    const operand = pyExpr(cmp[2], ctx);
    return operand ? make(null, (s) => `${s} ${op} ${operand}`) : null;
  }
  // anything else is treated as a text constant ("Fall 1", rot, A …)
  const text = JSON.stringify(t);
  return make(text, (s) => `${s} == ${text}`);
}

function emitSwitch(node: Extract<DiagramNode, { type: 'switch' }>, ctx: Ctx, opts: Required<PythonExportOptions>): string[] {
  let subjectRaw = oneLine(node.text)
    .replace(/^(?:fallunterscheidung|auswahl|switch|match|wert\s+von)\s*(?:nach|über|ueber|von|:)?\s*/i, '')
    .replace(/[?:]+$/, '')
    .trim();
  if (!subjectRaw) subjectRaw = 'auswahl';
  let subject = pyExpr(subjectRaw, ctx);
  if (!subject) {
    warn(ctx, 'switch', node.text);
    subject = 'auswahl';
  }
  // `4 <= not e <= 9` is invalid: anything that is not a plain operand gets parentheses
  if (!/^[\p{L}_][\p{L}\p{Nd}_.]*(?:\([^()]*\)|\[[^\]]*\])*$|^-?\d+(?:\.\d+)?$/u.test(subject)) {
    subject = `(${subject})`;
  }
  const cases = node.cases.map((c) => ({
    labels: splitTopLevel(c.label, ',')
      .map((l) => parseCaseLabel(l, ctx))
      .filter((l): l is CaseLabel => l !== null),
    body: c.body,
    raw: c.label,
  }));
  const defaultBody = node.hasDefault ? node.defaultBranch : null;

  const lines: string[] = [];
  if (opts.switchStyle === 'match' && cases.length > 0) {
    lines.push(`match ${subject}:`);
    for (const c of cases) {
      const allLiteral = c.labels.length > 0 && c.labels.every((l) => l.literal !== null);
      if (allLiteral) {
        lines.push(`    case ${c.labels.map((l) => l.literal).join(' | ')}:`);
      } else if (c.labels.length > 0) {
        lines.push(`    case _ if ${c.labels.map((l) => `(${l.test(subject!)})`).join(' or ')}:`);
      } else {
        warn(ctx, 'switch', c.raw);
        lines.push(`    case _ if False:  ${TODO(ctx, c.raw)}`);
      }
      lines.push(...emitBlock(c.body, 2, ctx, opts));
    }
    if (defaultBody) {
      lines.push('    case _:');
      lines.push(...emitBlock(defaultBody, 2, ctx, opts));
    }
    return lines;
  }

  cases.forEach((c, idx) => {
    const kw = idx === 0 ? 'if' : 'elif';
    let cond: string;
    if (c.labels.length === 0) {
      warn(ctx, 'switch', c.raw);
      cond = `False  ${TODO(ctx, c.raw)}`.replace(/\s+#.*/, '');
    } else if (c.labels.length > 1 && c.labels.every((l) => l.literal !== null)) {
      cond = `${subject} in (${c.labels.map((l) => l.literal).join(', ')})`;
    } else {
      cond = c.labels.map((l) => l.test(subject!)).join(' or ');
    }
    lines.push(`${kw} ${cond}:`);
    lines.push(...emitBlock(c.body, 1, ctx, opts));
  });
  if (cases.length === 0) {
    if (defaultBody) {
      const body = defaultBody.flatMap((n) => emitNode(n, ctx, opts));
      return hasExecutableLine(body) ? body : ['pass'];
    }
    return ['pass'];
  }
  if (defaultBody && defaultBody.length > 0) {
    lines.push('else:');
    lines.push(...emitBlock(defaultBody, 1, ctx, opts));
  }
  return lines;
}

/** Desk-check marker (see `PythonExportOptions.trace`). */
function traceCall(ctx: Ctx, nodeId: string, branch?: string): string {
  const args = [JSON.stringify(ctx.diagramId), JSON.stringify(nodeId), 'locals()'];
  if (branch) args.push(JSON.stringify(branch));
  return `__strukto_step__(${args.join(', ')})`;
}

const LOOP_HEAD = /^(?:for|while)\b.*:(?:\s*#.*)?$/;

function emitNode(node: DiagramNode, ctx: Ctx, opts: Required<PythonExportOptions>): string[] {
  const outer = ctx.nodeId;
  ctx.nodeId = node.id;
  const loop = node.type === 'while' || node.type === 'doWhile' || node.type === 'for';
  if (opts.trace && loop) ctx.traceLoopEnd = node.id;
  let lines = emitElement(node, ctx, opts);
  ctx.traceLoopEnd = undefined;
  if (opts.trace) {
    if (loop) {
      // one step per loop pass, so the loop head lights up every time round
      const head = lines.findIndex((line) => LOOP_HEAD.test(line.replace(/\u0003[^\u0003]*\u0003/g, '')));
      if (head >= 0) lines = [...lines.slice(0, head + 1), `    ${traceCall(ctx, node.id, 'loop')}`, ...lines.slice(head + 1)];
    }
    lines = [traceCall(ctx, node.id), ...lines];
  }
  ctx.nodeId = outer;
  return lines;
}

function emitElement(node: DiagramNode, ctx: Ctx, opts: Required<PythonExportOptions>): string[] {
  switch (node.type) {
    case 'sequence':
      return emitStatements(node.text, ctx, false);
    case 'subroutine':
      return emitStatements(node.text, ctx, true);
    case 'if': {
      const cond = conditionOf(node.text, ctx, 'if');
      const head = cond === null ? `if True:  ${TODO(ctx, oneLine(node.text))}` : `if ${cond}:`;
      if (opts.trace) {
        // mark the branch that was taken (also an empty one)
        const branch = (nodes: readonly DiagramNode[], name: string) => {
          const body = nodes.flatMap((n) => emitNode(n, ctx, opts));
          return indentLines([traceCall(ctx, node.id, name), ...body], 1);
        };
        return [head, ...branch(node.thenBranch, 'then'), 'else:', ...branch(node.elseBranch, 'else')];
      }
      const lines = [head, ...emitBlock(node.thenBranch, 1, ctx, opts)];
      if (node.elseBranch.length > 0) {
        lines.push('else:', ...emitBlock(node.elseBranch, 1, ctx, opts));
      }
      return lines;
    }
    case 'switch':
      return emitSwitch(node, ctx, opts);
    case 'while':
      return emitWhile(node, ctx, opts);
    case 'doWhile':
      return emitDoWhile(node, ctx, opts);
    case 'for':
      return emitFor(node, ctx, opts);
  }
}

// ---------------------------------------------------------------------------
// Diagram / project assembly
// ---------------------------------------------------------------------------

/** Python name of a parameter or function – must match how the body renames the same identifier. */
function paramName(raw: string, fallback = 'arg'): string {
  const name = sanitizePythonIdentifier(raw, fallback);
  return RESERVED_NAMES.has(name) ? `${name}_` : name;
}

function collectTexts(nodes: readonly DiagramNode[], out: string[]): void {
  for (const n of nodes) {
    out.push(n.text);
    if (n.type === 'if') {
      collectTexts(n.thenBranch, out);
      collectTexts(n.elseBranch, out);
    } else if (n.type === 'switch') {
      for (const c of n.cases) {
        out.push(c.label);
        collectTexts(c.body, out);
      }
      collectTexts(n.defaultBranch, out);
    } else if (n.type === 'while' || n.type === 'doWhile' || n.type === 'for') {
      collectTexts(n.body, out);
    }
  }
}

function hasReturnNode(nodes: readonly DiagramNode[]): boolean {
  const re = /(?:^|\n|;|:)\s*(?:rückgabe|rueckgabe|return|zurückgeben)\b|(?:^|\n|;)\s*gib\s+.+\s+zurück\s*$/imu;
  return nodes.some((node) => {
    if ((node.type === 'sequence' || node.type === 'subroutine') && re.test(node.text)) return true;
    if (node.type === 'if') return hasReturnNode(node.thenBranch) || hasReturnNode(node.elseBranch);
    if (node.type === 'switch') return node.cases.some((c) => hasReturnNode(c.body)) || hasReturnNode(node.defaultBranch);
    if (node.type === 'while' || node.type === 'doWhile' || node.type === 'for') return hasReturnNode(node.body);
    return false;
  });
}

/** True when the diagram can only be valid Python as a function (it has parameters or a return). */
export function diagramNeedsFunction(originalDoc: StruktogrammDocument): boolean {
  const doc = applyCustomOperators(originalDoc);
  return parseDiagramParameters(doc).length > 0 || hasReturnNode(doc.nodes);
}

/** Control characters / exotic line breaks would corrupt comments and string literals. */
function cleanText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u2028\u2029\uFEFF]/g, ' ');
}

function cleanNodes(nodes: readonly DiagramNode[]): DiagramNode[] {
  return nodes.map((n): DiagramNode => {
    const text = cleanText(n.text);
    switch (n.type) {
      case 'sequence':
      case 'subroutine':
        return { ...n, text };
      case 'if':
        return { ...n, text, thenBranch: cleanNodes(n.thenBranch), elseBranch: cleanNodes(n.elseBranch) };
      case 'switch':
        return {
          ...n,
          text,
          cases: n.cases.map((c) => ({ ...c, label: cleanText(c.label), body: cleanNodes(c.body) })),
          defaultBranch: cleanNodes(n.defaultBranch),
        };
      case 'while':
      case 'doWhile':
      case 'for':
        return { ...n, text, body: cleanNodes(n.body) };
    }
  });
}

function cleanDoc(doc: StruktogrammDocument): StruktogrammDocument {
  return {
    ...doc,
    name: cleanText(doc.name).replace(/\s+/g, ' ').trim(),
    parameterList: doc.parameterList ? cleanText(doc.parameterList).replace(/\s+/g, ' ') : doc.parameterList,
    nodes: cleanNodes(doc.nodes),
  };
}

function resolveOptions(user: PythonExportOptions, needsFunction: boolean): Required<PythonExportOptions> {
  return {
    // `return` outside a function is a SyntaxError, so a function is mandatory then.
    asFunction: needsFunction ? true : (user.asFunction ?? false),
    includeMainCall: user.includeMainCall ?? true,
    switchStyle: user.switchStyle ?? 'if',
    lang: user.lang ?? 'de',
    trace: user.trace ?? false,
  };
}

function buildFunctionTable(diagrams: readonly StruktogrammDocument[]): Map<string, string> {
  const funcs = new Map<string, string>();
  for (const d of diagrams) {
    const raw = extractDiagramFunctionName(cleanText(d.name)).replace(/\s+/g, ' ').trim();
    if (!raw) continue;
    funcs.set(raw.toLowerCase(), paramName(raw, 'programm'));
  }
  return funcs;
}

interface DiagramOutput {
  lines: string[];
  warnings: PythonExportWarning[];
  imports: Set<string>;
}

function paramInputLines(
  params: { name: string; typeHint?: string }[],
  ctx: Ctx,
  returns: boolean,
  fnName: string,
): string[] {
  const lines: string[] = [];
  const names: string[] = [];
  let arrayParam: string | null = null;
  for (const p of params) {
    const name = paramName(p.name);
    if (ctx.readTargets.has(p.name) || ctx.readTargets.has(name)) {
      // the diagram reads this parameter itself ("Einlesen: x"): no second prompt needed
      names.push('None');
      continue;
    }
    names.push(name);
    const hinted = p.typeHint ? parseTypeText(p.typeHint) : undefined;
    let base: BaseType = hinted && hinted.base !== 'unknown' ? hinted.base : inferType(p.name, ctx);
    let elem: BaseType = hinted?.elem ?? 'unknown';
    // words are text, not lists of numbers
    if (base === 'array' && !hinted?.size && /^(?:wort|text|satz|zeichenkette|string|name|zeile|passwort|s|str|eingabe|begriff)$/i.test(p.name)) {
      base = 'str';
    }
    if (base === 'array') {
      if (elem === 'unknown') elem = inferArrayElem(p.name, ctx);
      const conv = elem === 'float' ? 'float' : elem === 'str' ? 'str' : 'int';
      const prompt = JSON.stringify(
        `${name} (${ctx.lang === 'de' ? 'Werte mit Leerzeichen getrennt' : 'values separated by spaces'}): `,
      );
      lines.push(
        conv === 'str'
          ? `    ${name} = input(${prompt}).split()`
          : `    ${name} = [${conv}(x) for x in input(${prompt}).split()]`,
      );
      arrayParam = arrayParam ?? name;
    } else {
      if (base === 'unknown') base = 'str';
      lines.push(`    ${name} = ${inputCall(name, base)}`);
    }
  }
  const call = `${fnName}(${names.join(', ')})`;
  if (returns) lines.push(`    print(${call})`);
  else if (arrayParam) lines.push(`    ${call}`, `    print(${arrayParam})`);
  else lines.push(`    ${call}`);
  return lines;
}

function inferArrayElem(name: string, ctx: Ctx): BaseType {
  const w = contextWindows(ctx.joinedTexts ?? ctx.texts.join('\u0001'), name);
  if (INFER.arrFloat.test(w)) return 'float';
  return INFER.arrStr.test(w) ? 'str' : 'int';
}

function convertOne(
  rawDoc: StruktogrammDocument,
  userOptions: PythonExportOptions,
  funcs: Map<string, string>,
  imports: Set<string>,
  isHelper: boolean,
): DiagramOutput {
  const doc = cleanDoc(rawDoc);
  const needsFunction = diagramNeedsFunction(doc);
  const options = resolveOptions(userOptions, needsFunction || isHelper);
  const params = parseDiagramParameters(doc);
  const ctx = newCtx(doc.name || 'Struktogramm', options.lang, funcs, imports);
  ctx.diagramId = doc.id;

  collectTexts(doc.nodes, ctx.texts);
  for (const p of params) {
    ctx.texts.push(p.name);
    if (p.typeHint) {
      const t = parseTypeText(p.typeHint);
      rememberType(ctx, p.name, t);
      if (t.base === 'array') ctx.growable.delete(p.name);
    }
  }
  // Declarations anywhere in the diagram give us types before the first use.
  const preCtx = newCtx(ctx.diagram, options.lang, funcs, new Set());
  preCtx.texts = ctx.texts;
  for (const text of ctx.texts) {
    for (const { code: stmt } of statementsOf(text)) {
      if (!stmt) continue;
      const kw = stmt.match(KW_PREFIX_RE);
      const body = kw ? kw[2] : stmt;
      if (kw && (isOutputKw(kw[1]) || isReturnKw(kw[1]))) continue;
      const assigned = findAssignment(body);
      const lhs = assigned ? assigned.lhs : body;
      if (/\s(?:als|as)\s/i.test(lhs) || /\w\s*:\s*\w/.test(lhs) || JAVA_TYPE_RE.test(lhs.trim())) {
        for (const piece of splitTopLevel(lhs, ',')) {
          const typed = parseTypedTarget(piece, preCtx);
          if (typed?.type) for (const n of typed.names) rememberType(ctx, n, typed.type);
        }
      }
    }
  }
  // Parameters are caller-provided arrays, not growable ones.
  for (const p of params) ctx.growable.delete(p.name);

  const lines: string[] = [];
  const fnName = paramName(extractDiagramFunctionName(doc.name), 'programm');

  if (!options.asFunction) {
    lines.push(`# ${doc.name.trim() || 'Struktogramm'}`);
    const body: string[] = [];
    for (const n of doc.nodes) body.push(...emitNode(n, ctx, options));
    // Safety net: whatever text produced a `return` (even odd spellings), it needs a function.
    if (body.some((l) => /^\s*return\b/.test(l))) {
      return convertOne(rawDoc, { ...userOptions, asFunction: true }, funcs, imports, isHelper);
    }
    if (!hasExecutableLine(body)) body.push('pass');
    lines.push(...body);
    return { lines, warnings: ctx.warnings, imports };
  }

  const paramNames = params.map((p) => paramName(p.name)).join(', ');
  lines.push(`def ${fnName}(${paramNames}):`);
  lines.push(...emitBlock(doc.nodes, 1, ctx, options));

  if (options.includeMainCall && !isHelper) {
    lines.push('', '', 'if __name__ == "__main__":');
    if (params.length === 0) {
      lines.push(hasReturnNode(doc.nodes) ? `    print(${fnName}())` : `    ${fnName}()`);
    } else {
      lines.push(...paramInputLines(params, ctx, hasReturnNode(doc.nodes), fnName));
    }
  }
  return { lines, warnings: ctx.warnings, imports };
}

function importBlock(imports: Set<string>): string[] {
  const lines = [...imports].sort().map((m) => `import ${m}`);
  return lines.length ? [...lines, '', ''] : [];
}

/** Converts a single structogram (with warnings). */
export function convertDiagramToPythonDetailed(
  originalDoc: StruktogrammDocument,
  userOptions: PythonExportOptions = {},
): PythonExportResult {
  const doc = applyCustomOperators(originalDoc); // own operators are read as the built-in operator they stand for
  const funcs = buildFunctionTable([doc]);
  const imports = new Set<string>();
  const out = convertOne(doc, userOptions, funcs, imports, false);
  return { ...takeTodoMarks([...importBlock(imports), ...out.lines].join('\n')), warnings: out.warnings };
}

export function convertDiagramToPython(doc: StruktogrammDocument, userOptions: PythonExportOptions = {}): string {
  return convertDiagramToPythonDetailed(doc, userOptions).code;
}

/** Converts a whole project: helper structograms become functions, the active one is the main program. */
export function convertProjectToPythonDetailed(
  originalProject: ProjectDocument,
  activeDiagramId: string | null,
  userOptions: PythonExportOptions = {},
): PythonExportResult {
  const diagrams = originalProject.diagrams.map(applyCustomOperators); // own operators, see customOperators.ts
  const project = diagrams.every((d, i) => d === originalProject.diagrams[i]) ? originalProject : { ...originalProject, diagrams };
  if (project.diagrams.length === 0) return { code: '# Leeres Projekt', warnings: [] };
  if (project.diagrams.length === 1) return convertDiagramToPythonDetailed(project.diagrams[0], userOptions);

  const mainId = activeDiagramId ?? project.activeDiagramId ?? project.diagrams[0].id;
  const mainDoc = project.diagrams.find((d) => d.id === mainId) ?? project.diagrams[0];
  const helpers = project.diagrams.filter((d) => d.id !== mainDoc.id);
  const funcs = buildFunctionTable(project.diagrams);
  const imports = new Set<string>();
  const warnings: PythonExportWarning[] = [];

  const blocks: string[] = [];
  for (const helper of helpers) {
    const out = convertOne(helper, { ...userOptions, includeMainCall: false }, funcs, imports, true);
    warnings.push(...out.warnings);
    blocks.push(out.lines.join('\n'));
  }
  const main = convertOne(mainDoc, userOptions, funcs, imports, false);
  warnings.push(...main.warnings);
  blocks.push(main.lines.join('\n'));

  return { ...takeTodoMarks([...importBlock(imports), blocks.join('\n\n\n')].join('\n')), warnings };
}

export function convertProjectToPython(
  project: ProjectDocument,
  activeDiagramId: string | null,
  userOptions: PythonExportOptions = {},
): string {
  return convertProjectToPythonDetailed(project, activeDiagramId, userOptions).code;
}

/**
 * Curated example structogram showcasing the built-in school operators 1:1
 * so teachers and students can compare operator syntax directly with Python.
 */
export const PYTHON_OPERATOR_EXAMPLE_DIAGRAM: StruktogrammDocument = {
  id: 'example-python-operators',
  name: 'notenAuswerten',
  parameterList: '',
  x: 0,
  y: 0,
  zIndex: 1,
  nodes: [
    { id: 'ex-1', type: 'sequence', text: 'Deklaration und Initialisierung: punkte = [12, 8, 15, 10]' },
    { id: 'ex-2', type: 'sequence', text: 'Deklaration und Initialisierung: summe als Ganzzahl = 0' },
    {
      id: 'ex-3',
      type: 'sequence',
      text: 'Deklaration und Initialisierung: anzahl = Anzahl der Elemente des Arrays punkte',
    },
    { id: 'ex-4', type: 'sequence', text: 'Einlesen: bonus als Ganzzahl' },
    {
      id: 'ex-5',
      type: 'for',
      text: 'Zähle i von 0 bis anzahl - 1, Schrittweite 1',
      body: [{ id: 'ex-5a', type: 'sequence', text: 'Zuweisung: summe = summe + punkte[i]' }],
    },
    { id: 'ex-6', type: 'sequence', text: 'Zuweisung: summe = summe + bonus' },
    {
      id: 'ex-7',
      type: 'if',
      text: 'anzahl > 0 AND summe >= 40',
      trueLabel: 'wahr',
      falseLabel: 'falsch',
      thenBranch: [
        { id: 'ex-7a', type: 'sequence', text: 'Ausgabe: "Bestanden mit " + summe + " Punkten"' },
      ],
      elseBranch: [
        { id: 'ex-7b', type: 'sequence', text: 'Ausgabe: "Leider nicht bestanden" + Zeilenumbruch' },
      ],
    },
  ],
};
