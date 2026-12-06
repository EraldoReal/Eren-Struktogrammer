// Hints shown on a structogram: unknown variables, invalid numbers and clear type conflicts.
//
// Structograms are semi-formal, so every rule here only speaks up when it is certain.
// Hints never change the text of the diagram (pure engine, no store access).
import { applyCustomOperators, normalizeText } from './customOperators.ts';
import type { DiagramNode, StruktogrammDocument } from '../model/types.ts';
import { findAssignment, splitTopLevel } from './pythonExport.ts';
import { checkNodeVariables, collectDiagramWarnings } from './variableCheck.ts';
import {
  collectAllScopes,
  collectProjectFunctions,
  collectVariablesInScope,
  extractVariablesFromNode,
  parseDiagramParameters,
  stringEndAt,
  stripStringLiterals,
} from './variableContext.ts';

export type HintKind = 'unknownVariable' | 'invalidNumber' | 'typeMismatch';

export interface StructogramHint {
  kind: HintKind;
  /** Very short form for the badge next to the text field. */
  label: string;
  /** One or two sentences explaining the problem. */
  message: string;
  /** The text that is wrong, as written in the element (it gets underlined). */
  token: string;
}

export interface NodeHints {
  diagramId: string;
  diagramName: string;
  nodeId: string;
  nodeText: string;
  hints: StructogramHint[];
}

type Category = 'int' | 'float' | 'number' | 'str' | 'char' | 'bool';
type ValueKind = 'int' | 'float' | 'number' | 'str' | 'bool';

const TYPE_NAMES: Record<string, Category> = {
  ganzzahl: 'int', 'ganze zahl': 'int', int: 'int', integer: 'int', long: 'int', short: 'int', byte: 'int',
  dezimalzahl: 'float', kommazahl: 'float', gleitkommazahl: 'float', fließkommazahl: 'float',
  double: 'float', float: 'float', real: 'float', decimal: 'float',
  zahl: 'number',
  zeichenkette: 'str', string: 'str', text: 'str',
  zeichen: 'char', char: 'char', character: 'char',
  wahrheitswert: 'bool', boolean: 'bool', bool: 'bool',
};

const VALUE_LABEL_EN: Record<ValueKind, string> = {
  int: 'a whole number',
  float: 'a number with decimals',
  number: 'a number',
  str: 'text',
  bool: 'a boolean',
};

const TYPE_LABEL_EN: Record<Category, string> = {
  int: 'an integer',
  float: 'a decimal number',
  number: 'a number',
  str: 'a string',
  char: 'a single character',
  bool: 'a boolean',
};

export type CheckLanguage = 'de' | 'en';

const TYPE_LABEL: Record<Category, string> = {
  int: 'eine Ganzzahl',
  float: 'eine Dezimalzahl',
  number: 'eine Zahl',
  str: 'eine Zeichenkette',
  char: 'ein einzelnes Zeichen',
  bool: 'ein Wahrheitswert',
};

const VALUE_LABEL: Record<ValueKind, string> = {
  int: 'eine ganze Zahl',
  float: 'eine Zahl mit Nachkommastellen',
  number: 'eine Zahl',
  str: 'Text',
  bool: 'einen Wahrheitswert',
};

const IDENT = '[A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*';
const IDENT_ONLY = new RegExp(`^${IDENT}$`);
const LABEL_RE = /^([A-Za-zäöüÄÖÜß\s,&/+]+?)\s*:(?!=)\s*(.*)$/;
const LABEL_WORDS = /deklar|declar|init|zuweis|assign|einles|eingabe|lesen|read|input|aufruf|call|ausgab|output|print|zeilenweise|rückgabe|rueckgabe|return|berechn/i;
const NO_CHECK_LABELS = /ausgab|output|print|zeilenweise|einles|eingabe|lesen|read|input/i;

