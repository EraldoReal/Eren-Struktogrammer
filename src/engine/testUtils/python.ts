// Test helper: runs real Python (python3) so the converter can be verified against the
// actual interpreter. Tests that need it are skipped when python3 is not installed.
import { spawnSync } from 'node:child_process';

function findPython(): string | null {
  for (const bin of ['python3', 'python']) {
    const r = spawnSync(bin, ['-c', 'import sys; print(sys.version_info >= (3, 10))'], {
      encoding: 'utf8',
    });
    if (r.status === 0 && r.stdout.trim() === 'True') return bin;
  }
  return null;
}

export const PYTHON = findPython();
export const hasPython = PYTHON !== null;

const COMPILE_SCRIPT = `
import json, sys
items = json.load(sys.stdin)
mode = items["mode"]
out = []
for src in items["sources"]:
    try:
        compile(src, '<generated>', mode)
        out.append(None)
    except SyntaxError as e:
        out.append("%s (line %s)" % (e.msg, e.lineno))
    except Exception as e:
        out.append(type(e).__name__ + ": " + str(e))
json.dump(out, sys.stdout)
`;

/** Returns, for each source, null when it compiles (syntax + compile-time checks such as `break` outside a loop) or an error message. */
export function pythonSyntaxErrors(
  sources: string[],
  mode: 'exec' | 'eval' = 'exec',
): (string | null)[] {
  if (!PYTHON) throw new Error('python3 not available');
  const r = spawnSync(PYTHON, ['-c', COMPILE_SCRIPT], {
    input: JSON.stringify({ mode, sources }),
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (r.status !== 0) throw new Error(`python failed: ${r.stderr}`);
  return JSON.parse(r.stdout) as (string | null)[];
}

export interface PyRun {
  stdout: string;
  stderr: string;
  status: number | null;
}

// input("prompt: ") would put the prompt into stdout; tests compare program output only.
const QUIET_INPUT = "import builtins as _b; _oi = _b.input; _b.input = lambda p='': _oi()\n";

/** Runs a program with the given stdin. Prompts of input() are suppressed in stdout. */
export function runPython(code: string, stdin = ''): PyRun {
  if (!PYTHON) throw new Error('python3 not available');
  const r = spawnSync(PYTHON, ['-I', '-c', QUIET_INPUT + code], {
    input: stdin,
    encoding: 'utf8',
    timeout: 20_000,
    maxBuffer: 16 * 1024 * 1024,
  });
  return { stdout: r.stdout, stderr: r.stderr, status: r.status };
}
