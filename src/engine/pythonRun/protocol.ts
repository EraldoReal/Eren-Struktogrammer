/** Messages between the editor and the Python worker. */

export interface PythonRunError {
  type: string;
  message: string;
  line: number | null;
  text: string;
}

export type OutputStream = 'stdout' | 'stderr';

export type ToWorker =
  | { type: 'run'; id: number; code: string; baseUrl: string }
  | { type: 'input'; id: number; text: string };

export type FromWorker =
  | { type: 'started'; id: number }
  | { type: 'output'; id: number; stream: OutputStream; text: string }
  | { type: 'input-request'; id: number }
  | { type: 'done'; id: number; error: PythonRunError | null }
  /** The interpreter itself failed (loading or crash); the worker must be discarded. */
  | { type: 'fatal'; id: number; stage: 'load' | 'run'; message: string };
