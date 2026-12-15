// Harder programs (first-year university level): recursion, sorting, searching, number theory, matrices,
// integer overflow and Java arithmetic. Each one is converted, compiled with a real JDK and run;
// the expected output was worked out by hand. Skipped without JDK 11+.
import { describe, expect, it } from 'vitest';
import type { DiagramNode, StruktogrammDocument } from '../model/types.ts';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { hasJava, runJava } from './testUtils/java.ts';
import { doWhile, doc, forN, iff, project, seq as s, whileN } from './testUtils/pythonFuzz.ts';

interface Prog { name: string; docs: StruktogrammDocument[]; inputs?: string[]; expect: string }
const main = (name: string, nodes: DiagramNode[], expected: string, inputs: string[] = []): Prog => ({ name, docs: [doc('start', nodes)], expect: expected, inputs });
const withSubs = (name: string, subs: StruktogrammDocument[], nodes: DiagramNode[], expected: string): Prog => ({ name, docs: [...subs, doc('start', nodes)], expect: expected });

const PROGS: Prog[] = [
  main('ggT iterativ (Euklid)', [s('Einlesen: a als Ganzzahl'), s('Einlesen: b als Ganzzahl'), whileN('solange b != 0', [s('Deklaration und Initialisierung: r als Ganzzahl = a mod b'), s('a = b'), s('b = r')]), s('Ausgabe: a')], '6', ['48', '18']),
  withSubs('ggT rekursiv', [doc('ggt(a als Ganzzahl, b als Ganzzahl)', [iff('b == 0', [s('Rückgabe: a')], [s('Rückgabe: ggt(b, a mod b)')])])], [s('Ausgabe: ggt(1071, 462)')], '21'),
  withSubs('Fibonacci rekursiv', [doc('fib(n als Ganzzahl)', [iff('n < 2', [s('Rückgabe: n')], [s('Rückgabe: fib(n - 1) + fib(n - 2)')])])], [s('Ausgabe: fib(20)')], '6765'),
  main('Fibonacci iterativ', [s('Deklaration und Initialisierung: a als Ganzzahl = 0'), s('Deklaration und Initialisierung: b als Ganzzahl = 1'), forN('Zähle i von 1 bis 30, Schrittweite 1', [s('Deklaration und Initialisierung: t als Ganzzahl = a + b'), s('a = b'), s('b = t')]), s('Ausgabe: a')], '832040'),
  withSubs('Türme von Hanoi (Zugzahl)', [doc('hanoi(n als Ganzzahl)', [iff('n == 0', [s('Rückgabe: 0')], [s('Rückgabe: 2 * hanoi(n - 1) + 1')])])], [s('Ausgabe: hanoi(10)')], '1023'),
  withSubs('Schnelles Potenzieren', [doc('pot(b als Ganzzahl, e als Ganzzahl)', [iff('e == 0', [s('Rückgabe: 1')], [iff('e mod 2 == 0', [s('Deklaration und Initialisierung: h als Ganzzahl = pot(b, e div 2)'), s('Rückgabe: h * h')], [s('Rückgabe: b * pot(b, e - 1)')])])])], [s('Ausgabe: pot(3, 13)')], '1594323'),
  withSubs('Ackermann(2, 3)', [doc('ack(m als Ganzzahl, n als Ganzzahl)', [iff('m == 0', [s('Rückgabe: n + 1')], [iff('n == 0', [s('Rückgabe: ack(m - 1, 1)')], [s('Rückgabe: ack(m - 1, ack(m, n - 1))')])])])], [s('Ausgabe: ack(2, 3)')], '9'),
  main('Collatz-Länge von 27', [s('Deklaration und Initialisierung: n als Ganzzahl = 27'), s('Deklaration und Initialisierung: schritte als Ganzzahl = 0'), whileN('solange n != 1', [iff('n mod 2 == 0', [s('n = n div 2')], [s('n = 3 * n + 1')]), s('schritte = schritte + 1')]), s('Ausgabe: schritte')], '111'),
  main('Sieb des Eratosthenes', [s('Deklaration: prim als Wahrheitswert[51]'), forN('Zähle i von 2 bis 50, Schrittweite 1', [s('prim[i] = wahr')]), forN('Zähle i von 2 bis 7, Schrittweite 1', [iff('prim[i]', [forN('Zähle j von i * i bis 50, Schrittweite i', [s('prim[j] = falsch')])])]), s('Deklaration und Initialisierung: anzahl als Ganzzahl = 0'), forN('Zähle i von 2 bis 50, Schrittweite 1', [iff('prim[i]', [s('anzahl = anzahl + 1')])]), s('Ausgabe: anzahl')], '15'),
  main('Binäre Suche', [s('Deklaration und Initialisierung: a = [1, 3, 5, 7, 11, 13, 17, 19, 23, 29]'), s('Deklaration und Initialisierung: lo als Ganzzahl = 0'), s('Deklaration und Initialisierung: hi als Ganzzahl = Länge(a) - 1'), s('Deklaration und Initialisierung: pos als Ganzzahl = -1'), whileN('solange lo <= hi und pos == -1', [s('Deklaration und Initialisierung: mitte als Ganzzahl = (lo + hi) div 2'), iff('a[mitte] == 23', [s('pos = mitte')], [iff('a[mitte] < 23', [s('lo = mitte + 1')], [s('hi = mitte - 1')])])]), s('Ausgabe: pos')], '8'),
  withSubs('Quicksort (Lomuto)', [
    doc('partition(a, lo als Ganzzahl, hi als Ganzzahl)', [s('Deklaration und Initialisierung: pivot als Ganzzahl = a[hi]'), s('Deklaration und Initialisierung: i als Ganzzahl = lo - 1'), forN('Zähle j von lo bis hi - 1, Schrittweite 1', [iff('a[j] <= pivot', [s('i = i + 1'), s('tausche a[i] und a[j]')])]), s('tausche a[i + 1] und a[hi]'), s('Rückgabe: i + 1')]),
    doc('quick(a, lo als Ganzzahl, hi als Ganzzahl)', [iff('lo < hi', [s('Deklaration und Initialisierung: p als Ganzzahl = partition(a, lo, hi)'), call2('quick(a, lo, p - 1)'), call2('quick(a, p + 1, hi)')])]),
  ], [s('Deklaration und Initialisierung: x = [9, 4, 7, 1, 8, 2, 2, 6, 0, 5]'), call2('quick(x, 0, 9)'), forN('Zähle i von 0 bis 9, Schrittweite 1', [s('Ausgabe: x[i]')])], '0\n1\n2\n2\n4\n5\n6\n7\n8\n9'),
  main('Selectionsort', [s('Deklaration und Initialisierung: a = [64, 25, 12, 22, 11]'), forN('Zähle i von 0 bis 3, Schrittweite 1', [s('Deklaration und Initialisierung: m als Ganzzahl = i'), forN('Zähle j von i + 1 bis 4, Schrittweite 1', [iff('a[j] < a[m]', [s('m = j')])]), s('tausche a[i] und a[m]')]), s('Ausgabe: a[0] + " " + a[1] + " " + a[4]')], '11 12 64'),
  main('Bubblesort mit Abbruchflag', [s('Deklaration und Initialisierung: a = [5, 1, 4, 2, 8]'), s('Deklaration und Initialisierung: getauscht als Wahrheitswert = wahr'), s('Deklaration und Initialisierung: durchlaeufe als Ganzzahl = 0'), whileN('solange getauscht', [s('getauscht = falsch'), forN('Zähle j von 0 bis Länge(a) - 2, Schrittweite 1', [iff('a[j] > a[j + 1]', [s('tausche a[j] und a[j + 1]'), s('getauscht = wahr')])]), s('durchlaeufe = durchlaeufe + 1')]), s('Ausgabe: a[0] + "," + a[4] + "," + durchlaeufe')], '1,8,3'),
  main('Matrixmultiplikation 2x2', [s('Deklaration und Initialisierung: a = [[1, 2], [3, 4]]'), s('Deklaration und Initialisierung: b = [[5, 6], [7, 8]]'), s('Deklaration: c als Ganzzahl[2][2]'), forN('Zähle i von 0 bis 1, Schrittweite 1', [forN('Zähle j von 0 bis 1, Schrittweite 1', [forN('Zähle k von 0 bis 1, Schrittweite 1', [s('c[i][j] = c[i][j] + a[i][k] * b[k][j]')])])]), s('Ausgabe: c[0][0] + " " + c[0][1] + " " + c[1][0] + " " + c[1][1]')], '19 22 43 50'),
  main('Pascalsches Dreieck (Zeilensumme)', [s('Deklaration: p als Ganzzahl[8][8]'), forN('Zähle i von 0 bis 7, Schrittweite 1', [s('p[i][0] = 1'), forN('Zähle j von 1 bis i, Schrittweite 1', [s('p[i][j] = p[i - 1][j - 1] + p[i - 1][j]')])]), s('Deklaration und Initialisierung: summe als Ganzzahl = 0'), forN('Zähle j von 0 bis 7, Schrittweite 1', [s('summe = summe + p[7][j]')]), s('Ausgabe: summe')], '128'),
  main('Dezimal nach binär', [s('Deklaration und Initialisierung: n als Ganzzahl = 37'), s('Deklaration und Initialisierung: bits als Zeichenkette = ""'), whileN('solange n > 0', [s('bits = (n mod 2) + bits'), s('n = n div 2')]), s('Ausgabe: bits')], '100101'),
  main('Ziffern umdrehen', [s('Deklaration und Initialisierung: n als Ganzzahl = 12345'), s('Deklaration und Initialisierung: r als Ganzzahl = 0'), whileN('solange n > 0', [s('r = r * 10 + n mod 10'), s('n = n div 10')]), s('Ausgabe: r')], '54321'),
  main('Primtest bis Wurzel', [s('Einlesen: n als Ganzzahl'), s('Deklaration und Initialisierung: prim als Wahrheitswert = wahr'), s('Deklaration und Initialisierung: i als Ganzzahl = 2'), whileN('solange i * i <= n und prim', [iff('n mod i == 0', [s('prim = falsch')]), s('i = i + 1')]), iff('prim', [s('Ausgabe: "prim"')], [s('Ausgabe: "nicht prim"')])], 'nicht prim', ['1001']),
  main('Vollkommene Zahlen bis 500', [forN('Zähle n von 2 bis 500, Schrittweite 1', [s('Deklaration und Initialisierung: t als Ganzzahl = 0'), forN('Zähle d von 1 bis n div 2, Schrittweite 1', [iff('n mod d == 0', [s('t = t + d')])]), iff('t == n', [s('Ausgabe: n')])])], '6\n28\n496'),
  main('Summe der Vielfachen von 3 oder 5', [s('Deklaration und Initialisierung: summe als Ganzzahl = 0'), forN('Zähle i von 1 bis 999, Schrittweite 1', [iff('i mod 3 == 0 oder i mod 5 == 0', [s('summe = summe + i')])]), s('Ausgabe: summe')], '233168'),
  main('Ganzzahl-Wurzel per Intervallhalbierung', [s('Deklaration und Initialisierung: n als Ganzzahl = 1000000'), s('Deklaration und Initialisierung: lo als Ganzzahl = 0'), s('Deklaration und Initialisierung: hi als Ganzzahl = n'), whileN('solange lo < hi', [s('Deklaration und Initialisierung: m als Ganzzahl = (lo + hi + 1) div 2'), iff('m <= n div m', [s('lo = m')], [s('hi = m - 1')])]), s('Ausgabe: lo')], '1000'),
  main('Inversionen zählen', [s('Deklaration und Initialisierung: a = [2, 4, 1, 3, 5]'), s('Deklaration und Initialisierung: inv als Ganzzahl = 0'), forN('Zähle i von 0 bis 4, Schrittweite 1', [forN('Zähle j von i + 1 bis 4, Schrittweite 1', [iff('a[i] > a[j]', [s('inv = inv + 1')])])]), s('Ausgabe: inv')], '3'),
  main('Einmaleins-Summe', [s('Deklaration und Initialisierung: s als Ganzzahl = 0'), forN('Zähle i von 1 bis 10, Schrittweite 1', [forN('Zähle j von 1 bis 10, Schrittweite 1', [s('s = s + i * j')])]), s('Ausgabe: s')], '3025'),
  main('Newton-Verfahren für Wurzel 2', [s('Deklaration und Initialisierung: x als Dezimalzahl = 1'), forN('Zähle i von 1 bis 20, Schrittweite 1', [s('x = (x + 2 / x) / 2')]), s('Ausgabe: runden(x * 1000)')], '1414'),
  main('Ganzzahl-Überlauf wie in Java', [s('Deklaration und Initialisierung: x als Ganzzahl = 2147483647'), s('x = x + 1'), s('Ausgabe: x')], '-2147483648'),
  main('Division und Rest bei negativen Zahlen', [s('Deklaration und Initialisierung: a als Ganzzahl = -7'), s('Ausgabe: a / 2'), s('Ausgabe: a mod 3'), s('Ausgabe: 7 / -2')], '-3\n-1\n-3'),
  main('Gleitkomma-Darstellung', [s('Ausgabe: 0.1 + 0.2'), s('Ausgabe: 1.0 / 3'), s('Ausgabe: 10.0 / 4')], '0.30000000000000004\n0.3333333333333333\n2.5'),
  main('Vokale zählen', [s('Deklaration und Initialisierung: w als Zeichenkette = "Informatik"'), s('Deklaration und Initialisierung: v als Ganzzahl = 0'), forN('Zähle i von 0 bis Länge(w) - 1, Schrittweite 1', [iff('w[i] == "i" oder w[i] == "o" oder w[i] == "a" oder w[i] == "I"', [s('v = v + 1')])]), s('Ausgabe: v')], '4'),
  main('Fakultät als do-while', [s('Deklaration und Initialisierung: n als Ganzzahl = 10'), s('Deklaration und Initialisierung: f als Ganzzahl = 1'), doWhile('wiederhole solange n > 1', [s('f = f * n'), s('n = n - 1')]), s('Ausgabe: f')], '3628800'),
  main('Fallauswahl über Rest', [s('Einlesen: z als Ganzzahl'), s('Deklaration und Initialisierung: r als Ganzzahl = z mod 3'), iff('r == 0', [s('Ausgabe: "null"')], [iff('r == 1', [s('Ausgabe: "eins"')], [s('Ausgabe: "zwei"')])])], 'zwei', ['11']),
  main('Umlaute und Sonderzeichen in Texten', [s('Ausgabe: "Größe: 5 € – Tab\\tEnde"')], 'Größe: 5 € – Tab\tEnde'),
];

function call2(text: string): DiagramNode {
  return { id: `c-${text}`, type: 'subroutine', text };
}

describe.skipIf(!hasJava)('java export – university level programs (compiled and run)', () => {
  it.each(PROGS.map((p) => [p.name, p] as const))('%s', (_n, p) => {
    const result = convertProjectToJavaDetailed(project(p.docs), p.docs[p.docs.length - 1].id);
    const run = runJava(result.code, (p.inputs ?? []).map((i) => `${i}\n`).join(''));
    expect(run.compileError, result.code).toBeNull();
    expect(run.status, `${run.stderr}\n${result.code}`).toBe(0);
    const printed = run.stdout.replace(/\r\n/g, '\n').trimEnd();
    const cleaned = p.inputs?.length ? printed.replace(/\b[A-Za-z_]+: /g, "") : printed;
    expect(cleaned, result.code).toBe(p.expect);
  });
});

import { JAVA_STARTER } from '../components/usePythonDocument.ts';

describe.skipIf(!hasJava)('java editor starter', () => {
  it('compiles and runs as it is', () => {
    const run = runJava(JAVA_STARTER);
    expect(run.compileError).toBeNull();
    expect(run.stdout.trim()).toBe('Hallo Welt');
  });
});
