// Test helper: executes the in-app runner (runner.py) with real python3 and scripted input.
import { spawnSync } from 'node:child_process';
import runnerSource from '../pythonRun/runner.py?raw';
import type { PythonRunError, TraceStep } from '../pythonRun/protocol.ts';
import { PYTHON } from './python.ts';

export interface RunnerCase {
  code: string;
  inputs?: string[];
}

export interface RunnerResult {
  stdout: string;
  stderr: string;
  prompts: string[];
  error: PythonRunError | null;
  leftover: number;
  trace: TraceStep[];
}

const HARNESS = `
import asyncio, json, sys, types
data = json.load(sys.stdin)
runner = types.ModuleType("strukto_runner")
exec(compile(data["runner"], "runner.py", "exec"), runner.__dict__)

class Host:
    def __init__(self, inputs):
        self.inputs = list(inputs)
        self.out = {"stdout": [], "stderr": []}
        self.prompts = []
    def write(self, stream, text):
        self.out[stream].append(text)
    async def read(self, prompt):
        self.prompts.append(prompt)
        await asyncio.sleep(0)
        if not self.inputs:
            raise EOFError("keine Eingabe mehr")
        return self.inputs.pop(0)

results = []
for case in data["cases"]:
    host = Host(case.get("inputs") or [])
    result = json.loads(asyncio.run(runner.run(case["code"], host)))
    results.append({"stdout": "".join(host.out["stdout"]), "stderr": "".join(host.out["stderr"]),
                    "prompts": host.prompts, "error": result["error"], "leftover": len(host.inputs),
                    "trace": result.get("trace", [])})
json.dump(results, sys.stdout)
`;

export function runWithRunner(cases: RunnerCase[]): RunnerResult[] {
  if (!PYTHON) throw new Error('python3 not available');
  const r = spawnSync(PYTHON, ['-I', '-c', HARNESS], {
    input: JSON.stringify({ runner: runnerSource, cases }),
    encoding: 'utf8',
    timeout: 60_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status !== 0) throw new Error(`runner harness failed: ${r.stderr}`);
  return JSON.parse(r.stdout) as RunnerResult[];
}

/** The same program run by plain python3: stdout includes the input() prompts. */
export function runPlain(code: string, inputs: string[]): { stdout: string; status: number | null } {
  if (!PYTHON) throw new Error('python3 not available');
  const r = spawnSync(PYTHON, ['-I', '-c', code], {
    input: inputs.map((line) => `${line}\n`).join(''),
    encoding: 'utf8',
    timeout: 20_000,
  });
  return { stdout: r.stdout, status: r.status };
}
