import { describe, expect, it } from 'vitest';
import { convertDiagramToPythonDetailed, convertProjectToPythonDetailed } from './pythonExport.ts';
import { hasPython } from './testUtils/python.ts';
import type { DiagramNode } from '../model/types.ts';
import { doc, forN, iff, project, seq } from './testUtils/pythonFuzz.ts';

const s = seq;
import { PROGRAMS, type Program } from './testUtils/schoolPrograms.ts';
import { runWithRunner } from './testUtils/pythonRunner.ts';

const convert = (p: Program) =>
  convertProjectToPythonDetailed(project(p.docs), p.docs[p.docs.length - 1].id, { includeMainCall: true });

describe.skipIf(!hasPython)('python export – school programs print the right results', () => {
  const converted = PROGRAMS.map(convert);
  const results = hasPython
    ? runWithRunner(converted.map((r, i) => ({ code: r.code, inputs: PROGRAMS[i].inputs })))
    : [];

  it.each(PROGRAMS.map((p, i) => [p.name, i] as const))('%s', (_, i) => {
    const { expect: expected, inputs } = PROGRAMS[i];
    const result = results[i];
    expect(result.error, converted[i].code).toBeNull();
    const printed = result.stdout.trimEnd();
    // with input the prompts and answers precede the result
    if (inputs?.length) expect(printed.endsWith(expected), `${printed}\n${converted[i].code}`).toBe(true);
    else expect(printed, converted[i].code).toBe(expected);
    expect(result.leftover).toBe(0);
  });
});

describe('python export – review findings', () => {
  const lines = (...nodes: DiagramNode[]) => convertDiagramToPythonDetailed(doc('x', nodes));

  it('does not cut a random range apart', () => {
    for (const bound of ['n - 1', 'a[2]']) {
      const r = lines(s(`z = Zufallszahl zwischen 1 und ${bound}`));
      expect(r.code).toContain('# TODO');
      expect(r.warnings).toHaveLength(1);
    }
    expect(lines(s('z = Zufallszahl zwischen 1 und 6')).code).toContain('random.randint(1, 6)');
  });

  it('adds to numbers, appends to lists and warns for anything else', () => {
    expect(lines(s('Deklaration: summe als Ganzzahl'), s('Füge zahl zu summe hinzu')).code).toContain('summe += zahl');
    expect(lines(s('l = [1]'), s('Füge 2 zu l hinzu')).code).toContain('l.append(2)');
    const unknown = lines(s('Füge zahl zur Summe hinzu'));
    expect(unknown.code).not.toContain('.append');
    expect(unknown.warnings).toHaveLength(1);
  });

  it('parenthesises equals() so that a following comparison cannot chain', () => {
    expect(lines(iff('a.equals(b) == falsch', [s('Ausgabe: 1')])).code).toContain('if (a == b) == False:');
    expect(lines(iff('!w[0].equals("x" + y) && k.name.equals(z)', [s('Ausgabe: 1')])).code).toContain(
      'if not (w[0] == ("x" + y)) and (k.name == z):',
    );
  });
});

describe('python export – hints', () => {
  const code = (header: string) => convertDiagramToPythonDetailed(doc('x', [forN(header, [s('Ausgabe: i')])])).code;

  it('points out a counting loop that can never run, without changing it', () => {
    expect(code('Zähle i von 3 bis 1')).toContain('range(3, 2):  # läuft nie');
    expect(code('Zähle i von 1 bis 3')).not.toContain('läuft nie');
    expect(code('Zähle i von 3 bis 1, Schrittweite -1')).not.toContain('läuft nie');
  });
});
