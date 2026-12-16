// JavaScript export.
//
// The structogram is first translated by the Python export (it understands every operator list, the
// phrases, own operators and all the free-text styles). JavaScript has no types, so what that code
// says is everything JavaScript needs: this file reads the generated Python (a small, regular subset:
// def / if / elif / else / while / for / return / assignments / print / input) and writes the same
// program as JavaScript. Division of whole numbers truncates (like Java, C# and PHP), `%` is the
// plain JavaScript remainder.
//
// Anything that cannot be written becomes a `// TODO (nicht übersetzt): …` line plus a warning,
// exactly as in the other exports.
import { convertDiagramToPythonDetailed, convertProjectToPythonDetailed, type PythonExportOptions } from './pythonExport.ts';
import { JavaUnsupported, parseExpr, type Expr } from './javaExpr.ts';
import { lexPython } from './pythonSyntax.ts';
import type { ProjectDocument, StruktogrammDocument } from '../model/types.ts';

export interface JsExportOptions {
  includeMainCall?: boolean;
  lang?: 'de' | 'en';
}

export interface JsExportWarning {
  diagram: string;
  kind: 'statement' | 'condition' | 'loop' | 'switch' | 'flow' | 'type';
  text: string;
  diagramId?: string;
  nodeId?: string;
}

export interface JsTodoLine {
  line: number;
  diagramId: string;
  nodeId: string;
}

export interface JsExportResult {
  code: string;
  warnings: JsExportWarning[];
  todos?: JsTodoLine[];
}

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

const JS_RESERVED = new Set([
  'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else',
  'enum', 'export', 'extends', 'false', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'new',
  'null', 'return', 'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'var', 'void', 'while', 'with',
  'yield', 'let', 'static', 'implements', 'interface', 'package', 'private', 'protected', 'public', 'async', 'of',
  // globals the generated program uses
  'Math', 'console', 'prompt', 'Number', 'String', 'Array', 'Object', 'Boolean', 'parseInt', 'parseFloat',
  'undefined', 'NaN', 'Infinity', 'eval', 'arguments', 'window', 'document', 'globalThis', 'self', 'Set', 'Map',
]);

export function jsName(py: string): string {
  return JS_RESERVED.has(py) ? `${py}_` : py;
}

function jsString(value: string): string {
  let out = '"';
  for (const ch of value) {
    const c = ch.codePointAt(0) ?? 0;
    if (ch === '\\') out += '\\\\';
    else if (ch === '"') out += '\\"';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (c < 0x20 || c === 0x7f || c === 0x2028 || c === 0x2029) out += `\\u${c.toString(16).padStart(4, '0')}`;
    else out += ch;
  }
  return `${out}"`;
}

// ---------------------------------------------------------------------------
// Expressions
// ---------------------------------------------------------------------------

/** Precedence of the JavaScript operators we write (higher binds tighter). */
const P = { ternary: 1, or: 2, and: 3, eq: 4, rel: 5, add: 6, mul: 7, pow: 8, unary: 9, postfix: 10, atom: 11 };

interface W {
  code: string;
  p: number;
}

const wrap = (w: W, min: number): string => (w.p < min ? `(${w.code})` : w.code);
const atom = (code: string): W => ({ code, p: P.atom });
const nameOf = (e: Expr): string | null => (e.k === 'name' ? e.v : null);

function isListLiteral(e: Expr): boolean {
  return e.k === 'list';
}

function isNumberLiteral(e: Expr): boolean {
  return e.k === 'num' || (e.k === 'un' && e.op === '-' && e.e.k === 'num');
}

function rangeParts(e: Expr): { lo: Expr; hi: Expr; step: Expr | null } | null {
  if (e.k !== 'call' || nameOf(e.f) !== 'range') return null;
  if (e.args.length === 1) return { lo: { k: 'num', v: '0' }, hi: e.args[0], step: null };
  if (e.args.length === 2) return { lo: e.args[0], hi: e.args[1], step: null };
  if (e.args.length === 3) return { lo: e.args[0], hi: e.args[1], step: e.args[2] };
  return null;
}

const COMPARE = (a: string, b: string): string => `(${a}, ${b}) => (${a} > ${b}) - (${a} < ${b})`;

const MATH_FUNCS: Record<string, string> = {
  sqrt: 'sqrt', floor: 'floor', ceil: 'ceil', sin: 'sin', cos: 'cos', tan: 'tan', asin: 'asin', acos: 'acos',
  atan: 'atan', atan2: 'atan2', exp: 'exp', log: 'log', log10: 'log10', log2: 'log2', fabs: 'abs', pow: 'pow',
  trunc: 'trunc', hypot: 'hypot',
};

function writeList(es: Expr[]): W {
  return atom(`[${es.map((x) => wr(x, 0)).join(', ')}]`);
}

/** Writes an expression; `min` is the precedence the surrounding operator needs. */
function wr(e: Expr, min: number): string {
  return wrap(w(e), min);
}

