/** Web Worker that hosts Pyodide. The interpreter files ship inside the desktop bundle. */
import runnerSource from './runner.py?raw';
import type { FromWorker, OutputStream, PythonRunError, ToWorker, TraceStep } from './protocol.ts';

interface PythonHost {
  write(stream: OutputStream, text: string): void;
  read(prompt: string): Promise<string>;
}

type RunFunction = (code: string, host: PythonHost) => Promise<string>;

const scope = self as unknown as {
  postMessage(message: FromWorker): void;
  onmessage: ((event: { data: ToWorker }) => void) | null;
};

let runner: Promise<RunFunction> | null = null;
let answerInput: ((text: string) => void) | null = null;

async function loadRunner(baseUrl: string): Promise<RunFunction> {
  const { loadPyodide } = await import(/* @vite-ignore */ `${baseUrl}pyodide.mjs`);
  const pyodide = await loadPyodide({ indexURL: baseUrl });
  pyodide.FS.writeFile('/home/pyodide/strukto_runner.py', runnerSource);
  return pyodide.pyimport('strukto_runner').run as RunFunction;
}

const describe = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).slice(0, 2000);

async function execute(id: number, code: string, baseUrl: string): Promise<void> {
  let run: RunFunction;
  try {
    runner ??= loadRunner(baseUrl);
    run = await runner;
  } catch (error) {
    scope.postMessage({ type: 'fatal', id, stage: 'load', message: describe(error) });
    return;
  }
  scope.postMessage({ type: 'started', id });
  const host: PythonHost = {
    write: (stream, text) => scope.postMessage({ type: 'output', id, stream, text }),
    read: () =>
      new Promise<string>((resolve) => {
        answerInput = resolve;
        scope.postMessage({ type: 'input-request', id });
      }),
  };
  try {
    const result = JSON.parse(await run(code, host)) as { error: PythonRunError | null; trace?: TraceStep[] };
    scope.postMessage({ type: 'done', id, error: result.error, ...(result.trace ? { trace: result.trace } : {}) });
  } catch (error) {
    scope.postMessage({ type: 'fatal', id, stage: 'run', message: describe(error) });
  }
}

scope.onmessage = ({ data }) => {
  if (data.type === 'run') {
    void execute(data.id, data.code, data.baseUrl);
  } else if (data.type === 'input') {
    const resolve = answerInput;
    answerInput = null;
    resolve?.(data.text);
  }
};
