// Test helper: runs generated JavaScript in Node the way the worker does (async, prompt from a list).
import { formatArgs } from '../jsRun/format.ts';
import { makeAsync } from '../jsRun/transform.ts';

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (...args: string[]) => (...a: unknown[]) => Promise<unknown>;

export interface JsRun {
  stdout: string;
  error: string | null;
}

export async function runJs(code: string, inputs: string[] = []): Promise<JsRun> {
  let out = '';
  const queue = [...inputs];
  const consoleLike = { log: (...a: unknown[]) => void (out += `${formatArgs(a)}\n`) };
  const prompt = async () => (queue.length ? queue.shift()! : null);
  try {
    const processLike = { stdout: { write: (text: string) => void (out += text) } };
    const fn = new AsyncFunction('console', 'prompt', 'process', makeAsync(code));
    await Promise.race([
      fn(consoleLike, prompt, processLike),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 10_000)),
    ]);
    return { stdout: out, error: null };
  } catch (error) {
    return { stdout: out, error: String(error) };
  }
}