function w(e: Expr): W {
  switch (e.k) {
    case 'num':
      return atom(e.v.replace(/^0+(?=\d)/, ''));
    case 'str':
      return atom(jsString(e.v));
    case 'const':
      return atom(e.v === 'True' ? 'true' : e.v === 'False' ? 'false' : 'null');
    case 'name':
      return atom(jsName(e.v));
    case 'un': {
      if (e.op === 'not') return { code: `!${wr(e.e, P.unary)}`, p: P.unary };
      {
        const inner = wr(e.e, P.unary);
        return { code: `${e.op}${inner.startsWith(e.op) ? `(${inner})` : inner}`, p: P.unary };
      }
    }
    case 'bool': {
      const sep = e.op === 'and' ? ' && ' : ' || ';
      const p = e.op === 'and' ? P.and : P.or;
      return { code: e.es.map((x) => wr(x, p + 1)).join(sep), p };
    }
    case 'cmp': {
      const parts: string[] = [];
      let left = e.first;
      for (const { op, e: right } of e.rest) {
        parts.push(compareOne(left, op, right));
        left = right;
      }
      return parts.length === 1 ? parts[0] === '' ? atom('false') : cmpW(parts[0]) : { code: parts.map((x) => `(${x})`).join(' && '), p: P.and };
    }
    case 'bin':
      return binary(e);
    case 'call':
      return call(e);
    case 'attr': {
      if (nameOf(e.o) === 'math' && e.name === 'pi') return atom('Math.PI');
      if (nameOf(e.o) === 'math' && e.name === 'e') return atom('Math.E');
      return { code: `${e.o.k === 'num' ? `(${wr(e.o, 0)})` : wr(e.o, P.postfix)}.${e.name}`, p: P.postfix };
    }
    case 'sub': {
      if (e.i.k === 'un' && e.i.op === '-' && e.i.e.k === 'num') return { code: `${wr(e.o, P.postfix)}.at(-${e.i.e.v})`, p: P.postfix };
      return { code: `${wr(e.o, P.postfix)}[${wr(e.i, 0)}]`, p: P.postfix };
    }
    case 'slice': {
      const args = [e.lo ? wr(e.lo, 0) : '0', ...(e.hi ? [wr(e.hi, 0)] : [])];
      return { code: `${wr(e.o, P.postfix)}.slice(${args.join(', ')})`, p: P.postfix };
    }
    case 'list':
    case 'tuple':
    case 'set':
      return writeList(e.es);
    case 'comp':
      return comprehension(e);
    case 'ifexp':
      return { code: `${wr(e.c, P.ternary + 1)} ? ${wr(e.a, P.ternary)} : ${wr(e.b, P.ternary)}`, p: P.ternary };
  }
}

const cmpW = (code: string): W => ({ code, p: P.rel });

function compareOne(l: Expr, op: string, r: Expr): string {
  switch (op) {
    case '==':
      return `${wr(l, P.eq + 1)} === ${wr(r, P.eq + 1)}`;
    case '!=':
      return `${wr(l, P.eq + 1)} !== ${wr(r, P.eq + 1)}`;
    case 'is':
      return `${wr(l, P.eq + 1)} === ${wr(r, P.eq + 1)}`;
    case 'is not':
      return `${wr(l, P.eq + 1)} !== ${wr(r, P.eq + 1)}`;
    case 'in':
      return `${wr(r, P.postfix)}.includes(${wr(l, 0)})`;
    case 'not in':
      return `!${wr(r, P.postfix)}.includes(${wr(l, 0)})`;
    default:
      return `${wr(l, P.rel + 1)} ${op} ${wr(r, P.rel + 1)}`;
  }
}

function repeatedList(list: Expr, count: Expr): W | null {
  if (list.k !== 'list') return null;
  if (list.es.length === 1) {
    const item = list.es[0];
    const fill = item.k === 'list' ? `() => ${wr(item, 0)}` : null;
    return fill
      ? atom(`Array.from({ length: ${wr(count, 0)} }, ${fill})`)
      : atom(`new Array(${wr(count, 0)}).fill(${wr(item, 0)})`);
  }
  return atom(`Array.from({ length: ${wr(count, 0)} }).flatMap(() => ${wr(list, 0)})`);
}

function binary(e: Extract<Expr, { k: 'bin' }>): W {
  const { op, l, r } = e;
  if (op === '*') {
    if (isListLiteral(l)) {
      const rep = repeatedList(l, r);
      if (rep) return rep;
    }
    if (isListLiteral(r)) {
      const rep = repeatedList(r, l);
      if (rep) return rep;
    }
  }
  if (op === '+' && (isListLiteral(l) || isListLiteral(r))) {
    return atom(`[...${wr(l, P.postfix)}, ...${wr(r, P.postfix)}]`);
  }
  if (op === '//') return atom(`Math.trunc(${wr(l, P.mul)} / ${wr(r, P.pow)})`);
  if (op === '**') return { code: `${wr(l, P.unary + 1)} ** ${wr(r, P.pow)}`, p: P.pow };
  if (op === '*' || op === '/' || op === '%') return { code: `${wr(l, P.mul)} ${op} ${wr(r, P.mul + 1)}`, p: P.mul };
  return { code: `${wr(l, P.add)} ${op} ${wr(r, P.add + 1)}`, p: P.add };
}