/** Statements of a node text without trailing comments. */
function statements(text: string): string[] {
  const out: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    let line = rawLine;
    for (let i = 0; i < line.length; i++) {
      const end = stringEndAt(line, i);
      if (end !== -1) {
        i = end - 1;
        continue;
      }
      // "//" after a space starts a comment ("a // b" as floor division is not used with a type anyway)
      if (line[i] === '#' || (line[i] === '/' && line[i + 1] === '/' && (i === 0 || /\s/.test(line[i - 1])))) {
        line = line.slice(0, i);
        break;
      }
    }
    for (const part of splitTopLevel(line, ';')) {
      if (part.trim()) out.push(part.trim());
    }
  }
  return out;
}

function splitLabel(statement: string): { label: string; body: string } {
  const m = statement.match(LABEL_RE);
  if (m && LABEL_WORDS.test(m[1])) return { label: m[1].trim(), body: m[2].trim() };
  return { label: '', body: statement };
}

function categoryOf(typeText: string | undefined): Category | null {
  if (!typeText) return null;
  return TYPE_NAMES[typeText.trim().toLowerCase().replace(/\s+/g, ' ')] ?? null;
}

interface Target {
  names: string[];
  /** Type written in this very statement. */
  declared: Category | null;
  /** "x als Ganzzahl", "int x" … even when the type is not a simple one. */
  hasType: boolean;
}

/** "x als Ganzzahl", "x: Ganzzahl", "int x, y" or plain names. */
function parseTarget(lhs: string): Target {
  const text = lhs.trim();
  const als = text.match(/^(.+?)\s+(?:als|vom\s+typ|vom\s+datentyp|as)\s+(.+)$/i);
  const colon = text.match(/^([^:[\]()]+?)\s*:\s*(.+)$/);
  const typeFirst = text.match(new RegExp(`^([A-Za-zäöüÄÖÜß]+(?:\\[\\])*)\\s+(${IDENT}(?:\\s*,\\s*${IDENT})*)$`));
  let namePart = text;
  let typeText: string | undefined;
  if (als) [, namePart, typeText] = als;
  else if (colon) [, namePart, typeText] = colon;
  else if (typeFirst && categoryOf(typeFirst[1].replace(/\[\]/g, ''))) [, typeText, namePart] = typeFirst;
  const names = namePart.split(',').map((n) => n.trim()).filter(Boolean);
  return { names, declared: categoryOf(typeText), hasType: typeText !== undefined };
}

interface DiagramInfo {
  /** lower-case name -> declared type, null when it is declared with different types */
  types: Map<string, Category | null>;
  /** lower-case name -> spelling used in the diagram */
  spelling: Map<string, string>;
}

function addType(info: DiagramInfo, name: string, type: Category | null): void {
  const key = name.toLowerCase();
  if (!info.types.has(key)) info.types.set(key, type);
  else if (info.types.get(key) !== type) info.types.set(key, null);
}

function addDeclarations(info: DiagramInfo, node: DiagramNode): void {
  for (const v of extractVariablesFromNode(node)) {
    if (!info.spelling.has(v.name.toLowerCase())) info.spelling.set(v.name.toLowerCase(), v.name);
  }
  if (node.type !== 'sequence' && node.type !== 'subroutine') return;
  for (const statement of statements(node.text)) {
    const { body } = splitLabel(statement);
    const assigned = findAssignment(body);
    const target = parseTarget(assigned ? assigned.lhs : body);
    if (!target.hasType) continue;
    for (const name of target.names) {
      if (!IDENT_ONLY.test(name)) continue;
      addType(info, name, target.declared);
      if (!info.spelling.has(name.toLowerCase())) info.spelling.set(name.toLowerCase(), name);
    }
  }
}

function childLists(node: DiagramNode): DiagramNode[][] {
  switch (node.type) {
    case 'if':
      return [node.thenBranch, node.elseBranch];
    case 'switch':
      return [...node.cases.map((c) => c.body), node.defaultBranch];
    case 'while':
    case 'doWhile':
    case 'for':
      return [node.body];
    default:
      return [];
  }
}

/** All nodes in reading order. */
function flatten(nodes: readonly DiagramNode[], out: DiagramNode[] = []): DiagramNode[] {
  for (const node of nodes) {
    out.push(node);
    for (const list of childLists(node)) flatten(list, out);
  }
  return out;
}

