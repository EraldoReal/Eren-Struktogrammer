import { describe, expect, it } from 'vitest';
import {
  isValidCallStatement,
  isValidPythonExpression,
  isValidPythonTarget,
} from './pythonSyntax.ts';
import { hasPython, pythonSyntaxErrors } from './testUtils/python.ts';

// Deterministic PRNG so failures are reproducible.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('pythonSyntax validator (unit)', () => {
  it('accepts typical translated school expressions', () => {
    const ok = [
      'a + b * 2',
      'len(arr) - 1',
      '(jahr % 4 == 0 and jahr % 100 != 0) or (jahr % 400 == 0)',
      'not zugang and versuche < 3',
      '"Hallo " + str(x) + "!"',
      'arr[j + 1]',
      'liste[i][j]',
      '[1, 2, 3]',
      '[]',
      'x if y else z',
      'a < b < c',
      'x not in liste',
      'x is not None',
      '-x ** 2',
      'math.sqrt(x)',
      'a, b',
      '"a" "b"',
      'f(a, b=3)',
      'arr[1:3]',
      '{"a": 1}',
    ];
    for (const e of ok) expect(isValidPythonExpression(e), e).toBe(true);
  });

  it('rejects broken expressions', () => {
    const bad = [
      '',
      'a +',
      '(a',
      'a)',
      'a b',
      'if x',
      '"abc',
      '0815',
      'x = 1',
      'a and',
      'not',
      'foo bar baz',
      '1 +* 2',
      'a..b',
      'x.if',
      'class',
      '[1, 2',
    ];
    for (const e of bad) expect(isValidPythonExpression(e), e).toBe(false);
  });

  it('validates assignment targets and call statements', () => {
    for (const t of ['x', 'arr[i]', 'a.b', 'a, b', 'm[i][j]', 'arr[i + 1]']) {
      expect(isValidPythonTarget(t), t).toBe(true);
    }
    for (const t of ['f(x)', '1', '"a"', 'a + b', 'if', '']) {
      expect(isValidPythonTarget(t), t).toBe(false);
    }
    for (const c of ['f(x)', 'liste.append(1)', 'a.b(c)(d)']) {
      expect(isValidCallStatement(c), c).toBe(true);
    }
    for (const c of ['f', 'a + f(x)', 'x', 'not f(x)', '1']) {
      expect(isValidCallStatement(c), c).toBe(false);
    }
  });
});

describe.skipIf(!hasPython)('pythonSyntax validator vs. real Python (differential)', () => {
  const NAMES = ['x', 'y', 'arr', 'liste', 'f', 'len', 'maxWert', 'zähler', 'a_1'];
  const NUMS = ['0', '1', '42', '3.14', '.5', '2e3', '10'];
  const STRS = ['"a"', "'b'", '"x y"', '"„"'];

  function genExpr(rnd: () => number, depth: number): string {
    const pick = <T,>(xs: T[]): T => xs[Math.floor(rnd() * xs.length)];
    if (depth <= 0 || rnd() < 0.25) {
      const r = rnd();
      if (r < 0.5) return pick(NAMES);
      if (r < 0.8) return pick(NUMS);
      if (r < 0.9) return pick(STRS);
      return pick(['True', 'False', 'None']);
    }
    const sub = () => genExpr(rnd, depth - 1);
    switch (Math.floor(rnd() * 14)) {
      case 0: return `${sub()} + ${sub()}`;
      case 1: return `${sub()} - ${sub()}`;
      case 2: return `${sub()} * ${sub()}`;
      case 3: return `${sub()} // ${sub()}`;
      case 4: return `${sub()} % ${sub()}`;
      case 5: return `${sub()} ${pick(['<', '<=', '==', '!=', '>', '>=', 'in', 'not in', 'is', 'is not'])} ${sub()}`;
      case 6: return `${sub()} ${pick(['and', 'or'])} ${sub()}`;
      case 7: return `not ${sub()}`;
      case 8: return `(${sub()})`;
      case 9: return `${pick(NAMES)}(${sub()}, ${sub()})`;
      case 10: return `${pick(NAMES)}[${sub()}]`;
      case 11: return `[${sub()}, ${sub()}]`;
      case 12: return `-${sub()}`;
      default: return `${sub()} if ${sub()} else ${sub()}`;
    }
  }

  const MUTATION_TOKENS = [
    '(', ')', '[', ']', '+', '-', '*', '/', '=', '==', ',', ':', '.', 'and', 'or', 'not', 'if', 'else',
    'in', 'is', 'x', '1', '"s"', "'", '"', '#', '!', '<>', '←', 'def', 'lambda', '0815', '1_0', '**', '//',
  ];

  it('never accepts something Python rejects (and rarely rejects valid code)', () => {
    const rnd = mulberry32(20260101);
    const samples: string[] = [];
    for (let i = 0; i < 6000; i++) {
      let expr = genExpr(rnd, 1 + Math.floor(rnd() * 4));
      // mutate half of the samples
      if (rnd() < 0.5) {
        const toks = expr.split(' ');
        const n = 1 + Math.floor(rnd() * 3);
        for (let m = 0; m < n; m++) {
          const at = Math.floor(rnd() * (toks.length + 1));
          const op = rnd();
          const tok = MUTATION_TOKENS[Math.floor(rnd() * MUTATION_TOKENS.length)];
          if (op < 0.4) toks.splice(at, 0, tok);
          else if (op < 0.7) toks.splice(at, 1);
          else toks.splice(at, 1, tok);
        }
        expr = toks.join(' ');
      }
      samples.push(expr);
    }

    const py = pythonSyntaxErrors(samples, 'eval');
    const falsePositives: string[] = [];
    let falseNegatives = 0;
    let validCount = 0;
    samples.forEach((s, i) => {
      const pyOk = py[i] === null;
      const mine = isValidPythonExpression(s);
      if (pyOk) validCount += 1;
      if (mine && !pyOk) falsePositives.push(`${s}   ->   ${py[i]}`);
      if (!mine && pyOk) falseNegatives += 1;
    });

    // The dangerous direction: validator says "fine" but Python disagrees.
    expect(falsePositives.slice(0, 20)).toEqual([]);
    // Conservative direction should stay rare for the grammar we actually emit.
    expect(validCount).toBeGreaterThan(1500);
    expect(falseNegatives / validCount).toBeLessThan(0.02);
  });
});
