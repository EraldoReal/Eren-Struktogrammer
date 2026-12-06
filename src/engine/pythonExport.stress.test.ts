// Stress tests for the Struktogramm → Python converter.
//
// These tests run the generated code through the REAL Python interpreter (python3 ≥ 3.10).
// They are skipped automatically when python3 is not installed.
import { describe, expect, it } from 'vitest';
import { BLOG_POSTS } from '../data/blogPosts.ts';
import { OPERATOR_LISTS } from '../data/operatorLists.ts';
import type { CustomOperatorEntry } from '../model/types.ts';
import { setCustomOperators } from './customOperators.ts';
import { addList } from './operatorLists.ts';
import { OPERATORS_LIST } from '../data/operators.ts';
import type { DiagramNode, StruktogrammDocument } from '../model/types.ts';
import {
  PYTHON_OPERATOR_EXAMPLE_DIAGRAM,
  convertDiagramToPython,
  convertDiagramToPythonDetailed,
  convertProjectToPython,
  convertProjectToPythonDetailed,
  type PythonExportOptions,
} from './pythonExport.ts';
import { hasPython, pythonSyntaxErrors, runPython } from './testUtils/python.ts';
import {
  FUZZ_SCALE,
  FUZZ_SEED,
  call,
  doc,
  doWhile,
  forN,
  garbage,
  iff,
  mulberry32,
  pickText,
  project,
  randomDoc,
  seq,
  sw,
  whileN,
  VALID_STATEMENTS,
} from './testUtils/pythonFuzz.ts';


/** Converts a program (no function wrapper unless needed) and runs it, returning stdout lines. */
function runProgram(
  nodes: DiagramNode[],
  stdin = '',
  opts: PythonExportOptions = {},
  name = 'Programm',
  parameterList = '',
): string[] {
  const code = convertDiagramToPython(doc(name, nodes, parameterList), {
    asFunction: false,
    includeMainCall: false,
    ...opts,
  });
  const r = runPython(code, stdin);
  if (r.status !== 0) {
    throw new Error(`Python failed:\n${r.stderr}\n--- code ---\n${code}`);
  }
  return r.stdout.replace(/\n$/, '').split('\n');
}

// ---------------------------------------------------------------------------
// 1. Real example diagrams from the app
// ---------------------------------------------------------------------------
const blogDiagrams: StruktogrammDocument[] = BLOG_POSTS.flatMap((p) =>
  p.exampleDiagram ? [p.exampleDiagram] : [],
);

describe.skipIf(!hasPython)('python export – app corpus', () => {
  it('has a meaningful corpus', () => {
    expect(blogDiagrams.length).toBeGreaterThanOrEqual(15);
  });

  it('every blog / demo / operator example compiles in all option combinations', () => {
    const sources: string[] = [];
    const labels: string[] = [];
    const all = [...blogDiagrams, PYTHON_OPERATOR_EXAMPLE_DIAGRAM];
    for (const d of all) {
      for (const asFunction of [undefined, true, false]) {
        for (const switchStyle of ['if', 'match'] as const) {
          for (const includeMainCall of [true, false]) {
            sources.push(convertDiagramToPython(d, { asFunction, switchStyle, includeMainCall }));
            labels.push(`${d.name} asFunction=${asFunction} ${switchStyle} main=${includeMainCall}`);
          }
        }
      }
    }
    const errors = pythonSyntaxErrors(sources);
    const failed = errors.map((e, i) => (e ? `${labels[i]}: ${e}` : null)).filter(Boolean);
    expect(failed).toEqual([]);
  });

  it('whole projects built from the corpus compile', () => {
    const sources: string[] = [];
    for (let i = 0; i + 2 < blogDiagrams.length; i += 1) {
      const p = project([blogDiagrams[i], blogDiagrams[i + 1], blogDiagrams[i + 2]], i % 3);
      sources.push(convertProjectToPython(p, p.activeDiagramId));
      sources.push(convertProjectToPython(p, null, { switchStyle: 'match', asFunction: false }));
    }
    expect(pythonSyntaxErrors(sources).filter(Boolean)).toEqual([]);
  });

  it('operator list examples translate without TODOs', () => {
    for (const op of OPERATORS_LIST) {
      // control-flow operators are node texts (condition / loop header), the rest are statements
      const node =
        op.id === 'if-cond'
          ? iff(op.example, [seq('x = 1')])
          : op.id === 'while'
            ? whileN(op.example, [seq('x = 1')])
            : op.id === 'for-while' || op.id === 'for-count'
              ? forN(op.example, [seq('x = 1')])
              : seq(op.example);
      const r = convertDiagramToPythonDetailed(doc('t', [node]), { asFunction: false });
      expect(r.warnings, `${op.id}: ${op.example}`).toEqual([]);
    }
  });

  it('known example diagrams translate without warnings', () => {
    // the examples in the pseudocode articles are written in the notation of an operator list
    setCustomOperators(OPERATOR_LISTS.reduce<CustomOperatorEntry[]>((all, list) => addList(all, list), []));
    try {
      for (const d of blogDiagrams) {
        const r = convertDiagramToPythonDetailed(d);
        // "Hauptprogramm" / "preisMitSteuer" use placeholders that are real, valid calls.
        expect(r.warnings.map((w) => w.text), d.name).toEqual([]);
      }
    } finally {
      setCustomOperators([]);
    }
  });
});

