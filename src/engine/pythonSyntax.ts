// Minimal Python expression / assignment-target validator.
//
// The Python exporter uses this to guarantee that it never emits a syntactically
// broken line: every translated expression is parsed here first, and anything the
// grammar rejects is turned into a "TODO" comment (plus a warning) instead.
//
// Covers the expression subset that school pseudo-code can reasonably produce:
// names, numbers, strings, lists/tuples/dicts/sets, calls, indexing/slicing,
// attribute access, arithmetic, comparisons, and/or/not and conditional
// expressions. It is intentionally strict – false negatives only cost a comment.

export const PYTHON_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
  'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
  'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
  'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
]);

export type PyTokKind = 'name' | 'num' | 'str' | 'op';
export interface PyTok {
  k: PyTokKind;
  v: string;
  start: number;
  end: number;
}

// Identifiers are deliberately limited to Latin/Greek/Cyrillic letters, ASCII digits and
// combining diacritics. That subset was verified against CPython's own isidentifier()
// for every code point; the few newer letters Python does not know are excluded.
const SAFE_LETTER =
  '(?:[A-Za-z_]|(?![\\u037A\\u1C89\\u1C8A\\uA7CB-\\uA7CF\\uA7D2\\uA7D4\\uA7DA-\\uA7DC\\uA7F1])(?=\\p{L})[\\p{Script=Latin}\\p{Script=Greek}\\p{Script=Cyrillic}])';
const NAME_RE = new RegExp(`${SAFE_LETTER}(?:${SAFE_LETTER}|[0-9\\u0300-\\u036F])*`, 'uy');
const NUM_RE = /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
const OPS3 = ['**=', '//=', '>>=', '<<='];
const OPS2 = ['**', '//', '==', '!=', '<=', '>=', '->', '+=', '-=', '*=', '/=', '%=', '<<', '>>', ':='];
const OPS1 = '+-*/%<>()[]{},.:=~@&|^;';

/** Strict Python tokenizer for a single logical line. Returns null on any illegal character. */
export function lexPython(src: string): PyTok[] | null {
  const out: PyTok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t') {
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      let closed = false;
      while (j < src.length) {
        if (src[j] === '\\') {
          j += 2;
          continue;
        }
        if (src[j] === ch) {
          closed = true;
          break;
        }
        j += 1;
      }
      if (!closed) return null;
      out.push({ k: 'str', v: src.slice(i, j + 1), start: i, end: j + 1 });
      i = j + 1;
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(src[i + 1] ?? ''))) {
      NUM_RE.lastIndex = i;
      const m = NUM_RE.exec(src);
      if (!m) return null;
      const text = m[0];
      // "0815" is a SyntaxError in Python 3.
      if (/^0\d/.test(text) && !/[.eE]/.test(text)) return null;
      const next = src[i + text.length];
      if (next !== undefined && /[\p{L}_]/u.test(next)) return null;
      out.push({ k: 'num', v: text, start: i, end: i + text.length });
      i += text.length;
      continue;
    }
    NAME_RE.lastIndex = i;
    const nm = NAME_RE.exec(src);
    if (nm) {
      out.push({ k: 'name', v: nm[0], start: i, end: i + nm[0].length });
      i += nm[0].length;
      continue;
    }
    const three = src.slice(i, i + 3);
    if (OPS3.includes(three)) {
      out.push({ k: 'op', v: three, start: i, end: i + 3 });
      i += 3;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (OPS2.includes(two)) {
      out.push({ k: 'op', v: two, start: i, end: i + 2 });
      i += 2;
      continue;
    }
    if (OPS1.includes(ch)) {
      out.push({ k: 'op', v: ch, start: i, end: i + 1 });
      i += 1;
      continue;
    }
    return null;
  }
  return out;
}

class Parser {
  private pos = 0;
  constructor(private readonly toks: PyTok[]) {}

  get done(): boolean {
    return this.pos >= this.toks.length;
  }

  private peek(offset = 0): PyTok | undefined {
    return this.toks[this.pos + offset];
  }

  private isOp(v: string, offset = 0): boolean {
    const t = this.peek(offset);
    return !!t && t.k === 'op' && t.v === v;
  }

  private isKw(v: string, offset = 0): boolean {
    const t = this.peek(offset);
    return !!t && t.k === 'name' && t.v === v;
  }

  private eatOp(v: string): boolean {
    if (this.isOp(v)) {
      this.pos += 1;
      return true;
    }
    return false;
  }

