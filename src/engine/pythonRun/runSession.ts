/** Controls one Python console: worker lifetime, output batching, input, stop and time limit. */
import type { FromWorker, OutputStream, PythonRunError, ToWorker, TraceStep } from './protocol.ts';

export interface WorkerLike {
  postMessage(message: ToWorker): void;
  terminate(): void;
  onmessage: ((event: { data: FromWorker }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

export type RunPhase = 'idle' | 'loading' | 'running' | 'input';

export type RunOutcome =
  | { kind: 'success'; durationMs: number }
  | { kind: 'error'; error: PythonRunError }
  | { kind: 'stopped' }
  | { kind: 'timeout'; limitMs: number }
  | { kind: 'crash'; stage: 'load' | 'run'; message: string };

export interface ConsoleChunk {
  stream: OutputStream | 'input';
  text: string;
}

export interface RunSessionOptions {
  createWorker(): WorkerLike;
  baseUrl: string;
  onPhase(phase: RunPhase): void;
  onChunks(chunks: ConsoleChunk[]): void;
  onOutcome(outcome: RunOutcome): void;
  /** Desk check: the recorded steps, delivered right before the outcome (empty without trace marks). */
  onTrace?(steps: TraceStep[]): void;
  /** Longest time the program may compute without finishing or asking for input. */
  runLimitMs?: number;
  loadLimitMs?: number;
  flushMs?: number;
  now?(): number;
}

export class PythonRunSession {
  private worker: WorkerLike | null = null;
  private phase: RunPhase = 'idle';
  private runId = 0;
  private busyMs = 0;
  private segmentStart = 0;
  private watchdog: ReturnType<typeof setTimeout> | null = null;
  private pending: ConsoleChunk[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly options: RunSessionOptions) {}

  run(code: string): void {
    if (this.phase !== 'idle') return;
    this.runId += 1;
    this.busyMs = 0;
    this.setPhase('loading');
    const limit = this.options.loadLimitMs ?? 60_000;
    this.arm(limit, () =>
      this.fail({ kind: 'crash', stage: 'load', message: `Timeout (${Math.round(limit / 1000)} s)` }),
    );
    try {
      this.ensureWorker().postMessage({ type: 'run', id: this.runId, code, baseUrl: this.options.baseUrl });
    } catch (error) {
      this.fail({ kind: 'crash', stage: 'load', message: String(error) });
    }
  }

  sendInput(text: string): void {
    if (this.phase !== 'input') return;
    this.push({ stream: 'input', text: `${text}\n` });
    this.flush();
    this.startSegment();
    this.worker?.postMessage({ type: 'input', id: this.runId, text });
  }

  stop(): void {
    if (this.phase === 'idle') return;
    this.fail({ kind: 'stopped' });
  }

  dispose(): void {
    this.disarm();
    if (this.flushTimer !== null) clearTimeout(this.flushTimer);
    this.flushTimer = null;
    this.pending = [];
    this.discardWorker();
    this.phase = 'idle';
    this.runId += 1;
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  private ensureWorker(): WorkerLike {
    if (this.worker) return this.worker;
    const worker = this.options.createWorker();
    worker.onmessage = ({ data }) => {
      if (worker === this.worker) this.receive(data);
    };
    worker.onerror = (event) => {
      if (worker !== this.worker) return;
      const stage = this.phase === 'loading' ? 'load' : 'run';
      if (this.phase === 'idle') this.discardWorker();
      else this.fail({ kind: 'crash', stage, message: event.message ?? 'Worker error' });
    };
    this.worker = worker;
    return worker;
  }

  private receive(message: FromWorker): void {
    if (message.id !== this.runId || this.phase === 'idle') return;
    switch (message.type) {
      case 'started':
        this.startSegment();
        break;
      case 'output':
        this.push({ stream: message.stream, text: message.text });
        break;
      case 'input-request':
        this.busyMs += this.now() - this.segmentStart;
        this.disarm();
        this.flush();
        this.setPhase('input');
        break;
      case 'done':
        if (this.phase === 'running') this.busyMs += this.now() - this.segmentStart;
        this.options.onTrace?.(message.trace ?? []);
        this.finish(
          message.error ? { kind: 'error', error: message.error } : { kind: 'success', durationMs: this.busyMs },
        );
        break;
      case 'fatal':
        this.fail({ kind: 'crash', stage: message.stage, message: message.message });
        break;
    }
  }

  private startSegment(): void {
    this.segmentStart = this.now();
    this.setPhase('running');
    const limit = this.options.runLimitMs ?? 30_000;
    this.arm(limit, () => this.fail({ kind: 'timeout', limitMs: limit }));
  }

  private arm(ms: number, action: () => void): void {
    this.disarm();
    this.watchdog = setTimeout(action, ms);
  }

  private disarm(): void {
    if (this.watchdog !== null) clearTimeout(this.watchdog);
    this.watchdog = null;
  }

  private push(chunk: ConsoleChunk): void {
    this.pending.push(chunk);
    // Batched, so that thousands of print() calls do not re-render the console one by one.
    this.flushTimer ??= setTimeout(() => this.flush(), this.options.flushMs ?? 40);
  }

  private flush(): void {
    if (this.flushTimer !== null) clearTimeout(this.flushTimer);
    this.flushTimer = null;
    if (this.pending.length === 0) return;
    const chunks = this.pending;
    this.pending = [];
    this.options.onChunks(chunks);
  }

  /** Ends the run and throws the worker away – the only reliable way to stop busy Python code. */
  private fail(outcome: RunOutcome): void {
    this.discardWorker();
    this.finish(outcome);
  }

  private finish(outcome: RunOutcome): void {
    this.disarm();
    this.flush();
    this.setPhase('idle');
    this.options.onOutcome(outcome);
  }

  private discardWorker(): void {
    this.worker?.terminate();
    this.worker = null;
  }

  private setPhase(phase: RunPhase): void {
    if (this.phase === phase) return;
    this.phase = phase;
    this.options.onPhase(phase);
  }
}