// ---------------------------------------------------------------------------
// 2. Real algorithms executed in Python
// ---------------------------------------------------------------------------
function findExample(name: string): StruktogrammDocument {
  const d =
    blogDiagrams.find((x) => x.name === name) ??
    blogDiagrams.find((x) => x.name.startsWith(`${name}(`)) ??
    blogDiagrams.find((x) => x.name.startsWith(name));
  if (!d) throw new Error(`example ${name} not found`);
  return d;
}

function callFunction(d: StruktogrammDocument, invocation: string, stdin = ''): string[] {
  if (d.name.startsWith('notenRechner')) stdin = stdin || '60\n';
  const code = convertDiagramToPython(d, { includeMainCall: false });
  const r = runPython(`${code}\n\n${invocation}\n`, stdin);
  if (r.status !== 0) throw new Error(`Python failed:\n${r.stderr}\n--- code ---\n${code}`);
  return r.stdout.replace(/\n$/, '').split('\n');
}

describe.skipIf(!hasPython)('python export – algorithms behave correctly', () => {
  const cases: [string, string, string][] = [
    ['fakultaetBerechnen', 'fakultaetBerechnen(5)', '120'],
    ['fakultaetBerechnen', 'fakultaetBerechnen(0)', '1'],
    // the diagram reads "punkte" again inside the function, so it needs stdin
    ['notenRechner', 'notenRechner(None)', 'Bestanden'],
    ['tarifAuswahl', 'tarifAuswahl("M")', '14.99'],
    ['lineareSuche', 'print(lineareSuche([1, 2, 3], 2), lineareSuche([1, 2, 3], 9))', 'True False'],
    ['findeMaximum', 'print(findeMaximum([3, 9, 2]))', '9'],
    ['bubbleSort', 'a = [5, 2, 9, 1, 5, 6]; bubbleSort(a); print(a)', '[1, 2, 5, 5, 6, 9]'],
    ['bubbleSort', 'a = []; bubbleSort(a); print(a)', '[]'],
    ['bubbleSort', 'a = [1]; bubbleSort(a); print(a)', '[1]'],
    ['fakRekursiv', 'print(fakRekursiv(6))', '720'],
    ['binaereSuche', 'print(binaereSuche([1, 3, 5, 7, 9], 7), binaereSuche([1, 3, 5, 7, 9], 4))', '3 -1'],
    ['selectionSort', 'a = [4, 3, 2, 1, 0]; selectionSort(a); print(a)', '[0, 1, 2, 3, 4]'],
    ['insertionSort', 'a = [4, 3, 2, 1, 0, 7]; insertionSort(a); print(a)', '[0, 1, 2, 3, 4, 7]'],
    ['berechneGGT', 'print(berechneGGT(48, 18))', '6'],
    ['istPrimzahl', 'print([istPrimzahl(n) for n in (1, 2, 13, 15, 97)])', '[False, True, True, False, True]'],
    ['fibonacci', 'print([fibonacci(n) for n in range(10)])', '[0, 1, 1, 2, 3, 5, 8, 13, 21, 34]'],
    ['istSchaltjahr', '[istSchaltjahr(y) for y in (2000, 1900, 2024)]', 'Schaltjahr\nKein Schaltjahr\nSchaltjahr'],
    ['durchschnitt', 'print(durchschnitt([2, 4, 6]))', '4.0'],
    ['istPalindrom', 'print(istPalindrom("anna"), istPalindrom("abc"))', 'True False'],
    ['rabattBerechnen', 'print(rabattBerechnen(100, True), rabattBerechnen(100, False))', '90.0 100'],
    ['fakultaet', 'print(fakultaet(5))', '120'],
    ['findeMax', 'print(findeMax([1, 7, 3], 3))', '7'],
  ];
  for (const [name, invocation, expected] of cases) {
    it(`${invocation}`, () => {
      expect(callFunction(findExample(name), invocation).join('\n')).toBe(expected);
    });
  }

  it('pinPruefen reads stdin', () => {
    const out = callFunction(findExample('pinPruefen'), 'pinPruefen("1234")', '1\n2\n1234\n');
    expect(out).toEqual(['Falsche PIN', 'Falsche PIN', 'Willkommen']);
    const locked = callFunction(findExample('pinPruefen'), 'pinPruefen("1234")', '1\n2\n3\n');
    expect(locked.slice(-1)).toEqual(['Karte gesperrt']);
  });

  it('the generated __main__ block is directly runnable', () => {
    const run = (name: string, stdin: string) => {
      const code = convertDiagramToPython(findExample(name));
      const r = runPython(code, stdin);
      expect(r.status, r.stderr).toBe(0);
      return r.stdout.trim();
    };
    expect(run('fakultaetBerechnen', '5\n')).toBe('120');
    expect(run('bubbleSort', '5 3 9 1\n')).toBe('[1, 3, 5, 9]');
    expect(run('berechneGGT', '48\n18\n')).toBe('6');
    expect(run('notenRechner', '75\n')).toBe('Bestanden');
    expect(run('notenRechner', '10\n')).toBe('Nicht bestanden');
    expect(run('binaereSuche', '1 3 5 7\n5\n')).toBe('2');
    expect(run('istPalindrom', 'otto\n')).toBe('True');
    expect(run('durchschnitt', '2 4 9\n')).toBe('5.0');
  });

  it('the built-in operator example diagram runs and prints the expected result', () => {
    const code = convertDiagramToPython(PYTHON_OPERATOR_EXAMPLE_DIAGRAM, { asFunction: false });
    const pass = runPython(code, '10\n');
    expect(pass.status, `${pass.stderr}\n${code}`).toBe(0);
    expect(pass.stdout.trim()).toBe('Bestanden mit 55 Punkten');
    const fail = runPython(code, '-30\n');
    expect(fail.stdout.trim()).toBe('Leider nicht bestanden');
  });

  it('typical school programs: Collatz, Quersumme, Sieb des Eratosthenes, 2D arrays', () => {
    // Collatz steps for 27 (111 steps)
    expect(
      runProgram([
        seq('Einlesen: n'),
        seq('Deklaration und Initialisierung: schritte = 0'),
        whileN('n != 1', [
          iff('n MOD 2 = 0', [seq('n = n DIV 2')], [seq('n = 3 * n + 1')]),
          seq('schritte = schritte + 1'),
        ]),
        seq('Ausgabe: schritte'),
      ], '27\n'),
    ).toEqual(['111']);

    // digit sum
    expect(
      runProgram([
        seq('Einlesen: zahl'),
        seq('Deklaration und Initialisierung: summe = 0'),
        whileN('zahl > 0', [seq('summe = summe + zahl MOD 10'), seq('zahl = zahl DIV 10')]),
        seq('Ausgabe: "Quersumme: " + summe'),
      ], '98765\n'),
    ).toEqual(['Quersumme: 35']);

    // sieve of Eratosthenes up to 30
    expect(
      runProgram([
        seq('Deklaration und Initialisierung: n = 30'),
        seq('Deklaration: sieb als Array'),
        forN('Zähle i von 0 bis n', [seq('Zuweisung: sieb[i] = wahr')]),
        seq('sieb[0] = falsch'),
        seq('sieb[1] = falsch'),
        forN('Zähle i von 2 bis n', [
          iff('sieb[i] = wahr', [
            forN('Wiederhole von j = i * i solange j <= n, Schrittweite i', [seq('sieb[j] = falsch')]),
          ]),
        ]),
        forN('Zähle i von 0 bis n', [iff('sieb[i]', [seq('Ausgabe: i, Zeilenumbruch')])]),
      ]).join(' '),
    ).toBe('2 3 5 7 11 13 17 19 23 29');

    // 2D array
    expect(
      runProgram([
        seq('m = [[1, 2, 3], [4, 5, 6]]'),
        seq('summe = 0'),
        forN('Zähle i von 0 bis 1', [
          forN('Zähle j von 0 bis 2', [seq('summe = summe + m[i][j]'), seq('m[i][j] = 0')]),
        ]),
        seq('Ausgabe: summe'),
        seq('Ausgabe: m'),
      ]),
    ).toEqual(['21', '[[0, 0, 0], [0, 0, 0]]']);
  });

  it('English structograms (landing page demo) translate and run', () => {
    const d = doc(
      'calculateAverage',
      [
        seq('sum ← 0'),
        seq('count ← length(grades)'),
        forN('for i ← 0 to count - 1', [seq('sum ← sum + grades[i]')]),
        iff('count > 0', [seq('return sum / count')], [seq('return 0')]),
      ],
      'grades: Array',
    );
    const r = convertDiagramToPythonDetailed(d, { includeMainCall: false, lang: 'en' });
    expect(r.warnings).toEqual([]);
    const run = runPython(`${r.code}\nprint(calculateAverage([2, 4, 6]), calculateAverage([]))`);
    expect(run.status, `${run.stderr}\n${r.code}`).toBe(0);
    expect(run.stdout.trim()).toBe('4.0 0');

    const en = runProgram([
      seq('Declaration and initialization: total = 0'),
      forN('for i = 1 to 4', [seq('total = total + i')]),
      iff('total >= 10 AND NOT false', [seq('Output: "ok " + total')], [seq('Output: "no"')]),
      doWhile('until total < 5', [seq('total = total - 3')]),
      seq('Output: total'),
    ]);
    expect(en).toEqual(['ok 10', '4']);
  });

  it('multi-diagram project with helper functions runs end to end', () => {
    const helper = doc('addiere', [seq('Rückgabe: a + b')], 'a: Ganzzahl, b: Ganzzahl');
    const printer = doc('Ergebnis ausgeben', [seq('Ausgabe: "Ergebnis: " + wert')], 'wert');
    const main = doc('Hauptprogramm', [
      seq('Deklaration und Initialisierung: summe = addiere(3, 4)'),
      call('Ergebnis ausgeben(summe)'),
    ]);
    const code = convertProjectToPython(project([helper, printer, main]), main.id);
    const r = runPython(code);
    expect(r.status, `${r.stderr}\n${code}`).toBe(0);
    expect(r.stdout.trim()).toBe('Ergebnis: 7');
  });
});