  private eatKw(v: string): boolean {
    if (this.isKw(v)) {
      this.pos += 1;
      return true;
    }
    return false;
  }

  private expectOp(v: string): void {
    if (!this.eatOp(v)) throw new Error(`expected ${v}`);
  }

  expression(): void {
    this.ternary();
  }

  /** expression list (tuple without parens), at least one element. */
  expressionList(): void {
    this.expression();
    while (this.eatOp(',')) {
      if (this.done || this.isOp(')') || this.isOp(']')) break;
      this.expression();
    }
  }

  private ternary(): void {
    if (this.isKw('lambda')) throw new Error('lambda');
    this.orExpr();
    if (this.isKw('if')) {
      this.pos += 1;
      this.orExpr();
      if (!this.eatKw('else')) throw new Error('expected else');
      this.ternary();
    }
  }

  private orExpr(): void {
    this.andExpr();
    while (this.eatKw('or')) this.andExpr();
  }

  private andExpr(): void {
    this.notExpr();
    while (this.eatKw('and')) this.notExpr();
  }

  private notExpr(): void {
    if (this.eatKw('not')) {
      this.notExpr();
      return;
    }
    this.comparison();
  }

  private comparison(): void {
    this.bitOr();
    for (;;) {
      const t = this.peek();
      if (!t) return;
      if (t.k === 'op' && ['<', '>', '==', '>=', '<=', '!='].includes(t.v)) {
        this.pos += 1;
        this.bitOr();
        continue;
      }
      if (t.k === 'name' && t.v === 'in') {
        this.pos += 1;
        this.bitOr();
        continue;
      }
      if (t.k === 'name' && t.v === 'not' && this.isKw('in', 1)) {
        this.pos += 2;
        this.bitOr();
        continue;
      }
      if (t.k === 'name' && t.v === 'is') {
        this.pos += 1;
        this.eatKw('not');
        this.bitOr();
        continue;
      }
      return;
    }
  }

  private bitOr(): void {
    this.arith();
    while (this.isOp('|') || this.isOp('&') || this.isOp('^')) {
      this.pos += 1;
      this.arith();
    }
  }

  private arith(): void {
    this.term();
    while (this.isOp('+') || this.isOp('-')) {
      this.pos += 1;
      this.term();
    }
  }

  private term(): void {
    this.factor();
    while (this.isOp('*') || this.isOp('/') || this.isOp('//') || this.isOp('%') || this.isOp('@')) {
      this.pos += 1;
      this.factor();
    }
  }

  private factor(): void {
    if (this.isOp('+') || this.isOp('-') || this.isOp('~')) {
      this.pos += 1;
      this.factor();
      return;
    }
    this.power();
  }

  private power(): void {
    this.primary();
    if (this.eatOp('**')) this.factor();
  }

  /** Returns what the chain ends in, so assignment targets can reject calls/literals. */
  private primary(): { last: 'atom' | 'call' | 'sub' | 'attr'; baseIsName: boolean } {
    const baseIsName = this.peek()?.k === 'name';
    this.atom();
    let last: 'atom' | 'call' | 'sub' | 'attr' = 'atom';
    for (;;) {
      if (this.eatOp('(')) {
        this.arguments();
        this.expectOp(')');
        last = 'call';
      } else if (this.eatOp('[')) {
        this.subscript();
        while (this.eatOp(',')) {
          if (this.isOp(']')) break;
          this.subscript();
        }
        this.expectOp(']');
        last = 'sub';
      } else if (this.eatOp('.')) {
        const t = this.peek();
        if (!t || t.k !== 'name' || PYTHON_KEYWORDS.has(t.v)) throw new Error('attribute');
        this.pos += 1;
        last = 'attr';
      } else {
        return { last, baseIsName };
      }
    }
  }

  private subscript(): void {
    if (!this.isOp(':')) this.expression();
    if (this.eatOp(':')) {
      if (!this.isOp(']') && !this.isOp(':') && !this.isOp(',')) this.expression();
      if (this.eatOp(':')) {
        if (!this.isOp(']') && !this.isOp(',')) this.expression();
      }
    }
  }

  private arguments(): void {
    if (this.isOp(')')) return;
    const keywords = new Set<string>();
    for (;;) {
      const t = this.peek();
      if (t && t.k === 'name' && !PYTHON_KEYWORDS.has(t.v) && this.isOp('=', 1)) {
        if (keywords.has(t.v)) throw new Error('keyword argument repeated');
        keywords.add(t.v);
        this.pos += 2;
        this.expression();
      } else {
        // a positional argument may not follow a keyword argument
        if (keywords.size > 0) throw new Error('positional argument follows keyword argument');
        this.expression();
      }
      if (!this.eatOp(',')) return;
      if (this.isOp(')')) return;
    }
  }

