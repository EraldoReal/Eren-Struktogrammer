// Minimal typing for the one Node API the Python tests use (the project ships no @types/node).
declare module 'node:child_process' {
  export function spawnSync(
    command: string,
    args: string[],
    options?: {
      input?: string;
      encoding?: 'utf8';
      timeout?: number;
      maxBuffer?: number;
    },
  ): { status: number | null; stdout: string; stderr: string };
}

declare module 'node:fs' {
  export function readFileSync(path: URL | string, encoding: 'utf8'): string;
}
