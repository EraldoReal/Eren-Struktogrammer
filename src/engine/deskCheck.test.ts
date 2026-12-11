import { describe, expect, it } from 'vitest';
import { buildDeskCheckProgram, buildDeskCheckTable, deskCheckToCsv, indexNodes } from './deskCheck.ts';
import { convertProjectToPythonDetailed } from './pythonExport.ts';
import { hasPython, pythonSyntaxErrors } from './testUtils/python.ts';
import { doWhile, doc, forN, iff, mulberry32, project, randomDoc, seq, sw, whileN, FUZZ_SCALE, FUZZ_SEED } from './testUtils/pythonFuzz.ts';
import { runWithRunner } from './testUtils/pythonRunner.ts';
import { PROGRAMS } from './testUtils/schoolPrograms.ts';

const s = seq;
const traced = (docs: ReturnType<typeof doc>[]) => {
  const p = project(docs);
  return { p, ...buildDeskCheckProgram(p, docs[docs.length - 1].id, 'de') };
};

describe('desk check – generated code', () => {
  it('marks every element, every branch and every loop pass', () => {
    const { code } = traced([
      doc('start', [s('x = 1'), iff('x > 0', [s('Ausgabe: x')]), forN('Zähle i von 1 bis 2', [s('x = x + i')]), whileN('solange x < 10', [s('x = x * 2')])]),
    ]);
    expect(code.match(/__strukto_step__\(/g)?.length).toBe(7 + 2 + 2 + 2); // elements, branches, passes, pass ends
    expect(code).toContain('"then"');
    expect(code).toContain('"else"');
    expect(code).toContain('"loop"');
  });

  it('leaves the normal export untouched', () => {
    const p = project([doc('start', [s('x = 1'), iff('x > 0', [s('Ausgabe: x')])])]);
    expect(convertProjectToPythonDetailed(p, null).code).not.toContain('__strukto_step__');
  });

  it.skipIf(!hasPython)('always compiles when the normal export compiles (random diagrams)', () => {
    const rnd = mulberry32(FUZZ_SEED + 4242);
    const docs = Array.from({ length: 300 * FUZZ_SCALE }, () => randomDoc(rnd));
    const plain = docs.map((d) => convertProjectToPythonDetailed(project([d]), d.id).code);
    const marked = docs.map((d) => buildDeskCheckProgram(project([d]), d.id, 'de').code);
    const plainErrors = pythonSyntaxErrors(plain);
    const markedErrors = pythonSyntaxErrors(marked);
    docs.forEach((_, i) => {
      if (plainErrors[i] === null) expect(markedErrors[i], marked[i]).toBeNull();
    });
  });
});

describe.skipIf(!hasPython)('desk check – running programs', () => {
  it('prints exactly the same as the normal program for every school program', () => {
    const programs = PROGRAMS.map((p) => traced(p.docs));
    const results = runWithRunner(programs.map((t, i) => ({ code: t.code, inputs: PROGRAMS[i].inputs })));
    PROGRAMS.forEach((program, i) => {
      const result = results[i];
      expect(result.error, programs[i].code).toBeNull();
      const printed = result.stdout.trimEnd();
      if (program.inputs?.length) expect(printed.endsWith(program.expect), program.name).toBe(true);
      else expect(printed, program.name).toBe(program.expect);
      expect(result.trace.length, program.name).toBeGreaterThan(0);
      // every step points at a real element
      const nodes = indexNodes(programs[i].p);
      for (const step of result.trace) if (step.n) expect(nodes.has(step.n), program.name).toBe(true);
      // the table can always be built
      const table = buildDeskCheckTable(result.trace, nodes, 'de');
      expect(table.rows.length).toBeGreaterThan(0);
    });
  });

  it('builds a classic trace table for a sum loop', () => {
    const t = traced([doc('start', [s('summe = 0'), forN('Zähle i von 1 bis 3', [s('summe = summe + i')]), s('Ausgabe: summe')])]);
    const [result] = runWithRunner([{ code: t.code }]);
    expect(result.stdout.trim()).toBe('6');
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    expect(table.columns).toEqual(['summe', 'i']);
    expect(table.rows.map((r) => r.label)).toEqual([
      'summe = 0',
      'Zähle i von 1 bis 3 · Durchlauf 1',
      'summe = summe + i',
      'Zähle i von 1 bis 3 · Durchlauf 2',
      'summe = summe + i',
      'Zähle i von 1 bis 3 · Durchlauf 3',
      'summe = summe + i',
      'Ausgabe: summe',
    ]);
    expect(table.rows.map((r) => r.values.summe)).toEqual(['0', '0', '1', '1', '3', '3', '6', '6']);
    expect(table.rows[2].changed).toEqual(['summe']);
    expect(table.rows[3].changed).toEqual(['i']);
    expect(table.rows[7].out).toBe(2); // "6\n"
    expect(table.final).toEqual({ summe: '6', i: '3' });
    const csv = deskCheckToCsv(table, 'de');
    expect(csv.split('\n')[0]).toBe('Schritt;Element;Unterprogramm;summe;i');
    expect(csv.split('\n')[3]).toBe('3;summe = summe + i;;1;1');
  });

  it('shows the branch taken, also an empty one, and loops that never run', () => {
    const t = traced([doc('start', [s('x = 5'), iff('x > 9', [s('Ausgabe: "groß"')]), whileN('solange x < 0', [s('x = x + 1')])])]);
    const [result] = runWithRunner([{ code: t.code }]);
    const labels = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de').rows.map((r) => r.label);
    expect(labels).toEqual(['x = 5', 'x > 9 → Falsch', 'solange x < 0 · kein Durchlauf']);
  });

  it('counts passes of nested loops separately and restarts them', () => {
    const t = traced([doc('start', [forN('Zähle i von 1 bis 2', [forN('Zähle j von 1 bis 2', [s('p = i * j')])])])]);
    const [result] = runWithRunner([{ code: t.code }]);
    const labels = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de').rows.map((r) => r.label);
    expect(labels.filter((l) => l.startsWith('Zähle j'))).toEqual([
      'Zähle j von 1 bis 2 · Durchlauf 1',
      'Zähle j von 1 bis 2 · Durchlauf 2',
      'Zähle j von 1 bis 2 · Durchlauf 1',
      'Zähle j von 1 bis 2 · Durchlauf 2',
    ]);
  });

  it('follows recursion with the call depth', () => {
    const fak = doc('fak(n als Ganzzahl)', [iff('n <= 1', [s('Rückgabe: 1')], [s('Rückgabe: n * fak(n - 1)')])]);
    const t = traced([fak, doc('start', [s('Ausgabe: fak(4)')])]);
    const [result] = runWithRunner([{ code: t.code }]);
    expect(result.stdout.trim()).toBe('24');
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    const depths = table.rows.filter((r) => r.scope === 'fak').map((r) => r.depth);
    expect(Math.max(...depths) - Math.min(...depths)).toBe(3);
    expect(table.rows.filter((r) => r.scope === 'fak').map((r) => r.values.n)).toContain('1');
  });

  it('stops an endless loop after the step limit and keeps the steps so far', () => {
    const t = traced([doc('start', [s('x = 0'), whileN('solange wahr', [s('x = x + 1')])])]);
    const [result] = runWithRunner([{ code: t.code }]);
    expect(result.error?.type).toBe('StepLimit');
    expect(result.trace.length).toBeGreaterThanOrEqual(10_000);
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    expect(table.rows.at(-1)?.values.x).toMatch(/^\d+$/);
  });

  it('keeps the steps up to a runtime error', () => {
    const t = traced([doc('start', [s('a = [1, 2]'), s('x = 1'), s('Ausgabe: a[5]'), s('x = 2')])]);
    const [result] = runWithRunner([{ code: t.code }]);
    expect(result.error?.type).toBe('IndexError');
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    expect(table.rows.at(-1)?.label).toBe('Ausgabe: a[5]');
    expect(table.rows.some((r) => r.label === 'x = 2')).toBe(false);
  });

  it('reports endless recursion as an error and keeps a usable table', () => {
    const endlos = doc('endlos(n als Ganzzahl)', [s('Rückgabe: endlos(n + 1)')]);
    const t = traced([endlos, doc('start', [s('Ausgabe: endlos(0)')])]);
    const [result] = runWithRunner([{ code: t.code }]);
    expect(['RecursionError', 'StepLimit']).toContain(result.error?.type);
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    expect(table.rows.length).toBeGreaterThan(10);
    expect(table.rows.length).toBeLessThanOrEqual(10_001);
  });

  it('cuts huge values and survives a flood of output', () => {
    const t = traced([doc('start', [
      s('t = "x" * 100000'),
      s('a = [i for i in range(5000)]'),
      forN('Zähle i von 1 bis 3000', [s('Ausgabe: t[0:50], Zeilenumbruch')]),
    ])]);
    const [result] = runWithRunner([{ code: t.code }]);
    expect(result.error).toBeFalsy();
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    for (const r of table.rows) for (const v of Object.values(r.values)) expect(v.length).toBeLessThanOrEqual(130);
    // output positions only grow and never point past the output
    const outs = result.trace.map((st) => st.out);
    expect(outs.every((o, i) => i === 0 || o >= outs[i - 1])).toBe(true);
    expect(Math.max(...outs)).toBeLessThanOrEqual(result.stdout.length);
  });

  it('is not confused by variables named like its helpers', () => {
    const t = traced([doc('start', [s('__strukto_step__ = 5'), s('step = 1'), s('trace = [1]'), s('Ausgabe: step + __strukto_step__')])]);
    const [result] = runWithRunner([{ code: t.code }]);
    // the helper name may be shadowed; then the program must fail clearly, never hang or crash the runner
    if (result.error) expect(typeof result.error.type).toBe('string');
    else expect(result.stdout.trim()).toBe('6');
  });

  it('shows a division by zero in the right loop pass', () => {
    const t = traced([doc('start', [forN('Zähle i von 3 bis 0, Schrittweite -1', [s('Ausgabe: 6 div i')])])]);
    const [result] = runWithRunner([{ code: t.code }]);
    expect(result.error?.type).toBe('ZeroDivisionError');
    expect(result.stdout.trim().split('\n')).toEqual(['2', '3', '6']);
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    expect(table.rows.at(-1)?.values.i).toBe('0');
  });

  it('works with input, also in replayed programs', () => {
    const t = traced([doc('start', [s('Einlesen: n als Ganzzahl'), s('Ausgabe: n * 2')])]);
    const [result] = runWithRunner([{ code: t.code, inputs: ['21'] }]);
    expect(result.stdout.trim().endsWith('42')).toBe(true);
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    expect(table.rows[0].values.n).toBe('21');
  });

  it('handles switch, do-while, empty diagrams, unicode and long values', () => {
    const t = traced([
      doc('start', [
        s('Deklaration und Initialisierung: wort = "äöü 😀" * 40'),
        s('k = 0'),
        doWhile('bis k >= 2', [s('k = k + 1')]),
        sw('k', [['1', [s('Ausgabe: "eins"')]], ['2', [s('Ausgabe: "zwei"')]]], [s('Ausgabe: "?"')]),
      ]),
    ]);
    const [result, empty] = runWithRunner([{ code: t.code }, { code: traced([doc('leer', [])]).code }]);
    expect(result.error).toBeNull();
    expect(result.stdout.trim()).toBe('zwei');
    const table = buildDeskCheckTable(result.trace, indexNodes(t.p), 'de');
    expect([...table.rows[0].values.wort].length).toBeLessThanOrEqual(120);
    expect(table.rows.filter((r) => r.label.includes('Durchlauf')).length).toBe(2);
    expect(empty.error).toBeNull();
    expect(buildDeskCheckTable(empty.trace, new Map(), 'de').rows).toEqual([]);
  });

  it('survives very deep nesting', () => {
    let body = [s('z = z + 1')];
    for (let i = 0; i < 25; i++) body = [iff('wahr', body)];
    const t = traced([doc('start', [s('z = 0'), ...body, s('Ausgabe: z')])]);
    const [result] = runWithRunner([{ code: t.code }]);
    expect(result.error).toBeNull();
    expect(result.stdout.trim()).toBe('1');
  });
});