function diagramInfo(doc: StruktogrammDocument, replace?: DiagramNode): DiagramInfo {
  const info: DiagramInfo = { types: new Map(), spelling: new Map() };
  for (const p of parseDiagramParameters(doc)) {
    info.spelling.set(p.name.toLowerCase(), p.name);
    if (p.typeHint) addType(info, p.name, categoryOf(p.typeHint));
  }
  for (const node of flatten(doc.nodes)) {
    addDeclarations(info, replace && node.id === replace.id ? replace : node);
  }
  return info;
}

// ---------------------------------------------------------------------------
// Invalid numbers
// ---------------------------------------------------------------------------

const NUMBER_TOKEN = /(?<![\p{L}\p{Nd}_.])\p{Nd}[\p{L}\p{Nd}_]*(?:[.,]\p{Nd}[\p{L}\p{Nd}_]*)*/gu;
const OPERATOR_BEFORE = /(?:^|[=<>≤≥≠+\-*/%×÷←([,{]|(?:^|\s)(?:und|oder|and|or|div|mod|von|bis|solange|schrittweite))$/i;
const OPERATOR_AFTER = /^(?:$|[=<>≤≥≠!+\-*/%×÷←)\],}]|(?:und|oder|and|or|div|mod|bis|schrittweite|solange)(?:\s|$))/i;

function isValidNumber(token: string): boolean {
  if (/^0[xXbB][0-9a-fA-F]+$/.test(token) || /^\d+(?:_\d+)+$/.test(token)) return true;
  // decimal point or German decimal comma; argument lists "1,2,3" are lists of numbers
  return token.split(',').every((piece) => /^\d+(?:\.\d+)?(?:[eE]\d*)?$/.test(piece));
}

function invalidNumbers(expression: string, info: DiagramInfo, lang: CheckLanguage = 'de'): StructogramHint[] {
  const clean = stripStringLiterals(expression);
  const hints: StructogramHint[] = [];
  for (const m of clean.matchAll(NUMBER_TOKEN)) {
    const token = m[0];
    if (isValidNumber(token)) continue;
    // prose such as "2er Potenz" is left alone: a number has to stand where a value is expected
    if (!OPERATOR_BEFORE.test(clean.slice(0, m.index).trimEnd())) continue;
    if (!OPERATOR_AFTER.test(clean.slice(m.index + token.length).trimStart())) continue;
    const product = token.match(/^(\d+(?:[.,]\d+)?)([A-Za-zäöüÄÖÜß_]\w*)$/);
    const variable = product ? info.spelling.get(product[2].toLowerCase()) : undefined;
    hints.push({
      kind: 'invalidNumber',
      label: token,
      token,
      message:
        lang === 'en'
          ? `“${token}” is not a valid number.` + (product && variable ? ` To multiply, write ${product[1]} * ${variable}.` : '')
          : `„${token}“ ist keine gültige Zahl.` +
            (product && variable ? ` Zum Malnehmen schreibe ${product[1]} * ${variable}.` : ''),
    });
  }
  return hints;
}

// ---------------------------------------------------------------------------
// Type conflicts
// ---------------------------------------------------------------------------