function comprehension(e: Extract<Expr, { k: 'comp' }>): W {
  const range = rangeParts(e.iter);
  const unused = e.v === '_';
  if (range && !range.step) {
    const count = isZero(range.lo) ? wr(range.hi, 0) : `Math.max(0, ${wr(range.hi, P.add)} - ${wr(range.lo, P.add + 1)})`;
    if (unused) return atom(`Array.from({ length: ${count} }, () => ${wr(e.elt, 0)})`);
    const v = jsName(e.v);
    const start = isZero(range.lo) ? 'k' : `${wr(range.lo, P.add)} + k`;
    return atom(`Array.from({ length: ${count} }, (_, k) => { const ${v} = ${start}; return ${wr(e.elt, 0)}; })`);
  }
  return atom(`${wr(e.iter, P.postfix)}.map((${unused ? '_' : jsName(e.v)}) => ${wr(e.elt, 0)})`);
}

function isZero(e: Expr): boolean {
  return e.k === 'num' && Number(e.v) === 0;
}

const STRING_METHODS: Record<string, string> = {
  upper: 'toUpperCase',
  lower: 'toLowerCase',
  strip: 'trim',
  lstrip: 'trimStart',
  rstrip: 'trimEnd',
  startswith: 'startsWith',
  endswith: 'endsWith',
  find: 'indexOf',
  index: 'indexOf',
  append: 'push',
  pop: 'pop',
  replace: 'replaceAll',
  split: 'split',
};

function call(e: Extract<Expr, { k: 'call' }>): W {
  const args = e.args;
  const fname = nameOf(e.f);
  if (fname) return builtin(fname, args);
  if (e.f.k === 'attr') {
    const o = e.f.o;
    const m = e.f.name;
    const on = nameOf(o);
    if (on === 'math' && m in MATH_FUNCS) return atom(`Math.${MATH_FUNCS[m]}(${args.map((x) => wr(x, 0)).join(', ')})`);
    if (on === 'math' && m === 'degrees') return atom(`(${wr(args[0], P.mul)} * 180 / Math.PI)`);
    if (on === 'math' && m === 'radians') return atom(`(${wr(args[0], P.mul)} * Math.PI / 180)`);
    if (on === 'random') return randomCall(m, args);
    return method(o, m, args);
  }
  throw new JavaUnsupported('Aufruf dieser Art');
}

function randomCall(name: string, args: Expr[]): W {
  if (name === 'random') return atom('Math.random()');
  if (name === 'randint' && args.length === 2) {
    const lo = wr(args[0], P.add);
    return atom(`Math.floor(Math.random() * (${wr(args[1], P.add)} - ${lo} + 1)) + ${lo}`);
  }
  if (name === 'choice' && args.length === 1) {
    const list = wr(args[0], P.postfix);
    return atom(`${list}[Math.floor(Math.random() * ${list}.length)]`);
  }
  throw new JavaUnsupported(`random.${name}`);
}

/** Names of the functions the program defines itself (they win over built-ins such as max). */
let userFunctions = new Set<string>();