  private atom(): void {
    const t = this.peek();
    if (!t) throw new Error('unexpected end');
    if (t.k === 'num') {
      this.pos += 1;
      return;
    }
    if (t.k === 'str') {
      this.pos += 1;
      while (this.peek()?.k === 'str') this.pos += 1;
      return;
    }
    if (t.k === 'name') {
      if (t.v === 'True' || t.v === 'False' || t.v === 'None') {
        this.pos += 1;
        return;
      }
      if (PYTHON_KEYWORDS.has(t.v)) throw new Error(`keyword ${t.v}`);
      this.pos += 1;
      return;
    }
    if (this.eatOp('(')) {
      if (!this.isOp(')')) this.expressionList();
      this.expectOp(')');
      return;
    }
    if (this.eatOp('[')) {
      if (!this.isOp(']')) {
        this.expression();
        while (this.eatOp(',')) {
          if (this.isOp(']')) break;
          this.expression();
        }
      }
      this.expectOp(']');
      return;
    }
    if (this.eatOp('{')) {
      if (!this.isOp('}')) {
        this.expression();
        if (this.eatOp(':')) {
          this.expression();
          while (this.eatOp(',')) {
            if (this.isOp('}')) break;
            this.expression();
            this.expectOp(':');
            this.expression();
          }
        } else {
          while (this.eatOp(',')) {
            if (this.isOp('}')) break;
            this.expression();
          }
        }
      }
      this.expectOp('}');
      return;
    }
    throw new Error(`unexpected ${t.v}`);
  }

  /** Exactly one assignment target (needed for augmented assignment such as `x += 1`). */
  singleTarget(): void {
    this.target();
  }

  /** Assignment target: name / subscript / attribute chains, optionally comma separated. */
  targetList(): void {
    this.target();
    while (this.eatOp(',')) {
      if (this.done) break;
      this.target();
    }
  }

  private target(): void {
    if (this.eatOp('(')) {
      this.targetList();
      this.expectOp(')');
      return;
    }
    const t = this.peek();
    if (!t || t.k !== 'name' || PYTHON_KEYWORDS.has(t.v)) throw new Error('target');
    const shape = this.primary();
    // The chain must end in a name, subscript or attribute – never in a call.
    if (shape.last === 'call' || !shape.baseIsName) throw new Error('call target');
  }
}

function parseWith(src: string, run: (p: Parser) => void): boolean {
  const toks = lexPython(src);
  if (!toks || toks.length === 0) return false;
  try {
    const p = new Parser(toks);
    run(p);
    return p.done;
  } catch {
    return false;
  }
}

/** True if `src` is a complete, valid Python expression (tuples without parens allowed). */
export function isValidPythonExpression(src: string): boolean {
  return parseWith(src, (p) => p.expressionList());
}

/** True if `src` is ONE expression (no unparenthesised tuple) – required for `if`, `while`, `match`, … */
export function isValidSingleExpression(src: string): boolean {
  return parseWith(src, (p) => p.expression());
}

/** True if `src` is exactly one assignment target (a, a[i], a.b) – no tuples. */
export function isValidSingleTarget(src: string): boolean {
  return parseWith(src, (p) => p.singleTarget());
}

/** True if `src` is a valid assignment target (a, a[i], a.b, a, b, …). */
export function isValidPythonTarget(src: string): boolean {
  return parseWith(src, (p) => p.targetList());
}

/** True if `src` is a call/method-call expression that can stand alone as a statement. */
export function isValidCallStatement(src: string): boolean {
  if (!isValidPythonExpression(src)) return false;
  const toks = lexPython(src);
  if (!toks || toks.length < 3) return false;
  if (toks[0].k !== 'name' || PYTHON_KEYWORDS.has(toks[0].v)) return false;
  if (toks[toks.length - 1].v !== ')') return false;
  // The top-level shape must be primary-with-trailers: no operator at depth 0.
  let depth = 0;
  for (const t of toks) {
    if (t.k === 'op') {
      if ('([{'.includes(t.v)) depth += 1;
      else if (')]}'.includes(t.v)) depth -= 1;
      else if (depth === 0 && t.v !== '.') return false;
    } else if (depth === 0 && t.k === 'name' && PYTHON_KEYWORDS.has(t.v)) {
      return false;
    }
  }
  return true;
}
