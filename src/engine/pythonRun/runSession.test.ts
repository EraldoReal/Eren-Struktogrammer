import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pythonFeatureState } from './availability.ts';
import type { FromWorker, ToWorker } from './protocol.ts';
import { PythonRunSession, type ConsoleChunk, type RunOutcome, type RunPhase, type WorkerLike } from './runSession.ts';

class FakeWorker implements WorkerLike {
  sent: ToWorker[] = [];
  terminated = false;
  onmessage: WorkerLike['onmessage'] = null;
  onerror: WorkerLike['onerror'] = null;
  postMessage(message: ToWorker) {
    this.sent.push(message);
  }
  terminate() {
    this.terminated = true;
  }
  emit(message: FromWorker) {
    this.onmessage?.({ data: message });
  }
}

function setup() {
  const workers: FakeWorker[] = [];
  const phases: RunPhase[] = [];
  const chunks: ConsoleChunk[] = [];
  const outcomes: RunOutcome[] = [];
  const session = new PythonRunSession({
    createWorker: () => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker;
    },
    baseUrl: 'app://x/pyodide/',
    onPhase: (phase) => phases.push(phase),
    onChunks: (batch) => chunks.push(...batch),
    onOutcome: (outcome) => outcomes.push(outcome),
    runLimitMs: 1000,
    loadLimitMs: 5000,
    flushMs: 10,
  });
  return { session, workers, phases, chunks, outcomes };
}

describe('python run session', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('runs, asks for input, echoes it and reports the computing time only', () => {
    const { session, workers, phases, chunks, outcomes } = setup();
    session.run('code');
    const worker = workers[0];
    expect(worker.sent[0]).toMatchObject({ type: 'run', id: 1, code: 'code' });
    worker.emit({ type: 'started', id: 1 });
    vi.advanceTimersByTime(100);
    worker.emit({ type: 'output', id: 1, stream: 'stdout', text: 'Zahl: ' });
    worker.emit({ type: 'input-request', id: 1 });
    vi.advanceTimersByTime(60_000); // the user may think as long as they like
    session.sendInput('7');
    expect(worker.sent[1]).toEqual({ type: 'input', id: 1, text: '7' });
    vi.advanceTimersByTime(50);
    worker.emit({ type: 'output', id: 1, stream: 'stdout', text: '14\n' });
    worker.emit({ type: 'done', id: 1, error: null });
    expect(phases).toEqual(['loading', 'running', 'input', 'running', 'idle']);
    expect(chunks.map((c) => c.text).join('')).toBe('Zahl: 7\n14\n');
    expect(outcomes).toEqual([{ kind: 'success', durationMs: 150 }]);
    expect(worker.terminated).toBe(false);
  });

  it('reuses a healthy worker and ignores messages of earlier runs', () => {
    const { session, workers, chunks, outcomes } = setup();
    session.run('a');
    workers[0].emit({ type: 'started', id: 1 });
    workers[0].emit({ type: 'done', id: 1, error: null });
    session.run('b');
    expect(workers).toHaveLength(1);
    workers[0].emit({ type: 'output', id: 1, stream: 'stdout', text: 'alt' });
    workers[0].emit({ type: 'done', id: 1, error: null });
    expect(outcomes).toHaveLength(1);
    expect(chunks).toEqual([]);
  });

  it('kills an endless loop by time limit and by the stop button', () => {
    const { session, workers, outcomes } = setup();
    session.run('while True: pass');
    workers[0].emit({ type: 'started', id: 1 });
    vi.advanceTimersByTime(1001);
    expect(workers[0].terminated).toBe(true);
    expect(outcomes[0]).toEqual({ kind: 'timeout', limitMs: 1000 });
    session.run('again');
    expect(workers).toHaveLength(2);
    session.stop();
    expect(workers[1].terminated).toBe(true);
    expect(outcomes[1]).toEqual({ kind: 'stopped' });
  });

  it('reports load failures, hanging loads and crashes', () => {
    const { session, workers, outcomes } = setup();
    session.run('a');
    workers[0].emit({ type: 'fatal', id: 1, stage: 'load', message: 'kaputt' });
    session.run('b');
    vi.advanceTimersByTime(5001);
    session.run('c');
    workers[2].onerror?.({ message: 'boom' });
    expect(outcomes.map((o) => (o.kind === 'crash' ? `${o.stage}` : o.kind))).toEqual(['load', 'load', 'load']);
    expect(workers.every((w) => w.terminated)).toBe(true);
  });

  it('ignores input and a second start at the wrong time, and goes quiet after dispose', () => {
    const { session, workers, outcomes, chunks } = setup();
    session.sendInput('x');
    session.run('a');
    session.run('b');
    session.sendInput('y');
    expect(workers[0].sent).toHaveLength(1);
    workers[0].emit({ type: 'started', id: 1 });
    workers[0].emit({ type: 'output', id: 1, stream: 'stdout', text: 'z' });
    session.dispose();
    vi.advanceTimersByTime(10_000);
    expect(workers[0].terminated).toBe(true);
    expect(outcomes).toEqual([]);
    expect(chunks).toEqual([]);
  });
});

describe('python feature state', () => {
  it('is locked in exam mode and absent in the exam edition', () => {
    expect(pythonFeatureState(false, false)).toBe('available');
    expect(pythonFeatureState(true, false)).toBe('locked');
    expect(pythonFeatureState(true, true)).toBe('absent');
    expect(pythonFeatureState(false, true)).toBe('absent');
  });
});