function builtin(name: string, args: Expr[]): W {
  const a = (i: number): string => wr(args[i], 0);
  if (userFunctions.has(name)) return { code: `${jsName(name)}(${args.map((x) => wr(x, 0)).join(', ')})`, p: P.postfix };
  switch (name) {
    case 'len':
      if (args.length === 1) return { code: `${wr(args[0], P.postfix)}.length`, p: P.postfix };
      break;
    case 'str':
      if (args.length === 1) return atom(`String(${a(0)})`);
      break;
    case 'int': {
      if (args.length !== 1) break;
      const inner = args[0];
      if (inner.k === 'call' && nameOf(inner.f) === 'input') return atom(`parseInt(${wr(inner, 0)}, 10)`);
      return atom(`Math.trunc(${a(0)})`);
    }
    case 'float': {
      if (args.length !== 1) break;
      const inner = args[0];
      if (inner.k === 'call' && nameOf(inner.f) === 'input') return atom(`parseFloat(${wr(inner, P.postfix)}.replace(",", "."))`);
      return atom(`Number(${a(0)})`);
    }
    case 'bool':
      if (args.length === 1) return atom(`Boolean(${a(0)})`);
      break;
    case 'input':
      return atom(`prompt(${args.map((x) => wr(x, 0)).join(', ')})`);
    case 'abs':
      if (args.length === 1) return atom(`Math.abs(${a(0)})`);
      break;
    case 'round':
      if (args.length === 1) return atom(`Math.round(${a(0)})`);
      if (args.length === 2) return atom(`Number(${wr(args[0], P.postfix)}.toFixed(${a(1)}))`);
      break;
    case 'pow':
      if (args.length === 2) return atom(`Math.pow(${a(0)}, ${a(1)})`);
      break;
    case 'max':
    case 'min':
      if (args.length === 1) return atom(`Math.${name}(...${wr(args[0], P.postfix)})`);
      if (args.length >= 2) return atom(`Math.${name}(${args.map((x) => wr(x, 0)).join(', ')})`);
      break;
    case 'sum':
      if (args.length === 1) return atom(`${wr(args[0], P.postfix)}.reduce((s, v) => s + v, 0)`);
      break;
    case 'sorted':
      if (args.length === 1) return atom(`[...${wr(args[0], P.postfix)}].sort(${COMPARE('a', 'b')})`);
      break;
    case 'list':
      if (args.length === 1) return atom(`[...${wr(args[0], P.postfix)}]`);
      if (args.length === 0) return atom('[]');
      break;
    case 'chr':
      if (args.length === 1) return atom(`String.fromCharCode(${a(0)})`);
      break;
    case 'ord':
      if (args.length === 1) return atom(`${wr(args[0], P.postfix)}.charCodeAt(0)`);
      break;
    case 'range': {
      const r = rangeParts({ k: 'call', f: { k: 'name', v: 'range' }, args });
      if (r && !r.step) {
        const count = isZero(r.lo) ? wr(r.hi, 0) : `Math.max(0, ${wr(r.hi, P.add)} - ${wr(r.lo, P.add + 1)})`;
        return atom(isZero(r.lo) ? `Array.from({ length: ${count} }, (_, k) => k)` : `Array.from({ length: ${count} }, (_, k) => ${wr(r.lo, P.add)} + k)`);
      }
      break;
    }
    default:
      // a function of the program itself
      return { code: `${jsName(name)}(${args.map((x) => wr(x, 0)).join(', ')})`, p: P.postfix };
  }
  throw new JavaUnsupported(`${name}(…) mit dieser Argumentzahl`);
}

function method(o: Expr, name: string, args: Expr[]): W {
  const obj = wr(o, P.postfix);
  const list = args.map((x) => wr(x, 0)).join(', ');
  switch (name) {
    case 'sort':
      return atom(`${obj}.sort(${COMPARE('a', 'b')})`);
    case 'reverse':
      return atom(`${obj}.reverse()`);
    case 'insert':
      if (args.length === 2) return atom(`${obj}.splice(${wr(args[0], 0)}, 0, ${wr(args[1], 0)})`);
      break;
    case 'remove':
      if (args.length === 1) return atom(`${obj}.splice(${obj}.indexOf(${wr(args[0], 0)}), 1)`);
      break;
    case 'count':
      if (args.length === 1) return atom(`${obj}.filter((v) => v === ${wr(args[0], P.eq + 1)}).length`);
      break;
    case 'extend':
      if (args.length === 1) return atom(`${obj}.push(...${wr(args[0], P.postfix)})`);
      break;
    case 'copy':
      return atom(`${obj}.slice()`);
    case 'clear':
      return atom(`(${obj}.length = 0)`);
    case 'join':
      if (args.length === 1) return atom(`${wr(args[0], P.postfix)}.join(${wr(o, 0)})`);
      break;
    case 'split':
      // Python's split() without argument splits at any run of whitespace and drops empty pieces
      if (args.length === 0) return atom(`${obj}.split(/\\s+/).filter(Boolean)`);
      return atom(`${obj}.split(${list})`);
    case 'format':
      throw new JavaUnsupported('str.format');
    default:
      if (name in STRING_METHODS) return atom(`${obj}.${STRING_METHODS[name]}(${list})`);
      // anything else keeps its name (push, includes, slice, … written in JavaScript style)
      return atom(`${obj}.${name}(${list})`);
  }
  throw new JavaUnsupported(`.${name}(…) mit dieser Argumentzahl`);
}

// ---------------------------------------------------------------------------
// Statements
// ---------------------------------------------------------------------------

interface Line {
  indent: number;
  text: string;
  comment: string;
  /** 1-based line number in the Python source */
  py: number;
}

/** Splits `code  # comment` without touching a `#` inside a string. */
function splitComment(raw: string): { code: string; comment: string } {
  let quote: string | null = null;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '#') return { code: raw.slice(0, i).trimEnd(), comment: raw.slice(i + 1).trim() };
  }
  return { code: raw.trimEnd(), comment: '' };
}

function readLines(py: string): Line[] {
  return py.split('\n').map((raw, i) => {
    const indent = raw.length - raw.trimStart().length;
    const { code, comment } = splitComment(raw.trimStart());
    return { indent: Math.floor(indent / 4), text: code, comment, py: i + 1 };
  });
}

