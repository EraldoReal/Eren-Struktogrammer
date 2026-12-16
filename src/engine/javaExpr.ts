// Expressions of the Java export.
//
// The operators of a structogram line (German, English, own ones, Unicode, phrases such as
// "x ist durch 3 teilbar") are resolved by `translateExpression` of the Python export into one
// normalised expression text. This file reads such a single expression (no statements, no
// program) into a small tree, types it and writes it as Java. Everything about statements,
// structure, declarations and scopes lives in javaExport.ts.
import { lexPython, type PyTok } from './pythonSyntax.ts';

export class JavaUnsupported extends Error {}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type JT =
  | { k: 'int' | 'long' | 'double' | 'boolean' | 'String' | 'void' | 'unknown' }
  | { k: 'arr' | 'list'; e: JT };

export const T = {
  int: { k: 'int' } as JT,
  long: { k: 'long' } as JT,
  double: { k: 'double' } as JT,
  boolean: { k: 'boolean' } as JT,
  String: { k: 'String' } as JT,
  void: { k: 'void' } as JT,
  unknown: { k: 'unknown' } as JT,
};

const isNum = (t: JT): boolean => t.k === 'int' || t.k === 'long' || t.k === 'double';
const isUnknown = (t: JT): boolean => t.k === 'unknown';

export function sameType(a: JT, b: JT): boolean {
  if (a.k !== b.k) return false;
  return 'e' in a && 'e' in b ? sameType(a.e, b.e) : true;
}

/** The type that fits both (int + double = double); `a` wins when they cannot be merged. */
export function unify(a: JT, b: JT): JT {
  if (isUnknown(a)) return b;
  if (isUnknown(b)) return a;
  if (a.k === 'void') return b;
  if (b.k === 'void') return a;
  if (isNum(a) && isNum(b)) {
    if (a.k === 'double' || b.k === 'double') return T.double;
    if (a.k === 'long' || b.k === 'long') return T.long;
    return T.int;
  }
  if ((a.k === 'arr' || a.k === 'list') && (b.k === 'arr' || b.k === 'list')) {
    return { k: a.k === 'list' || b.k === 'list' ? 'list' : 'arr', e: unify(a.e, b.e) };
  }
  return a;
}

const BOXED: Record<string, string> = { int: 'Integer', long: 'Long', double: 'Double', boolean: 'Boolean', String: 'String' };

/** Java type name. `unknown` becomes `fallback` (the caller warns about it). */
export function typeName(t: JT, fallback = 'int'): string {
  switch (t.k) {
    case 'arr':
      return `${typeName(t.e, fallback)}[]`;
    case 'list':
      return `ArrayList<${boxedName(t.e, fallback)}>`;
    case 'unknown':
      return fallback;
    default:
      return t.k;
  }
}

export function boxedName(t: JT, fallback = 'int'): string {
  if (t.k === 'arr') return typeName(t, fallback);
  if (t.k === 'list') return typeName(t, fallback);
  if (t.k === 'unknown') return BOXED[fallback] ?? 'Integer';
  return BOXED[t.k] ?? 'Object';
}

export function defaultOf(t: JT): string {
  switch (t.k) {
    case 'int':
    case 'long':
      return '0';
    case 'double':
      return '0.0';
    case 'boolean':
      return 'false';
    case 'unknown':
      return '0';
    default:
      return 'null';
  }
}

export function hasUnknown(t: JT): boolean {
  return t.k === 'unknown' || (('e' in t) && hasUnknown(t.e));
}

/** Fills `unknown` parts with the fallback (int) so that the declaration always compiles. */
export function settle(t: JT): JT {
  if (t.k === 'unknown') return T.int;
  if ('e' in t) return { k: t.k, e: settle(t.e) } as JT;
  return t;
}

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

const JAVA_RESERVED = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const', 'continue',
  'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float', 'for', 'goto', 'if',
  'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native', 'new', 'package', 'private',
  'protected', 'public', 'return', 'short', 'static', 'strictfp', 'super', 'switch', 'synchronized', 'this',
  'throw', 'throws', 'transient', 'try', 'void', 'volatile', 'while', 'true', 'false', 'null', '_',
  'var', 'record', 'yield', 'sealed', 'permits',
  // names the generated program itself uses
  'scanner', 'random', 'args', 'main', 'Main', 'String', 'Math', 'System', 'Arrays', 'ArrayList', 'Scanner',
  'Random', 'Collections', 'List', 'Integer', 'Double', 'Long', 'Boolean', 'Object', 'Character', 'Pattern',
]);

export function javaName(py: string): string {
  return JAVA_RESERVED.has(py) ? `${py}_` : py;
}

export function javaString(value: string): string {
  let out = '"';
  for (const ch of value) {
    const c = ch.codePointAt(0) ?? 0;
    if (ch === '\\') out += '\\\\';
    else if (ch === '"') out += '\\"';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (c < 0x20 || c === 0x7f) out += `\\u${c.toString(16).padStart(4, '0')}`;
    else out += ch;
  }
  return `${out}"`;
}

// ---------------------------------------------------------------------------
// Expression tree
// ---------------------------------------------------------------------------

export type Expr =
  | { k: 'num'; v: string }
  | { k: 'str'; v: string }
  | { k: 'const'; v: 'True' | 'False' | 'None' }
  | { k: 'name'; v: string }
  | { k: 'bin'; op: string; l: Expr; r: Expr }
  | { k: 'un'; op: 'not' | '-' | '+'; e: Expr }
  | { k: 'cmp'; first: Expr; rest: { op: string; e: Expr }[] }
  | { k: 'bool'; op: 'and' | 'or'; es: Expr[] }
  | { k: 'call'; f: Expr; args: Expr[] }
  | { k: 'attr'; o: Expr; name: string }
  | { k: 'sub'; o: Expr; i: Expr }
  | { k: 'slice'; o: Expr; lo?: Expr; hi?: Expr }
  | { k: 'list' | 'tuple' | 'set'; es: Expr[] }
  | { k: 'comp'; elt: Expr; v: string; iter: Expr }
  | { k: 'ifexp'; c: Expr; a: Expr; b: Expr };

function decodeString(raw: string): string {
  const quote = raw[0];
  const inner = raw.slice(1, -1);
  let out = '';
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c !== '\\') {
      out += c;
      continue;
    }
    const n = inner[i + 1];
    i += 1;
    if (n === 'n') out += '\n';
    else if (n === 't') out += '\t';
    else if (n === 'r') out += '\r';
    else if (n === '\\' || n === '"' || n === "'") out += n;
    else if (n === undefined) out += '\\';
    else out += `\\${n}`;
  }
  void quote;
  return out;
}

