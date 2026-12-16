/**
 * Exercises with test cases: a teacher gives inputs and the expected output, the program runs the
 * structogram (through the Python path) for every case and compares the output.
 */
import type { ProjectDocument, TestCase } from '../model/types.ts';
import { convertProjectToPythonDetailed } from './pythonExport.ts';
import { PythonRunSession, type RunOutcome, type RunSessionOptions } from './pythonRun/runSession.ts';

export const MAX_TEST_CASES = 50;
export const MAX_TEST_TEXT = 20_000;
export const MAX_TASK_TEXT = 10_000;

/** Tolerates damaged or hand-edited files: unusable entries are dropped, texts are cut to a sane length. */
export function normalizeTestCases(raw: unknown): TestCase[] {
  if (!Array.isArray(raw)) return [];
  const out: TestCase[] = [];
  for (const item of raw.slice(0, MAX_TEST_CASES)) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const input = Array.isArray(c.input) ? c.input.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 1000)).slice(0, 500) : [];
    out.push({
      id: typeof c.id === 'string' && c.id ? c.id : `t${out.length + 1}`,
      name: typeof c.name === 'string' ? c.name.slice(0, 200) : '',
      input,
      expectedOutput: typeof c.expectedOutput === 'string' ? c.expectedOutput.slice(0, MAX_TEST_TEXT) : '',
    });
  }
  return out;
}

export interface CompareOptions {
  /** Compare exactly (also spaces at the end of lines and empty lines at the end). */
  strict?: boolean;
}

/** Lines of an output; Windows line breaks and `\r` do not matter. */
function linesOf(text: string, strict: boolean): string[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (strict) {
    // a final line break is not an extra empty line
    if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
    return lines;
  }
  const trimmed = lines.map((l) => l.replace(/[ \t]+$/g, ''));
  while (trimmed.length > 0 && trimmed[trimmed.length - 1] === '') trimmed.pop();
  return trimmed;
}

export function compareOutput(expected: string, actual: string, options: CompareOptions = {}): boolean {
  const strict = options.strict === true;
  const a = linesOf(expected, strict);
  const b = linesOf(actual, strict);
  return a.length === b.length && a.every((line, i) => line === b[i]);
}

/** First line that differs (1-based) – for the message "Zeile 2: erwartet …, bekommen …". */
export function firstDifference(expected: string, actual: string, options: CompareOptions = {}): { line: number; expected: string; actual: string } | null {
  const strict = options.strict === true;
  const a = linesOf(expected, strict);
  const b = linesOf(actual, strict);
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) return { line: i + 1, expected: a[i] ?? '', actual: b[i] ?? '' };
  }
  return null;
}

export type CaseStatus =
  | { kind: 'passed' }
  | { kind: 'failed'; actual: string; line: number; expectedLine: string; actualLine: string }
  | { kind: 'error'; reason: 'runtime' | 'timeout' | 'missing-input' | 'steps' | 'output' | 'crash'; message: string; actual: string };

export interface CaseResult {
  id: string;
  name: string;
  status: CaseStatus;
}

export interface OneRun {
  stdout: string;
  outcome: RunOutcome | { kind: 'missing-input' };
}

export type RunOne = (code: string, input: string[]) => Promise<OneRun>;

function statusOf(testCase: TestCase, run: OneRun, options: CompareOptions): CaseStatus {
  const { outcome, stdout } = run;
  if (outcome.kind === 'missing-input') {
    return { kind: 'error', reason: 'missing-input', message: 'Das Programm liest mehr Eingaben, als der Testfall vorgibt.', actual: stdout };
  }
  if (outcome.kind === 'timeout') return { kind: 'error', reason: 'timeout', message: 'Zeitlimit überschritten – vermutlich eine Endlosschleife.', actual: stdout };
  if (outcome.kind === 'stopped') return { kind: 'error', reason: 'crash', message: 'Abgebrochen.', actual: stdout };
  if (outcome.kind === 'crash') return { kind: 'error', reason: 'crash', message: outcome.message, actual: stdout };
  if (outcome.kind === 'error') {
    const reason = outcome.error.type === 'StepLimit' ? 'steps' : outcome.error.type === 'OutputLimit' ? 'output' : 'runtime';
    return { kind: 'error', reason, message: outcome.error.text.trimEnd() || outcome.error.message, actual: stdout };
  }
  const diff = firstDifference(testCase.expectedOutput, stdout, options);
  if (!diff) return { kind: 'passed' };
  return { kind: 'failed', actual: stdout, line: diff.line, expectedLine: diff.expected, actualLine: diff.actual };
}

/** Runs the cases one after another. A failing case never stops the others. */
export async function runTestCases(
  cases: readonly TestCase[],
  code: string,
  runOne: RunOne,
  options: CompareOptions = {},
  onResult?: (result: CaseResult, index: number) => void,
  shouldStop?: () => boolean,
): Promise<CaseResult[]> {
  const results: CaseResult[] = [];
  for (const [index, testCase] of cases.entries()) {
    if (shouldStop?.()) break;
    let status: CaseStatus;
    try {
      status = statusOf(testCase, await runOne(code, testCase.input), options);
    } catch (error) {
      status = { kind: 'error', reason: 'crash', message: String(error), actual: '' };
    }
    const result = { id: testCase.id, name: testCase.name, status };
    results.push(result);
    onResult?.(result, index);
  }
  return results;
}

/**
 * Runs one program with prepared input on the Python path: every request for input gets the next line;
 * when the lines run out the run ends with `missing-input`.
 */
export function runWithSession(
  createSession: (callbacks: Pick<RunSessionOptions, 'onPhase' | 'onChunks' | 'onOutcome'>) => PythonRunSession,
): RunOne {
  return (code, input) =>
    new Promise<OneRun>((resolve) => {
      let stdout = '';
      let rest = [...input];
      let missing = false;
      // The session has to exist before its callbacks fire (they can run synchronously), hence the holder.
      const holder: { session: PythonRunSession | null } = { session: null };
      const session = createSession({
        onPhase: (phase) => {
          if (phase !== 'input') return;
          // The text in front of the cursor is the prompt of input("…"): it is not part of what is compared.
          stdout = stdout.slice(0, stdout.lastIndexOf('\n') + 1);
          const next = rest.shift();
          if (next === undefined) {
            missing = true;
            holder.session?.stop();
          } else {
            holder.session?.sendInput(next);
          }
        },
        onChunks: (chunks) => {
          stdout += chunks.filter((c) => c.stream === 'stdout').map((c) => c.text).join('');
        },
        onOutcome: (outcome) => {
          holder.session?.dispose();
          resolve({ stdout, outcome: missing ? { kind: 'missing-input' } : outcome });
          rest = [];
        },
      });
      holder.session = session;
      session.run(code);
    });
}

/** The program a test case runs: the whole project as Python, started at the active structogram. */
export function testProgram(project: ProjectDocument, lang: 'de' | 'en'): { code: string; warnings: number } {
  const result = convertProjectToPythonDetailed(project, project.activeDiagramId, { includeMainCall: true, lang });
  return { code: result.code, warnings: result.warnings.length };
}

export function summarize(results: readonly CaseResult[], total: number): { passed: number; failed: number; errors: number; total: number } {
  let passed = 0;
  let failed = 0;
  let errors = 0;
  for (const r of results) {
    if (r.status.kind === 'passed') passed += 1;
    else if (r.status.kind === 'failed') failed += 1;
    else errors += 1;
  }
  return { passed, failed, errors, total };
}