interface Scope {
  hoistWritten?: boolean;
  /** names that are declared (let) in this function/program already */
  declared: Set<string>;
  /** names that need a declaration at the start because their first assignment is nested */
  hoisted: Set<string>;
}

interface Out {
  /** JavaScript lines with the Python line each one came from (0 = none) */
  lines: { text: string; py: number }[];
  warnings: string[];
  failedPy: number[];
}

function tokenNames(text: string): string[] {
  return (lexPython(text) ?? []).filter((t) => t.k === 'name').map((t) => t.v);
}

/** Splits `lhs = rhs` / `lhs += rhs` at the top level; `null` when the line is no assignment. */
function splitAssignment(text: string): { targets: string[]; op: string; rhs: string } | null {
  const toks = lexPython(text);
  if (!toks) return null;
  let depth = 0;
  const cuts: { i: number; op: string; len: number }[] = [];
  for (const t of toks) {
    if (t.k === 'op') {
      if ('([{'.includes(t.v)) depth += 1;
      else if (')]}'.includes(t.v)) depth -= 1;
      else if (depth === 0 && (t.v === '=' || ['+=', '-=', '*=', '/=', '%=', '//=', '**='].includes(t.v))) cuts.push({ i: t.start, op: t.v, len: t.v.length });
    }
  }
  if (cuts.length === 0) return null;
  const last = cuts[cuts.length - 1];
  const targets: string[] = [];
  let from = 0;
  const plain = cuts.filter((c) => c.op === '=');
  if (last.op !== '=') {
    if (cuts.length !== 1) return null;
    return { targets: [text.slice(0, last.i).trim()], op: last.op, rhs: text.slice(last.i + last.len).trim() };
  }
  for (const c of plain.slice(0, -1)) {
    targets.push(text.slice(from, c.i).trim());
    from = c.i + 1;
  }
  targets.push(text.slice(from, last.i).trim());
  return { targets, op: '=', rhs: text.slice(last.i + 1).trim() };
}

function isPlainName(text: string): boolean {
  return /^[^\s()[\]{}.,:=+\-*/%<>!]+$/u.test(text) && !/^\d/.test(text);
}

