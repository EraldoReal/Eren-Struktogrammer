// The school programs of the Python export, translated to Java, compiled with a real JDK and
// run. Skipped without JDK 11+ (see testUtils/java.ts).
import { describe, expect, it } from 'vitest';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { hasJava, runJava } from './testUtils/java.ts';
import { project } from './testUtils/pythonFuzz.ts';
import { PROGRAMS, type Program } from './testUtils/schoolPrograms.ts';

const convert = (p: Program) => convertProjectToJavaDetailed(project(p.docs), p.docs[p.docs.length - 1].id);

/**
 * Where Java prints something different from Python on purpose (documented in docs/09):
 * `7 / 2` between whole numbers is a whole-number division in Java, list elements are printed without quotes.
 */
const KNOWN_DEVIATIONS: Record<string, { expect: string; why: string }> = {
  'untyped div stays': { expect: '3\n3', why: 'whole-number division in Java' },
  'list verbs': { expect: '[Bo, Cy, Di]', why: 'Java prints text elements without quotes' },
  'unicode ops': { expect: '', why: 'operators that no list knows stay a TODO (as in the Python export)' },
  'range cond': { expect: '', why: 'phrase not known: TODO (as in the Python export)' },
};

describe('java export – school programs', () => {
  it('always produces a class Main with a main method', () => {
    for (const p of PROGRAMS) {
      const code = convert(p).code;
      expect(code, p.name).toContain('public class Main {');
      expect(code, p.name).toContain('public static void main(String[] args)');
    }
  });

  describe.skipIf(!hasJava)('compiled and run with a real JDK', () => {
    it.each(PROGRAMS.map((p) => [p.name, p] as const))('%s', (name, p) => {
      const result = convert(p);
      const run = runJava(result.code, (p.inputs ?? []).map((i) => `${i}\n`).join(''));
      expect(run.compileError, result.code).toBeNull();
      expect(run.status, `${run.stderr}\n${result.code}`).toBe(0);
      const printed = run.stdout.replace(/\r\n/g, '\n').trimEnd();
      const deviation = KNOWN_DEVIATIONS[name];
      if (deviation) {
        if (deviation.expect !== '') expect(printed.endsWith(deviation.expect), `${printed}\n${result.code}`).toBe(true);
        return;
      }
      // with input the prompts precede the result
      if (p.inputs?.length) expect(printed.endsWith(p.expect), `${printed}\n${result.code}`).toBe(true);
      else expect(printed, result.code).toBe(p.expect);
    });
  });
});
