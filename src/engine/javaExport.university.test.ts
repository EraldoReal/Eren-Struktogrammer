// Harder programs (first-year university level): recursion, sorting, searching, number theory, matrices,
// integer overflow and Java arithmetic. Each one is converted, compiled with a real JDK and run;
// the expected output was worked out by hand. Skipped without JDK 11+.
import { describe, expect, it } from 'vitest';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { hasJava, runJava } from './testUtils/java.ts';
import { project } from './testUtils/pythonFuzz.ts';
import { PROGS } from './testUtils/universityPrograms.ts';

describe.skipIf(!hasJava)('java export – university level programs (compiled and run)', () => {
  it.each(PROGS.map((p) => [p.name, p] as const))('%s', (_n, p) => {
    const result = convertProjectToJavaDetailed(project(p.docs), p.docs[p.docs.length - 1].id);
    const run = runJava(result.code, (p.inputs ?? []).map((i) => `${i}\n`).join(''));
    expect(run.compileError, result.code).toBeNull();
    expect(run.status, `${run.stderr}\n${result.code}`).toBe(0);
    const printed = run.stdout.replace(/\r\n/g, '\n').trimEnd();
    const cleaned = p.inputs?.length ? printed.replace(/\b[A-Za-z_]+: /g, "") : printed;
    expect(cleaned, result.code).toBe(p.expect);
  });
});

import { JAVA_STARTER } from '../components/usePythonDocument.ts';

describe.skipIf(!hasJava)('java editor starter', () => {
  it('compiles and runs as it is', () => {
    const run = runJava(JAVA_STARTER);
    expect(run.compileError).toBeNull();
    expect(run.stdout.trim()).toBe('Hallo Welt');
  });
});