const CMP_OPS = new Set(['==', '!=', '<', '>', '<=', '>=']);

class Parser {
  private pos = 0;
  constructor(private readonly toks: PyTok[]) {}

  get done(): boolean {
    return this.pos >= this.toks.length;
  }
  private peek(o = 0): PyTok | undefined {
    return this.toks[this.pos + o];
  }
  private op(v: string, o = 0): boolean {
    const t = this.peek(o);
    return !!t && t.k === 'op' && t.v === v;
  }
  private kw(v: string, o = 0): boolean {
    const t = this.peek(o);
    return !!t && t.k === 'name' && t.v === v;
  }
  private expectOp(v: string): void {
    if (!this.op(v)) throw new JavaUnsupported(`"${v}" erwartet`);
    this.pos += 1;
  }

  /** Whole input: one expression or an unparenthesised tuple. */
  top(): Expr {
    const first = this.ternary();
    if (!this.op(',')) return first;
    const es = [first];
    while (this.op(',')) {
      this.pos += 1;
      if (this.done) break;
      es.push(this.ternary());
    }
    return { k: 'tuple', es };
  }

  private ternary(): Expr {
    const a = this.or();
    if (this.kw('if')) {
      this.pos += 1;
      const c = this.or();
      if (!this.kw('else')) throw new JavaUnsupported('else erwartet');
      this.pos += 1;
      const b = this.ternary();
      return { k: 'ifexp', c, a, b };
    }
    return a;
  }

  private or(): Expr {
    const es = [this.and()];
    while (this.kw('or')) {
      this.pos += 1;
      es.push(this.and());
    }
    return es.length === 1 ? es[0] : { k: 'bool', op: 'or', es };
  }

  private and(): Expr {
    const es = [this.not()];
    while (this.kw('and')) {
      this.pos += 1;
      es.push(this.not());
    }
    return es.length === 1 ? es[0] : { k: 'bool', op: 'and', es };
  }

  private not(): Expr {
    if (this.kw('not')) {
      this.pos += 1;
      return { k: 'un', op: 'not', e: this.not() };
    }
    return this.comparison();
  }

  private comparison(): Expr {
    const first = this.add();
    const rest: { op: string; e: Expr }[] = [];
    for (;;) {
      const t = this.peek();
      if (!t) break;
      let op: string | null = null;
      if (t.k === 'op' && CMP_OPS.has(t.v)) {
        op = t.v;
        this.pos += 1;
      } else if (t.k === 'name' && t.v === 'in') {
        op = 'in';
        this.pos += 1;
      } else if (t.k === 'name' && t.v === 'not' && this.kw('in', 1)) {
        op = 'not in';
        this.pos += 2;
      } else if (t.k === 'name' && t.v === 'is') {
        this.pos += 1;
        if (this.kw('not')) {
          this.pos += 1;
          op = 'is not';
        } else op = 'is';
      }
      if (!op) break;
      rest.push({ op, e: this.add() });
    }
    return rest.length === 0 ? first : { k: 'cmp', first, rest };
  }

  private add(): Expr {
    let l = this.mul();
    while (this.op('+') || this.op('-')) {
      const op = this.peek()!.v;
      this.pos += 1;
      l = { k: 'bin', op, l, r: this.mul() };
    }
    return l;
  }

  private mul(): Expr {
    let l = this.unary();
    while (this.op('*') || this.op('/') || this.op('//') || this.op('%')) {
      const op = this.peek()!.v;
      this.pos += 1;
      l = { k: 'bin', op, l, r: this.unary() };
    }
    return l;
  }

  private unary(): Expr {
    if (this.op('-') || this.op('+')) {
      const op = this.peek()!.v as '-' | '+';
      this.pos += 1;
      return { k: 'un', op, e: this.unary() };
    }
    return this.power();
  }

  private power(): Expr {
    const base = this.postfix();
    if (this.op('**')) {
      this.pos += 1;
      return { k: 'bin', op: '**', l: base, r: this.unary() };
    }
    return base;
  }

  private postfix(): Expr {
    let e = this.atom();
    for (;;) {
      if (this.op('(')) {
        this.pos += 1;
        const args: Expr[] = [];
        while (!this.op(')')) {
          if (this.done) throw new JavaUnsupported('")" fehlt');
          // keyword arguments (end=…, sep=…) are not part of an expression
          if (this.peek()?.k === 'name' && this.op('=', 1)) throw new JavaUnsupported('Schlüsselwort-Argument');
          args.push(this.ternary());
          if (!this.op(',')) break;
          this.pos += 1;
        }
        this.expectOp(')');
        e = { k: 'call', f: e, args };
      } else if (this.op('[')) {
        this.pos += 1;
        e = this.subscript(e);
      } else if (this.op('.')) {
        this.pos += 1;
        const n = this.peek();
        if (!n || n.k !== 'name') throw new JavaUnsupported('Name nach "." erwartet');
        this.pos += 1;
        e = { k: 'attr', o: e, name: n.v };
      } else break;
    }
    return e;
  }

  private subscript(o: Expr): Expr {
    let lo: Expr | undefined;
    if (!this.op(':')) {
      lo = this.ternary();
      if (this.op(',')) {
        // m[0, 1] = m[0][1]
        let e: Expr = { k: 'sub', o, i: lo };
        while (this.op(',')) {
          this.pos += 1;
          e = { k: 'sub', o: e, i: this.ternary() };
        }
        this.expectOp(']');
        return e;
      }
    }
    if (this.op(':')) {
      this.pos += 1;
      const hi = this.op(']') ? undefined : this.ternary();
      if (this.op(':')) throw new JavaUnsupported('Schrittweite im Ausschnitt');
      this.expectOp(']');
      return { k: 'slice', o, lo, hi };
    }
    this.expectOp(']');
    return { k: 'sub', o, i: lo! };
  }

