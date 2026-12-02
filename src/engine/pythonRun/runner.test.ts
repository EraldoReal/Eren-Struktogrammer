import { describe, expect, it } from 'vitest';
import { convertDiagramToPythonDetailed, convertProjectToPythonDetailed } from '../pythonExport.ts';
import { hasPython } from '../testUtils/python.ts';
import { doWhile, doc, forN, iff, project, seq, whileN } from '../testUtils/pythonFuzz.ts';
import { runPlain, runWithRunner, type RunnerCase } from '../testUtils/pythonRunner.ts';

/** Programs that must behave exactly like in a normal Python console. */
const INTERACTIVE: Required<RunnerCase>[] = [
  { code: 'name = input("Name: ")\nprint("Hallo", name)', inputs: ['Ada'] },
  { code: 'a = int(input())\nb = int(input())\nprint(a + b, sep="")', inputs: ['2', '40'] },
  {
    code: 'def lies():\n    return int(input("Zahl: "))\n\ndef summe(n):\n    s = 0\n    for _ in range(n):\n        s += lies()\n    return s\n\nif __name__ == "__main__":\n    print(summe(lies()))',
    inputs: ['3', '1', '2', '3'],
  },
  {
    code: 'def frage(tiefe):\n    if tiefe == 0:\n        return 0\n    return int(input()) + frage(tiefe - 1)\n\nprint(frage(4))',
    inputs: ['1', '2', '3', '4'],
  },
  {
    code: 'def ping(n):\n    return pong(n - 1) if n > 0 else input("ende? ")\n\ndef pong(n):\n    return ping(n)\n\nprint(ping(3))',
    inputs: ['ja'],
  },
  { code: 'print(sum(int(input()) for _ in range(3)))', inputs: ['4', '5', '6'] },
  { code: 'werte = [input() for _ in range(2)]\nprint(werte)', inputs: ['x', 'ü 😀'] },
  {
    code: 'def doppelt(x):\n    return 2 * x\n\nprint(sorted([3, 1, 2], key=doppelt))\nx = doppelt(int(input()))\nprint(x)',
    inputs: ['21'],
  },
  // forms the coroutine rewrite cannot handle -> replayed
  {
    code: 'class K:\n    def __init__(self):\n        self.n = int(input("n? "))\n    def frage(self):\n        return input("w? ")\n\nk = K()\nprint(k.n * 2)\nprint(k.frage() + "!")',
    inputs: ['21', 'ja'],
  },
  { code: 'f = lambda: input("a ")\nprint(f(), f())', inputs: ['1', '2'] },
  { code: 'def ask(i):\n    return input(f"{i}: ")\n\nprint(list(map(ask, [1, 2, 3])))', inputs: ['x', 'y', 'z'] },
  { code: 'def gen():\n    while True:\n        yield input()\n\ng = gen()\nprint(next(g) + next(g))', inputs: ['a', 'b'] },
  {
    code: 'lies = input\nwhile True:\n    try:\n        z = int(lies("Zahl: "))\n        break\n    except:\n        print("nochmal")\n    finally:\n        print("-")\nprint(z)',
    inputs: ['abc', '7'],
  },
  {
    code: 'import random\nclass Spiel:\n    def los(self):\n        z = random.randint(1, 10**9)\n        print(z)\n        input()\n        print(z, end="")\n        input()\n        print(" ", z == random.randint(1, 10**9))\n\nSpiel().los()',
    inputs: ['', ''],
  },
  { code: 'print("a", end="")\nx = input("b")\nprint(x, "c", sep="-", end="!")', inputs: [''] },
];

