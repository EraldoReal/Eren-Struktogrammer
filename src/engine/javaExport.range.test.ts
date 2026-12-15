import { describe, expect, it } from 'vitest';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { convertProjectToPythonDetailed } from './pythonExport.ts';
import { hasJava, runJava } from './testUtils/java.ts';
import { hasPython, runPython } from './testUtils/python.ts';
import { doc, forN, project, seq } from './testUtils/pythonFuzz.ts';

const HEADS = ['for i in range(4)', 'for i in range(1, 5)', 'for i in range(10, 0, -3)', 'for i in range(0, 10, 4)', 'For i in range(2, 2)', 'for i in range(3, 0)'];

describe('java export – Python style for loops with range()', () => {
  it.each(HEADS)('%s has no TODO', (h) => {
    const p = project([doc('s', [forN(h, [seq('Ausgabe: i')])])]);
    expect(convertProjectToJavaDetailed(p, null).code).not.toMatch(/TODO/);
  });

  it.skipIf(!hasJava || !hasPython).each(HEADS)('%s prints what Python prints', (h) => {
    const p = project([doc('s', [forN(h, [seq('Ausgabe: i')])])]);
    const java = convertProjectToJavaDetailed(p, null);
    const jr = runJava(java.code, '');
    expect(jr.compileError, java.code).toBeNull();
    expect(jr.stdout.trimEnd()).toBe(runPython(convertProjectToPythonDetailed(p, null).code, '').stdout.trimEnd());
  });
});
