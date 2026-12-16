import { beforeAll, describe, expect, it } from 'vitest';
import type { FromWorker, ToWorker } from '../pythonRun/protocol.ts';
import { makeAsync } from './transform.ts';
import { formatValue } from './format.ts';

// The worker file talks to `self`; here `self` is a small stand-in.
const host: { messages: FromWorker[]; onmessage: ((e: { data: ToWorker }) => void) | null } = { messages: [], onmessage: null };
let nextId = 0;

beforeAll(async () => {
  (globalThis as unknown as { self: unknown }).self = {
    postMessage: (m: FromWorker) => host.messages.push(m),
    set onmessage(handler: (e: { data: ToWorker }) => void) {
      host.onmessage = handler;
    },
    get onmessage() {
      return host.onmessage as (e: { data: ToWorker }) => void;
    },
  };
  await import('./jsWorker.ts');
});

async function run(code: string, answers: string[] = []): Promise<{ out: string; err: string; done: Extract<FromWorker, { type: 'done' }> }> {
  host.messages.length = 0;
  nextId += 1;
  const id = nextId;
  host.onmessage!({ data: { type: 'run', id, code, baseUrl: '' } });
  for (let guard = 0; guard < 2000; guard++) {
    await new Promise((r) => setTimeout(r, 1));
    const last = host.messages[host.messages.length - 1];
    if (!last) continue;
    if (last.type === 'input-request') {
      const next = answers.shift() ?? '';
      host.messages.push({ type: 'output', id, stream: 'stdout', text: '' });
      host.onmessage!({ data: { type: 'input', id, text: next } });
    }
    const done = host.messages.find((m): m is Extract<FromWorker, { type: 'done' }> => m.type === 'done');
    if (done) {
      const text = (s: 'stdout' | 'stderr') =>
        host.messages.filter((m) => m.type === 'output' && m.stream === s).map((m) => (m as { text: string }).text).join('');
      return { out: text('stdout'), err: text('stderr'), done };
    }
  }
  throw new Error('no result');
}

describe('javascript worker', () => {
  it('prints, asks for input (the prompt text is output) and finishes', async () => {
    const r = await run('const n = parseInt(prompt("n: "), 10);\nconsole.log(n * 2);', ['21']);
    expect(r.out).toBe('n: 42\n');
    expect(r.done.error).toBeNull();
  });

  it('user functions that read input work (they become async)', async () => {
    const code = 'function lies(p) {\n    return parseInt(prompt(p), 10);\n}\nlet s = lies("a: ") + lies("b: ");\nconsole.log(s);';
    const r = await run(code, ['3', '4']);
    expect(r.out).toBe('a: b: 7\n');
  });

  it('recursion with input-free functions still works', async () => {
    const r = await run('function f(n) {\n    return n < 2 ? n : f(n - 1) + f(n - 2);\n}\nconsole.log(f(15));');
    expect(r.out).toBe('610\n');
  });

  it('formats lists and values like Node', async () => {
    const r = await run('console.log([1, "a", [2, 3]], true, null, 2.5);\nconsole.log([]);');
    expect(r.out).toBe("[ 1, 'a', [ 2, 3 ] ] true null 2.5\n[]\n");
  });

  it('process.stdout.write prints without a line break', async () => {
    const r = await run('process.stdout.write("a");\nprocess.stdout.write("b");\nconsole.log("c");');
    expect(r.out).toBe('abc\n');
  });

  it('console.error goes to the error stream', async () => {
    const r = await run('console.error("oops");');
    expect(r.err).toBe('oops\n');
  });

  it('reports a runtime error with the line of the program', async () => {
    const r = await run('let a = 1;\nlet b = 2;\nconsole.log(nichtda);\nconsole.log(a + b);');
    expect(r.done.error?.type).toBe('ReferenceError');
    expect(r.done.error?.line).toBe(3);
    expect(r.out).toBe('');
  });

  it('reports an error inside a function with the right line', async () => {
    const r = await run('function f(x) {\n    return x.y.z;\n}\nconsole.log("vorher");\nf({});');
    expect(r.done.error?.type).toBe('TypeError');
    expect(r.done.error?.line).toBe(2);
    expect(r.out).toBe('vorher\n');
  });

  it('reports a syntax error', async () => {
    const r = await run('let = ;');
    expect(r.done.error?.type).toBe('SyntaxError');
  });

  it('stops a flood of output', async () => {
    const r = await run('for (let i = 0; i < 1e9; i++) console.log("zeile " + i);');
    expect(r.done.error?.type).toBe('OutputLimit');
  });

  it('prompt in a loop until the input says stop', async () => {
    const r = await run('let sum = 0;\nlet x = parseInt(prompt("x: "), 10);\nwhile (x !== 0) {\n    sum += x;\n    x = parseInt(prompt("x: "), 10);\n}\nconsole.log(sum);', ['5', '6', '0']);
    expect(r.out.endsWith('11\n')).toBe(true);
  });
});

describe('async transformation', () => {
  it('only touches calls of the program\'s own functions and prompt', () => {
    const code = 'function f(a) { return a; }\nconst x = f(1) + Math.max(2, 3) + obj.f(4);\nlet s = "f(2) prompt(3)"; // f(5)';
    const out = makeAsync(code);
    expect(out).toContain('async function f(a)');
    expect(out).toContain('(await f(1))');
    expect(out).toContain('Math.max(2, 3)');
    expect(out).toContain('obj.f(4)');
    expect(out).toContain('"f(2) prompt(3)"');
    expect(out).toContain('// f(5)');
    expect(out.split('\n').length).toBe(code.split('\n').length);
  });

  it('nested calls', () => {
    expect(makeAsync('function g(a) { return a; }\ng(g(prompt("x")));')).toContain('(await g((await g((await prompt("x")))))');
  });
});

describe('format', () => {
  it('writes values', () => {
    expect(formatValue(['a'])).toBe("[ 'a' ]");
    expect(formatValue(-0)).toBe('-0');
    expect(formatValue({ a: 1 })).toBe('{ a: 1 }');
    expect(formatValue(undefined)).toBe('undefined');
  });
});