// ---------------------------------------------------------------------------
// 3. Feature-by-feature semantics
// ---------------------------------------------------------------------------
describe.skipIf(!hasPython)('python export – semantics', () => {
  it('counting loops: all notations, directions and steps', () => {
    const cases: [string, string[]][] = [
      ['Zähle i von 1 bis 5', ['1', '2', '3', '4', '5']],
      ['Zähle i von 1 bis 5, Schrittweite 2', ['1', '3', '5']],
      ['Zähle i von 5 bis 1, Schrittweite -1', ['5', '4', '3', '2', '1']],
      ['Zähle i von 10 bis 0, Schrittweite -5', ['10', '5', '0']],
      ['Zähle i von 0 bis 4, Schrittweite 1', ['0', '1', '2', '3', '4']],
      ['Zähle i von 3 bis 1', []],
      ['Für i = 1 bis 3', ['1', '2', '3']],
      ['Für i von 1 bis 3', ['1', '2', '3']],
      ['for i ← 0 to 2', ['0', '1', '2']],
      ['for i = 0 to 6 step 3', ['0', '3', '6']],
      ['i = 0 bis 2', ['0', '1', '2']],
      ['i = 1 bis 7, Schrittweite 3', ['1', '4', '7']],
      ['Wiederhole von i = 0 solange i < 3, Schrittweite 1', ['0', '1', '2']],
      ['Wiederhole von i = 0 solange i <= 3, Schrittweite 1', ['0', '1', '2', '3']],
      ['Wiederhole von i = 6 solange i > 0, Schrittweite -2', ['6', '4', '2']],
      ['Wiederhole von i = 6 solange i >= 0, Schrittweite -3', ['6', '3', '0']],
      ['Wiederhole von i = 3 solange i > 0', ['3', '2', '1']],
      ['Wiederhole von i = 3 solange i >= 1', ['3', '2', '1']],
      ['Zähle i von 6 bis 0, Schrittweite -n', ['6', '2']],
      ['Zähle x von 0 bis 1, Schrittweite 0.5', ['0', '0.5', '1.0']],
      ['Zähle x von 0 bis 1, Schrittweite 0,5', ['0', '0.5', '1.0']],
      ['Zähle i von 1 bis n - 1', ['1', '2', '3']],
      ['Zähle i von 0 bis n - 2 - 1', ['0', '1']],
      ['Zähle i von 0 bis n + 2', ['0', '1', '2', '3', '4', '5', '6']],
      ['Zähle i von 0 bis (n * 2) DIV 4', ['0', '1', '2']],
    ];
    for (const [header, expected] of cases) {
      const out = runProgram([
        seq('Deklaration und Initialisierung: n = 4'),
        forN(header, [seq('Ausgabe: i')].map((s) => ({ ...s, text: header.includes('x von') ? 'Ausgabe: x' : 'Ausgabe: i' }))),
      ]);
      expect(out.filter(Boolean), header).toEqual(expected);
    }
  });

  it('loop variable modified inside the body keeps Java/school semantics', () => {
    const out = runProgram([
      forN('Zähle i von 0 bis 9', [seq('Ausgabe: i'), seq('i = i + 2')]),
    ]);
    expect(out).toEqual(['0', '3', '6', '9']);
  });

  it('for-each, repeat n times, endless loop with break', () => {
    expect(
      runProgram([
        seq('Deklaration und Initialisierung: liste = ["a", "b"]'),
        forN('Für jedes x in liste', [seq('Ausgabe: x')]),
        forN('Wiederhole 3 mal', [seq('Ausgabe: "!"')]),
        seq('Deklaration und Initialisierung: k = 0'),
        whileN('Endlosschleife', [
          seq('k = k + 1'),
          iff('k >= 2', [seq('Abbruch')]),
        ]),
        seq('Ausgabe: k'),
      ]),
    ).toEqual(['a', 'b', '!', '!', '!', '2']);
  });

  it('while / do-while (solange & bis) loops', () => {
    expect(
      runProgram([
        seq('Deklaration und Initialisierung: n = 3'),
        whileN('Solange n > 0', [seq('Ausgabe: n'), seq('n = n - 1')]),
        seq('n = 5'),
        doWhile('Wiederhole solange n < 5', [seq('Ausgabe: "einmal"'), seq('n = n + 1')]),
        doWhile('bis n >= 7', [seq('n = n + 1')]),
        seq('Ausgabe: n'),
      ]),
    ).toEqual(['3', '2', '1', 'einmal', '7']);
  });

  it('conditions: German operators, prefixes, suffixes, single "="', () => {
    const run = (cond: string) =>
      runProgram([
        seq('a = 5'),
        seq('b = 3'),
        iff(cond, [seq('Ausgabe: "ja"')], [seq('Ausgabe: "nein"')]),
      ])[0];
    expect(run('a > b')).toBe('ja');
    expect(run('a = 5')).toBe('ja');
    expect(run('a = 5 UND b = 3')).toBe('ja');
    expect(run('a = 4 ODER b = 3')).toBe('ja');
    expect(run('NICHT (a = 5)')).toBe('nein');
    expect(run('Wenn a ≠ b dann')).toBe('ja');
    expect(run('a ≤ 4')).toBe('nein');
    expect(run('a ≥ 5?')).toBe('ja');
    expect(run('(a > 1) UND (b < 2 ODER b = 3)')).toBe('ja');
    expect(run('a MOD 2 = 1')).toBe('ja');
    expect(run('a DIV 2 == 2')).toBe('ja');
    expect(run('a <> b')).toBe('ja');
    expect(run('a ist größer als b')).toBe('ja');
    expect(run('a && b || false')).toBe('ja');
    expect(run('!(a == b)')).toBe('ja');
    expect(run('a > 1\nund b > 1')).toBe('ja');
    expect(run('wahr')).toBe('ja');
    expect(run('falsch')).toBe('nein');
  });

  it('operators: ^, ², ×, ÷, decimal comma, wurzel, runden', () => {
    const out = runProgram([
      seq('x = 2^10'),
      seq('Ausgabe: x'),
      seq('y = 3²'),
      seq('Ausgabe: y'),
      seq('z = 6 × 7'),
      seq('Ausgabe: z'),
      seq('w = 9 ÷ 2'),
      seq('Ausgabe: w'),
      seq('p = 2,5 * 2'),
      seq('Ausgabe: p'),
      seq('Ausgabe: Wurzel(16)'),
      seq('Ausgabe: runden(2.6)'),
      seq('Ausgabe: 17 DIV 5 + (17 MOD 5)'),
    ]);
    expect(out).toEqual(['1024', '9', '42', '4.5', '5.0', '4.0', '3', '5']);
  });

  it('Ausgabe: Java-style concatenation, Zeilenumbruch, multiple args', () => {
    const out = runProgram([
      seq('a = 1'),
      seq('b = 2'),
      seq('Ausgabe: "Summe: " + a + b'),
      seq('Ausgabe: a + b + " Euro"'),
      seq('Ausgabe: "x" + Zeilenumbruch + "y"'),
      seq('Ausgabe: "Wert", a, b'),
      seq('Ausgabe: "ohne Umbruch" + Zeilenumbruch'),
      seq('Ausgabe: Zeilenumbruch'),
      seq('Ausgabe: "Text mit + und , drin"'),
      seq('Ausgabe: „Deutsche Anführungszeichen“'),
      seq('Ausgabe: (a + b) * 2'),
    ]);
    expect(out).toEqual([
      'Summe: 12', '3 Euro', 'x', 'y', 'Wert 1 2', 'ohne Umbruch', '', 'Text mit + und , drin',
      'Deutsche Anführungszeichen', '6',
    ]);
  });

  it('string literals are never altered by operator translation', () => {
    const out = runProgram([
      seq('Ausgabe: "a UND b ODER NICHT c DIV 2 MOD 3 wahr falsch ← <> ^"'),
      seq('s = "x = 5"'),
      seq('Ausgabe: s'),
    ]);
    expect(out).toEqual(['a UND b ODER NICHT c DIV 2 MOD 3 wahr falsch ← <> ^', 'x = 5']);
  });

  it('input: typed, inferred from usage, multiple targets', () => {
    expect(
      runProgram(
        [
          seq('Einlesen: punkte'),
          iff('punkte >= 50', [seq('Ausgabe: "bestanden"')], [seq('Ausgabe: "durchgefallen"')]),
          seq('Einlesen: a als Ganzzahl, b als Dezimalzahl'),
          seq('Ausgabe: a + b'),
          seq('Einlesen: name'),
          seq('Ausgabe: "Hallo " + name'),
          seq('Lies zahl ein'),
          seq('Ausgabe: zahl * 2'),
          seq('Deklaration und Einlesen: preis als Dezimalzahl'),
          seq('Ausgabe: preis'),
        ],
        '60\n1\n2.5\nEren\n21\n9.99\n',
      ),
    ).toEqual(['bestanden', '3.5', 'Hallo Eren', '42', '9.99']);
  });

  it('arrays: declare, grow by index, length, 2D access, swap', () => {
    const out = runProgram([
      seq('Deklaration: zahlen als Array'),
      forN('Zähle i von 0 bis 3', [seq('Zuweisung: zahlen[i] = i * i')]),
      seq('Ausgabe: zahlen'),
      seq('Deklaration und Initialisierung: laenge = Anzahl der Elemente des Arrays zahlen'),
      seq('Ausgabe: laenge'),
      seq('tausche zahlen[0] und zahlen[3]'),
      seq('Ausgabe: zahlen'),
      seq('Deklaration: feld als Ganzzahl[3]'),
      seq('feld[1] = 7'),
      seq('Ausgabe: feld'),
      seq('Deklaration und Initialisierung: leer als Array = [ ]'),
      seq('leer[0] = "a"'),
      seq('leer[1] = "b"'),
      seq('Ausgabe: leer'),
      seq('Ausgabe: Länge von leer'),
      seq('Ausgabe: laenge(leer)'),
      seq('Ausgabe: leer.length'),
    ]);
    expect(out).toEqual([
      '[0, 1, 4, 9]', '4', '[9, 1, 4, 0]', '[0, 7, 0]', "['a', 'b']", '2', '2', '2',
    ]);
  });

  it('switch: if-style and match-style, ranges, comparisons, text, default', () => {
    const nodes = (): DiagramNode[] => [
      seq('Einlesen: note als Ganzzahl'),
      sw(
        'note',
        [
          ['1', [seq('Ausgabe: "sehr gut"')]],
          ['2, 3', [seq('Ausgabe: "gut/befriedigend"')]],
          ['4..5', [seq('Ausgabe: "knapp"')]],
          ['< 0', [seq('Ausgabe: "negativ"')]],
        ],
        [seq('Ausgabe: "sonst"')],
      ),
    ];
    for (const style of ['if', 'match'] as const) {
      const expected: [string, string][] = [
        ['1', 'sehr gut'], ['3', 'gut/befriedigend'], ['5', 'knapp'], ['-4', 'negativ'], ['9', 'sonst'],
      ];
      for (const [input, out] of expected) {
        expect(runProgram(nodes(), `${input}\n`, { switchStyle: style }), `${style} ${input}`).toEqual([out]);
      }
    }
    // text labels and default-only / case-less switches
    expect(
      runProgram([
        seq('t = "M"'),
        sw('t', [['"S"', [seq('Ausgabe: 1')]], ['„M“', [seq('Ausgabe: 2')]]], [seq('Ausgabe: 3')]),
        sw('t', [], [seq('Ausgabe: "nur default"')]),
        sw('t', [], null),
        sw('t', [['"x"', []]], null),
      ]),
    ).toEqual(['2', 'nur default']);
  });

  it('empty branches, placeholder lines and comment-only blocks stay valid Python', () => {
    const out = runProgram([
      iff('wahr', [], [seq('Ausgabe: 1')]),
      iff('falsch', [seq('Anweisung')], []),
      iff('wahr', [seq('-')], [seq('∅')]),
      whileN('falsch', []),
      forN('Zähle i von 1 bis 0', [seq('// nur Kommentar')]),
      iff('wahr', [seq('Ausgabe: "ende"')]),
    ]);
    expect(out).toEqual(['ende']);
  });

  it('statement forms: increment, swap, typed declarations, semicolons, multi-line', () => {
    const out = runProgram([
      seq('x = 1; y = 2; z = x + y'),
      seq('x++'),
      seq('y--'),
      seq('erhöhe z um 10'),
      seq('verringere z'),
      seq('z += 1'),
      seq('tausche x und y'),
      seq('int k = 4'),
      seq('Deklaration: a, b als Ganzzahl'),
      seq('Deklaration und Initialisierung: s als Zeichenkette = "hi"'),
      seq('Deklaration und Initialisierung: v = 1, w = 2'),
      seq('Ausgabe: x, y, z, k, a, b, s, v, w'),
      seq('zeile1 = 10\nzeile2 = zeile1 + 1'),
      seq('Ausgabe: zeile2'),
      seq('i := 3'),
      seq('j <- 4'),
      seq('Ausgabe: i + j'),
    ]);
    expect(out).toEqual(['1 2 13 4 0 0 hi 1 2', '11', '7']);
  });

  it('trailing comments are kept; "//" stays a floor division when it clearly is one', () => {
    const r = convertDiagramToPythonDetailed(
      doc('c', [
        seq('i = 0'),
        seq('i = i + 1 // zähler erhöhen'),
        seq('x = 7 // 2'),
        seq('y = 9 // 2 # halbieren'),
        seq('Ausgabe: i, x, y // Ergebnis ausgeben'),
        seq('// ganze Zeile'),
        seq('z = 5 # noch eins'),
      ]),
      { asFunction: false },
    );
    expect(r.warnings).toEqual([]);
    expect(r.code).toContain('i = i + 1  # zähler erhöhen');
    expect(r.code).toContain('x = 7 // 2');
    expect(r.code).toContain('# ganze Zeile');
    const run = runPython(r.code);
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout.trim()).toBe('1 3 4');
  });

  it('chained assignment, C-style for, "für jede Zahl z aus liste"', () => {
    const out = runProgram([
      seq('a = b = 4'),
      seq('Ausgabe: a + b'),
      forN('for (i = 0; i < 6; i += 2)', [seq('Ausgabe: i')]),
      forN('for (int j = 3; j > 0; j--)', [seq('Ausgabe: j')]),
      seq('zahlen = [7, 8]'),
      forN('Für jede Zahl z aus zahlen', [seq('Ausgabe: z')]),
      forN('für alle w in zahlen', [seq('Ausgabe: w * 2')]),
    ]);
    expect(out).toEqual(['8', '0', '2', '4', '3', '2', '1', '7', '8', '14', '16']);
  });

  it('parameters named like Python builtins keep working', () => {
    const d = doc('summe(len, input)', [seq('Rückgabe: len + input')]);
    const code = convertDiagramToPython(d, { includeMainCall: false });
    const r = runPython(`${code}\nprint(summe(2, 3))`);
    expect(r.status, `${r.stderr}\n${code}`).toBe(0);
    expect(r.stdout.trim()).toBe('5');
  });

  it('keywords & builtins used as variable names are renamed consistently', () => {
    const out = runProgram([
      seq('class = 5'),
      seq('lambda = class + 1'),
      seq('input = 7'),
      seq('len = 8'),
      seq('print = 9'),
      seq('Ausgabe: class + lambda + input + len + print'),
      seq('Ausgabe: "ok"'),
    ]);
    expect(out).toEqual(['35', 'ok']);
  });

  it('structograms named like Python builtins do not break generated code', () => {
    const lenFn = doc('len(x)', [seq('Rückgabe: 42')]);
    const main = doc('Hauptprogramm', [
      seq('zahlen = [1, 2, 3]'),
      seq('Ausgabe: len(zahlen)'),
      seq('Ausgabe: Anzahl der Elemente des Arrays zahlen'),
    ]);
    const code = convertProjectToPython(project([lenFn, main]), main.id);
    const r = runPython(code);
    expect(r.status, `${r.stderr}\n${code}`).toBe(0);
    // "len(zahlen)" calls the user's structogram (renamed), the array-length operator stays builtin
    expect(r.stdout.trim().split('\n')).toEqual(['42', '3']);
  });

  it('unicode identifiers and umlauts', () => {
    const out = runProgram([
      seq('größe = 3'),
      seq('übung = größe * 2'),
      seq('Ausgabe: übung'),
      seq('Straße = "Weg"'),
      seq('Ausgabe: Straße + "!"'),
    ]);
    expect(out).toEqual(['6', 'Weg!']);
  });

  it('subroutine nodes: calls, assignments, returns and free text', () => {
    const helper = doc('verdoppeln(n)', [call('Rückgabe: n * 2')]);
    const printer = doc('zeige Wert', [seq('Ausgabe: "Wert: " + w')], 'w');
    const main = doc('Hauptprogramm', [
      call('x = verdoppeln(21)'),
      call('zeige Wert(x)'),
      call('verdoppeln(1)'),
      call('Aufruf: zeige Wert(7)'),
    ]);
    const code = convertProjectToPython(project([helper, printer, main]), main.id);
    const r = runPython(code);
    expect(r.status, `${r.stderr}\n${code}`).toBe(0);
    expect(r.stdout.trim().split('\n')).toEqual(['Wert: 42', 'Wert: 7']);
  });

  it('recursion and early returns', () => {
    const d = doc(
      'fib(n)',
      [
        iff('n < 2', [seq('Rückgabe: n')]),
        seq('Rückgabe: fib(n - 1) + fib(n - 2)'),
      ],
    );
    const code = convertDiagramToPython(d, { includeMainCall: false });
    const r = runPython(`${code}\nprint(fib(15))`);
    expect(r.stdout.trim()).toBe('610');
  });

  it('a diagram with a return is always wrapped in a function (return outside def is invalid)', () => {
    const d = doc('Test', [seq('Rückgabe: 5')]);
    for (const asFunction of [false, true, undefined]) {
      const code = convertDiagramToPython(d, { asFunction });
      expect(pythonSyntaxErrors([code])).toEqual([null]);
      expect(code).toContain('def Test()');
    }
  });

  it('break / continue are only emitted inside loops', () => {
    const out = runProgram([
      seq('break'),
      forN('Zähle i von 1 bis 5', [
        iff('i = 2', [seq('continue')]),
        iff('i = 4', [seq('break')]),
        seq('Ausgabe: i'),
      ]),
    ]);
    expect(out).toEqual(['1', '3']);
    const r = convertDiagramToPythonDetailed(doc('t', [seq('break')]), { asFunction: false });
    expect(r.warnings).toHaveLength(1);
    expect(r.code).toContain('# TODO');
  });
});