class Translator {
  private out: Out = { lines: [], warnings: [], failedPy: [] };
  private pos = 0;
  constructor(private readonly src: Line[]) {
    userFunctions = new Set(src.map((l) => /^def\s+(\S+?)\(/u.exec(l.text)?.[1]).filter((n): n is string => !!n));
  }

  run(): Out {
    const top = this.scopeFor(0, this.src.length, []);
    // a variable with the name of a function reuses that name (Python: the last definition wins)
    for (const fn of userFunctions) {
      top.declared.add(fn);
      top.hoisted.delete(fn);
    }
    this.block(0, top, 0, true);
    return this.out;
  }

  private emit(depth: number, text: string, py: number, comment = ''): void {
    const full = `${'    '.repeat(depth)}${text}${comment ? `${text ? ' ' : ''}// ${comment}` : ''}`;
    this.out.lines.push({ text: full.trimEnd(), py });
  }

  private fail(depth: number, line: Line, reason: string): void {
    this.out.failedPy.push(line.py);
    this.out.warnings.push(`${line.text} (${reason})`);
    this.emit(depth, `// TODO (nicht übersetzt): ${line.text}`, line.py);
  }

  /** Finds out which names of a code range need a `let` at the start of the scope. */
  private scopeFor(from: number, to: number, params: string[]): Scope {
    const scope: Scope = { declared: new Set(params), hoisted: new Set() };
    const base = this.src[from]?.indent ?? 0;
    const firstSeen = new Map<string, number>();
    const forVars: { name: string; at: number }[] = [];
    for (let i = from; i < to; i++) {
      const ln = this.src[i];
      if (ln.text === '') continue;
      if (/^def\s/.test(ln.text)) {
        // skip the nested function (its own scope)
        const d = ln.indent;
        i += 1;
        while (i < to && (this.src[i].text === '' || this.src[i].indent > d)) i += 1;
        i -= 1;
        continue;
      }
      const f = /^for\s+(\S+)\s+in\s/.exec(ln.text);
      if (f) {
        forVars.push({ name: f[1], at: i });
        continue;
      }
      const asg = splitAssignment(ln.text);
      if (asg) {
        for (const t of asg.op === '=' ? asg.targets : []) {
          for (const piece of t.split(',').map((s) => s.trim())) {
            if (isPlainName(piece) && !firstSeen.has(piece)) firstSeen.set(piece, ln.indent);
          }
        }
      }
    }
    for (const [name, indent] of firstSeen) if (indent > base && !scope.declared.has(name)) scope.hoisted.add(name);
    // a loop variable that is used outside its loop is hoisted too
    for (const { name, at } of forVars) {
      const d = this.src[at].indent;
      let end = at + 1;
      while (end < to && (this.src[end].text === '' || this.src[end].indent > d)) end += 1;
      for (let i = from; i < to; i++) {
        if (i >= at && i < end) continue;
        if (tokenNames(this.src[i].text).includes(name)) {
          if (!scope.declared.has(name)) scope.hoisted.add(name);
          break;
        }
      }
    }
    return scope;
  }

  private statementEnd(from: number, depth: number): number {
    let i = from;
    while (i < this.src.length && (this.src[i].text === '' || this.src[i].indent > depth)) i += 1;
    return i;
  }

  /** Writes the statements of one block (all lines with at least `depth` indentation). */
  private block(depth: number, scope: Scope, jsDepth: number, top = false): void {
    let hoistDone = false;
    while (this.pos < this.src.length) {
      const ln = this.src[this.pos];
      if (ln.text === '') {
        // blank and comment lines belong to the block of the next real line
        if (!top) {
          let k = this.pos;
          while (k < this.src.length && this.src[k].text === '') k += 1;
          if (k >= this.src.length || this.src[k].indent < depth) return;
        }
        this.emit(ln.comment ? jsDepth : 0, '', ln.py, ln.comment);
        this.pos += 1;
        continue;
      }
      if (ln.indent < depth) return;
      if (!hoistDone) {
        hoistDone = true;
        if (scope.hoisted.size > 0 && !scope.hoistWritten) {
          scope.hoistWritten = true;
          this.emit(jsDepth, `let ${[...scope.hoisted].map(jsName).join(', ')};`, 0);
          for (const h of scope.hoisted) scope.declared.add(h);
        }
      }
      this.statement(ln, depth, scope, jsDepth);
    }
  }

  private body(ln: Line, scope: Scope, jsDepth: number, header: string, closeWith = '}'): void {
    this.emit(jsDepth, `${header} {`, ln.py, ln.comment);
    this.pos += 1;
    if (this.hasBody(ln.indent)) this.block(ln.indent + 1, scope, jsDepth + 1);
    void closeWith;
  }

  /** Is the next real line indented deeper than `indent` (comment lines do not count)? */
  private hasBody(indent: number): boolean {
    let k = this.pos;
    while (k < this.src.length && this.src[k].text === '') k += 1;
    return k < this.src.length && this.src[k].indent > indent;
  }

  private cond(text: string): string {
    return wr(parseExpr(text), 0);
  }

  private statement(ln: Line, _depth: number, scope: Scope, jsDepth: number): void {
    const t = ln.text;
    try {
      // --- structure -------------------------------------------------------------------
      let m: RegExpExecArray | null;
      if (/^(import|from)\s/.test(t)) {
        this.pos += 1;
        return;
      }
      if ((m = /^def\s+(\S+?)\((.*)\):$/u.exec(t))) {
        const params = m[2].split(',').map((p) => p.trim()).filter(Boolean);
        const end = this.statementEnd(this.pos + 1, ln.indent);
        const inner = this.scopeFor(this.pos + 1, end, params);
        this.emit(jsDepth, `function ${jsName(m[1])}(${params.map(jsName).join(', ')}) {`, ln.py, ln.comment);
        this.pos += 1;
        this.block(ln.indent + 1, inner, jsDepth + 1);
        this.emit(jsDepth, '}', 0);
        return;
      }
      if (/^if\s+__name__\s*==\s*["']__main__["']\s*:$/.test(t)) {
        this.pos += 1;
        this.block(ln.indent + 1, scope, jsDepth);
        return;
      }
      if ((m = /^if\s+(.*):$/u.exec(t))) {
        this.body(ln, scope, jsDepth, `if (${this.cond(m[1])})`);
        this.chain(ln, scope, jsDepth);
        return;
      }
      if ((m = /^while\s+(.*):$/u.exec(t))) {
        this.body(ln, scope, jsDepth, `while (${this.cond(m[1])})`);
        this.emit(jsDepth, '}', 0);
        return;
      }
      if ((m = /^for\s+(\S+)\s+in\s+(.*):$/u.exec(t))) {
        this.forLoop(ln, scope, jsDepth, m[1], m[2]);
        return;
      }
      // --- simple statements ---------------------------------------------------------------
      this.simple(ln, scope, jsDepth);
      this.pos += 1;
    } catch (error) {
      if (!(error instanceof JavaUnsupported)) throw error;
      // skip the block that belongs to a failed header
      const isHeader = /:$/.test(t) && !/^\s*#/.test(t);
      this.fail(jsDepth, ln, error.message);
      this.pos += 1;
      if (isHeader) {
        // keep the body inside a placeholder so braces stay balanced
        if (this.hasBody(ln.indent)) {
          // break/continue/return in the body must stay legal JavaScript
          const opener = /^(while|for)\s/.test(t) ? 'while (false) {' : /^def\s/.test(t) ? 'function nicht_uebersetzt() {' : '{';
          this.emit(jsDepth, opener, 0);
          this.block(ln.indent + 1, scope, jsDepth + 1);
          this.emit(jsDepth, '}', 0);
        }
      }
    }
  }

  /** elif / else after an if. */
  private chain(first: Line, scope: Scope, jsDepth: number): void {
    for (;;) {
      const nxt = this.src[this.pos];
      if (!nxt || nxt.text === '' || nxt.indent !== first.indent) break;
      let m: RegExpExecArray | null;
      if ((m = /^elif\s+(.*):$/u.exec(nxt.text))) {
        try {
          const c = this.cond(m[1]);
          this.emit(jsDepth, `} else if (${c}) {`, nxt.py, nxt.comment);
        } catch (error) {
          if (!(error instanceof JavaUnsupported)) throw error;
          this.out.failedPy.push(nxt.py);
          this.out.warnings.push(`${nxt.text} (${error.message})`);
          this.emit(jsDepth, `} else if (false) { // TODO (nicht übersetzt): ${nxt.text}`, nxt.py);
        }
        this.pos += 1;
        if (this.hasBody(nxt.indent)) this.block(nxt.indent + 1, scope, jsDepth + 1);
        continue;
      }
      if (nxt.text === 'else:') {
        this.emit(jsDepth, '} else {', nxt.py, nxt.comment);
        this.pos += 1;
        if (this.hasBody(nxt.indent)) this.block(nxt.indent + 1, scope, jsDepth + 1);
        break;
      }
      break;
    }
    this.emit(jsDepth, '}', 0);
  }

  private forLoop(ln: Line, scope: Scope, jsDepth: number, rawVar: string, iterText: string): void {
    const v = jsName(rawVar);
    const iter = parseExpr(iterText);
    const range = rangeParts(iter);
    const hoisted = scope.hoisted.has(rawVar);
    const decl = hoisted ? '' : 'let ';
    let header: string;
    if (range) {
      const lo = wr(range.lo, 0);
      const hi = wr(range.hi, P.rel + 1);
      if (!range.step) header = `for (${decl}${v} = ${lo}; ${v} < ${hi}; ${v}++)`;
      else if (isNumberLiteral(range.step)) {
        const stepValue = Number(range.step.k === 'num' ? range.step.v : `-${(range.step as { e: { v: string } }).e.v}`);
        if (stepValue === 0) throw new JavaUnsupported('Schrittweite 0');
        const cmp = stepValue > 0 ? '<' : '>';
        const inc = stepValue === 1 ? `${v}++` : stepValue === -1 ? `${v}--` : `${v} += ${stepValue}`;
        header = `for (${decl}${v} = ${lo}; ${v} ${cmp} ${hi}; ${inc})`;
      } else {
        const step = wr(range.step, P.add);
        header = `for (${decl}${v} = ${lo}; ${step} > 0 ? ${v} < ${hi} : ${v} > ${hi}; ${v} += ${step})`;
      }
    } else {
      header = `for (${hoisted ? '' : 'const '}${v} of ${wr(iter, 0)})`;
    }
    this.body(ln, scope, jsDepth, header);
    this.emit(jsDepth, '}', 0);
  }

  private simple(ln: Line, scope: Scope, jsDepth: number): void {
    const t = ln.text;
    const put = (code: string) => this.emit(jsDepth, code, ln.py, ln.comment);
    if (t === 'pass') return put('// nichts tun');
    if (t === 'break') return put('break;');
    if (t === 'continue') return put('continue;');
    let m: RegExpExecArray | null;
    if (t === 'return') return put('return;');
    if ((m = /^return\s+(.*)$/u.exec(t))) return put(`return ${wr(parseExpr(m[1]), 0)};`);
    if ((m = /^print\((.*)\)$/u.exec(t))) {
      const inner = m[1].trim();
      const endless = /^(.*),\s*end\s*=\s*(""|'')$/u.exec(inner);
      if (endless) {
        // no line break: Node's process.stdout.write (the console of the app provides it, too)
        const shown = parseExpr(endless[1]);
        const parts = shown.k === 'tuple' ? shown.es : [shown];
        return put(`process.stdout.write(${parts.map((x) => `String(${wr(x, 0)})`).join(' + " " + ')});`);
      }
      if (/(^|,)\s*(end|sep)\s*=/.test(inner)) throw new JavaUnsupported('print mit end/sep');
      if (inner === '') return put('console.log();');
      const e = parseExpr(inner);
      const args = e.k === 'tuple' ? e.es : [e];
      return put(`console.log(${args.map((x) => wr(x, 0)).join(', ')});`);
    }
    const asg = splitAssignment(t);
    if (asg) return this.assignment(ln, scope, jsDepth, asg);
    // expression statement (call)
    const e = parseExpr(t);
    if (e.k !== 'call') throw new JavaUnsupported('Anweisung dieser Art');
    put(`${w(e).code};`);
  }

  private assignment(ln: Line, scope: Scope, jsDepth: number, asg: { targets: string[]; op: string; rhs: string }): void {
    const put = (code: string) => this.emit(jsDepth, code, ln.py, ln.comment);
    if (asg.op !== '=') {
      const target = wr(parseExpr(asg.targets[0]), 0);
      const rhs = parseExpr(asg.rhs);
      if (asg.op === '//=') return put(`${target} = Math.trunc(${target} / ${wr(rhs, P.pow)});`);
      if (asg.op === '**=') return put(`${target} = ${target} ** ${wr(rhs, P.pow)};`);
      return put(`${target} ${asg.op} ${wr(rhs, 0)};`);
    }
    const value = wr(parseExpr(asg.rhs), 0);
    // tuple assignment: a, b = b, a
    if (asg.targets.length === 1 && lexPythonHasTopComma(asg.targets[0])) {
      const lhs = parseExpr(asg.targets[0]);
      const rhs = parseExpr(asg.rhs);
      if (lhs.k !== 'tuple' || rhs.k !== 'tuple' || lhs.es.length !== rhs.es.length) throw new JavaUnsupported('Mehrfachzuweisung');
      return put(`[${lhs.es.map((x) => wr(x, 0)).join(', ')}] = [${rhs.es.map((x) => wr(x, 0)).join(', ')}];`);
    }
    let first = true;
    const parts: string[] = [];
    for (const target of [...asg.targets].reverse()) {
      const name = isPlainName(target) ? target : null;
      if (name) {
        const jn = jsName(name);
        if (first && !scope.declared.has(name)) {
          scope.declared.add(name);
          parts.push(`let ${jn} = `);
        } else if (first) parts.push(`${jn} = `);
        else {
          if (!scope.declared.has(name)) throw new JavaUnsupported('Mehrfachzuweisung');
          parts.push(`${jn} = `);
        }
      } else parts.push(`${wr(parseExpr(target), 0)} = `);
      first = false;
    }
    // `a = b = 0` becomes `b = 0; a = b;` when the first one needs a `let`
    if (parts.length === 1) return put(`${parts[0]}${value};`);
    const names = [...asg.targets].reverse();
    put(`${parts[0]}${value};`);
    for (let i = 1; i < parts.length; i++) put(`${parts[i]}${jsName(names[i - 1])};`);
  }
}

function lexPythonHasTopComma(text: string): boolean {
  let depth = 0;
  for (const t of lexPython(text) ?? []) {
    if (t.k === 'op') {
      if ('([{'.includes(t.v)) depth += 1;
      else if (')]}'.includes(t.v)) depth -= 1;
      else if (t.v === ',' && depth === 0) return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Entry points
// ---------------------------------------------------------------------------

function translate(py: { code: string; warnings: JsExportWarning[]; todos?: JsTodoLine[] }): JsExportResult {
  const translator = new Translator(readLines(py.code));
  const out = translator.run();
  const lines = out.lines.slice();
  while (lines.length > 0 && lines[lines.length - 1].text === '') lines.pop();
  // blank lines: at most two in a row, none at the start
  const cleaned: { text: string; py: number }[] = [];
  for (const l of lines) {
    if (l.text === '' && (cleaned.length === 0 || (cleaned[cleaned.length - 1].text === '' && cleaned.length > 1 && cleaned[cleaned.length - 2].text === ''))) continue;
    cleaned.push(l);
  }
  const pyToJs = new Map<number, number>();
  cleaned.forEach((l, i) => {
    if (l.py > 0 && !pyToJs.has(l.py)) pyToJs.set(l.py, i + 1);
  });
  const warnings: JsExportWarning[] = [...py.warnings];
  const todos: JsTodoLine[] = [];
  for (const todo of py.todos ?? []) {
    const line = pyToJs.get(todo.line);
    if (line) todos.push({ ...todo, line });
  }
  const names = new Set(py.warnings.map((x) => x.diagram));
  for (const message of out.warnings) {
    warnings.push({ diagram: [...names][0] ?? '', kind: 'statement', text: message });
  }
  return { code: `${cleaned.map((l) => l.text).join('\n')}\n`, warnings, todos };
}

export function convertDiagramToJavaScriptDetailed(doc: StruktogrammDocument, options: JsExportOptions = {}): JsExportResult {
  const o: PythonExportOptions = { includeMainCall: options.includeMainCall ?? true, lang: options.lang };
  return translate(convertDiagramToPythonDetailed(doc, o));
}

export function convertProjectToJavaScriptDetailed(
  project: ProjectDocument,
  activeDiagramId: string | null,
  options: JsExportOptions = {},
): JsExportResult {
  const o: PythonExportOptions = { includeMainCall: options.includeMainCall ?? true, lang: options.lang };
  return translate(convertProjectToPythonDetailed(project, activeDiagramId, o));
}

export function convertDiagramToJavaScript(doc: StruktogrammDocument, options: JsExportOptions = {}): string {
  return convertDiagramToJavaScriptDetailed(doc, options).code;
}