function literalString(value: string): string | null {
  return value.length > 1 && stringEndAt(value, 0) === value.length && /["'“”‘’»«]$/.test(value)
    ? value.slice(1, -1)
    : null;
}

/** The kind of a value, or null when it cannot be told for certain. */
function valueKind(value: string, info: DiagramInfo): ValueKind | null {
  const v = value.trim();
  if (literalString(v) !== null) return 'str';
  if (/^-?\s*\d+$/.test(v)) return 'int';
  if (/^-?\s*\d+[.,]\d+$/.test(v)) return 'float';
  if (/^(?:wahr|falsch|true|false)$/i.test(v)) return 'bool';
  if (IDENT_ONLY.test(v)) {
    const type = info.types.get(v.toLowerCase());
    if (!type) return null;
    return type === 'char' ? 'str' : type;
  }
  // "Hallo " + name -> text
  const parts = splitTopLevel(v, '+').map((p) => p.trim());
  if (
    parts.length > 1 &&
    parts.some((p) => literalString(p) !== null) &&
    parts.every((p) => literalString(p) !== null || /^[\p{L}\p{Nd}_.,]+$/u.test(p))
  ) {
    return 'str';
  }
  return null;
}

function conflicts(target: Category, value: ValueKind, raw: string): boolean {
  switch (target) {
    case 'int':
      return value === 'float' || value === 'str' || value === 'bool';
    case 'float':
    case 'number':
      return value === 'str' || value === 'bool';
    case 'str':
      return value !== 'str';
    case 'char': {
      const text = literalString(raw.trim());
      return value !== 'str' || (text !== null && [...text].length > 1);
    }
    case 'bool':
      return value === 'str' || value === 'float';
  }
}

function typeHints(lhs: string, rhs: string, info: DiagramInfo, lang: CheckLanguage = 'de'): StructogramHint[] {
  const target = parseTarget(lhs);
  const value = rhs.trim();
  const kind = valueKind(value, info);
  if (!kind) return [];
  const hints: StructogramHint[] = [];
  for (const name of target.names) {
    if (!IDENT_ONLY.test(name)) continue;
    const type = target.hasType ? target.declared : info.types.get(name.toLowerCase());
    if (!type || !conflicts(type, kind, value)) continue;
    const en = lang === 'en';
    const given = type === 'char' && kind === 'str' ? (en ? 'several characters' : 'mehrere Zeichen') : (en ? VALUE_LABEL_EN : VALUE_LABEL)[kind];
    hints.push({
      kind: 'typeMismatch',
      label: `${name}: ${en ? 'type' : 'Typ'}`,
      token: value,
      message: en
        ? `“${name}” is ${TYPE_LABEL_EN[type]}, but you assign ${given}.`
        : `„${name}“ ist ${TYPE_LABEL[type]}, du weist aber ${given} zu.`,
    });
  }
  return hints;
}

// ---------------------------------------------------------------------------
// Unknown variables
// ---------------------------------------------------------------------------

/** True when the two names differ by exactly one typo (insert, delete, replace or swap). */
function oneTypoApart(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

function unknownHint(name: string, text: string, known: ReadonlySet<string>, info: DiagramInfo, lang: CheckLanguage = 'de'): StructogramHint {
  const lower = name.toLowerCase();
  const en = lang === 'en';
  let message = en ? `“${name}” has not been declared yet.` : `„${name}“ wurde noch nicht deklariert.`;
  const similar = lower.length >= 3 ? [...known].find((k) => oneTypoApart(k, lower)) : undefined;
  if (similar) {
    message += en ? ` Did you mean “${info.spelling.get(similar) ?? similar}”?` : ` Meintest du „${info.spelling.get(similar) ?? similar}“?`;
  } else {
    // "name = Eren": probably a text without quotation marks
    for (const statement of statements(text)) {
      const assigned = findAssignment(splitLabel(statement).body);
      if (!assigned || assigned.rhs.trim() !== name) continue;
      const target = parseTarget(assigned.lhs);
      const type = target.hasType ? target.declared : info.types.get(target.names[0]?.toLowerCase() ?? '');
      if (!type || type === 'str' || type === 'char') message += en ? ` Did you mean the text "${name}"?` : ` Meintest du den Text "${name}"?`;
      break;
    }
  }
  return { kind: 'unknownVariable', label: name, token: name, message };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

function textHints(node: Pick<DiagramNode, 'type' | 'text'>, info: DiagramInfo, lang: CheckLanguage = 'de'): StructogramHint[] {
  if (node.type === 'switch') return [];
  if (node.type !== 'sequence' && node.type !== 'subroutine') {
    return statements(node.text).flatMap((s) => invalidNumbers(s, info, lang));
  }
  const hints: StructogramHint[] = [];
  for (const statement of statements(node.text)) {
    const { label, body } = splitLabel(statement);
    if (NO_CHECK_LABELS.test(label) || (!label && /^(?:ausgabe|output|print|gib)\b/i.test(body))) continue;
    // several declarations on one line: "a = 1, b = 2"
    const pieces = splitTopLevel(body, ',');
    const list = pieces.length > 1 && pieces.every((p) => findAssignment(p)) ? pieces : [body];
    for (const piece of list) {
      const assigned = findAssignment(piece);
      if (!assigned) {
        if (/[([]/.test(piece)) hints.push(...invalidNumbers(piece, info, lang));
        continue;
      }
      hints.push(...invalidNumbers(assigned.rhs, info, lang));
      if (assigned.op === '=') hints.push(...typeHints(assigned.lhs, assigned.rhs, info, lang));
    }
  }
  return hints;
}

function dedupe(hints: StructogramHint[]): StructogramHint[] {
  const seen = new Set<string>();
  return hints.filter((h) => !seen.has(h.message) && Boolean(seen.add(h.message)));
}

/** Hints for every element of one diagram, keyed by node id. */
export function collectDiagramHints(
  originalDoc: StruktogrammDocument,
  projectDiagrams: readonly StruktogrammDocument[],
  lang: CheckLanguage = 'de',
): Map<string, StructogramHint[]> {
  const doc = applyCustomOperators(originalDoc); // own operators are read as the built-in operator they stand for
  const unknown = collectDiagramWarnings(doc, projectDiagrams, lang);
  const info = diagramInfo(doc);
  const funcs = new Set(collectProjectFunctions(projectDiagrams, doc.id).map((f) => f.name.toLowerCase()));
  const scopes = unknown.size ? collectAllScopes(doc) : new Map<string, Set<string>>(); // once, not per node
  const out = new Map<string, StructogramHint[]>();
  for (const node of flatten(doc.nodes)) {
    const hints = textHints(node, info, lang);
    const warning = unknown.get(node.id);
    if (warning) {
      const known = new Set([...(scopes.get(node.id) ?? []), ...funcs]);
      hints.push(...warning.unknownNames.map((n) => unknownHint(n, node.text, known, info, lang)));
    }
    if (hints.length) out.set(node.id, dedupe(hints));
  }
  return out;
}

/** Hints for the text that is being typed into one element. */
export function checkNodeHints(
  originalDoc: StruktogrammDocument,
  nodeId: string,
  nodeType: DiagramNode['type'],
  rawText: string,
  projectDiagrams: readonly StruktogrammDocument[],
  lang: CheckLanguage = 'de',
): StructogramHint[] {
  const doc = applyCustomOperators(originalDoc);
  const text = nodeType === 'sequence' || nodeType === 'subroutine' ? normalizeText(rawText) : rawText;
  const node = { id: nodeId, type: nodeType, text, body: [] } as unknown as DiagramNode;
  const info = diagramInfo(doc, nodeType === 'sequence' || nodeType === 'subroutine' ? node : undefined);
  const hints = textHints({ type: nodeType, text }, info, lang);
  const warning = checkNodeVariables(doc, nodeId, nodeType, text, projectDiagrams, lang);
  if (warning) {
    const known = new Set(collectVariablesInScope(doc, nodeId).map((v) => v.name.toLowerCase()));
    hints.push(...warning.unknownNames.map((n) => unknownHint(n, text, known, info, lang)));
  }
  return dedupe(hints);
}

/** All hints of a project, in reading order (used by "Struktogramm prüfen"). */
export function collectProjectHints(diagrams: readonly StruktogrammDocument[], lang: CheckLanguage = 'de'): NodeHints[] {
  return diagrams.flatMap((doc) => {
    const hints = collectDiagramHints(doc, diagrams, lang);
    return flatten(doc.nodes)
      .filter((n) => hints.has(n.id))
      .map((n) => ({
        diagramId: doc.id,
        diagramName: doc.name,
        nodeId: n.id,
        nodeText: n.text,
        hints: hints.get(n.id)!,
      }));
  });
}
