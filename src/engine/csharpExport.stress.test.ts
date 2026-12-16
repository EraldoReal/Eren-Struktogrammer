// Stress tests of the C# export: random structograms (valid, mutated and garbage text) must never throw,
// every TODO must be backed by a warning, and the code has to compile with a real .NET SDK.
import { describe, expect, it } from 'vitest';
import type { StruktogrammDocument } from '../model/types.ts';
import { convertDiagramToCSharpDetailed, convertProjectToCSharpDetailed } from './csharpExport.ts';
import { hasDotnet, runCSharpBatch } from './testUtils/csharp.ts';
import { FUZZ_SCALE, FUZZ_SEED, doc, forN, garbage, iff, mulberry32, project, randomDoc, seq, whileN } from './testUtils/pythonFuzz.ts';

describe('csharp export – robustness (no SDK needed)', () => {
  it('never throws and backs every TODO with a warning (3000 random diagrams)', () => {
    const rnd = mulberry32(0x5eed + FUZZ_SEED);
    for (let i = 0; i < 3000 * FUZZ_SCALE; i++) {
      const r = convertDiagramToCSharpDetailed(randomDoc(rnd), { includeMainCall: i % 3 !== 0, lang: i % 2 ? 'en' : 'de' });
      const todos = r.code.split('\n').filter((l) => /\/\/ TODO/.test(l)).length;
      expect(r.warnings.length, r.code).toBeGreaterThanOrEqual(todos);
      expect(r.todos?.length ?? 0, r.code).toBeLessThanOrEqual(r.warnings.length);
      for (const t of r.todos ?? []) expect(r.code.split('\n')[t.line - 1], r.code).toMatch(/TODO/);
    }
  });

  it('never throws for arbitrary strings in every element', () => {
    const rnd = mulberry32(0xfeed + FUZZ_SEED);
    for (let i = 0; i < 1500 * FUZZ_SCALE; i++) {
      const d = doc('t', [seq(garbage(rnd)), iff(garbage(rnd), [seq(garbage(rnd))], [seq(garbage(rnd))]), forN(garbage(rnd), [seq(garbage(rnd))]), whileN(garbage(rnd), [seq(garbage(rnd))])]);
      expect(() => convertDiagramToCSharpDetailed(d)).not.toThrow();
    }
  });

  it('empty structograms and projects', () => {
    expect(convertDiagramToCSharpDetailed(doc('leer', [])).code).toContain('static void Main(string[] args)');
    expect(convertProjectToCSharpDetailed({ ...project([doc('a', [])]), diagrams: [] }, null).code).toContain('Leeres Projekt');
  });
});

function failuresOf(errors: (string | null)[], codes: string[], docs: unknown[]): string[] {
  return errors
    .map((e, i) => (e ? `${e}\n${JSON.stringify(docs[i]).slice(0, 20000)}\n${codes[i]}` : null))
    .filter((x): x is string => x !== null);
}

describe.skipIf(!hasDotnet)('csharp export – the generated code compiles (real .NET SDK)', () => {
  it('1000 random diagrams compile', () => {
    const rnd = mulberry32(0xc0ffee + FUZZ_SEED);
    const docs: StruktogrammDocument[] = [];
    const codes: string[] = [];
    for (let i = 0; i < 1000 * FUZZ_SCALE; i++) {
      const d = randomDoc(rnd);
      docs.push(d);
      codes.push(convertDiagramToCSharpDetailed(d, { includeMainCall: i % 3 !== 0, lang: i % 2 ? 'en' : 'de' }).code);
    }
    const res = runCSharpBatch(codes.map((code) => ({ code })), { run: false });
    const failures = failuresOf(res.map((r) => r.compileError), codes, docs);
    if (failures.length) throw new Error(`${failures.length} of ${codes.length} do not compile:\n${failures.slice(0, 6).join('\n=====\n')}`);
  }, 900_000);

  it('300 random multi-diagram projects compile', () => {
    const rnd = mulberry32(0xbadc0de + FUZZ_SEED);
    const codes: string[] = [];
    const docs: unknown[] = [];
    for (let i = 0; i < 300 * FUZZ_SCALE; i++) {
      const diagrams = Array.from({ length: 2 + Math.floor(rnd() * 3) }, () => randomDoc(rnd));
      const p = project(diagrams, Math.floor(rnd() * diagrams.length));
      docs.push(diagrams);
      codes.push(convertProjectToCSharpDetailed(p, p.activeDiagramId).code);
    }
    const res = runCSharpBatch(codes.map((code) => ({ code })), { run: false });
    const failures = failuresOf(res.map((r) => r.compileError), codes, docs);
    if (failures.length) throw new Error(`${failures.length} of ${codes.length} do not compile:\n${failures.slice(0, 6).join('\n=====\n')}`);
  }, 900_000);
});
