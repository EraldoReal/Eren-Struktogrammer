import { describe, expect, it } from 'vitest';
import {
  JavaRunSession,
  compileErrorLine,
  resetRunIdsForTests,
  exceptionLine,
  type JavaBridge,
  type JavaChunk,
  type JavaOutcome,
  type JavaPhase,
  type JavaRunEvent,
} from './session.ts';

function setup() {
  resetRunIdsForTests(0);
  let handler: ((e: JavaRunEvent) => void) | null = null;
  const calls: string[] = [];
  const bridge: JavaBridge = {
    run: async (id, code) => void calls.push(`run ${id} ${code.length}`),
    sendInput: async (id, text) => void calls.push(`input ${id} ${text}`),
    stop: async (id) => void calls.push(`stop ${id}`),
    listen: async (h) => {
      handler = h;
      return () => {
        handler = null;
      };
    },
  };
  const phases: JavaPhase[] = [];
  const chunks: JavaChunk[] = [];
  const outcomes: JavaOutcome[] = [];
  const session = new JavaRunSession({
    bridge,
    onPhase: (p) => phases.push(p),
    onChunks: (c) => chunks.push(...c),
    onOutcome: (o) => outcomes.push(o),
  });
  const send = (e: JavaRunEvent) => handler?.(e);
  return { session, calls, phases, chunks, outcomes, send, isListening: () => handler !== null };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('java run session', () => {
  it('runs a program: compiling, running, output, input, success', async () => {
    const t = setup();
    await t.session.run('class Main {}');
    expect(t.phases).toEqual(['compiling']);
    expect(t.calls).toEqual(['run 1 13']);
    t.send({ kind: 'started', id: 1 });
    t.send({ kind: 'out', id: 1, stream: 'stdout', text: 'Name: ' });
    t.session.sendInput('Zoë');
    t.send({ kind: 'out', id: 1, stream: 'stdout', text: 'Hallo Zoë\n' });
    t.send({ kind: 'done', id: 1, outcome: 'ok', exitCode: 0, durationMs: 450 });
    expect(t.phases).toEqual(['compiling', 'running', 'idle']);
    expect(t.chunks.map((c) => `${c.stream}:${c.text}`)).toEqual(['stdout:Name: ', 'input:Zoë\n', 'stdout:Hallo Zoë\n']);
    expect(t.calls).toContain('input 1 Zoë');
    expect(t.outcomes).toEqual([{ kind: 'success', durationMs: 450 }]);
  });

  it('reports compile errors with the line', async () => {
    const t = setup();
    await t.session.run('x');
    t.send({ kind: 'compile-error', id: 1, text: "Main.java:7: error: ';' expected\n  int x\n       ^" });
    expect(t.outcomes).toEqual([{ kind: 'compile-error', text: expect.stringContaining('expected'), line: 7 }]);
    expect(t.phases.at(-1)).toBe('idle');
  });

  it('knows the line of an exception', async () => {
    const t = setup();
    await t.session.run('x');
    t.send({ kind: 'started', id: 1 });
    t.send({ kind: 'out', id: 1, stream: 'stderr', text: 'Exception in thread "main" java.lang.ArithmeticException: / by zero\n\tat Main.main(Main.java:5)\n' });
    t.send({ kind: 'done', id: 1, outcome: 'exit', exitCode: 1, durationMs: 80 });
    expect(t.outcomes).toEqual([{ kind: 'exit', code: 1, durationMs: 80, line: 5 }]);
  });

  it('maps stop, timeout, output limit, missing JDK and failures', async () => {
    for (const [event, expected] of [
      [{ kind: 'done', id: 1, outcome: 'stopped', exitCode: null, durationMs: 1 }, { kind: 'stopped' }],
      [{ kind: 'done', id: 1, outcome: 'timeout', exitCode: null, durationMs: 1 }, { kind: 'timeout' }],
      [{ kind: 'done', id: 1, outcome: 'output-limit', exitCode: null, durationMs: 1 }, { kind: 'output-limit' }],
      [{ kind: 'no-jdk', id: 1, tooOld: 8 }, { kind: 'no-jdk', tooOld: 8 }],
      [{ kind: 'failed', id: 1, message: 'boom' }, { kind: 'failed', message: 'boom' }],
    ] as [JavaRunEvent, JavaOutcome][]) {
      const t = setup();
      await t.session.run('x');
      t.send(event);
      expect(t.outcomes).toEqual([expected]);
    }
  });

  it('ignores events of an earlier run and does not start twice', async () => {
    const t = setup();
    await t.session.run('a');
    await t.session.run('b'); // still running: ignored
    expect(t.calls).toEqual(['run 1 1']);
    t.send({ kind: 'done', id: 1, outcome: 'ok', exitCode: 0, durationMs: 1 });
    await t.session.run('c');
    expect(t.calls).toEqual(['run 1 1', 'run 2 1']);
    t.send({ kind: 'out', id: 1, stream: 'stdout', text: 'late' }); // belongs to run 1
    t.send({ kind: 'done', id: 1, outcome: 'ok', exitCode: 0, durationMs: 1 });
    expect(t.outcomes).toHaveLength(1);
    expect(t.chunks).toEqual([]);
  });

  it('input only goes to a running program; stop and dispose', async () => {
    const t = setup();
    t.session.sendInput('nobody listens');
    t.session.stop();
    expect(t.calls).toEqual([]);
    await t.session.run('x');
    t.session.sendInput('too early'); // still compiling
    expect(t.calls).toEqual(['run 1 1']);
    t.session.stop();
    await flush();
    expect(t.calls).toContain('stop 1');
    t.session.dispose();
    await flush();
    expect(t.isListening()).toBe(false);
  });

  it('a failing bridge ends the run', async () => {
    const t = setup();
    const broken = new JavaRunSession({
      bridge: { run: async () => { throw new Error('no tauri'); }, sendInput: async () => {}, stop: async () => {}, listen: async () => () => {} },
      onPhase: (p) => t.phases.push(p),
      onChunks: () => {},
      onOutcome: (o) => t.outcomes.push(o),
    });
    await broken.run('x');
    expect(t.outcomes[0]).toMatchObject({ kind: 'failed' });
    expect(t.phases.at(-1)).toBe('idle');
  });

  it('extracts lines', () => {
    expect(compileErrorLine('Main.java:12: error: x')).toBe(12);
    expect(compileErrorLine('nothing')).toBeNull();
    expect(compileErrorLine('Program.cs:7: error CS1002: ; expected')).toBe(7);
    expect(exceptionLine('Unhandled exception. System.X\n   at Program.F() in /tmp/x/Program.cs:line 4\n   at Program.Main() in /tmp/x/Program.cs:line 9')).toBe(4);
    expect(exceptionLine('java.lang.X\n\tat Main.f(Main.java:3)\n\tat Main.main(Main.java:9)')).toBe(3);
    expect(exceptionLine('')).toBeNull();
  });
});

describe('run ids', () => {
  it('differ between sessions, so two consoles never mix up their runs', async () => {
    const a = setup();
    const b = setup();
    await a.session.run('x');
    await b.session.run('y');
    const idOf = (calls: string[]) => calls[0].split(' ')[1];
    expect(idOf(a.calls)).not.toBe(idOf(b.calls));
  });
});
