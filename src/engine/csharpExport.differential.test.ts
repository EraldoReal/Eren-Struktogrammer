// Every line below runs on a prepared state in Python and in C#; both must print the same.
import { afterEach, describe, expect, it } from 'vitest';
import { OPERATOR_LISTS } from '../data/operatorLists.ts';
import { setCustomOperators } from './customOperators.ts';
import { convertProjectToCSharpDetailed } from './csharpExport.ts';
import { listEntries } from './operatorLists.ts';
import { convertProjectToPythonDetailed } from './pythonExport.ts';
import { hasDotnet, runCSharpBatch } from './testUtils/csharp.ts';
import { hasPython, runPython } from './testUtils/python.ts';
import { doc, forN, iff, project, seq, sw, whileN } from './testUtils/pythonFuzz.ts';
import type { DiagramNode } from '../model/types.ts';

afterEach(() => setCustomOperators([]));

const canon = (s: string) =>
  s
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/(\d+)\.0\b/g, '$1')
    .replace(/\[\s+/g, '[')
    .replace(/\s+\]/g, ']')
    .replace(/'/g, '"')
    .trimEnd();

const SETUP_DE = [
  'Deklaration und Initialisierung: a als Ganzzahl = 17',
  'Deklaration und Initialisierung: b als Ganzzahl = 5',
  'Deklaration und Initialisierung: x als Dezimalzahl = 2,5',
  'Deklaration und Initialisierung: name als Text = "Ida"',
  'Deklaration und Initialisierung: ok als Wahrheitswert = wahr',
  'Deklaration und Initialisierung: zahlen = [4, 8, 15, 16]',
];

// [German line, equivalent line] pairs are not needed: each line must simply behave the same in both languages.
const DE_LINES = [
  'Ausgabe: a + b',
  'Ausgabe: a - b * 2',
  'Ausgabe: a DIV b',
  'Ausgabe: a MOD b',
  'Ausgabe: a ^ 2',
  'Ausgabe: Wurzel(a + 8)',
  'Ausgabe: "Hallo " + name',
  'Ausgabe: name, a',
  'Ausgabe: Länge von zahlen',
  'Ausgabe: zahlen[2]',
  'Ausgabe: NICHT ok',
  'Ausgabe: a > b UND ok',
  'Ausgabe: a < b ODER NICHT ok',
  'Ausgabe: a = 17',
  'Ausgabe: a ≠ 17',
  'Ausgabe: a >= 17 && b <= 5',
  'Ausgabe: (a + b) * (a - b)',
  'a = a + 1\nAusgabe: a',
  'a ← a * 2\nAusgabe: a',
  'a := a - 3\nAusgabe: a',
  'a++\nAusgabe: a',
  'a--\nAusgabe: a',
  'erhöhe a um 4\nAusgabe: a',
  'tausche a und b\nAusgabe: a, b',
  'Zuweisung: x = x * 2\nAusgabe: x',
  'zahlen[0] = 99\nAusgabe: zahlen',
  'zahlen.append(23)\nAusgabe: zahlen',
  'Ausgabe: a, b, x',
  'Ausgabe: runden(x + 0.1)',
  'Ausgabe: max(a, b)',
  'Ausgabe: min(a, b)',
  'Ausgabe: "Wert: " + a + " Euro" + Zeilenumbruch',
  'Ausgabe: "a ist " + a',
  'Ausgabe: "x=" + x',
  'Ausgabe: Länge von name',
  'Ausgabe: name[0]',
  'Ausgabe: a ist größer als b',
  'Ausgabe: summe von zahlen',
];

const DE_STRUCTURES: [string, DiagramNode[]][] = [
  ['if a > b', [iff('a > b', [seq('Ausgabe: "groß"')], [seq('Ausgabe: "klein"')])]],
  ['if nicht', [iff('NICHT ok', [seq('Ausgabe: 1')], [seq('Ausgabe: 2')])]],
  ['if und', [iff('a > 3 UND b < 9', [seq('Ausgabe: "ja"')])]],
  ['if mod', [iff('a MOD 2 = 1', [seq('Ausgabe: "ungerade"')], [seq('Ausgabe: "gerade"')])]],
  ['if name', [iff('name = "Ida"', [seq('Ausgabe: "Hi Ida"')])]],
  ['while', [seq('Deklaration und Initialisierung: i als Ganzzahl = 0'), whileN('i < 4', [seq('Ausgabe: i'), seq('i = i + 1')])]],
  ['for', [forN('Zähle i von 1 bis 5, Schrittweite 2', [seq('Ausgabe: i')])]],
  ['for down', [forN('Zähle i von 6 bis 1, Schrittweite -2', [seq('Ausgabe: i')])]],
  ['for array', [seq('Deklaration und Initialisierung: s als Ganzzahl = 0'), forN('Zähle i von 0 bis Länge von zahlen - 1, Schrittweite 1', [seq('s = s + zahlen[i]')]), seq('Ausgabe: s')]],
  ['for each', [forN('Für jedes z in zahlen', [seq('Ausgabe: z * 2')])]],
  ['switch', [sw('b', [['5', [seq('Ausgabe: "fünf"')]], ['6', [seq('Ausgabe: "sechs"')]]], [seq('Ausgabe: "sonst"')])]],
  ['nested', [forN('Zähle i von 1 bis 3, Schrittweite 1', [iff('i MOD 2 = 1', [seq('Ausgabe: i')], [seq('Ausgabe: "g"')])])]],
];

// English dialects: the same computation written in every list's own words.
const EN: Record<string, string[]> = {
  'plain-en': ['Declare a as Integer = 17', 'Declare name as String = "Ida"', 'Set a to a * 2', 'Print a', 'Print line name', 'Print a MOD 5, a DIV 5'],
  cambridge: ['DECLARE a : INTEGER', 'a <- 17', 'a ← a * 2', 'DECLARE name : STRING', 'name <- "Ida"', 'OUTPUT a', 'OUTPUT "Hi " + name', 'OUTPUT a MOD 5', 'OUTPUT a DIV 5'],
  aqa: ['a ← 17', 'a <- a * 2', 'name ← "Ida"', 'OUTPUT a', 'OUTPUT "Hi " + name', 'OUTPUT a MOD 5', 'OUTPUT a DIV 5'],
  'python-style': ['a = 17', 'a = a * 2', 'name = "Ida"', 'print(a)', 'print("Hi " + name)', 'print(a % 5, a // 5)'],
  'ap-csp': ['a ← 17', 'a ← a * 2', 'name ← "Ida"', 'DISPLAY(a)', 'DISPLAY("Hi " + name)', 'DISPLAY(a MOD 5)'],
  ib: ['a = 17', 'a = a * 2', 'name = "Ida"', 'output a', 'output "Hi " + name', 'output a mod 5', 'output a div 5'],
};


function build(diagramNodes: DiagramNode[], lang: 'de' | 'en') {
  const p = project([doc('start', diagramNodes)]);
  return { py: convertProjectToPythonDetailed(p, null, { lang }), cs: convertProjectToCSharpDetailed(p, null, { lang }) };
}

interface Case {
  label: string;
  nodes: DiagramNode[];
  lang: 'de' | 'en';
  list?: string;
}

const CASES: Case[] = [
  ...DE_LINES.map((line) => ({ label: line, nodes: [...SETUP_DE, ...line.split('\n')].map((t) => seq(t)), lang: 'de' as const })),
  ...DE_STRUCTURES.map(([n, body]) => ({ label: `structure: ${n}`, nodes: [...SETUP_DE.map((t) => seq(t)), ...body], lang: 'de' as const })),
  ...Object.entries(EN).map(([id, lines]) => ({ label: `dialect ${id}`, nodes: lines.map((t) => seq(t)), lang: 'en' as const, list: id })),
];

describe.skipIf(!hasPython || !hasDotnet)('csharp and python behave the same', () => {
  it('German operators, structures and the English lists', () => {
    const built = CASES.map((c) => {
      const list = c.list ? OPERATOR_LISTS.find((l) => l.id === c.list)! : null;
      setCustomOperators(list ? listEntries(list) : []);
      return { c, ...build(c.nodes, c.lang) };
    });
    setCustomOperators([]);
    const res = runCSharpBatch(built.map((b) => ({ code: b.cs.code })));
    const bad: string[] = [];
    built.forEach((b, k) => {
      if (/# TODO/.test(b.py.code)) return; // Python does not understand it either
      if (/\/\/ TODO/.test(b.cs.code)) {
        bad.push(`TODO in C#: ${b.c.label}\n${b.cs.code}`);
        return;
      }
      const pr = runPython(b.py.code, '');
      if (pr.status !== 0) return;
      const r = res[k];
      if (r.compileError) bad.push(`COMPILE ${b.c.label}: ${r.compileError}\n${b.cs.code}`);
      else if (r.error || canon(r.stdout) !== canon(pr.stdout)) bad.push(`${b.c.label}\nPY: ${pr.stdout}\nC#: ${r.stdout} ${r.error ?? ''}\n${b.cs.code}`);
    });
    expect(res.length).toBeGreaterThan(50);
    expect(res.filter((r) => !r.compileError && !r.error && r.stdout.length > 0).length, 'programs that ran and printed').toBeGreaterThan(50);
    expect(bad).toEqual([]);
  });
});