// ---------------------------------------------------------------------------
// 4. Honest failure: untranslatable input becomes TODO + warning, never broken code
// ---------------------------------------------------------------------------
describe.skipIf(!hasPython)('python export – untranslatable input', () => {
  it('reports warnings and keeps the program valid', () => {
    const d = doc('Kaputt', [
      seq('Das ist nur ein Satz ohne Sinn'),
      seq('x = (3 + '),
      iff('Bedingung erfüllt ??', [seq('Ausgabe: "a"')], [seq('Ausgabe: "b"')]),
      whileN('solange es regnet bleibe drin', [seq('Ausgabe: "x"'), seq('Abbruch')]),
      forN('Für alle Elemente der Welt', [seq('Ausgabe: "y"')]),
      doWhile('bis ((', [seq('Ausgabe: "z"')]),
      sw('???', [['', [seq('Ausgabe: 1')]]], [seq('Ausgabe: 2')]),
      seq('Ausgabe: "fertig"'),
    ]);
    for (const style of ['if', 'match'] as const) {
      const r = convertDiagramToPythonDetailed(d, { asFunction: false, switchStyle: style });
      expect(pythonSyntaxErrors([r.code]), r.code).toEqual([null]);
      expect(r.warnings.length).toBeGreaterThanOrEqual(5);
      const todos = r.code.split('\n').filter((l) => l.includes('# TODO')).length;
      expect(todos).toBeGreaterThan(0);
    }
  });

  it('does not warn about valid code', () => {
    const r = convertDiagramToPythonDetailed(doc('ok', [seq('x = 1'), seq('Ausgabe: x')]), { asFunction: false });
    expect(r.warnings).toEqual([]);
    expect(r.code).not.toContain('TODO');
  });
});

