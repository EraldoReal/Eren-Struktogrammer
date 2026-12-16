/**
 * Controls one Java console: starts the program through the desktop app (javac + java), passes input,
 * collects output and tells how the run ended. The desktop side is behind `JavaBridge`, so the logic
 * can be tested without Tauri.
 */

/** Events of the desktop side (see src-tauri/src/java_run.rs). */
export type JavaRunEvent =
  | { kind: 'compiling'; id: number }
  | { kind: 'started'; id: number }
  | { kind: 'out'; id: number; stream: 'stdout' | 'stderr'; text: string }
  | { kind: 'compile-error'; id: number; text: string }
  /** no JDK (Java) or no .NET SDK (C#) found */
  | { kind: 'no-jdk'; id: number; tooOld: number | null }
  | { kind: 'failed'; id: number; message: string }
  | { kind: 'done'; id: number; outcome: 'ok' | 'exit' | 'stopped' | 'timeout' | 'output-limit'; exitCode: number | null; durationMs: number };

export interface JdkInfo {
  home: string;
  major: number;
  version: string;
  source: 'env' | 'path' | 'system' | 'app';
}

export interface DetectResult {
  found: JdkInfo | null;
  tooOld: number | null;
  min: number;
}

export interface JavaBridge {
  run(id: number, code: string): Promise<void>;
  sendInput(id: number, text: string): Promise<void>;
  stop(id: number): Promise<void>;
  /** Registers for events; returns the function that unregisters. */
  listen(handler: (event: JavaRunEvent) => void): Promise<() => void>;
}

export type JavaPhase = 'idle' | 'compiling' | 'running';

export type JavaOutcome =
  | { kind: 'success'; durationMs: number }
  /** The program ended with an error (exception or System.exit(n) with n != 0). */
  | { kind: 'exit'; code: number | null; durationMs: number; line: number | null }
  | { kind: 'compile-error'; text: string; line: number | null }
  | { kind: 'stopped' }
  | { kind: 'timeout' }
  | { kind: 'output-limit' }
  | { kind: 'no-jdk'; tooOld: number | null }
  | { kind: 'failed'; message: string };

export interface JavaChunk {
  stream: 'stdout' | 'stderr' | 'input';
  text: string;
}

export interface JavaSessionOptions {
  bridge: JavaBridge;
  onPhase(phase: JavaPhase): void;
  onChunks(chunks: JavaChunk[]): void;
  onOutcome(outcome: JavaOutcome): void;
}

/** Which desktop toolchain a console talks to: the commands and events are named after it. */
export type Runtime = 'java' | 'csharp';

/** `Main.java:12: error: …` or `Program.cs:12: error CS1002: …` -> 12 */
export function compileErrorLine(text: string): number | null {
  const match = /^(?:Main\.java|Program\.cs):(\d+):/m.exec(text);
  return match ? Number(match[1]) : null;
}

/** `at Main.main(Main.java:7)` or `in …/Program.cs:line 7` -> 7 (the innermost frame that belongs to the program) */
export function exceptionLine(stderr: string): number | null {
  const match = /\(Main\.java:(\d+)\)/.exec(stderr) ?? /Program\.cs:line (\d+)/.exec(stderr);
  return match ? Number(match[1]) : null;
}

let nextRunId = 1 + Math.floor(Math.random() * 1_000_000_000);

/** Tests need predictable ids. */
export function resetRunIdsForTests(lastId = 0): void {
  nextRunId = lastId;
}

export class JavaRunSession {
  private phase: JavaPhase = 'idle';
  private runId = 0;
  private unlisten: (() => void) | null = null;
  private listening: Promise<void> | null = null;
  private stderrText = '';
  private disposed = false;

  constructor(private readonly options: JavaSessionOptions) {}

  private setPhase(phase: JavaPhase): void {
    if (this.phase === phase) return;
    this.phase = phase;
    this.options.onPhase(phase);
  }

  private ensureListening(): Promise<void> {
    this.listening ??= this.options.bridge
      .listen((event) => this.handle(event))
      .then((stop) => {
        if (this.disposed) stop();
        else this.unlisten = stop;
      });
    return this.listening;
  }

  async run(code: string): Promise<void> {
    if (this.phase !== 'idle' || this.disposed) return;
    // ids are unique in the process (random start): another window's console gets the same events
    nextRunId += 1;
    this.runId = nextRunId;
    const id = this.runId;
    this.stderrText = '';
    this.setPhase('compiling');
    try {
      await this.ensureListening();
      await this.options.bridge.run(id, code);
    } catch (error) {
      if (this.runId === id && this.phase !== 'idle') this.finish({ kind: 'failed', message: String(error) });
    }
  }

  sendInput(text: string): void {
    if (this.phase !== 'running') return;
    this.options.onChunks([{ stream: 'input', text: `${text}\n` }]);
    void this.options.bridge.sendInput(this.runId, text).catch(() => undefined);
  }

  stop(): void {
    if (this.phase === 'idle') return;
    void this.options.bridge.stop(this.runId).catch(() => undefined);
  }

  dispose(): void {
    if (this.phase !== 'idle') void this.options.bridge.stop(this.runId).catch(() => undefined);
    this.disposed = true;
    this.unlisten?.();
    this.unlisten = null;
  }

  private finish(outcome: JavaOutcome): void {
    this.setPhase('idle');
    this.options.onOutcome(outcome);
  }

  private handle(event: JavaRunEvent): void {
    // events of an earlier run (stopped just before) must not reach this one
    if (event.id !== this.runId || this.phase === 'idle') return;
    switch (event.kind) {
      case 'compiling':
        this.setPhase('compiling');
        return;
      case 'started':
        this.setPhase('running');
        return;
      case 'out':
        if (event.stream === 'stderr') this.stderrText = (this.stderrText + event.text).slice(-20_000);
        this.options.onChunks([{ stream: event.stream, text: event.text }]);
        return;
      case 'compile-error':
        this.finish({ kind: 'compile-error', text: event.text, line: compileErrorLine(event.text) });
        return;
      case 'no-jdk':
        this.finish({ kind: 'no-jdk', tooOld: event.tooOld });
        return;
      case 'failed':
        this.finish({ kind: 'failed', message: event.message });
        return;
      case 'done':
        switch (event.outcome) {
          case 'ok':
            this.finish({ kind: 'success', durationMs: event.durationMs });
            return;
          case 'exit':
            this.finish({ kind: 'exit', code: event.exitCode, durationMs: event.durationMs, line: exceptionLine(this.stderrText) });
            return;
          case 'stopped':
            this.finish({ kind: 'stopped' });
            return;
          case 'timeout':
            this.finish({ kind: 'timeout' });
            return;
          case 'output-limit':
            this.finish({ kind: 'output-limit' });
            return;
        }
    }
  }
}

/** The real bridge: Tauri commands and events of the desktop app. */
export function tauriJavaBridge(runtime: Runtime = 'java'): JavaBridge {
  const core = () => import('@tauri-apps/api/core');
  return {
    run: async (id, code) => (await core()).invoke(`${runtime}_run`, { id, code }),
    sendInput: async (id, text) => (await core()).invoke(`${runtime}_send_input`, { id, text }),
    stop: async (id) => (await core()).invoke(`${runtime}_stop`, { id }),
    listen: async (handler) => {
      const { listen } = await import('@tauri-apps/api/event');
      return listen<JavaRunEvent>(`${runtime}-run`, ({ payload }) => handler(payload));
    },
  };
}

export async function detectJava(runtime: Runtime = 'java'): Promise<DetectResult> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<DetectResult>(`${runtime}_detect`);
}
