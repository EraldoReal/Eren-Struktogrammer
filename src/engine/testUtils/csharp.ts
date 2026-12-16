// Test helper: compiles and runs generated C# with a real .NET SDK (DOTNET_ROOT, then PATH, then ~/.dotnet).
// Many programs go into one project (one namespace each) so that one build and one run check all of them.
// Tests that need it are skipped when no SDK 8+ is installed.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

let sdkMajor = 8;

function findDotnet(): string | null {
  const candidates = [env.DOTNET_ROOT ? `${env.DOTNET_ROOT}/dotnet` : null, 'dotnet', `${env.HOME ?? ''}/.dotnet/dotnet`].filter((c): c is string => !!c);
  for (const bin of candidates) {
    const r = spawnSync(bin, ['--version'], { encoding: 'utf8' });
    const m = `${r.stdout}`.match(/^(\d+)\./);
    if (r.status === 0 && m && Number(m[1]) >= 8) {
      sdkMajor = Number(m[1]); // the program targets the installed SDK (as the app does), so it runs without a second runtime
      return bin;
    }
  }
  return null;
}

export const DOTNET = findDotnet();
export const hasDotnet = DOTNET !== null;

export interface CsItem {
  code: string;
  input?: string;
}

export interface CsResult {
  compileError: string | null;
  stdout: string;
  error: string | null;
}

const toolEnv = (home: string) => ({
  ...env,
  DOTNET_CLI_HOME: home,
  DOTNET_NOLOGO: '1',
  DOTNET_CLI_TELEMETRY_OPTOUT: '1',
  DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1',
  MSBUILDDISABLENODEREUSE: '1',
});

const CSPROJ = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net${sdkMajor}.0</TargetFramework>
    <Nullable>disable</Nullable>
    <ImplicitUsings>disable</ImplicitUsings>
    <StartupObject>Driver</StartupObject>
    <TreatWarningsAsErrors>false</TreatWarningsAsErrors>
    <NoWarn>CS0168;CS0219;CS0162;CS8981;CS0164</NoWarn>
    <InvariantGlobalization>true</InvariantGlobalization>
  </PropertyGroup>
</Project>
`;

/** `namespace Nk;` goes behind the using lines of a program. */
function wrap(code: string, k: number): string {
  const lines = code.split('\n');
  let last = -1;
  lines.forEach((l, i) => {
    if (/^using /.test(l)) last = i;
  });
  lines.splice(last + 1, 0, `namespace N${k};`);
  return lines.join('\n');
}

function driver(count: number): string {
  const cases = Array.from({ length: count }, (_v, k) => `            case ${k}: run = typeof(N${k}.Program); break;`).join('\n');
  return `using System;
using System.IO;
using System.Reflection;
using System.Text;

public static class Driver
{
    public static int Main(string[] args)
    {
        var dir = args[0];
        int count = int.Parse(args[1]);
        var results = new StringBuilder();
        for (int k = 0; k < count; k++)
        {
            if (!File.Exists(Path.Combine(dir, "ok" + k))) continue;
            Type run = null;
            switch (k)
            {
${cases}
            }
            var input = File.ReadAllText(Path.Combine(dir, "in" + k));
            var output = new StringWriter();
            Console.SetIn(new StringReader(input));
            Console.SetOut(output);
            string error = "";
            try
            {
                var main = run.GetMethod("Main", BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Static);
                main.Invoke(null, new object[] { new string[0] });
            }
            catch (TargetInvocationException e) { error = e.InnerException.GetType().Name + ": " + e.InnerException.Message; }
            catch (Exception e) { error = e.GetType().Name + ": " + e.Message; }
            Console.Out.Flush();
            var stdout = new StreamWriter(Console.OpenStandardOutput());
            File.WriteAllText(Path.Combine(dir, "out" + k), output.ToString());
            File.WriteAllText(Path.Combine(dir, "err" + k), error);
        }
        return 0;
    }
}
`;
}

/** Compiles all programs in one project; programs that do not compile are reported one by one. */
export function runCSharpBatch(items: CsItem[], options: { run?: boolean } = {}): CsResult[] {
  if (!DOTNET) throw new Error('no .NET SDK available');
  const dir = mkdtempSync(`${tmpdir()}/strukto-cs-`);
  const home = `${dir}/home`;
  mkdirSync(home);
  try {
    const results: CsResult[] = items.map(() => ({ compileError: null, stdout: '', error: null }));
    writeFileSync(`${dir}/p.csproj`, CSPROJ);
    writeFileSync(`${dir}/Driver.cs`, driver(items.length));
    items.forEach((it, k) => {
      writeFileSync(`${dir}/P${k}.cs`, wrap(it.code, k));
      writeFileSync(`${dir}/in${k}`, it.input ?? '');
    });
    let bad = new Set<number>();
    for (let attempt = 0; attempt < 8; attempt++) {
      const b = spawnSync(DOTNET, ['build', `${dir}/p.csproj`, '-c', 'Debug', '-o', `${dir}/out`, '-nologo', '-v', 'q', '-clp:NoSummary'], {
        encoding: 'utf8',
        env: toolEnv(home),
        timeout: 280_000,
        maxBuffer: 64 * 1024 * 1024,
      });
      if (b.status === 0) break;
      const text = `${b.stdout}${b.stderr}`;
      const failing = new Set<number>();
      for (const line of text.split('\n')) {
        const hit = line.match(/P(\d+)\.cs\((\d+),(\d+)\): error (CS\d+): (.*?) \[/);
        if (hit) {
          const k = Number(hit[1]);
          failing.add(k);
          const r = results[k];
          r.compileError = `${r.compileError ?? ''}${hit[4]} line ${hit[2]}: ${hit[5]}\n`;
        }
      }
      if (failing.size === 0) {
        results.forEach((r) => (r.compileError ??= text.slice(0, 2000)));
        return results;
      }
      for (const k of failing) {
        bad.add(k);
        rmSync(`${dir}/P${k}.cs`);
        // keep the namespace so that the driver still compiles
        writeFileSync(`${dir}/P${k}.cs`, `namespace N${k}; class Program { static void Main() {} }\n`);
      }
      bad = new Set(bad);
    }
    if (options.run === false) return results;
    items.forEach((_it, k) => {
      if (!bad.has(k)) writeFileSync(`${dir}/ok${k}`, '1');
    });
    const run = spawnSync(DOTNET, [`${dir}/out/p.dll`, dir, String(items.length)], { encoding: 'utf8', env: toolEnv(home), timeout: 200_000 });
    items.forEach((_it, k) => {
      if (bad.has(k)) return;
      try {
        results[k].stdout = readFileSync(`${dir}/out${k}`, 'utf8');
        const e = readFileSync(`${dir}/err${k}`, 'utf8');
        results[k].error = e === '' ? null : e;
      } catch {
        results[k].error = `no result (${run.stderr.slice(0, 300)})`;
      }
    });
    return results;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