describe.skipIf(!hasPython)('python runner', () => {
  it('behaves like a normal console, including input inside functions', () => {
    const results = runWithRunner(INTERACTIVE);
    INTERACTIVE.forEach((testCase, i) => {
      const plain = runPlain(testCase.code, testCase.inputs);
      expect(plain.status, testCase.code).toBe(0);
      expect(results[i].error, testCase.code).toBeNull();
      if (!testCase.code.includes('import random')) expect(results[i].stdout, testCase.code).toBe(plain.stdout);
      expect(results[i].leftover).toBe(0);
    });
  });

  it('shows replayed output exactly once, with stable random numbers', () => {
    const [result] = runWithRunner([INTERACTIVE.find((c) => c.code.includes('class Spiel'))!]);
    const [first, second] = result.stdout.split('\n');
    expect(result.error).toBeNull();
    expect(second.startsWith(first)).toBe(true);
    expect(result.stdout.split(first)).toHaveLength(3);
  });

  it('runs converted structograms with interactive input', () => {
    const summe = doc('summeBisNull()', [
      seq('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
      doWhile('solange zahl ungleich 0', [seq('Einlesen: zahl als Ganzzahl'), seq('Zuweisung: summe = summe + zahl')]),
      seq('Ausgabe: "Summe: " + summe'),
    ]);
    const ggt = doc('ggt(a als Ganzzahl, b als Ganzzahl)', [
      whileN('solange b ungleich 0', [
        seq('Deklaration und Initialisierung: r als Ganzzahl = a mod b'),
        seq('Zuweisung: a = b'),
        seq('Zuweisung: b = r'),
      ]),
      seq('Rückgabe: a'),
    ]);
    const main = doc('start', [
      seq('Einlesen: x als Ganzzahl'),
      seq('Einlesen: y als Ganzzahl'),
      seq('Ausgabe: "ggT: " + ggt(x, y)'),
      forN('für i von 1 bis 3', [iff('i == 2', [seq('Ausgabe: "zwei"')], [seq('Ausgabe: i')])]),
    ]);
    const cases = [
      { code: convertDiagramToPythonDetailed(summe, {}).code, inputs: ['5', '7', '0'] },
      { code: convertProjectToPythonDetailed(project([ggt, main]), main.id, { includeMainCall: true }).code, inputs: ['48', '18'] },
    ];
    const results = runWithRunner(cases);
    cases.forEach((testCase, i) => {
      expect(results[i].error, testCase.code).toBeNull();
      expect(results[i].stdout, testCase.code).toBe(runPlain(testCase.code, testCase.inputs).stdout);
    });
    expect(results[0].stdout).toContain('Summe: 12');
    expect(results[1].stdout).toContain('ggT: 6');
  });

  it('reports errors with the line of the program', () => {
    const [runtime, syntax, inFunction, eof, afterInput] = runWithRunner([
      { code: 'print("vorher")\nx = 1 / 0' },
      { code: 'x = 1\nif x\n    pass' },
      { code: 'def f(n):\n    return [1][n]\n\nf(5)' },
      { code: 'input()' },
      { code: 'def f():\n    x = int(input())\n    return x\n\nf()', inputs: ['abc'] },
    ]);
    expect(runtime.stdout).toBe('vorher\n');
    expect(runtime.error).toMatchObject({ type: 'ZeroDivisionError', line: 2 });
    expect(syntax.error).toMatchObject({ type: 'SyntaxError', line: 2 });
    expect(inFunction.error).toMatchObject({ type: 'IndexError', line: 2 });
    expect(inFunction.error?.text).toContain('in f');
    expect(inFunction.error?.text).not.toContain('runner.py');
    expect(eof.error?.type).toBe('EOFError');
    expect(afterInput.error).toMatchObject({ type: 'ValueError', line: 2 });
  });

  it('stops runaway output but not long interactive sessions', () => {
    const [flood, wide, recursion, exit, chatty] = runWithRunner([
      { code: 'i = 0\nwhile True:\n    print(i)\n    i += 1' },
      { code: 'print("x" * 10_000_000)' },
      { code: 'def f():\n    return f()\n\nf()' },
      { code: 'import sys\nprint(1)\nsys.exit(0)' },
      {
        code: 'for _ in range(4):\n    for i in range(2000):\n        print(i)\n    input()',
        inputs: ['', '', '', ''],
      },
    ]);
    expect(flood.error?.type).toBe('OutputLimit');
    expect(flood.stdout.split('\n').length).toBeLessThan(5100);
    expect(wide.error?.type).toBe('OutputLimit');
    expect(wide.stdout.length).toBeLessThanOrEqual(200_000);
    expect(recursion.error?.type).toBe('RecursionError');
    expect(recursion.error!.text.length).toBeLessThan(2000);
    expect(exit.error).toBeNull();
    expect(chatty.error).toBeNull();
  });

  it('keeps runs independent of each other', () => {
    const [, second] = runWithRunner([{ code: 'geheim = 1' }, { code: 'print(geheim)' }]);
    expect(second.error?.type).toBe('NameError');
  });
});
