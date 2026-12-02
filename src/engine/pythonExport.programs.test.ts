import { describe, expect, it } from 'vitest';
import type { DiagramNode, StruktogrammDocument } from '../model/types.ts';
import { convertDiagramToPythonDetailed, convertProjectToPythonDetailed } from './pythonExport.ts';
import { hasPython } from './testUtils/python.ts';
import { call, doWhile, doc, forN, iff, project, seq, sw, whileN } from './testUtils/pythonFuzz.ts';
import { runWithRunner } from './testUtils/pythonRunner.ts';

/** Typical school programs: convert, execute and compare what they print. */
type Program = { name: string; docs: StruktogrammDocument[]; inputs?: string[]; expect: string };
const one = (name: string, nodes: DiagramNode[], expected: string, inputs: string[] = []): Program => ({
  name,
  docs: [doc('start', nodes)],
  expect: expected,
  inputs,
});
const s = seq;

const PROGRAMS: Program[] = [
  one('intdiv declared', [s('Deklaration und Initialisierung: a als Ganzzahl = 7'), s('Deklaration und Initialisierung: b als Ganzzahl = a / 2'), s('Ausgabe: b')], '3'),
  one('digit sum', [s('Deklaration und Initialisierung: n als Ganzzahl = 1234'), s('Deklaration und Initialisierung: q als Ganzzahl = 0'), whileN('solange n > 0', [s('q = q + n mod 10'), s('n = n div 10')]), s('Ausgabe: q')], '10'),
  one('digit sum slash', [s('Deklaration und Initialisierung: n als Ganzzahl = 1234'), s('Deklaration und Initialisierung: q als Ganzzahl = 0'), whileN('solange n > 0', [s('q = q + n % 10'), s('n = n / 10')]), s('Ausgabe: q')], '10'),
  one('avg float', [s('Deklaration und Initialisierung: summe als Dezimalzahl = 7'), s('Ausgabe: summe / 2')], '3.5'),
  one('bubble', [s('Deklaration und Initialisierung: a = [5, 2, 9, 1]'), forN('Zähle i von 0 bis Länge(a) - 2', [forN('Zähle j von 0 bis Länge(a) - 2 - i', [iff('a[j] > a[j+1]', [s('tausche a[j] und a[j+1]')])])]), s('Ausgabe: a')], '[1, 2, 5, 9]'),
  one('array fill', [s('Deklaration: feld als Ganzzahl[5]'), forN('für i = 0 bis 4', [s('feld[i] = i * i')]), s('Ausgabe: feld[4]')], '16'),
  one('2d', [s('Deklaration und Initialisierung: m = [[1, 2], [3, 4]]'), s('Ausgabe: m[1][0] + m[0, 1]')], '5'),
  one('string len', [s('Deklaration und Initialisierung: w als Zeichenkette = "Hallo"'), s('Ausgabe: Länge(w)'), s('Ausgabe: w.length()'), s('Ausgabe: w.charAt(1)'), s('Ausgabe: w[0]')], '5\n5\na\nH'),
  one('string loop', [s('w = "anna"'), s('r = ""'), forN('Für i = Länge(w) - 1 bis 0, Schrittweite -1', [s('r = r + w[i]')]), iff('r == w', [s('Ausgabe: "Palindrom"')], [s('Ausgabe: "nein"')])], 'Palindrom'),
  one('math', [s('Ausgabe: wurzel(16)'), s('Ausgabe: abs(-3)'), s('Ausgabe: 2^10'), s('Ausgabe: runden(2.6)'), s('Ausgabe: Math.sqrt(9)'), s('Ausgabe: Math.pow(2, 3)'), s('Ausgabe: max(3, 9)')], '4.0\n3\n1024\n3\n3.0\n8\n9'),
  one('bool', [s('Deklaration und Initialisierung: gefunden als Wahrheitswert = falsch'), iff('nicht gefunden und 3 ≠ 4', [s('gefunden = wahr')]), iff('gefunden = wahr', [s('Ausgabe: "ja"')])], 'ja'),
  one('unicode ops', [s('x ← 5'), iff('x ≥ 5 ∧ x ≤ 5', [s('Ausgabe: x · 3'), s('Ausgabe: 10 ÷ 4')])], '15\n2.5'),
  one('range cond', [s('x = 5'), iff('x zwischen 1 und 10', [s('Ausgabe: "in"')])], 'in'),
  one('teilbar', [s('x = 9'), iff('x ist durch 3 teilbar', [s('Ausgabe: "t"')]), iff('x ist gerade', [s('Ausgabe: "g"')], [s('Ausgabe: "u"')])], 't\nu'),
  one('chain cond', [s('x = 3'), iff('x == 1 oder 2 oder 3', [s('Ausgabe: "drin"')], [s('Ausgabe: "raus"')])], 'drin'),
  one('dowhile until', [s('i = 0'), doWhile('bis i >= 3', [s('i = i + 1')]), s('Ausgabe: i')], '3'),
  one('wiederhole solange', [s('i = 0'), doWhile('wiederhole solange i < 3', [s('i++')]), s('Ausgabe: i')], '3'),
  one('switch', [s('Einlesen: note als Ganzzahl'), sw('note', [['1, 2', [s('Ausgabe: "gut"')]], ['3..4', [s('Ausgabe: "ok"')]]], [s('Ausgabe: "x"')])], 'ok', ['4']),
  one('switch str', [s('Einlesen: farbe'), sw('farbe', [['"rot"', [s('Ausgabe: 1')]], ['"blau"', [s('Ausgabe: 2')]]], [s('Ausgabe: 3')])], '2', ['blau']),
  one('switch bare str', [s('Einlesen: farbe'), sw('farbe', [['rot', [s('Ausgabe: 1')]], ['blau', [s('Ausgabe: 2')]]], [s('Ausgabe: 3')])], '2', ['blau']),
  one('input str concat', [s('Einlesen: name als Zeichenkette'), s('Einlesen: alter als Ganzzahl'), s('Ausgabe: name + " ist " + alter')], 'Ida ist 9', ['Ida', '9']),
  one('prompt text', [s('Einlesen: "Gib eine Zahl ein", z als Ganzzahl'), s('Ausgabe: z')], '4', ['4']),
  one('append', [s('Deklaration: liste als Array'), s('liste.add(3)'), s('Füge 4 zu liste hinzu'), s('Ausgabe: liste')], '[3, 4]'),
  one('sum for each', [s('l = {1, 2, 3}'), s('t = 0'), forN('für jedes x in l', [s('t += x')]), s('Ausgabe: t')], '6'),
  one('java for', [s('t = 0'), forN('for (int i = 1; i <= 4; i++)', [s('t = t + i;')]), s('System.out.println(t);')], '10'),
  one('empty loop var', [s('n = 0'), forN('Zähle i von 1 bis n', [s('Ausgabe: i')]), s('Ausgabe: "ende"')], 'ende'),
  { name: 'fak rec', docs: [doc('fak(n als Ganzzahl)', [iff('n <= 1', [s('Rückgabe: 1')], [s('Rückgabe: n * fak(n - 1)')])]), doc('start', [s('Ausgabe: fak(5)')])], expect: '120' },
  { name: 'void sub', docs: [doc('gruss(name)', [s('Ausgabe: "Hi " + name')]), doc('start', [call('gruss("Bo")')])], expect: 'Hi Bo' },
  { name: 'array param mutate', docs: [doc('setze(a)', [s('a[0] = 7')]), doc('start', [s('x = [1]'), call('setze(x)'), s('Ausgabe: x[0]')])], expect: '7' },
  { name: 'global counter', docs: [doc('quad(x)', [s('Rückgabe: x * x')]), doc('start', [s('s = 0'), forN('Zähle i von 1 bis 3', [s('s = s + quad(i)')]), s('Ausgabe: "Summe=" + s')])], expect: 'Summe=14' },
  { name: 'user lies()', docs: [doc('lies()', [s('Rückgabe: 5')]), doc('start', [s('a = lies()'), s('Ausgabe: a')])], expect: '5' },
  ...['eingabe', 'ausgabe', 'drucke', 'zufall', 'summe', 'länge', 'wurzel', 'max', 'print', 'zeige', 'runde', 'teile'].map((n): Program => ({ name: `user ${n}()`, docs: [doc(`${n}(v)`, [s('Rückgabe: v + 1')]), doc('start', [s(`a = ${n}(4)`), s('Ausgabe: a')])], expect: '5' })),
  one('method call', [s('Deklaration und Initialisierung: l = [3,1,2]'), s('l.sort()'), s('Ausgabe: l')], '[1, 2, 3]'),
  one('mehrfach decl', [s('Deklaration: a, b als Ganzzahl'), s('a = 1'), s('b = 2'), s('Ausgabe: a + b')], '3'),
  one('if in loop break', [s('i = 0'), whileN('solange wahr', [s('i = i + 1'), iff('i == 3', [s('Abbruch')])]), s('Ausgabe: i')], '3'),
  one('setze auf', [s('Setze x auf 5'), s('Erhöhe x um 2'), s('Verringere x um 1'), s('Ausgabe: x')], '6'),
  one('zufall', [s('z = Zufallszahl zwischen 3 und 3'), s('Ausgabe: z')], '3'),
  one('java 2d decl', [s('Deklaration: m als Ganzzahl[3][4]'), s('m[1][2] = 5'), s('Ausgabe: m[1][2] + m[0][2]'), s('Ausgabe: m')], '5\n[[0, 0, 0, 0], [0, 0, 5, 0], [0, 0, 0, 0]]'),
  one('java new', [s('int[] a = new int[3];'), s('int[][] b = new int[2][2];'), s('a[2] = 7;'), s('b[1][0] = 1;'), s('System.out.print(a[2]);'), s('System.out.println(" " + b[1][0] + b[0][0]);')], '7 10'),
  one('int div compound', [s('int x = 9'), s('x /= 2'), s('Ausgabe: x'), s('Deklaration: z als Ganzzahl'), s('z = (x + 7) / 3'), s('Ausgabe: z'), s('Deklaration: d als Dezimalzahl'), s('d = x / 8'), s('Ausgabe: d'), s('int neg = -7 / 2'), s('Ausgabe: neg')], '4\n3\n0.5\n-3'),
  one('untyped div stays', [s('x = 7 / 2'), s('Ausgabe: x'), s('Deklaration: y als Zahl'), s('y = 7 / 2'), s('Ausgabe: y')], '3.5\n3.5'),
  one('int array div', [s('Deklaration: a als Ganzzahl[2]'), s('a[0] = 9 / 2'), s('Ausgabe: a')], '[4, 0]'),
  one('list literal commas', [s('a = [[1, 2], [3, 4]]'), s('Ausgabe: a[0, 1] + max([1, 2][0], 0)'), s('i = 1'), iff('i in [1, 2] und a[i, i] == 4', [s('Ausgabe: "ok"')]), s('b = [a[0][0], a[1, 0]]'), s('Ausgabe: b')], '3\nok\n[1, 3]'),
  one('divisible phrases', [s('x = 12'), iff('x ist durch 3 teilbar und x ist durch 4 teilbar', [s('Ausgabe: 1')]), iff('x ist nicht durch 5 teilbar', [s('Ausgabe: 2')]), iff('x ist ohne Rest durch 6 teilbar', [s('Ausgabe: 3')]), iff('x teilbar durch 7', [], [s('Ausgabe: 4')]), iff('x ist nicht gerade', [], [s('Ausgabe: 5')]), iff('(x ist ungerade) oder x ist nicht ungerade', [s('Ausgabe: 6')]), iff('nicht x ist gerade', [], [s('Ausgabe: 7')])], '1\n2\n3\n4\n5\n6\n7'),
  one('java strings', [s('String w = "Anna"'), iff('w.equals("Anna") && !w.equals("x")', [s('Ausgabe: w.toUpperCase() + w.toLowerCase().charAt(0)')]), s('Ausgabe: Math.abs(-2) + Math.max(1, 5)'), s('Ausgabe: Math.floor(Math.PI)'), iff('Math.random() < 2', [s('Ausgabe: "r"')])], 'ANNAa\n7\n3\nr'),
  one('list verbs', [s('Deklaration: namen als Liste'), s('Füge "Bo" zu namen hinzu'), s('Füge "Cy" zur Liste namen hinzu'), s('namen.add("Di")'), s('Ausgabe: namen')], "['Bo', 'Cy', 'Di']"),
  one('set verbs', [s('Setze x auf 5'), s('Setze y gleich x + 1'), s('Weise z den Wert y * 2 zu'), s('Ausgabe: x, y, z')], '5 6 12'),
  one('zufall phrase', [s('z = Zufallszahl zwischen 4 und 4'), s('w = eine Zufallszahl von 2 bis 2'), s('Ausgabe: z + w')], '6'),
  one('prompt', [s('Einlesen: "Deine Zahl: ", z als Ganzzahl'), s('Ausgabe: z + 1')], '5', ['4']),
  one('two prompts', [s('Einlesen: "A? ", a als Ganzzahl, "B? ", b als Ganzzahl'), s('Ausgabe: a - b')], '3', ['5', '2']),
  one('up with step stays', [forN('für i = 3 bis 1, Schrittweite 1', [s('Ausgabe: i')]), s('Ausgabe: "leer"')], 'leer'),
  { name: 'own ausgabe call', docs: [doc('ausgabe(v)', [s('Ausgabe: "<" + v + ">"')]), doc('start', [s('ausgabe(4)'), s('drucke(1)')])], expect: '<4>\n1' },
  { name: 'own lies', docs: [doc('lies()', [s('Rückgabe: 8')]), doc('start', [s('Deklaration und Initialisierung: a als Ganzzahl = lies()'), s('Ausgabe: a')])], expect: '8' },
  one('lies without own', [s('a = lies()'), s('Ausgabe: a')], 'q', ['q']),
  one('selection sort', [s('a = [4, 1, 3]'), forN('Zähle i von 0 bis Länge(a) - 2', [s('min = i'), forN('Zähle j von i + 1 bis Länge(a) - 1', [iff('a[j] < a[min]', [s('min = j')])]), s('tausche a[i] und a[min]')]), s('Ausgabe: a')], '[1, 3, 4]'),
  one('binary search', [s('Deklaration und Initialisierung: a = [1, 3, 5, 7, 9]'), s('int l = 0'), s('int r = Länge(a) - 1'), s('int pos = -1'), whileN('solange l <= r und pos == -1', [s('int m = (l + r) / 2'), iff('a[m] == 7', [s('pos = m')], [iff('a[m] < 7', [s('l = m + 1')], [s('r = m - 1')])])]), s('Ausgabe: pos')], '3'),
  one('primes', [forN('Zähle n von 2 bis 20', [s('prim = wahr'), forN('Zähle t von 2 bis n - 1', [iff('n mod t == 0', [s('prim = falsch')])]), iff('prim', [s('Ausgabe: n')])])], '2\n3\n5\n7\n11\n13\n17\n19'),
  one('menu loop', [s('wahl = 0'), doWhile('solange wahl ≠ 3', [s('Einlesen: wahl als Ganzzahl'), sw('wahl', [['1', [s('Ausgabe: "A"')]], ['2', [s('Ausgabe: "B"')]], ['3', [s('Ausgabe: "Ende"')]]], [s('Ausgabe: "?"')])])], 'Ende', ['1', '9', '3']),
  { name: 'account', docs: [doc('abheben(stand als Dezimalzahl, betrag als Dezimalzahl)', [iff('betrag > stand', [s('Rückgabe: stand')]), s('Rückgabe: stand - betrag')]), doc('start', [s('s = 100.0'), s('s = abheben(s, 30)'), s('s = abheben(s, 500)'), s('Ausgabe: "Stand: " + s')])], expect: 'Stand: 70.0' },
];