  private atom(): Expr {
    const t = this.peek();
    if (!t) throw new JavaUnsupported('Ausdruck endet zu früh');
    this.pos += 1;
    if (t.k === 'num') return { k: 'num', v: t.v };
    if (t.k === 'str') {
      let v = decodeString(t.v);
      while (this.peek()?.k === 'str') {
        v += decodeString(this.peek()!.v);
        this.pos += 1;
      }
      return { k: 'str', v };
    }
    if (t.k === 'name') {
      if (t.v === 'True' || t.v === 'False' || t.v === 'None') return { k: 'const', v: t.v };
      if (t.v === 'lambda') throw new JavaUnsupported('lambda');
      return { k: 'name', v: t.v };
    }
    if (t.v === '(') {
      if (this.op(')')) {
        this.pos += 1;
        return { k: 'tuple', es: [] };
      }
      const first = this.ternary();
      if (this.op(',')) {
        const es = [first];
        while (this.op(',')) {
          this.pos += 1;
          if (this.op(')')) break;
          es.push(this.ternary());
        }
        this.expectOp(')');
        return { k: 'tuple', es };
      }
      this.expectOp(')');
      return first;
    }
    if (t.v === '[' || t.v === '{') {
      const close = t.v === '[' ? ']' : '}';
      const kind = t.v === '[' ? 'list' : 'set';
      if (this.op(close)) {
        this.pos += 1;
        return { k: kind, es: [] };
      }
      const first = this.ternary();
      if (kind === 'list' && this.kw('for')) {
        this.pos += 1;
        const v = this.peek();
        if (!v || v.k !== 'name') throw new JavaUnsupported('Schleifenvariable erwartet');
        this.pos += 1;
        if (!this.kw('in')) throw new JavaUnsupported('in erwartet');
        this.pos += 1;
        const iter = this.or();
        if (this.kw('if')) throw new JavaUnsupported('Bedingung in Listenausdruck');
        this.expectOp(']');
        return { k: 'comp', elt: first, v: v.v, iter };
      }
      const es = [first];
      while (this.op(',')) {
        this.pos += 1;
        if (this.op(close)) break;
        es.push(this.ternary());
      }
      this.expectOp(close);
      return { k: kind, es };
    }
    throw new JavaUnsupported(`unerwartet: ${t.v}`);
  }
}

/** Reads an expression text (as `translateExpression` writes it). Throws JavaUnsupported. */
export function parseExpr(src: string): Expr {
  const toks = lexPython(src);
  if (!toks || toks.length === 0) throw new JavaUnsupported(`nicht lesbar: ${src}`);
  const p = new Parser(toks);
  const e = p.top();
  if (!p.done) throw new JavaUnsupported(`Rest nach dem Ausdruck: ${src}`);
  return e;
}

// ---------------------------------------------------------------------------
// Writing Java
// ---------------------------------------------------------------------------

export interface FnSig {
  name: string; // Java name
  params: JT[];
  ret: JT;
}

/** What expressions need to know about the program around them. */
export interface ExprEnv {
  vars: Map<string, JT>;
  fns: Map<string, FnSig>;
  /** Java classes / helper fields the generated program needs. */
  needs: Set<'Scanner' | 'Random' | 'Arrays' | 'ArrayList' | 'Collections' | 'List'>;
  /** Lines that have to run before the statement (prompts of input). */
  pre: string[];
  /** A variable of unknown type was used next to a known type. */
  hint(name: string, t: JT): void;
  /** What the hints say so far: a variable that is still unknown takes its hinted type (so `a % b` also types a once b is known). */
  hints?: Map<string, JT>;
}

export interface JExpr {
  code: string;
  t: JT;
  /** precedence of the outermost operator, see P */
  p: number;
  /** `str(x)`: the inner expression (so that "a" + str(x) can read "a" + x) */
  strArg?: JExpr;
}

const P = { TERN: 1, OR: 2, AND: 3, EQ: 4, REL: 5, ADD: 6, MUL: 7, UNARY: 8, ATOM: 9 };

const wrap = (e: JExpr, min: number): string => (e.p >= min ? e.code : `(${e.code})`);
const atom = (code: string, t: JT): JExpr => ({ code, t, p: P.ATOM });

function isDefaultLiteral(e: Expr): boolean {
  return (
    (e.k === 'num' && Number(e.v) === 0) ||
    (e.k === 'const' && (e.v === 'False' || e.v === 'None')) ||
    (e.k === 'str' && e.v === '')
  );
}

function literalType(e: Expr): JT {
  if (e.k === 'num') return /[.eE]/.test(e.v) ? T.double : T.int;
  if (e.k === 'str') return T.String;
  if (e.k === 'const') return e.v === 'None' ? T.unknown : T.boolean;
  return T.unknown;
}

/** `[0] * n` and `[[0] * n for _ in range(m)]`: dimensions and the element type, or null. */
function arrayCreation(e: Expr, env: ExprEnv): { dims: string[]; elem: JT } | null {
  if (e.k === 'bin' && e.op === '*' && e.l.k === 'list' && e.l.es.length === 1 && isDefaultLiteral(e.l.es[0])) {
    const n = emit(e.r, env);
    if (n.t.k !== 'int' && n.t.k !== 'unknown') throw new JavaUnsupported('Länge ist keine Ganzzahl');
    return { dims: [n.code], elem: literalType(e.l.es[0]) };
  }
  if (e.k === 'comp' && e.v === '_' && e.iter.k === 'call' && e.iter.f.k === 'name' && e.iter.f.v === 'range' && e.iter.args.length === 1) {
    const inner = arrayCreation(e.elt, env);
    if (!inner) return null;
    return { dims: [emit(e.iter.args[0], env).code, ...inner.dims], elem: inner.elem };
  }
  return null;
}

export function arrayType(elem: JT, dims: number): JT {
  let t: JT = elem;
  for (let i = 0; i < dims; i++) t = { k: 'arr', e: t };
  return t;
}

/** Type of an expression without writing it (used while the types of the variables are collected). */
export function typeOfExpr(e: Expr, env: ExprEnv): JT {
  const saved = env.pre.length;
  const savedNeeds = new Set(env.needs);
  try {
    return emit(e, env).t;
  } catch (err) {
    if (err instanceof JavaUnsupported) return T.unknown;
    throw err;
  } finally {
    env.pre.length = saved;
    env.needs.clear();
    for (const n of savedNeeds) env.needs.add(n);
  }
}

/**
 * Name of a helper that writes a double the way Java and Python do (`36.0`, not `36`). Only set for targets whose own
 * conversion differs (C#); null keeps plain Java text.
 */
