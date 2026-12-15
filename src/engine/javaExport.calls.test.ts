import { describe, expect, it } from 'vitest';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { hasJava, runJava } from './testUtils/java.ts';
import { doc, project, seq } from './testUtils/pythonFuzz.ts';

const CALL = 'Deklaration und Initialisierung und Aufruf: agep als Ganzzahl = alter_berechnen(alter)';
const mk = (fn: string, main: string[]) => project([doc('alter_berechnen(jahr)', [seq(fn)]), doc('start', main.map((t) => seq(t)))]);

describe('java export – a variable read from the keyboard that only goes into a function', () => {
  it('takes the type of the parameter (int), the call is written', () => {
    const r = convertProjectToJavaDetailed(mk('Rückgabe: 2026 - jahr', ['Eingabe: alter', CALL, 'Ausgabe: agep']), null);
    expect(r.code).not.toMatch(/TODO/);
    expect(r.code).toContain('int alter = Integer.parseInt(scanner.nextLine().trim());');
    expect(r.code).toContain('int agep = alter_berechnen(alter);');
    expect(r.warnings).toEqual([]);
  });

  it.skipIf(!hasJava)('and the program runs', () => {
    const r = convertProjectToJavaDetailed(mk('Rückgabe: 2026 - jahr', ['Eingabe: alter', CALL, 'Ausgabe: agep']), null);
    const run = runJava(r.code, '2000\n');
    expect(run.compileError, r.code).toBeNull();
    expect(run.stdout).toContain('26');
  });

  it('a call of a function that does not exist says why', () => {
    const r = convertProjectToJavaDetailed(project([doc('start', [seq('alter = 5'), seq(CALL), seq('Ausgabe: agep')])]), null);
    expect(r.warnings.length).toBe(1);
    expect(r.warnings[0].reason).toBeTruthy();
  });
});
