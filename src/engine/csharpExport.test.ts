// The school and university programs, translated to C#, compiled and run with a real .NET SDK and compared with the
// same programs run as Java. Skipped without a .NET SDK 8+ (see testUtils/csharp.ts) or without a JDK.
import { describe, expect, it } from 'vitest';
import { convertProjectToCSharpDetailed } from './csharpExport.ts';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { hasDotnet, runCSharpBatch } from './testUtils/csharp.ts';
import { hasJava, runJava } from './testUtils/java.ts';
import { project } from './testUtils/pythonFuzz.ts';
import { PROGRAMS } from './testUtils/schoolPrograms.ts';
import { PROGS } from './testUtils/universityPrograms.ts';

/** C# writes True/False and whole doubles without ".0". */
const canon = (s: string) =>
  s
    .replace(/\r\n/g, '\n')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/(\d+)\.0\b/g, '$1')
    .trimEnd();

const ALL = [...PROGRAMS, ...PROGS.map((p) => ({ ...p, name: `uni: ${p.name}` }))];

describe('csharp export – structure', () => {
  it('writes a class Program with a Main method and no Java left', () => {
    for (const p of ALL) {
      const code = convertProjectToCSharpDetailed(project(p.docs), p.docs[p.docs.length - 1].id).code;
      expect(code, p.name).toContain('class Program');
      expect(code, p.name).toContain('static void Main(string[] args)');
      const bare = code
        .split('\n')
        .map((l) => l.replace(/\/\/.*$/, ''))
        .join('\n')
        .replace(/"(?:[^"\\]|\\.)*"/g, '""');
      expect(bare, p.name).not.toMatch(/System\.out|\bscanner\b|\bString\b|\bArrayList\b|\bboolean\b|Integer\.|\.length\b|\.size\(\)|\.charAt|\.equals\(/);
    }
  });
});

describe.skipIf(!hasDotnet || !hasJava)('csharp export – compiled and run with a real .NET SDK', () => {
  it('every school and university program compiles and prints what the Java program prints', () => {
    const items = ALL.map((p) => {
      const cs = convertProjectToCSharpDetailed(project(p.docs), p.docs[p.docs.length - 1].id);
      const input = (p.inputs ?? []).map((i) => `${i}\n`).join('');
      return { p, cs, input };
    });
    const results = runCSharpBatch(items.map((i) => ({ code: i.cs.code, input: i.input })));
    const bad: string[] = [];
    items.forEach((i, k) => {
      const r = results[k];
      if (r.compileError) {
        bad.push(`${i.p.name}: COMPILE ${r.compileError}\n${i.cs.code}`);
        return;
      }
      const java = convertProjectToJavaDetailed(project(i.p.docs), i.p.docs[i.p.docs.length - 1].id);
      const jr = runJava(java.code, i.input);
      if (jr.compileError) return; // the Java program itself does not compile: nothing to compare
      const same = canon(r.stdout) === canon(jr.stdout) && (r.error === null) === (jr.status === 0);
      if (!same) bad.push(`${i.p.name}\nJAVA: ${jr.stdout}\nC#:   ${r.stdout} ${r.error ?? ''}\n${i.cs.code}`);
    });
    expect(bad).toEqual([]);
  });
});