let doubleText: string | null = null;
export function withDoubleText<T>(name: string | undefined, fn: () => T): T {
  const saved = doubleText;
  doubleText = name ?? null;
  try {
    return fn();
  } finally {
    doubleText = saved;
  }
}
/** A double that becomes text: through the helper when there is one. */
export function textOfDouble(x: { code: string; t: JT; p: number }): { code: string; t: JT; p: number } {
  return doubleText && x.t.k === 'double' ? { code: `${doubleText}(${x.code})`, t: T.String, p: P.ATOM } : x;
}

function nameType(env: ExprEnv, v: string): JT {
  const known = env.vars.get(v);
  if (known && known.k !== 'unknown') return known;
  const hinted = env.hints?.get(v);
  return hinted && hinted.k !== 'unknown' ? hinted : known ?? T.unknown;
}

function numeric(l: JExpr, r: JExpr, env: ExprEnv, lE: Expr, rE: Expr): JT {
  if (l.code === 'null' || r.code === 'null') throw new JavaUnsupported('Rechnen mit None');
  for (const [x, ex] of [[l, lE], [r, rE]] as const) {
    if (!(isNum(x.t) || isUnknown(x.t))) throw new JavaUnsupported('Rechnen mit einem Wert, der keine Zahl ist');
    void ex;
  }
  if (isUnknown(l.t) && lE.k === 'name' && isNum(r.t)) env.hint(lE.v, r.t);
  if (isUnknown(r.t) && rE.k === 'name' && isNum(l.t)) env.hint(rE.v, l.t);
  if (isUnknown(l.t) && isUnknown(r.t)) return T.unknown;
  return unify(isUnknown(l.t) ? r.t : l.t, isUnknown(r.t) ? l.t : r.t);
}

function boolOperand(x: JExpr, e: Expr, env: ExprEnv): string {
  if (x.code === 'null') throw new JavaUnsupported('None als Wahrheitswert');
  if (x.t.k !== 'boolean' && x.t.k !== 'unknown') throw new JavaUnsupported('Bedingung ist kein Wahrheitswert');
  if (x.t.k === 'unknown' && e.k === 'name') env.hint(e.v, T.boolean);
  return x.code;
}

function emitList(e: { es: Expr[] }, env: ExprEnv, want: 'arr' | 'list'): JExpr {
  const items = e.es.map((x) => emit(x, env));
  const elem = items.reduce<JT>((a, x) => unify(a, x.t), T.unknown);
  for (const x of items) {
    if (x.code === 'null' && elem.k !== 'String' && elem.k !== 'arr' && elem.k !== 'list') throw new JavaUnsupported('None in einer Liste von Zahlen');
    // [1, 2.5] is a list of doubles; text next to numbers cannot be stored in one array
    if (elem.k === 'double' && x.t.k === 'int') continue;
    checkAssignable(x.t, elem, true);
  }
  const t: JT = { k: want, e: elem };
  if (want === 'arr') {
    if (items.length === 0) throw new JavaUnsupported('leeres Array ohne Länge');
    return { code: `new ${typeName(settle(elem))}[]{${items.map((x) => x.code).join(', ')}}`, t, p: P.ATOM };
  }
  env.needs.add('ArrayList');
  if (items.length === 0) return { code: 'new ArrayList<>()', t, p: P.ATOM };
  env.needs.add('Arrays');
  return { code: `new ArrayList<>(Arrays.asList(${items.map((x) => x.code).join(', ')}))`, t, p: P.ATOM };
}

/** Writes `e` as Java. `want` says whether a list literal becomes an array or an ArrayList. */
export function emit(e: Expr, env: ExprEnv, want: 'arr' | 'list' = 'arr'): JExpr {
  switch (e.k) {
    case 'num': {
      if (/^\d+$/.test(e.v)) {
        const big = BigInt(e.v) > 2147483647n;
        if (BigInt(e.v) > 9223372036854775807n) throw new JavaUnsupported('Zahl zu groß');
        return big ? atom(`${e.v}L`, T.long) : atom(e.v, T.int);
      }
      let v = e.v;
      if (v.startsWith('.')) v = `0${v}`;
      if (/\.$/.test(v)) v = `${v}0`;
      v = v.replace(/\.([eE])/, '.0$1');
      return atom(v, T.double);
    }
    case 'str':
      return atom(javaString(e.v), T.String);
    case 'const':
      return atom(e.v === 'True' ? 'true' : e.v === 'False' ? 'false' : 'null', e.v === 'None' ? T.unknown : T.boolean);
    case 'name':
      return atom(javaName(e.v), nameType(env, e.v));
    case 'un': {
      const x = emit(e.e, env);
      if (x.code === 'null') throw new JavaUnsupported('None in einer Rechnung');
      if (e.op === 'not') {
        boolOperand(x, e.e, env);
        return { code: `!${wrap(x, P.UNARY)}`, t: T.boolean, p: P.UNARY };
      }
      if (!(isNum(x.t) || isUnknown(x.t))) throw new JavaUnsupported('Vorzeichen vor einem Wert, der keine Zahl ist');
      const inner = wrap(x, P.UNARY);
      // "- -1" must not turn into the decrement operator "--1"
      return { code: `${e.op}${/^[-+]/.test(inner) ? `(${inner})` : inner}`, t: x.t, p: P.UNARY };
    }
    case 'bool': {
      // "x == 1 oder 2 oder 3": the bare values after a comparison compare with the same left side
      let lastCmp: Extract<Expr, { k: 'cmp' }> | null = null;
      const expanded = e.es.map((x): Expr => {
        if (lastCmp && (x.k === 'num' || x.k === 'str')) {
          return { k: 'cmp', first: lastCmp.first, rest: [{ op: lastCmp.rest[0].op, e: x }] };
        }
        lastCmp = x.k === 'cmp' && x.rest.length === 1 && (x.rest[0].op === '==' || x.rest[0].op === '!=') ? x : null;
        return x;
      });
      const parts = expanded.map((x) => {
        const j = emit(x, env);
        return wrap({ ...j, code: boolOperand(j, x, env) }, e.op === 'and' ? P.EQ : P.AND);
      });
      return { code: parts.join(e.op === 'and' ? ' && ' : ' || '), t: T.boolean, p: e.op === 'and' ? P.AND : P.OR };
    }
    case 'ifexp': {
      const c = emit(e.c, env);
      boolOperand(c, e.c, env);
      const a = emit(e.a, env);
      const b = emit(e.b, env);
      return { code: `${wrap(c, P.OR)} ? ${wrap(a, P.TERN)} : ${wrap(b, P.TERN)}`, t: unify(a.t, b.t), p: P.TERN };
    }
    case 'bin':
      return emitBinary(e, env);
    case 'cmp':
      return emitCompare(e, env);
    case 'call':
      return emitCall(e, env);
    case 'attr': {
      if (e.o.k === 'name' && e.o.v === 'math' && e.name === 'pi') return atom('Math.PI', T.double);
      throw new JavaUnsupported(`Attribut ${e.name}`);
    }
    case 'sub': {
      const o = emit(e.o, env);
      const i = emit(e.i, env);
      if (i.code === 'null' || o.code === 'null') throw new JavaUnsupported('None als Index');
      if (!(i.t.k === 'int' || isUnknown(i.t))) throw new JavaUnsupported('Index ist keine Ganzzahl');
      if (isUnknown(i.t) && e.i.k === 'name') env.hint(e.i.v, T.int);
      // a[-1]: last element
      const index = e.i.k === 'un' && e.i.op === '-' && e.i.e.k === 'num'
        ? `${wrap(o, P.ATOM)}${o.t.k === 'list' ? '.size()' : o.t.k === 'String' ? '.length()' : '.length'} - ${e.i.e.v}`
        : i.code;
      if (o.t.k === 'String') return atom(`String.valueOf(${wrap(o, P.ATOM)}.charAt(${index}))`, T.String);
      if (o.t.k === 'list') return atom(`${wrap(o, P.ATOM)}.get(${index})`, o.t.e);
      if (o.t.k === 'arr') return atom(`${wrap(o, P.ATOM)}[${index}]`, o.t.e);
      if (isUnknown(o.t) && e.o.k === 'name') {
        env.hint(e.o.v, { k: 'arr', e: T.unknown });
        return atom(`${wrap(o, P.ATOM)}[${index}]`, T.unknown);
      }
      throw new JavaUnsupported('Index auf einem Wert, der kein Array ist');
    }
    case 'slice': {
      const o = emit(e.o, env);
      if (o.t.k !== 'String') throw new JavaUnsupported('Ausschnitt nur bei Text');
      const lo = e.lo ? emit(e.lo, env).code : '0';
      return atom(e.hi ? `${wrap(o, P.ATOM)}.substring(${lo}, ${emit(e.hi, env).code})` : `${wrap(o, P.ATOM)}.substring(${lo})`, T.String);
    }
    case 'list':
    case 'set':
    case 'tuple':
      return emitList(e, env, want);
    case 'comp': {
      const created = arrayCreation(e, env);
      if (!created) throw new JavaUnsupported('Listenausdruck');
      return atom(`new ${typeName(created.elem)}${created.dims.map((d) => `[${d}]`).join('')}`, arrayType(created.elem, created.dims.length));
    }
  }
}

