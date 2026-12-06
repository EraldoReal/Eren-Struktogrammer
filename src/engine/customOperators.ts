/**
 * Own operators: a template such as "Declare {name} as {type}" plus a role that tells the engines
 * what the line means. A line that fits a template is rewritten into the matching built-in German
 * operator ("Deklaration: x als Ganzzahl") before the converter, the variable tracking and the checks
 * look at it, so all of them work for own operators without knowing about them.
 *
 * Without any operator that has a role this module changes nothing (the German version stays as it is).
 */
import type { CustomOperatorEntry, DiagramNode, OperatorRole, StruktogrammDocument } from '../model/types.ts';
import { stringEndAt } from './stringLiterals.ts';

export const OPERATOR_ROLES: readonly OperatorRole[] = [
  'declaration',
  'init',
  'declinit',
  'assignment',
  'input',
  'output',
  'outputln',
  'return',
  'call',
];

export type Placeholder = 'name' | 'type' | 'value' | 'function' | 'arguments';
export const PLACEHOLDERS: readonly Placeholder[] = ['name', 'type', 'value', 'function', 'arguments'];

/** Which placeholders a role needs and which it may use besides. */
export const ROLE_SLOTS: Record<OperatorRole, { required: readonly Placeholder[]; optional: readonly Placeholder[] }> = {
  declaration: { required: ['name'], optional: ['type'] },
  init: { required: ['name', 'value'], optional: [] },
  declinit: { required: ['name', 'value'], optional: ['type'] },
  assignment: { required: ['name', 'value'], optional: [] },
  // {value} is the prompt of a question; the converter ignores it
  input: { required: ['name'], optional: ['type', 'value'] },
  output: { required: ['value'], optional: [] },
  outputln: { required: ['value'], optional: [] },
  return: { required: ['value'], optional: [] },
  call: { required: ['function'], optional: ['arguments'] },
};

export type Token = { lit: string } | { ph: Placeholder };

export type TemplateProblem =
  | { code: 'empty' }
  | { code: 'unclosed' }
  | { code: 'unknown'; name: string }
  | { code: 'duplicate'; name: Placeholder }
  | { code: 'adjacent' }
  | { code: 'noKeyword' }
  | { code: 'missing'; name: Placeholder }
  | { code: 'notAllowed'; name: Placeholder };

export function isPlaceholder(name: string): name is Placeholder {
  return (PLACEHOLDERS as readonly string[]).includes(name);
}

/** Splits "Declare {name} as {type}" into literal and placeholder tokens. */
export function parseTemplate(syntax: string): { tokens: Token[]; problems: TemplateProblem[] } {
  const problems: TemplateProblem[] = [];
  const tokens: Token[] = [];
  const text = syntax.trim();
  if (!text) return { tokens, problems: [{ code: 'empty' }] };

  const seen = new Set<Placeholder>();
  let literal = '';
  const flush = () => {
    if (literal) tokens.push({ lit: literal });
    literal = '';
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{') {
      const close = text.indexOf('}', i);
      if (close === -1) {
        problems.push({ code: 'unclosed' });
        literal += text.slice(i);
        break;
      }
      const name = text.slice(i + 1, close).trim().toLowerCase();
      if (!isPlaceholder(name)) {
        problems.push({ code: 'unknown', name: text.slice(i + 1, close).trim() });
      } else {
        if (seen.has(name)) problems.push({ code: 'duplicate', name });
        seen.add(name);
        flush();
        tokens.push({ ph: name });
      }
      i = close;
    } else {
      literal += ch;
    }
  }
  flush();

  for (let i = 1; i < tokens.length; i++) {
    if ('ph' in tokens[i] && 'ph' in tokens[i - 1]) {
      problems.push({ code: 'adjacent' });
      break;
    }
  }
  // a template made only of placeholders would claim every line
  if (!tokens.some((t) => 'lit' in t && /\S/.test(t.lit))) problems.push({ code: 'noKeyword' });
  return { tokens, problems };
}

/** All problems of a template for a role (empty = usable). Without a role it is plain text and always fine. */
export function validateOperator(syntax: string, role?: OperatorRole): TemplateProblem[] {
  if (!role) return [];
  const { tokens, problems } = parseTemplate(syntax);
  const used = new Set(tokens.filter((t): t is { ph: Placeholder } => 'ph' in t).map((t) => t.ph));
  const slots = ROLE_SLOTS[role];
  for (const name of slots.required) if (!used.has(name)) problems.push({ code: 'missing', name });
  for (const name of used) {
    if (!slots.required.includes(name) && !slots.optional.includes(name)) problems.push({ code: 'notAllowed', name });
  }
  return problems;
}

export const MAX_CUSTOM_OPERATORS = 100;

