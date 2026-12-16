import { describe, expect, it } from 'vitest';
import type { TestCase } from '../model/types.ts';
import { parseProject, serializeProject } from '../model/serializer.ts';
import type { FromWorker, ToWorker } from './pythonRun/protocol.ts';
import { PythonRunSession, type WorkerLike } from './pythonRun/runSession.ts';
import {
  compareOutput,
  firstDifference,
  normalizeTestCases,
  runTestCases,
  runWithSession,
  summarize,
  testProgram,
} from './testCases.ts';
import { doc, project, seq } from './testUtils/pythonFuzz.ts';

const tc = (name: string, input: string[], expectedOutput: string): TestCase => ({ id: name, name, input, expectedOutput });

describe('compareOutput', () => {
  it('ignores spaces at the end of lines, empty lines at the end and Windows line breaks', () => {
    expect(compareOutput('a\nb', 'a  \r\nb\n\n')).toBe(true);
    expect(compareOutput('a\n', 'a')).toBe(true);
    expect(compareOutput('', '\n')).toBe(true);
  });
  it('still sees real differences', () => {
    expect(compareOutput('a b', 'a  b')).toBe(false);
    expect(compareOutput('a\nb', 'a')).toBe(false);
    expect(compareOutput('a', 'a\nb')).toBe(false);
    expect(compareOutput('Ä', 'ä')).toBe(false);
    expect(compareOutput(' a', 'a')).toBe(false);
  });
  it('strict mode compares exactly', () => {
    expect(compareOutput('a', 'a  ', { strict: true })).toBe(false);
    expect(compareOutput('a\n', 'a', { strict: true })).toBe(true); // the last line break is not content
    expect(compareOutput('a\n\n', 'a', { strict: true })).toBe(false);
    expect(compareOutput('a', 'a', { strict: true })).toBe(true);
  });
  it('names the first different line', () => {
    expect(firstDifference('a\nb\nc', 'a\nx\nc')).toEqual({ line: 2, expected: 'b', actual: 'x' });
    expect(firstDifference('a', 'a\nb')).toEqual({ line: 2, expected: '', actual: 'b' });
    expect(firstDifference('a', 'a')).toBeNull();
  });
  it('handles unicode', () => {
    expect(compareOutput('Größe: 5 €\n😀', 'Größe: 5 €  \n😀')).toBe(true);
  });
});

describe('normalizeTestCases', () => {
  it('drops damage and keeps good entries', () => {
    expect(normalizeTestCases(undefined)).toEqual([]);
    expect(normalizeTestCases('x')).toEqual([]);
    expect(normalizeTestCases([null, 5, { name: 3, input: 'x', expectedOutput: null }])).toEqual([
      { id: 't1', name: '', input: [], expectedOutput: '' },
    ]);
    expect(normalizeTestCases([{ id: 'a', name: 'Fall', input: ['1', 2, '3'], expectedOutput: 'x' }])).toEqual([
      { id: 'a', name: 'Fall', input: ['1', '3'], expectedOutput: 'x' },
    ]);
  });
  it('limits the amount', () => {
    expect(normalizeTestCases(Array.from({ length: 80 }, (_, i) => ({ id: `x${i}` })))).toHaveLength(50);
  });
});

describe('project file', () => {
  it('stores task and test cases and reads old files without them', () => {
    const base = project([doc('a', [seq('Ausgabe: 1')])]);
    const withTask = { ...base, taskText: 'Gib 1 aus', taskAuthor: 'Frau Ä', testCases: [tc('eins', [], '1')], testCasesStrict: true };
    const back = parseProject(serializeProject(withTask));
    expect(back.taskText).toBe('Gib 1 aus');
    expect(back.taskAuthor).toBe('Frau Ä');
    expect(back.testCases).toEqual([tc('eins', [], '1')]);
    expect(back.testCasesStrict).toBe(true);
    const plain = parseProject(serializeProject(base));
    expect(plain).not.toHaveProperty('taskText');
    expect(plain).not.toHaveProperty('testCases');
    expect(plain).not.toHaveProperty('testCasesStrict');
  });
});