function emitBinary(e: Extract<Expr, { k: 'bin' }>, env: ExprEnv): JExpr {
  if (e.op === '*') {
    const created = arrayCreation(e, env);
    if (created) {
      return atom(`new ${typeName(created.elem)}${created.dims.map((d) => `[${d}]`).join('')}`, arrayType(created.elem, created.dims.length));
    }
  }
  const l = emit(e.l, env);
  const r = emit(e.r, env);
  switch (e.op) {
    case '+': {
      if (l.t.k === 'String' || r.t.k === 'String') {
        if (l.t.k === 'unknown' && e.l.k === 'name') env.hint(e.l.v, T.String);
        if (r.t.k === 'unknown' && e.r.k === 'name') env.hint(e.r.v, T.String);
        const lc0 = e.l.k === 'call' && l.strArg && r.t.k === 'String' && !r.strArg ? l.strArg : l;
        const rc0 = r.strArg && l.t.k === 'String' ? r.strArg : r;
        const lc = textOfDouble(lc0);
        const rc = textOfDouble(rc0);
        return { code: `${wrap(lc, P.ADD)} + ${wrap(rc, P.MUL)}`, t: T.String, p: P.ADD };
      }
      if (l.t.k === 'list' && r.t.k === 'list') throw new JavaUnsupported('Listen zusammenfügen');
      return { code: `${wrap(l, P.ADD)} + ${wrap(r, P.MUL)}`, t: numeric(l, r, env, e.l, e.r), p: P.ADD };
    }
    case '-':
      return { code: `${wrap(l, P.ADD)} - ${wrap(r, P.MUL)}`, t: numeric(l, r, env, e.l, e.r), p: P.ADD };
    case '*':
      return { code: `${wrap(l, P.MUL)} * ${wrap(r, P.UNARY)}`, t: numeric(l, r, env, e.l, e.r), p: P.MUL };
    case '/':
    case '%': {
      const t = numeric(l, r, env, e.l, e.r);
      return { code: `${wrap(l, P.MUL)} ${e.op} ${wrap(r, P.UNARY)}`, t, p: P.MUL };
    }
    case '//': {
      const t = numeric(l, r, env, e.l, e.r);
      if (t.k === 'double') return atom(`Math.floor(${l.code} / ${r.code})`, T.double);
      return { code: `${wrap(l, P.MUL)} / ${wrap(r, P.UNARY)}`, t, p: P.MUL };
    }
    case '**': {
      const t = numeric(l, r, env, e.l, e.r);
      const wholeResult = (t.k === 'int' || t.k === 'long') && e.r.k === 'num' && /^\d+$/.test(e.r.v);
      const pow = `Math.pow(${l.code}, ${r.code})`;
      return wholeResult ? { code: `(${t.k}) ${pow}`, t, p: P.UNARY } : atom(pow, T.double);
    }
  }
  throw new JavaUnsupported(`Operator ${e.op}`);
}

function emitCompare(e: Extract<Expr, { k: 'cmp' }>, env: ExprEnv): JExpr {
  const parts: JExpr[] = [];
  let left = e.first;
  let leftJ = emit(left, env);
  for (const { op, e: right } of e.rest) {
    const rightJ = emit(right, env);
    parts.push(compareTwo(op, left, leftJ, right, rightJ, env));
    left = right;
    leftJ = rightJ;
  }
  if (parts.length === 1) return parts[0];
  return { code: parts.map((x) => wrap(x, P.EQ)).join(' && '), t: T.boolean, p: P.AND };
}

function isStringish(j: JExpr, e: Expr): boolean {
  return j.t.k === 'String' || e.k === 'str';
}

