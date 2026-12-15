// Test helper: compiles and runs generated Java with a real JDK (JAVA_HOME, then PATH).
// Tests that need it are skipped when no working JDK 11+ is installed. The macOS stubs in
// /usr/bin (they only print "Unable to locate a Java Runtime") do not count: the version is asked first.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

function tool(name: 'java' | 'javac'): string | null {
  const candidates = [env.JAVA_HOME ? `${env.JAVA_HOME}/bin/${name}` : null, name].filter((c): c is string => !!c);
  for (const bin of candidates) {
    const r = spawnSync(bin, ['-version'], { encoding: 'utf8' });
    const text = `${r.stdout}${r.stderr}`;
    const m = text.match(/(?:version "|javac )(\d+)/);
    if (r.status === 0 && m && Number(m[1]) >= 11) return bin;
  }
  return null;
}

export const JAVAC = tool('javac');
export const JAVA = tool('java');
export const hasJava = JAVAC !== null && JAVA !== null;

export interface JavaRun {
  compileError: string | null;
  stdout: string;
  stderr: string;
  status: number | null;
}

/** Compiles `Main.java` and runs it with `stdin`. */
export function runJava(code: string, stdin = ''): JavaRun {
  if (!JAVAC || !JAVA) throw new Error('no JDK available');
  const dir = mkdtempSync(`${tmpdir()}/strukto-java-`);
  try {
    writeFileSync(`${dir}/Main.java`, code);
    const c = spawnSync(JAVAC, ['-encoding', 'UTF-8', '-Xlint:none', '-d', dir, `${dir}/Main.java`], { encoding: 'utf8', timeout: 60_000 });
    if (c.status !== 0) return { compileError: `${c.stdout}${c.stderr}`, stdout: '', stderr: '', status: c.status };
    const r = spawnSync(JAVA, ['-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-cp', dir, 'Main'], {
      encoding: 'utf8',
      input: stdin,
      timeout: 20_000,
      maxBuffer: 16 * 1024 * 1024,
    });
    return { compileError: null, stdout: r.stdout, stderr: r.stderr, status: r.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Compile only, many sources in one javac call per file (faster than running them). */
export function compileJava(code: string): string | null {
  if (!JAVAC) throw new Error('no JDK available');
  const dir = mkdtempSync(`${tmpdir()}/strukto-java-`);
  try {
    writeFileSync(`${dir}/Main.java`, code);
    const c = spawnSync(JAVAC, ['-encoding', 'UTF-8', '-Xlint:none', '-d', dir, `${dir}/Main.java`], { encoding: 'utf8', timeout: 60_000 });
    return c.status === 0 ? null : `${c.stdout}${c.stderr}`;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Compiles many sources in one javac call (the JVM start dominates). Every source is a complete
 * `Main.java`; it is renamed to `Main<i>` so that all of them can live next to each other.
 * Returns, per source, null (compiles) or the first error message.
 */
export function compileBatch(sources: string[]): (string | null)[] {
  if (!JAVAC) throw new Error('no JDK available');
  const dir = mkdtempSync(`${tmpdir()}/strukto-java-`);
  try {
    const files = sources.map((code, i) => {
      const renamed = code.replace(/public class Main \{/, `class Main${i} {`).replace(/\bMain\b(?=\s*\.)/g, `Main${i}`);
      const file = `${dir}/Main${i}.java`;
      writeFileSync(file, renamed);
      return file;
    });
    const list = `${dir}/files.txt`;
    writeFileSync(list, files.join('\n'));
    const c = spawnSync(JAVAC, ['-encoding', 'UTF-8', '-Xlint:none', '-Xmaxerrs', '100000', '-d', dir, `@${list}`], {
      encoding: 'utf8',
      timeout: 600_000,
      maxBuffer: 256 * 1024 * 1024,
    });
    const out = sources.map((): string | null => null) as (string | null)[];
    const text = `${c.stdout}${c.stderr}`;
    for (const m of text.matchAll(/Main(\d+)\.java:(\d+): error: ([^\n]*)\n([^\n]*)/g)) {
      const i = Number(m[1]);
      out[i] ??= `line ${m[2]}: ${m[3]}  >>> ${m[4].trim()}`;
    }
    if (c.status !== 0 && out.filter(Boolean).length === 0) {
      for (let i = 0; i < out.length; i++) out[i] = `javac failed: ${text.slice(0, 300)}`;
    }
    return out;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
