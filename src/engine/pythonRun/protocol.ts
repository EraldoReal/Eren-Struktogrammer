/** Messages between the editor and the Python worker. */

export interface PythonRunError {
  type: string;
  message: string;
  line: number | null;
  text: string;
}

export type OutputStream = 'stdout' | 'stderr';

/** One desk-check step, recorded by runner.py before an element runs. */
export interface TraceStep {
  /** diagram id */
  d: string;
  /** node id */
  n: string;
  /** Python function the step belongs to (`<module>` for the main program) */
  f: string;
  /** call depth (1 = main program) */
  depth: number;
  /** visible variables as Python repr() */
  vars: Record<string, string>;
  /** characters of output printed before this step */
  out: number;
  /** 'then' / 'else' for the branch taken, 'loop' for a loop pass, 'end' after the last element of a pass */
  b?: 'then' | 'else' | 'loop' | 'end';
}

export type ToWorker =
  | { type: 'run'; id: number; code: string; baseUrl: string }
  | { type: 'input'; id: number; text: string };

export type FromWorker =
  | { type: 'started'; id: number }
  | { type: 'output'; id: number; stream: OutputStream; text: string }
  | { type: 'input-request'; id: number }
  | { type: 'done'; id: number; error: PythonRunError | null; trace?: TraceStep[] }
  /** The interpreter itself failed (loading or crash); the worker must be discarded. */
  | { type: 'fatal'; id: number; stage: 'load' | 'run'; message: string };