function compareTwo(op: string, le: Expr, l: JExpr, re: Expr, r: JExpr, env: ExprEnv): JExpr {
  const bool = (code: string, p: number): JExpr => ({ code, t: T.boolean, p });
  if (op === 'is' || op === 'is not') {
    if (!(re.k === 'const' && re.v === 'None')) throw new JavaUnsupported('"is" nur mit None');
    return bool(`${wrap(l, P.REL)} ${op === 'is' ? '==' : '!='} null`, P.EQ);
  }
  if (op === 'in' || op === 'not in') {
    const negate = op === 'not in';
    const not = (j: JExpr): JExpr => (negate ? { code: `!${wrap(j, P.UNARY)}`, t: T.boolean, p: P.UNARY } : j);
    if (re.k === 'tuple' || re.k === 'list' || re.k === 'set') {
      if (re.es.length === 0) return bool(negate ? 'true' : 'false', P.ATOM);
      const items = re.es.map((x) => emit(x, env));
      const tests = items.map((x, i) => compareTwo('==', le, l, re.es[i], x, env));
      const joined: JExpr = tests.length === 1 ? tests[0] : { code: tests.map((x) => wrap(x, P.AND)).join(' || '), t: T.boolean, p: P.OR };
      return not(negate && joined.p < P.UNARY ? { ...joined, code: `(${joined.code})`, p: P.ATOM } : joined);
    }
    if (r.t.k === 'String') return not(atom(`${wrap(r, P.ATOM)}.contains(${l.code})`, T.boolean));
    if (r.t.k === 'list') return not(atom(`${wrap(r, P.ATOM)}.contains(${l.code})`, T.boolean));
    if (r.t.k === 'arr') {
      env.needs.add('Arrays');
      const isObj = r.t.e.k === 'String';
      return not(
        atom(
          isObj
            ? `Arrays.asList(${r.code}).contains(${l.code})`
            : `Arrays.stream(${r.code}).anyMatch(e__ -> e__ == ${wrap(l, P.REL)})`,
          T.boolean,
        ),
      );
    }
    throw new JavaUnsupported('"in" mit unbekanntem Typ');
  }
  const isNone = (x: Expr) => x.k === 'const' && x.v === 'None';
  if ((op === '==' || op === '!=') && (isNone(le) || isNone(re))) {
    const other = isNone(le) ? r : l;
    const otherE = isNone(le) ? re : le;
    if (isNone(otherE)) return bool(op === '==' ? 'true' : 'false', P.ATOM);
    if (!(other.t.k === 'String' || other.t.k === 'arr' || other.t.k === 'list' || other.t.k === 'unknown')) throw new JavaUnsupported('None mit einer Zahl verglichen');
    return bool(`${wrap(other, P.REL)} ${op} null`, P.EQ);
  }
  const stringCompare = isStringish(l, le) || isStringish(r, re);
  if (op === '==' || op === '!=') {
    if (stringCompare) {
      if (!(l.t.k === 'String' || l.t.k === 'unknown') || !(r.t.k === 'String' || r.t.k === 'unknown')) {
        throw new JavaUnsupported('Text mit Zahl verglichen');
      }
      if (l.t.k === 'unknown' && le.k === 'name') env.hint(le.v, T.String);
      if (r.t.k === 'unknown' && re.k === 'name') env.hint(re.v, T.String);
      const call = le.k === 'str' ? `${l.code}.equals(${r.code})` : `${wrap(l, P.ATOM)}.equals(${r.code})`;
      return op === '==' ? atom(call, T.boolean) : { code: `!${call}`, t: T.boolean, p: P.UNARY };
    }
    if (l.t.k === 'boolean' || r.t.k === 'boolean') {
      if (!(l.t.k === 'boolean' || l.t.k === 'unknown') || !(r.t.k === 'boolean' || r.t.k === 'unknown')) throw new JavaUnsupported('Wahrheitswert mit Zahl verglichen');
    } else if (!((isNum(l.t) || isUnknown(l.t) || l.t.k === 'arr' || l.t.k === 'list') && (isNum(r.t) || isUnknown(r.t) || r.t.k === 'arr' || r.t.k === 'list'))) {
      throw new JavaUnsupported('Vergleich nicht möglich');
    }
    // a list or an array is never equal to a number
    const coll = (t: JT) => t.k === 'arr' || t.k === 'list';
    if (coll(l.t) !== coll(r.t) && !isUnknown(l.t) && !isUnknown(r.t)) throw new JavaUnsupported('Liste mit Zahl verglichen');
    if (isUnknown(l.t) && le.k === 'name' && (isNum(r.t) || r.t.k === 'boolean')) env.hint(le.v, r.t);
    if (isUnknown(r.t) && re.k === 'name' && (isNum(l.t) || l.t.k === 'boolean')) env.hint(re.v, l.t);
    // `x == None` in a generated condition
    return bool(`${wrap(l, P.REL)} ${op} ${wrap(r, P.REL)}`, P.EQ);
  }
  if (stringCompare) {
    if (!(l.t.k === 'String' && r.t.k === 'String')) throw new JavaUnsupported('Text mit Zahl verglichen');
    return bool(`${wrap(l, P.ATOM)}.compareTo(${r.code}) ${op} 0`, P.REL);
  }
  if (l.code === 'null' || r.code === 'null') throw new JavaUnsupported('Vergleich mit None');
  if (!((isNum(l.t) || isUnknown(l.t)) && (isNum(r.t) || isUnknown(r.t)))) throw new JavaUnsupported('Vergleich nicht möglich');
  if (isUnknown(l.t) && le.k === 'name' && isNum(r.t)) env.hint(le.v, r.t);
  if (isUnknown(r.t) && re.k === 'name' && isNum(l.t)) env.hint(re.v, l.t);
  return bool(`${wrap(l, P.ADD)} ${op} ${wrap(r, P.ADD)}`, P.REL);
}

function need1(args: Expr[], name: string): Expr {
  if (args.length !== 1) throw new JavaUnsupported(`${name} mit ${args.length} Argumenten`);
  return args[0];
}

function toInt(x: JExpr): JExpr {
  if (x.t.k === 'int') return x;
  if (x.t.k === 'String') return { code: `Integer.parseInt(${wrap(x, P.ATOM)}.trim())`, t: T.int, p: P.ATOM };
  if (x.t.k === 'boolean') throw new JavaUnsupported('int(Wahrheitswert)');
  return { code: `(int) ${wrap(x, P.UNARY)}`, t: T.int, p: P.UNARY };
}

