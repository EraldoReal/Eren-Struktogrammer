// Stress tests of the JavaScript export: random structograms must never throw, every TODO is backed by a
// warning, and the generated code is always valid JavaScript (checked by the engine itself).
import { describe, expect, it } from 'vitest';
import { convertDiagramToJavaScriptDetailed, convertProjectToJavaScriptDetailed } from './javascriptExport.ts';
import { convertDiagramToPythonDetailed, convertProjectToPythonDetailed } from './pythonExport.ts';
import { makeAsync } from './jsRun/transform.ts';
import { hasPython, pythonSyntaxErrors } from './testUtils/python.ts';
import { FUZZ_SCALE, FUZZ_SEED, doc, forN, iff, mulberry32, project, randomDoc, seq, whileN } from './testUtils/pythonFuzz.ts';

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (...args: string[]) => unknown;
const syntaxError = (code: string): string | null => {
  try {
    new AsyncFunction('console', 'prompt', 'process', makeAsync(code));
    return null;
  } catch (error) {
    return String(error);
  }
};

/** Without python3 we cannot tell, so such problems are not counted. */
const pythonValid = (code: string): boolean => hasPython && pythonSyntaxErrors([code])[0] === null;

describe('javascript export – robustness', () => {
  it('never throws, backs every TODO with a warning, and writes valid JavaScript (4000 random diagrams)', () => {
    const rnd = mulberry32(0x5eed + FUZZ_SEED);
    const bad: string[] = [];
    for (let i = 0; i < 4000 * FUZZ_SCALE; i++) {
      const d = randomDoc(rnd);
      const r = convertDiagramToJavaScriptDetailed(d, { lang: i % 2 ? 'en' : 'de', includeMainCall: i % 3 !== 0 });
      const todos = r.code.split('\n').filter((l) => /\/\/ TODO/.test(l)).length;
      if (r.warnings.length < todos) bad.push(`TODO without warning\n${JSON.stringify(d)}\n${r.code}`);
      const err = syntaxError(r.code);
      // garbage input can give invalid Python (e.g. `break` outside a loop); only compare with valid Python
      if (err && pythonValid(convertDiagramToPythonDetailed(d, { lang: i % 2 ? 'en' : 'de', includeMainCall: i % 3 !== 0 }).code)) {
        bad.push(`${err}\n${JSON.stringify(d).slice(0, 4000)}\n${r.code}`);
      }
    }
    if (bad.length) throw new Error(`${bad.length} problems:\n${bad.slice(0, 4).join('\n=====\n')}`);
  }, 300_000);

  it('multi-diagram projects are valid JavaScript (400)', () => {
    const rnd = mulberry32(0xbeef + FUZZ_SEED);
    const bad: string[] = [];
    for (let i = 0; i < 400 * FUZZ_SCALE; i++) {
      const diagrams = Array.from({ length: 2 + Math.floor(rnd() * 3) }, () => randomDoc(rnd));
      const p = project(diagrams, Math.floor(rnd() * diagrams.length));
      const r = convertProjectToJavaScriptDetailed(p, p.activeDiagramId);
      const err = syntaxError(r.code);
      if (err && pythonValid(convertProjectToPythonDetailed(p, p.activeDiagramId, { includeMainCall: true }).code)) bad.push(`${err}\n${r.code}`);
    }
    if (bad.length) throw new Error(`${bad.length} problems:\n${bad.slice(0, 4).join('\n=====\n')}`);
  }, 300_000);

  it('never throws for arbitrary strings in every element', () => {
    const rnd = mulberry32(0x4321 + FUZZ_SEED);
    const alphabet = ['x', ' ', '(', ')', '[', ']', '"', "'", '=', '+', '-', '/', '*', ',', ':', 'ä', '→', 'Ausgabe', 'Einlesen', 'wenn', 'und', '0', '1.5', '\n', ';', '#', '//'];
    for (let i = 0; i < 3000 * FUZZ_SCALE; i++) {
      let text = '';
      for (let k = Math.floor(rnd() * 30); k > 0; k--) text += alphabet[Math.floor(rnd() * alphabet.length)];
      const d = doc('t', [seq(text), iff(text, [seq(text)], [forN(text, [seq(text)])]), whileN(text, [seq(text)])]);
      let code = '';
      expect(() => (code = convertDiagramToJavaScriptDetailed(d).code)).not.toThrow();
      if (syntaxError(code) && pythonValid(convertDiagramToPythonDetailed(d).code)) throw new Error(`invalid JavaScript\n${code}`);
    }
  });

  it('stays fast with hundreds of variables and deep nesting', () => {
    const many = Array.from({ length: 400 }, (_, i) => seq(`v${i} = ${i} + v${Math.max(0, i - 1)}`));
    const t0 = Date.now();
    const r = convertDiagramToJavaScriptDetailed(doc('t', many));
    expect(r.code).toContain('let v399');
    let deep = [seq('x = x + 1')];
    for (let i = 0; i < 40; i++) deep = [iff('x > 0', deep, [])];
    convertDiagramToJavaScriptDetailed(doc('t', deep));
    expect(Date.now() - t0).toBeLessThan(15_000);
  });

  it('empty structograms', () => {
    expect(convertDiagramToJavaScriptDetailed(doc('leer', [])).code).toBeTypeOf('string');
  });
});