// ---------------------------------------------------------------------------
// 5. Fuzzing: whatever the user types, the output must compile
// ---------------------------------------------------------------------------
/** Compact, debuggable description of compile failures: error + offending generated line. */
function describeFailures(errors: (string | null)[], codes: string[], limit = 12): string[] {
  const out: string[] = [];
  errors.forEach((e, i) => {
    if (!e || out.length >= limit) return;
    const m = /line (\d+)/.exec(e);
    const lines = codes[i].split('\n');
    const n = m ? Number.parseInt(m[1], 10) : 0;
    out.push(`${e}\n    > ${JSON.stringify(lines[n - 1] ?? '')}\n    prev: ${JSON.stringify(lines[n - 2] ?? '')}`);
  });
  return out;
}

describe.skipIf(!hasPython)('python export – fuzzing', () => {
  it('3000 random diagrams (valid, mutated and garbage text) always compile', () => {
    const rnd = mulberry32(0xc0ffee + FUZZ_SEED);
    const codes: string[] = [];
    const docs: StruktogrammDocument[] = [];
    const optionSets: PythonExportOptions[] = [
      {},
      { asFunction: true, switchStyle: 'match' },
      { asFunction: false, includeMainCall: false },
      { asFunction: true, includeMainCall: false, switchStyle: 'match', lang: 'en' },
    ];
    for (let i = 0; i < 3000 * FUZZ_SCALE; i++) {
      const d = randomDoc(rnd);
      docs.push(d);
      const r = convertDiagramToPythonDetailed(d, optionSets[i % optionSets.length]);
      codes.push(r.code);
      // every TODO comment must be backed by a warning
      const todos = r.code.split('\n').filter((l) => /# TODO/.test(l)).length;
      expect(r.warnings.length, `${JSON.stringify(d)}\n${r.code}`).toBeGreaterThanOrEqual(todos);
    }
    const errors = pythonSyntaxErrors(codes);
    const failures = errors
      .map((e, i) => (e ? { error: e, doc: docs[i], code: codes[i] } : null))
      .filter((x): x is NonNullable<typeof x> => x !== null);
    if (failures.length) {
      const lines = failures.slice(0, 12).map((f) => {
        const m = /line (\d+)/.exec(f.error);
        const code = f.code.split('\n');
        const n = m ? Number.parseInt(m[1], 10) : 0;
        return `${f.error}\n    > ${JSON.stringify(code[n - 1] ?? '')}\n    prev: ${JSON.stringify(code[n - 2] ?? '')}`;
      });
      throw new Error(`${failures.length} diagrams failed:\n${lines.join('\n')}`);
    }
  });

  it('1000 random multi-diagram projects always compile', () => {
    const rnd = mulberry32(0xbadc0de + FUZZ_SEED);
    const codes: string[] = [];
    for (let i = 0; i < 1000 * FUZZ_SCALE; i++) {
      const diagrams = Array.from({ length: 2 + Math.floor(rnd() * 3) }, () => randomDoc(rnd));
      const p = project(diagrams, Math.floor(rnd() * diagrams.length));
      codes.push(
        convertProjectToPythonDetailed(p, p.activeDiagramId, {
          switchStyle: rnd() < 0.5 ? 'match' : 'if',
          asFunction: rnd() < 0.5 ? true : undefined,
        }).code,
      );
    }
    expect(describeFailures(pythonSyntaxErrors(codes), codes)).toEqual([]);
  });

  it('single statements: 20000 random lines compile (and never throw)', () => {
    const rnd = mulberry32(42 + FUZZ_SEED);
    const codes: string[] = [];
    for (let i = 0; i < 20000 * FUZZ_SCALE; i++) {
      const text = pickText(rnd, VALID_STATEMENTS);
      const kind = Math.floor(rnd() * 3);
      const node = kind === 0 ? seq(text) : kind === 1 ? call(text) : iff(text, [seq(text)], [call(text)]);
      codes.push(convertDiagramToPython(doc('t', [node]), { asFunction: false, includeMainCall: false }));
    }
    expect(describeFailures(pythonSyntaxErrors(codes), codes)).toEqual([]);
  });

  it('is deterministic', () => {
    const rnd = mulberry32(7);
    for (let i = 0; i < 50; i++) {
      const d = randomDoc(rnd);
      expect(convertDiagramToPython(d)).toBe(convertDiagramToPython(d));
    }
  });
});

// ---------------------------------------------------------------------------
// 6. Robustness / performance (no Python needed)
// ---------------------------------------------------------------------------
describe('python export – robustness', () => {
  it('handles a huge diagram quickly', () => {
    const nodes: DiagramNode[] = [];
    for (let i = 0; i < 3000; i++) {
      nodes.push(i % 3 === 0 ? iff(`x > ${i}`, [seq(`y = ${i}`)], [seq(`y = ${i + 1}`)]) : seq(`x = x + ${i}`));
    }
    const start = Date.now();
    const code = convertDiagramToPython(doc('Gross', nodes), { asFunction: false });
    expect(Date.now() - start).toBeLessThan(5000);
    expect(code.split('\n').length).toBeGreaterThan(3000);
  });

  it('stays fast with hundreds of input variables and loops (type inference is cached)', () => {
    const nodes: DiagramNode[] = [];
    for (let i = 0; i < 600; i++) nodes.push(seq(`Einlesen: v${i}`));
    for (let i = 0; i < 3000; i++) nodes.push(seq(`summe = summe + v${i % 600} * 2`));
    for (let i = 0; i < 1000; i++) nodes.push(forN(`Zähle k${i} von 1 bis ${i}`, [seq(`summe = summe + k${i}`)]));
    const start = Date.now();
    convertDiagramToPython(doc('Viele', nodes), { asFunction: false });
    expect(Date.now() - start).toBeLessThan(2500);
  });

  it('handles deep nesting without overflowing the stack', () => {
    let node: DiagramNode = seq('x = 1');
    for (let i = 0; i < 150; i++) node = iff('x > 0', [node], []);
    const code = convertDiagramToPython(doc('Tief', [node]), { asFunction: false });
    expect(code).toContain('x = 1');
  });

  it('survives very long lines without catastrophic backtracking', () => {
    const long = `x = ${'(1 + '.repeat(300)}1${')'.repeat(300)}`;
    const start = Date.now();
    convertDiagramToPython(doc('Lang', [seq(long), seq('a'.repeat(20000)), seq(`Ausgabe: ${'"x" + '.repeat(2000)}"y"`)]));
    expect(Date.now() - start).toBeLessThan(5000);
    const evil = [
      'Für ' + 'a '.repeat(500) + 'bis',
      'Anzahl der Elemente ' + 'des '.repeat(500),
      'Zähle i von ' + ' '.repeat(5000) + 'bis',
      'Zähle i von 1 bis' + ' 1'.repeat(3000),
      'i von ' + '1 bis '.repeat(800),
      'Wiederhole von i = ' + '0 solange '.repeat(500),
      'Für jedes ' + 'x in '.repeat(800),
      'Zähle i von 1 bis 5, ' + 'Schrittweite '.repeat(400),
      '1 mal '.repeat(1000),
    ];
    const t0 = Date.now();
    convertDiagramToPython(doc('Evil', evil.map((e) => forN(e, [seq('x = 1')]))));
    expect(Date.now() - t0).toBeLessThan(5000);
  });

  it('empty and degenerate documents', () => {
    expect(convertDiagramToPython(doc('Leer', []))).toContain('pass');
    expect(convertDiagramToPython(doc('', [seq('')]))).toContain('pass');
    expect(convertDiagramToPython(doc('Leer', []), { asFunction: true })).toContain('def Leer():\n    pass');
    const emptyProject = project([doc('a', [])]);
    emptyProject.diagrams = [];
    expect(convertProjectToPython(emptyProject, null)).toContain('Leeres Projekt');
  });

  it('never throws on arbitrary strings', () => {
    const rnd = mulberry32(99);
    for (let i = 0; i < 800; i++) {
      const g = garbage(rnd) + garbage(rnd);
      expect(() =>
        convertDiagramToPython(doc(g, [seq(g), iff(g, [seq(g)]), whileN(g, []), doWhile(g, []), forN(g, []), sw(g, [[g, []]], [])], g)),
      ).not.toThrow();
    }
  });
});