function emitCall(e: Extract<Expr, { k: 'call' }>, env: ExprEnv): JExpr {
  const f = e.f;
  if (f.k === 'name') {
    const user = env.fns.get(f.v);
    if (user) {
      const args = e.args.map((a, i) => {
        const j = emit(a, env, 'arr');
        const want = user.params[i];
        if (want && j.t.k === 'unknown' && a.k === 'name') env.hint(a.v, want);
        // Java narrows nothing by itself: a double cannot go into an int parameter, text not into a number
        if (want && want.k !== 'unknown' && j.t.k !== 'unknown') {
          const num = (t: JT) => t.k === 'int' || t.k === 'long' || t.k === 'double';
          if (num(want) && num(j.t)) {
            const rank = (t: JT) => (t.k === 'int' ? 0 : t.k === 'long' ? 1 : 2);
            if (rank(j.t) > rank(want)) throw new JavaUnsupported(`Argument ${i + 1} von ${f.v}(…) hat einen anderen Typ als der Parameter`);
          } else if (want.k !== j.t.k && !(want.k === 'String' && false)) {
            if (!(want.k === 'arr' || want.k === 'list') || !(j.t.k === 'arr' || j.t.k === 'list')) throw new JavaUnsupported(`Argument ${i + 1} von ${f.v}(…) hat einen anderen Typ als der Parameter`);
          }
        }
        return j.code;
      });
      if (e.args.length !== user.params.length) throw new JavaUnsupported(`${f.v}(…) braucht ${user.params.length} Argument(e), hier stehen ${e.args.length}`);
      return atom(`${user.name}(${args.join(', ')})`, user.ret);
    }
    return emitBuiltin(f.v, e.args, env);
  }
  if (f.k === 'attr') {
    if (f.o.k === 'name' && f.o.v === 'math') return emitBuiltin(`math.${f.name}`, e.args, env);
    if (f.o.k === 'name' && f.o.v === 'random') return emitBuiltin(`random.${f.name}`, e.args, env);
    return emitMethod(f.o, f.name, e.args, env);
  }
  throw new JavaUnsupported('Aufruf');
}

function emitBuiltin(name: string, args: Expr[], env: ExprEnv): JExpr {
  const one = () => emit(need1(args, name), env);
  switch (name) {
    case 'len': {
      const x = one();
      const a = args[0];
      if (x.t.k === 'String') return atom(`${wrap(x, P.ATOM)}.length()`, T.int);
      if (x.t.k === 'list') return atom(`${wrap(x, P.ATOM)}.size()`, T.int);
      if (x.t.k === 'arr') return atom(`${wrap(x, P.ATOM)}.length`, T.int);
      if (a.k === 'name') env.hint(a.v, { k: 'arr', e: T.unknown });
      if (isUnknown(x.t)) return atom(`${wrap(x, P.ATOM)}.length`, T.int);
      throw new JavaUnsupported('len() von einem Wert ohne Länge');
    }
    case 'int':
      return toInt(one());
    case 'float': {
      const x = one();
      if (x.t.k === 'String') return atom(`Double.parseDouble(${wrap(x, P.ATOM)}.trim())`, T.double);
      if (x.t.k === 'double') return x;
      if (isNum(x.t) || isUnknown(x.t)) return { code: `(double) ${wrap(x, P.UNARY)}`, t: T.double, p: P.UNARY };
      throw new JavaUnsupported('float() von diesem Wert');
    }
    case 'str': {
      const x = one();
      if (x.t.k === 'String') return x;
      if (doubleText && x.t.k === 'double') return { ...textOfDouble(x), strArg: x };
      return { code: `String.valueOf(${x.code})`, t: T.String, p: P.ATOM, strArg: x };
    }
    case 'input': {
      if (args.length > 1) throw new JavaUnsupported('input mit mehreren Argumenten');
      env.needs.add('Scanner');
      if (args.length === 1) {
        const prompt = emit(args[0], env);
        if (prompt.t.k !== 'String') throw new JavaUnsupported('Eingabetext ist kein Text');
        env.pre.push(`System.out.print(${prompt.code});`);
      }
      return atom('scanner.nextLine()', T.String);
    }
    case 'abs': {
      const x = one();
      if (!(isNum(x.t) || isUnknown(x.t))) throw new JavaUnsupported('abs() von einem Wert, der keine Zahl ist');
      return atom(`Math.abs(${x.code})`, x.t);
    }
    case 'max':
    case 'min': {
      if (args.length < 2) throw new JavaUnsupported(`${name}() einer Liste`);
      const js = args.map((a) => emit(a, env));
      if (!js.every((j) => isNum(j.t) || isUnknown(j.t))) throw new JavaUnsupported(`${name}() mit Werten, die keine Zahlen sind`);
      const t = js.reduce<JT>((acc, j) => unify(acc, j.t), T.unknown);
      const fn = `Math.${name}`;
      return atom(js.slice(1).reduce((acc, j) => `${fn}(${acc}, ${j.code})`, js[0].code), t);
    }
    case 'round': {
      if (args.length === 2 && args[1].k === 'num' && /^\d+$/.test(args[1].v)) {
        const x = emit(args[0], env);
        const scale = `1${'0'.repeat(Number(args[1].v))}`;
        return atom(`Math.round(${wrap(x, P.MUL)} * ${scale}) / ${scale}.0`, T.double);
      }
      const x = one();
      if (x.t.k === 'int') return x;
      return { code: `(int) Math.round(${x.code})`, t: T.int, p: P.UNARY };
    }
    case 'pow':
    case 'math.pow': {
      if (args.length !== 2) throw new JavaUnsupported('pow braucht zwei Argumente');
      return emitBinary({ k: 'bin', op: '**', l: args[0], r: args[1] }, env);
    }
    case 'math.sqrt': {
      const x = one();
      if (!(isNum(x.t) || isUnknown(x.t))) throw new JavaUnsupported('sqrt() von einem Wert, der keine Zahl ist');
      return atom(`Math.sqrt(${x.code})`, T.double);
    }
    case 'math.floor':
    case 'math.ceil': {
      const x = one();
      if (!(isNum(x.t) || isUnknown(x.t))) throw new JavaUnsupported('Runden eines Werts, der keine Zahl ist');
      return { code: `(int) Math.${name.slice(5)}(${x.code})`, t: T.int, p: P.UNARY };
    }
    case 'random.random':
      return atom('Math.random()', T.double);
    case 'random.randint': {
      if (args.length !== 2) throw new JavaUnsupported('randint braucht zwei Argumente');
      const a = emit(args[0], env);
      const b = emit(args[1], env);
      env.needs.add('Random');
      if (a.code === '0') return atom(`random.nextInt(${wrap(b, P.ADD)} + 1)`, T.int);
      return { code: `random.nextInt(${b.code} - ${wrap(a, P.MUL)} + 1) + ${wrap(a, P.MUL)}`, t: T.int, p: P.ADD };
    }
  }
  throw new JavaUnsupported(`Es gibt kein Struktogramm „${name}“ und keine eingebaute Funktion mit diesem Namen`);
}