describe('runTestCases', () => {
  it('runs every case, reports passed / failed / errors and keeps going after a failure', async () => {
    const seen: string[] = [];
    const results = await runTestCases(
      [tc('ok', ['2'], '4'), tc('falsch', ['3'], '10'), tc('fehler', [], ''), tc('zeit', [], ''), tc('eingabe', [], '')],
      'code',
      async (_code, input) => {
        seen.push(input.join(','));
        if (seen.length === 1) return { stdout: '4\n', outcome: { kind: 'success', durationMs: 1 } };
        if (seen.length === 2) return { stdout: '6\n', outcome: { kind: 'success', durationMs: 1 } };
        if (seen.length === 3) return { stdout: '', outcome: { kind: 'error', error: { type: 'ZeroDivisionError', message: 'x', line: 3, text: 'ZeroDivisionError: x' } } };
        if (seen.length === 4) return { stdout: 'a', outcome: { kind: 'timeout', limitMs: 1000 } };
        return { stdout: '', outcome: { kind: 'missing-input' } };
      },
    );
    expect(seen).toEqual(['2', '3', '', '', '']);
    expect(results.map((r) => r.status.kind)).toEqual(['passed', 'failed', 'error', 'error', 'error']);
    expect(results[1].status).toMatchObject({ kind: 'failed', line: 1, expectedLine: '10', actualLine: '6' });
    expect(results[2].status).toMatchObject({ kind: 'error', reason: 'runtime' });
    expect(results[3].status).toMatchObject({ reason: 'timeout' });
    expect(results[4].status).toMatchObject({ reason: 'missing-input' });
    expect(summarize(results, 5)).toEqual({ passed: 1, failed: 1, errors: 3, total: 5 });
  });

  it('classifies the step limit and the output limit and survives a thrown error', async () => {
    const done = await runTestCases([tc('a', [], ''), tc('b', [], ''), tc('c', [], '')], 'code', async (_c, _i) => {
      throw new Error('boom');
    });
    expect(done.map((r) => r.status.kind)).toEqual(['error', 'error', 'error']);
    const limits = await runTestCases([tc('a', [], ''), tc('b', ['x'], '')], 'code', async (_c, input) => ({
      stdout: '',
      outcome: { kind: 'error', error: { type: input.length ? 'OutputLimit' : 'StepLimit', message: '', line: null, text: '' } },
    }));
    expect(limits.map((r) => (r.status.kind === 'error' ? r.status.reason : ''))).toEqual(['steps', 'output']);
  });

  it('can be stopped between cases', async () => {
    let stop = false;
    const results = await runTestCases([tc('a', [], ''), tc('b', [], '')], 'c', async () => {
      stop = true;
      return { stdout: '', outcome: { kind: 'success', durationMs: 1 } };
    }, {}, undefined, () => stop);
    expect(results).toHaveLength(1);
  });
});

/** A worker that plays a program: reads `reads` lines, prints each doubled. */
class ScriptedWorker implements WorkerLike {
  onmessage: WorkerLike['onmessage'] = null;
  onerror: WorkerLike['onerror'] = null;
  private reads = 0;
  constructor(private readonly program: { reads: number; hang?: boolean; fail?: boolean }) {}
  private emit(data: FromWorker) {
    queueMicrotask(() => this.onmessage?.({ data }));
  }
  postMessage(message: ToWorker) {
    if (message.type === 'run') {
      this.emit({ type: 'started', id: message.id });
      if (this.program.hang) return;
      this.next(message.id);
    } else {
      this.emit({ type: 'output', id: message.id, stream: 'stdout', text: `${Number(message.text) * 2}\n` });
      this.next(message.id);
    }
  }
  private next(id: number) {
    if (this.reads < this.program.reads) {
      this.reads += 1;
      this.emit({ type: 'input-request', id });
    } else if (this.program.fail) {
      this.emit({ type: 'done', id, error: { type: 'ValueError', message: 'x', line: 2, text: 'ValueError: x' } });
    } else {
      this.emit({ type: 'done', id, error: null });
    }
  }
  terminate() {}
}