/** The template without capital letters and extra blanks, so that "Set {name} to {value}" and "set  {name}  TO {value}" compare equal. */
function templateKey(syntax: string): string {
  return parseTemplate(syntax)
    .tokens.map((t) => ('ph' in t ? `{${t.ph}}` : t.lit.toLowerCase().replace(/\s+/g, ' ')))
    .join('')
    .trim();
}

/** Another own operator with the same template (it would never be used: the first one wins). */
export function findSameTemplate(
  syntax: string,
  others: readonly CustomOperatorEntry[],
  ownId?: string,
): CustomOperatorEntry | undefined {
  const key = templateKey(syntax);
  return others.find((o) => o.role && o.id !== ownId && templateKey(o.syntax) === key);
}

// ---------------------------------------------------------------------------
// Matching a line against the templates
// ---------------------------------------------------------------------------

const ID = '[\\p{L}_][\\p{L}\\p{N}_]*';
/** "[i]", "[i + 1]", "[a[0]]" (one level of nesting) */
const BRACKETS = '\\s*\\[(?:[^\\[\\]]|\\[[^\\[\\]]*\\])*\\]';
const TARGET = `${ID}(?:\\.${ID}|${BRACKETS})*`;
const SLOT_PATTERN: Record<Placeholder, string> = {
  // "x", "a, b", "feld[i]", "arr[a[0]]", "person.alter"
  name: `${TARGET}(?:\\s*,\\s*${TARGET})*`,
  // "Integer", "int[]", "ARRAY[1:10] OF STRING"
  type: `${ID}(?:${BRACKETS})*(?:\\s+(?:of|von)\\s+${ID})?`,
  value: '.+?',
  function: ID,
  arguments: '.*?',
};

export interface CompiledOperator {
  def: CustomOperatorEntry;
  role: OperatorRole;
  tokens: Token[];
  regex: RegExp;
  order: Placeholder[];
  /** the more fixed text a template has, the earlier it is tried */
  weight: number;
  /** position in the user's list (suggestions keep that order) */
  index: number;
}

const WORD_CHAR = /[\p{L}\p{N}_]/u;

/** A blank next to punctuation is optional ("x: INTEGER" fits " : "); between words it is required. */
function blankIsOptional(lit: string, start: number, end: number): boolean {
  const before = lit[start - 1];
  const after = lit[end];
  return (before !== undefined && !WORD_CHAR.test(before)) || (after !== undefined && !WORD_CHAR.test(after));
}