const STRING_METHODS: Record<string, string> = {
  upper: 'toUpperCase', lower: 'toLowerCase', strip: 'trim', lstrip: 'stripLeading', rstrip: 'stripTrailing',
  startswith: 'startsWith', endswith: 'endsWith', isdigit: '', isalpha: '', capitalize: '',
};

function emitMethod(oE: Expr, name: string, args: Expr[], env: ExprEnv): JExpr {
  const o = emit(oE, env);
  const a = args.map((x) => emit(x, env));
  const self = wrap(o, P.ATOM);
  if (o.t.k === 'String') {
    switch (name) {
      case 'upper':
      case 'lower':
      case 'strip':
        return atom(`${self}.${STRING_METHODS[name]}()`, T.String);
      case 'startswith':
      case 'endswith':
        return atom(`${self}.${STRING_METHODS[name]}(${a[0]?.code ?? ''})`, T.boolean);
      case 'replace':
        if (a.length !== 2) throw new JavaUnsupported('replace braucht zwei Argumente');
        return atom(`${self}.replace(${a[0].code}, ${a[1].code})`, T.String);
      case 'find':
        return atom(`${self}.indexOf(${a[0]?.code ?? ''})`, T.int);
      case 'isdigit':
        return atom(`(!${self}.isEmpty() && ${self}.chars().allMatch(Character::isDigit))`, T.boolean);
      case 'isalpha':
        return atom(`(!${self}.isEmpty() && ${self}.chars().allMatch(Character::isLetter))`, T.boolean);
      case 'split':
        if (a.length === 0) return atom(`${self}.trim().split("\\\\s+")`, { k: 'arr', e: T.String });
        env.needs.add('Arrays');
        return atom(`${self}.split(java.util.regex.Pattern.quote(${a[0].code}))`, { k: 'arr', e: T.String });
    }
    throw new JavaUnsupported(`Text-Methode ${name}`);
  }
  if (o.t.k === 'list') {
    switch (name) {
      case 'pop':
        return atom(a.length === 0 ? `${self}.remove(${self}.size() - 1)` : `${self}.remove(${a[0].code})`, o.t.e);
      case 'index':
        return atom(`${self}.indexOf(${a[0]?.code ?? ''})`, T.int);
      case 'copy':
        env.needs.add('ArrayList');
        return atom(`new ArrayList<>(${self})`, o.t);
      case 'count':
        env.needs.add('Collections');
        return atom(`Collections.frequency(${self}, ${a[0]?.code ?? ''})`, T.int);
    }
  }
  throw new JavaUnsupported(`Methode ${name}`);
}

/** Statement-like method calls (sort, append, …); returns Java statements. */
export function emitMethodStatement(oE: Expr, name: string, args: Expr[], env: ExprEnv): string[] {
  const o = emit(oE, env);
  const a = args.map((x) => emit(x, env, 'arr'));
  const self = wrap(o, P.ATOM);
  const isList = o.t.k === 'list';
  const isArr = o.t.k === 'arr';
  switch (name) {
    case 'append':
    case 'add':
      if (isList && a.length === 1) {
        const elem = o.t.k === 'list' ? o.t.e : T.unknown;
        // an int in a list of doubles needs the cast, everything else must match
        if (elem.k === 'double' && a[0].t.k === 'int') return [`${self}.add((double) ${wrap(a[0], P.UNARY)});`];
        checkAssignable(a[0].t, elem, true);
        return [`${self}.add(${a[0].code});`];
      }
      break;
    case 'insert':
      if (isList && a.length === 2) return [`${self}.add(${a[0].code}, ${a[1].code});`];
      break;
    case 'extend':
      if (isList && a.length === 1) return [`${self}.addAll(${a[0].code});`];
      break;
    case 'remove':
      if (isList && a.length === 1) return [`${self}.remove(${a[0].t.k === 'int' ? `Integer.valueOf(${a[0].code})` : a[0].code});`];
      break;
    case 'clear':
      if (isList) return [`${self}.clear();`];
      break;
    case 'pop':
      if (isList) return [`${emitMethod(oE, 'pop', args, env).code};`];
      break;
    case 'sort':
      if (isArr) {
        env.needs.add('Arrays');
        return [`Arrays.sort(${o.code});`];
      }
      if (isList) {
        env.needs.add('Collections');
        return [`Collections.sort(${o.code});`];
      }
      break;
    case 'reverse':
      if (isList) {
        env.needs.add('Collections');
        return [`Collections.reverse(${o.code});`];
      }
      break;
  }
  throw new JavaUnsupported(`Methode ${name}`);
}

/** Names that are called as `x.append(...)`-like growing operations (the variable is a list). */
/** Throws when Java could not store a value of type `value` in something of type `target`. */
export function checkAssignable(value: JT, target: JT, strictString = false): void {
  if (value.k === 'unknown' || target.k === 'unknown') return;
  if (target.k === 'String') {
    if (strictString && value.k !== 'String') throw new JavaUnsupported('Typ passt nicht');
    return;
  }
  const num = (t: JT) => t.k === 'int' || t.k === 'long' || t.k === 'double';
  if (num(target) && num(value)) {
    if (strictString && value.k !== target.k) throw new JavaUnsupported('Typ passt nicht');
    return;
  }
  if (target.k === 'boolean' && value.k === 'boolean') return;
  if ((target.k === 'arr' || target.k === 'list') && (value.k === 'arr' || value.k === 'list')) return;
  throw new JavaUnsupported('Typ passt nicht');
}

export const GROWING_METHODS = new Set(['append', 'add', 'insert', 'extend', 'remove', 'clear', 'pop']);