const convert = (p: Program) =>
  convertProjectToPythonDetailed(project(p.docs), p.docs[p.docs.length - 1].id, { includeMainCall: true });

describe.skipIf(!hasPython)('python export – school programs print the right results', () => {
  const converted = PROGRAMS.map(convert);
  const results = hasPython
    ? runWithRunner(converted.map((r, i) => ({ code: r.code, inputs: PROGRAMS[i].inputs })))
    : [];

  it.each(PROGRAMS.map((p, i) => [p.name, i] as const))('%s', (_, i) => {
    const { expect: expected, inputs } = PROGRAMS[i];
    const result = results[i];
    expect(result.error, converted[i].code).toBeNull();
    const printed = result.stdout.trimEnd();
    // with input the prompts and answers precede the result
    if (inputs?.length) expect(printed.endsWith(expected), `${printed}\n${converted[i].code}`).toBe(true);
    else expect(printed, converted[i].code).toBe(expected);
    expect(result.leftover).toBe(0);
  });
});

describe('python export – review findings', () => {
  const lines = (...nodes: DiagramNode[]) => convertDiagramToPythonDetailed(doc('x', nodes));

  it('does not cut a random range apart', () => {
    for (const bound of ['n - 1', 'a[2]']) {
      const r = lines(s(`z = Zufallszahl zwischen 1 und ${bound}`));
      expect(r.code).toContain('# TODO');
      expect(r.warnings).toHaveLength(1);
    }
    expect(lines(s('z = Zufallszahl zwischen 1 und 6')).code).toContain('random.randint(1, 6)');
  });

  it('adds to numbers, appends to lists and warns for anything else', () => {
    expect(lines(s('Deklaration: summe als Ganzzahl'), s('Füge zahl zu summe hinzu')).code).toContain('summe += zahl');
    expect(lines(s('l = [1]'), s('Füge 2 zu l hinzu')).code).toContain('l.append(2)');
    const unknown = lines(s('Füge zahl zur Summe hinzu'));
    expect(unknown.code).not.toContain('.append');
    expect(unknown.warnings).toHaveLength(1);
  });

  it('parenthesises equals() so that a following comparison cannot chain', () => {
    expect(lines(iff('a.equals(b) == falsch', [s('Ausgabe: 1')])).code).toContain('if (a == b) == False:');
    expect(lines(iff('!w[0].equals("x" + y) && k.name.equals(z)', [s('Ausgabe: 1')])).code).toContain(
      'if not (w[0] == ("x" + y)) and (k.name == z):',
    );
  });
});

describe('python export – hints', () => {
  const code = (header: string) => convertDiagramToPythonDetailed(doc('x', [forN(header, [s('Ausgabe: i')])])).code;

  it('points out a counting loop that can never run, without changing it', () => {
    expect(code('Zähle i von 3 bis 1')).toContain('range(3, 2):  # läuft nie');
    expect(code('Zähle i von 1 bis 3')).not.toContain('läuft nie');
    expect(code('Zähle i von 3 bis 1, Schrittweite -1')).not.toContain('läuft nie');
  });
});