function literalPattern(lit: string): string {
  let out = '';
  let i = 0;
  while (i < lit.length) {
    if (/\s/.test(lit[i])) {
      const start = i;
      while (i < lit.length && /\s/.test(lit[i])) i++;
      out += blankIsOptional(lit, start, i) ? '\\s*' : '\\s+';
    } else {
      out += escapeRegex(lit[i]);
      i++;
    }
  }
  return out;
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function compileOperator(def: CustomOperatorEntry, index = 0): CompiledOperator | null {
  if (!def.role || validateOperator(def.syntax, def.role).length > 0) return null;
  const { tokens } = parseTemplate(def.syntax);
  const order: Placeholder[] = [];
  let pattern = '^\\s*';
  let weight = 0;
  for (const token of tokens) {
    if ('ph' in token) {
      order.push(token.ph);
      pattern += `(${SLOT_PATTERN[token.ph]})`;
    } else {
      weight += token.lit.replace(/\s+/g, '').length;
      pattern += literalPattern(token.lit);
    }
  }
  pattern += '\\s*$';
  return { def, role: def.role, tokens, regex: new RegExp(pattern, 'iu'), order, weight, index };
}

let active: CompiledOperator[] = [];
let version = 0;

/** Called whenever the settings change: exam mode and the exam edition pass an empty list. */
export function setCustomOperators(list: readonly CustomOperatorEntry[]): void {
  const compiled = list.map((def, i) => compileOperator(def, i)).filter((c): c is CompiledOperator => c !== null);
  const sorted = [...compiled].sort((a, b) => b.weight - a.weight || a.index - b.index);
  const unchanged =
    sorted.length === active.length &&
    sorted.every((c, i) => c.index === active[i].index && (c.def === active[i].def || JSON.stringify(c.def) === JSON.stringify(active[i].def)));
  if (unchanged) return;
  active = sorted;
  version += 1;
}

export function activeCustomOperators(): readonly CompiledOperator[] {
  return active;
}

export function customOperatorsVersion(): number {
  return version;
}

export interface LineMatch {
  op: CompiledOperator;
  slots: Partial<Record<Placeholder, string>>;
}

export function matchLine(line: string, operators: readonly CompiledOperator[] = active): LineMatch | null {
  for (const op of operators) {
    const m = op.regex.exec(line);
    if (!m) continue;
    const slots: Partial<Record<Placeholder, string>> = {};
    op.order.forEach((name, i) => {
      slots[name] = (m[i + 1] ?? '').trim();
    });
    return { op, slots };
  }
  return null;
}

/** The built-in German operator line that means the same. */
export function toGerman(role: OperatorRole, slots: Partial<Record<Placeholder, string>>): string {
  const { name = '', type = '', value = '', function: fn = '', arguments: args = '' } = slots;
  const typed = type ? ` als ${type}` : '';
  switch (role) {
    case 'declaration':
      return `Deklaration: ${name}${typed}`;
    case 'init':
      return `Initialisierung: ${name} = ${value}`;
    case 'declinit':
      return `Deklaration und Initialisierung: ${name}${typed} = ${value}`;
    case 'assignment':
      return `Zuweisung: ${name} = ${value}`;
    case 'input':
      return `Einlesen: ${name}${typed}`;
    case 'output':
      return `Ausgabe: ${value}`;
    case 'outputln':
      return `Ausgabe: ${value} + Zeilenumbruch`;
    case 'return':
      return `Rückgabe: ${value}`;
    case 'call':
      return `Aufruf: ${fn}(${args})`;
  }
}

/** Splits at ";" outside of quotation marks (the same quotation marks the variable tracking knows). */
function splitStatements(line: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < line.length; i++) {
    const end = stringEndAt(line, i);
    if (end !== -1) {
      i = end - 1;
    } else if (line[i] === ';') {
      parts.push(line.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(line.slice(start));
  return parts;
}

export function normalizeLine(line: string, operators: readonly CompiledOperator[] = active): string {
  if (operators.length === 0 || !line.trim()) return line;
  const lead = /^\s*/.exec(line)?.[0] ?? '';
  // the engines read "a; b" as two statements, so each one is matched on its own
  const statements = splitStatements(line);
  if (statements.length > 1) {
    let changed = false;
    const parts = statements.map((part) => {
      const m = matchLine(part, operators);
      if (!m) return part;
      changed = true;
      return toGerman(m.op.role, m.slots);
    });
    if (changed) return lead + parts.map((p) => p.trim()).join('; ');
  }
  const whole = matchLine(line, operators);
  return whole ? lead + toGerman(whole.op.role, whole.slots) : line;
}

/** Rewrites every line of a text that fits an own operator. Identity when there is none. */
export function normalizeText(text: string, operators: readonly CompiledOperator[] = active): string {
  if (operators.length === 0 || !text) return text;
  let changed = false;
  const out = text.split('\n').map((line) => {
    const next = normalizeLine(line, operators);
    if (next !== line) changed = true;
    return next;
  });
  return changed ? out.join('\n') : text;
}

function mapNodes(nodes: DiagramNode[], operators: readonly CompiledOperator[]): DiagramNode[] {
  let changed = false;
  const out = nodes.map((node) => {
    const next = mapNode(node, operators);
    if (next !== node) changed = true;
    return next;
  });
  return changed ? out : nodes;
}

function mapNode(node: DiagramNode, operators: readonly CompiledOperator[]): DiagramNode {
  switch (node.type) {
    case 'sequence':
    case 'subroutine': {
      const text = normalizeText(node.text, operators);
      return text === node.text ? node : { ...node, text };
    }
    case 'if': {
      const thenBranch = mapNodes(node.thenBranch, operators);
      const elseBranch = mapNodes(node.elseBranch, operators);
      return thenBranch === node.thenBranch && elseBranch === node.elseBranch ? node : { ...node, thenBranch, elseBranch };
    }
    case 'switch': {
      let changed = false;
      const cases = node.cases.map((c) => {
        const body = mapNodes(c.body, operators);
        if (body === c.body) return c;
        changed = true;
        return { ...c, body };
      });
      const defaultBranch = mapNodes(node.defaultBranch, operators);
      return !changed && defaultBranch === node.defaultBranch ? node : { ...node, cases, defaultBranch };
    }
    case 'while':
    case 'doWhile':
    case 'for': {
      const body = mapNodes(node.body, operators);
      return body === node.body ? node : { ...node, body };
    }
    default:
      return node;
  }
}

const documentCache = new WeakMap<StruktogrammDocument, { version: number; doc: StruktogrammDocument }>();

/** The diagram as the engines should read it: own operators rewritten. The same object when nothing applies. */
export function applyCustomOperators(doc: StruktogrammDocument): StruktogrammDocument {
  if (active.length === 0) return doc;
  const cached = documentCache.get(doc);
  if (cached && cached.version === version) return cached.doc;
  const nodes = mapNodes(doc.nodes, active);
  const result = nodes === doc.nodes ? doc : { ...doc, nodes };
  documentCache.set(doc, { version, doc: result });
  return result;
}

// ---------------------------------------------------------------------------
// Examples and starter set
// ---------------------------------------------------------------------------

const SAMPLE_DE: Record<Placeholder, string> = { name: 'x', type: 'Ganzzahl', value: '5', function: 'berechne', arguments: 'a, b' };
const SAMPLE_EN: Record<Placeholder, string> = { name: 'x', type: 'Integer', value: '5', function: 'calculate', arguments: 'a, b' };

/** A line that fits the template, with sample values in the placeholders. */
export function sampleLine(syntax: string, lang: 'de' | 'en'): string {
  const { tokens } = parseTemplate(syntax);
  const sample = lang === 'de' ? SAMPLE_DE : SAMPLE_EN;
  return tokens.map((t) => ('lit' in t ? t.lit : sample[t.ph])).join('').trim();
}

/**
 * The template as a line with readable words for the placeholders ("Declare variable as datatype"). The words
 * are the ones the checks leave alone, like "variable als datentyp" in the built-in operators.
 */
export function placeholderWords(syntax: string, lang: 'de' | 'en'): string {
  const words: Record<Placeholder, string> =
    lang === 'de'
      ? { name: 'variable', type: 'datentyp', value: 'wert', function: 'methode', arguments: 'parameter' }
      : { name: 'variable', type: 'datatype', value: 'expression', function: 'function', arguments: 'arguments' };
  return parseTemplate(syntax)
    .tokens.map((t) => ('lit' in t ? t.lit : words[t.ph]))
    .join('')
    .trim();
}


// ---------------------------------------------------------------------------
// Completion
// ---------------------------------------------------------------------------

type LiteralResult = { status: 'full'; used: number } | { status: 'partial'; litIndex: number } | { status: 'no' };

/** Compares a fixed text of a template with typed text; whitespace is flexible, case does not matter. */
export function consumeLiteral(lit: string, text: string): LiteralResult {
  let i = 0;
  let j = 0;
  while (i < lit.length) {
    if (/\s/.test(lit[i])) {
      const runStart = i;
      while (i < lit.length && /\s/.test(lit[i])) i++;
      const optional = blankIsOptional(lit, runStart, i);
      if (j >= text.length) {
        if (optional) continue;
        return { status: 'partial', litIndex: runStart };
      }
      if (!/\s/.test(text[j])) {
        if (optional) continue;
        return { status: 'no' };
      }
      while (j < text.length && /\s/.test(text[j])) j++;
    } else {
      if (j >= text.length) return { status: 'partial', litIndex: i };
      if (lit[i].toLowerCase() !== text[j].toLowerCase()) return { status: 'no' };
      i++;
      j++;
    }
  }
  return { status: 'full', used: j };
}

export type TemplateState =
  | { kind: 'literal'; op: CompiledOperator; tokenIndex: number; start: number; typed: string; completion: string }
  | { kind: 'slot'; op: CompiledOperator; tokenIndex: number; slot: Placeholder; start: number; typed: string; nextLiteral?: string }
  | { kind: 'complete'; op: CompiledOperator };

/** Where the typed text stands in a template, or null when it does not fit. */
export function scanTemplate(op: CompiledOperator, text: string): TemplateState | null {
  const { tokens } = op;
  let pos = 0;
  for (let t = 0; t < tokens.length; t++) {
    const token = tokens[t];
    if ('lit' in token) {
      const r = consumeLiteral(token.lit, text.slice(pos));
      if (r.status === 'no') return null;
      if (r.status === 'partial') {
        return { kind: 'literal', op, tokenIndex: t, start: pos, typed: text.slice(pos), completion: token.lit.slice(r.litIndex) };
      }
      pos += r.used;
      continue;
    }
    const next = tokens[t + 1];
    const rest = text.slice(pos);
    if (!next || !('lit' in next)) {
      return { kind: 'slot', op, tokenIndex: t, slot: token.ph, start: pos, typed: rest };
    }
    let full = -1;
    let partial = -1;
    let partialIndex = 0;
    for (let j = 1; j <= rest.length; j++) {
      const r = consumeLiteral(next.lit, rest.slice(j));
      if (r.status === 'full') {
        full = j;
        break;
      }
      // a literal that has not been started yet means: still typing the placeholder
      if (r.status === 'partial' && partial === -1 && j < rest.length) {
        partial = j;
        partialIndex = r.litIndex;
      }
    }
    if (full !== -1) {
      pos += full;
      continue;
    }
    if (partial !== -1) {
      return { kind: 'literal', op, tokenIndex: t + 1, start: pos + partial, typed: rest.slice(partial), completion: next.lit.slice(partialIndex) };
    }
    return { kind: 'slot', op, tokenIndex: t, slot: token.ph, start: pos, typed: rest, nextLiteral: next.lit };
  }
  return { kind: 'complete', op: op };
}
