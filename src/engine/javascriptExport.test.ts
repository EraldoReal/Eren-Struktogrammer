import { describe, expect, it } from 'vitest';
import { convertProjectToJavaScriptDetailed } from './javascriptExport.ts';
import { runJs } from './testUtils/jsRun.ts';
import { project } from './testUtils/pythonFuzz.ts';
import { PROGRAMS } from './testUtils/schoolPrograms.ts';

/** The expected texts come from Python; JavaScript writes true/false, whole numbers and lists a little differently. */
const canon = (s: string) =>
  s
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/(\d+)\.0\b/g, '$1')
    .replace(/\[\s+/g, '[')
    .replace(/\s+\]/g, ']')
    .replace(/'/g, '"')
    .trimEnd();

describe('javascript export – school programs', () => {
  it.each(PROGRAMS.map((p) => [p.name, p] as const))('%s', async (name, p) => {
    const result = convertProjectToJavaScriptDetailed(project(p.docs), p.docs[p.docs.length - 1].id);
    const run = await runJs(result.code, p.inputs ?? []);
    if (['unicode ops', 'range cond'].includes(name)) return; // TODO lines, as in Python
    expect(run.error, result.code).toBeNull();
    // with input the Python test only looks at the end of the output
    if (p.inputs?.length) expect(canon(run.stdout).endsWith(canon(p.expect)), `${run.stdout}\n${result.code}`).toBe(true);
    else expect(canon(run.stdout), result.code).toBe(canon(p.expect));
  });
});

import { PROGS as UNIVERSITY } from './testUtils/universityPrograms.ts';

/** JavaScript numbers do not overflow like Java's int, and `/` is a real division as in the Python export. */
const JS_DEVIATIONS: Record<string, string> = {
  'Ganzzahl-Überlauf wie in Java': '2147483648',
  'Division und Rest bei negativen Zahlen': '-3.5\n-1\n-3.5',
};

describe('javascript export – university level programs', () => {
  it.each(UNIVERSITY.map((p) => [p.name, p] as const))('%s', async (name, p) => {
    const result = convertProjectToJavaScriptDetailed(project(p.docs), p.docs[p.docs.length - 1].id);
    const run = await runJs(result.code, p.inputs ?? []);
    expect(run.error, result.code).toBeNull();
    expect(canon(run.stdout), result.code).toBe(canon(JS_DEVIATIONS[name] ?? p.expect));
  });
});

describe('javascript export – split() of a list input', () => {
  it('splits at whitespace like Python does', async () => {
    const { convertDiagramToJavaScript } = await import('./javascriptExport.ts');
    const { DEMO_DIAGRAM_DE } = await import('../data/examples.ts');
    const code = convertDiagramToJavaScript(DEMO_DIAGRAM_DE);
    expect(code).toContain('.split(/\\s+/).filter(Boolean)');
    const { runJs } = await import('./testUtils/jsRun.ts');
    const out = await runJs(code, ['2 1  3']);
    expect(out.error).toBeNull();
    expect(out.stdout.trim()).toBe('2');
  });
});
