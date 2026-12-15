/** Web Worker that runs a JavaScript program. Same messages as the Python worker (see pythonRun/protocol.ts). */
import type { FromWorker, PythonRunError, ToWorker } from '../pythonRun/protocol.ts';
import { formatArgs } from './format.ts';
import { makeAsync } from './transform.ts';

const scope = self as unknown as {
  postMessage(message: FromWorker): void;
  onmessage: ((event: { data: ToWorker }) => void) | null;
};

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
  ...args: string[]
) => (...values: unknown[]) => Promise<unknown>;

const OUTPUT_LIMIT = 2_000_000;
const FLUSH_AT = 8_000;
/** `new AsyncFunction(body)` puts the body below two header lines. */
const HEADER_LINES = 2;

let answerInput: ((text: string) => void) | null = null;

class OutputLimit extends Error {
  constructor() {
    super('Zu viele Ausgaben');
    this.name = 'OutputLimit';
  }
}

export function errorLine(stack: string | undefined): number | null {
  if (!stack) return null;
  for (const m of stack.matchAll(/<anonymous>:(\d+):\d+/g)) {
    const line = Number(m[1]) - HEADER_LINES;
    if (line >= 1) return line;
  }
  return null;
}

function describeError(error: unknown, line: number | null): PythonRunError {
  const e = error instanceof Error ? error : new Error(String(error));
  const where = line ? ` (Zeile ${line})` : '';
  return { type: e.name, message: e.message, line, text: `${e.name}: ${e.message}${where}` };
}

async function execute(id: number, code: string): Promise<void> {
  let out = '';
  let total = 0;
  const flush = () => {
    if (out) scope.postMessage({ type: 'output', id, stream: 'stdout', text: out });
    out = '';
  };
  const write = (text: string) => {
    total += text.length;
    if (total > OUTPUT_LIMIT) throw new OutputLimit();
    out += text;
    if (out.length > FLUSH_AT) flush();
  };
  const errorStream = (text: string) => {
    flush();
    scope.postMessage({ type: 'output', id, stream: 'stderr', text });
  };

  const consoleLike = {
    log: (...a: unknown[]) => write(`${formatArgs(a)}\n`),
    info: (...a: unknown[]) => write(`${formatArgs(a)}\n`),
    debug: (...a: unknown[]) => write(`${formatArgs(a)}\n`),
    warn: (...a: unknown[]) => errorStream(`${formatArgs(a)}\n`),
    error: (...a: unknown[]) => errorStream(`${formatArgs(a)}\n`),
  };
  const processLike = { stdout: { write: (text: string) => write(String(text)) } };
  const prompt = (message?: unknown): Promise<string> =>
    new Promise<string>((resolve) => {
      if (message !== undefined && message !== null && String(message) !== '') write(String(message));
      flush();
      answerInput = resolve;
      scope.postMessage({ type: 'input-request', id });
    });

  let program: (...values: unknown[]) => Promise<unknown>;
  try {
    program = new AsyncFunction('console', 'prompt', 'process', 'alert', makeAsync(code));
  } catch (error) {
    scope.postMessage({ type: 'started', id });
    scope.postMessage({ type: 'done', id, error: describeError(error, null) });
    return;
  }
  scope.postMessage({ type: 'started', id });
  try {
    await program(consoleLike, prompt, processLike, (m: unknown) => consoleLike.log(m));
    flush();
    scope.postMessage({ type: 'done', id, error: null });
  } catch (error) {
    flush();
    const line = error instanceof Error ? errorLine(error.stack) : null;
    scope.postMessage({ type: 'done', id, error: describeError(error, line) });
  }
}

scope.onmessage = ({ data }) => {
  if (data.type === 'run') {
    void execute(data.id, data.code);
  } else if (data.type === 'input') {
    const resolve = answerInput;
    answerInput = null;
    resolve?.(data.text);
  }
};
