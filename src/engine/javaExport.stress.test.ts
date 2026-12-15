// Stress tests of the Java export: random structograms (valid, mutated and garbage text) must never
// throw, every TODO must be backed by a warning, and the code has to compile with a real JDK.
import { describe, expect, it } from 'vitest';
import type { StruktogrammDocument } from '../model/types.ts';
import { convertDiagramToJavaDetailed, convertProjectToJavaDetailed } from './javaExport.ts';
import { compileBatch, hasJava } from './testUtils/java.ts';
import { FUZZ_SCALE, FUZZ_SEED, doc, forN, iff, mulberry32, project, randomDoc, seq, whileN } from './testUtils/pythonFuzz.ts';

function failuresOf(errors: (string | null)[], codes: string[], docs: unknown[]): string[] {
  return errors
    .map((e, i) => (e ? `${e}\n${JSON.stringify(docs[i]).slice(0, 20000)}\n${codes[i]}` : null))
    .filter((x): x is string => x !== null);
}

describe('java export – robustness (no JDK needed)', () => {
  it('never throws and backs every TODO with a warning (6000 random diagrams)', () => {
    const rnd = mulberry32(0x7a7a + FUZZ_SEED);
    for (let i = 0; i < 6000 * FUZZ_SCALE; i++) {
      const d = randomDoc(rnd);
      const r = convertDiagramToJavaDetailed(d, { lang: i % 2 ? 'en' : 'de', includeMainCall: i % 3 !== 0 });
      const todos = r.code.split('\n').filter((l) => /\/\/ TODO/.test(l)).length;
      expect(r.warnings.filter((w) => w.kind !== 'type').length, `${JSON.stringify(d)}\n${r.code}`).toBeGreaterThanOrEqual(todos);
      expect(r.code).toContain('class Main');
    }
  });

  it('never throws for arbitrary strings in every element', () => {
    const rnd = mulberry32(0x1234 + FUZZ_SEED);
    const alphabet = ['x', ' ', '(', ')', '[', ']', '"', "'", '=', '+', '-', '/', '*', ',', ':', 'ä', '→', 'Ausgabe', 'Einlesen', 'wenn', 'und', '0', '1.5', '\n', ';', '#', '//'];
    for (let i = 0; i < 4000 * FUZZ_SCALE; i++) {
      let text = '';
      for (let k = Math.floor(rnd() * 30); k > 0; k--) text += alphabet[Math.floor(rnd() * alphabet.length)];
      const d = doc('t', [seq(text), iff(text, [seq(text)], [forN(text, [seq(text)])]), whileN(text, [seq(text)])]);
      expect(() => convertDiagramToJavaDetailed(d)).not.toThrow();
    }
  });

  it('stays fast with hundreds of variables, long lines and deep nesting', () => {
    const many = Array.from({ length: 400 }, (_, i) => seq(`v${i} = ${i} + v${Math.max(0, i - 1)}`));
    const t0 = Date.now();
    const r = convertDiagramToJavaDetailed(doc('t', many));
    expect(r.code).toContain('int v399');
    let deep = [seq('x = x + 1')];
    for (let i = 0; i < 40; i++) deep = [iff('x > 0', deep, [])];
    convertDiagramToJavaDetailed(doc('t', deep));
    convertDiagramToJavaDetailed(doc('t', [seq(`x = ${'1 + '.repeat(5000)}1`)]));
    expect(Date.now() - t0).toBeLessThan(15_000);
  });

  it('empty structograms and projects', () => {
    expect(convertDiagramToJavaDetailed(doc('leer', [])).code).toContain('public static void main');
    expect(convertProjectToJavaDetailed({ ...project([doc('a', [])]), diagrams: [] }, null).code).toContain('Leeres Projekt');
  });
});

describe.skipIf(!hasJava)('java export – the generated code compiles (real javac)', () => {
  it('2000 random diagrams compile', () => {
    const rnd = mulberry32(0xc0ffee + FUZZ_SEED);
    const docs: StruktogrammDocument[] = [];
    const codes: string[] = [];
    for (let i = 0; i < 2000 * FUZZ_SCALE; i++) {
      const d = randomDoc(rnd);
      docs.push(d);
      codes.push(convertDiagramToJavaDetailed(d, { includeMainCall: i % 3 !== 0, lang: i % 2 ? 'en' : 'de' }).code);
    }
    const failures = failuresOf(compileBatch(codes), codes, docs);
    if (failures.length) throw new Error(`${failures.length} of ${codes.length} do not compile:\n${failures.slice(0, 6).join('\n=====\n')}`);
  }, 600_000);

  it('500 random multi-diagram projects compile', () => {
    const rnd = mulberry32(0xbadc0de + FUZZ_SEED);
    const codes: string[] = [];
    const docs: unknown[] = [];
    for (let i = 0; i < 500 * FUZZ_SCALE; i++) {
      const diagrams = Array.from({ length: 2 + Math.floor(rnd() * 3) }, () => randomDoc(rnd));
      const p = project(diagrams, Math.floor(rnd() * diagrams.length));
      docs.push(diagrams);
      codes.push(convertProjectToJavaDetailed(p, p.activeDiagramId).code);
    }
    const failures = failuresOf(compileBatch(codes), codes, docs);
    if (failures.length) throw new Error(`${failures.length} of ${codes.length} do not compile:\n${failures.slice(0, 6).join('\n=====\n')}`);
  }, 600_000);
});