describe('runWithSession (with a scripted worker)', () => {
  const make = (program: ConstructorParameters<typeof ScriptedWorker>[0]) =>
    runWithSession((callbacks) => new PythonRunSession({ createWorker: () => new ScriptedWorker(program), baseUrl: '', ...callbacks }));

  it('feeds the input lines in order and collects stdout', async () => {
    const run = make({ reads: 2 });
    const out = await run('code', ['4', '5']);
    expect(out.stdout).toBe('8\n10\n');
    expect(out.outcome).toMatchObject({ kind: 'success' });
  });

  it('reports missing input when the program reads more than given', async () => {
    const run = make({ reads: 3 });
    const out = await run('code', ['1']);
    expect(out.outcome).toEqual({ kind: 'missing-input' });
    expect(out.stdout).toBe('2\n');
  });

  it('does not count the prompt of input() as output', async () => {
    const worker = new ScriptedWorker({ reads: 1 });
    const post = worker.postMessage.bind(worker);
    worker.postMessage = (m) => {
      if (m.type === 'run') {
        queueMicrotask(() => worker.onmessage?.({ data: { type: 'output', id: m.id, stream: 'stdout', text: 'Zeile 1\n' } }));
        queueMicrotask(() => worker.onmessage?.({ data: { type: 'output', id: m.id, stream: 'stdout', text: 'n: ' } }));
      }
      post(m);
    };
    const out = await runWithSession((cb) => new PythonRunSession({ createWorker: () => worker, baseUrl: '', ...cb }))('code', ['2']);
    expect(out.stdout).toBe('Zeile 1\n4\n');
  });

  it('ignores superfluous input', async () => {
    const run = make({ reads: 1 });
    const out = await run('code', ['1', '2', '3']);
    expect(out.outcome).toMatchObject({ kind: 'success' });
  });

  it('reports runtime errors', async () => {
    const run = make({ reads: 0, fail: true });
    const out = await run('code', []);
    expect(out.outcome).toMatchObject({ kind: 'error' });
  });
});

describe('testProgram', () => {
  it('turns the project into runnable Python that reads its parameters', () => {
    const p = project([doc('quadrat(n als Ganzzahl)', [seq('Rückgabe: n * n')])]);
    const { code, warnings } = testProgram(p, 'de');
    expect(warnings).toBe(0);
    expect(code).toContain('def quadrat');
    expect(code).toContain('input(');
  });
});

import { hasPython } from './testUtils/python.ts';
import { runWithRunner } from './testUtils/pythonRunner.ts';

describe.skipIf(!hasPython)('test cases with real Python', () => {
  const runOne = async (code: string, input: string[]) => {
    const [r] = runWithRunner([{ code, inputs: input }]);
    // the prompts of input("…") are not compared (the app removes them the same way)
    let stdout = r.stdout;
    for (const prompt of r.prompts) stdout = stdout.replace(prompt, '');
    return {
      stdout,
      outcome: r.error
        ? ({ kind: 'error', error: r.error } as const)
        : r.leftover < 0 ? ({ kind: 'missing-input' } as const) : ({ kind: 'success', durationMs: 1 } as const),
    };
  };

  it('a correct solution passes, a wrong one fails with the line', async () => {
    const good = project([doc('quadrat(n als Ganzzahl)', [seq('Ausgabe: n * n')])]);
    const bad = project([doc('quadrat(n als Ganzzahl)', [seq('Ausgabe: n + n')])]);
    const cases = [tc('drei', ['3'], '9'), tc('null', ['0'], '0'), tc('minus', ['-4'], '16')];
    const ok = await runTestCases(cases, testProgram(good, 'de').code, runOne);
    expect(ok.map((r) => r.status.kind)).toEqual(['passed', 'passed', 'passed']);
    const wrong = await runTestCases(cases, testProgram(bad, 'de').code, runOne);
    expect(wrong.map((r) => r.status.kind)).toEqual(['failed', 'passed', 'failed']);
    expect(wrong[0].status).toMatchObject({ line: 1, expectedLine: '9', actualLine: '6' });
  });

  it('a runtime error and a program with unicode output', async () => {
    const p = project([doc('t(n als Ganzzahl)', [seq('Ausgabe: "Größe " + 10 / n')])]);
    const r = await runTestCases([tc('null', ['0'], ''), tc('zwei', ['2'], 'Größe 5.0')], testProgram(p, 'de').code, runOne);
    expect(r[0].status).toMatchObject({ kind: 'error', reason: 'runtime' });
    expect(r[1].status.kind).toBe('passed');
  });
});
