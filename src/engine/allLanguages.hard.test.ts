// Hard cases for all four languages at once: complex programs written in every English operator list,
// and own operators with unusual shapes. Each program has a hand-worked expected output; Python, Java,
// JavaScript and C# must all print exactly that.
import { afterEach, describe, expect, it } from 'vitest';
import { OPERATOR_LISTS } from '../data/operatorLists.ts';
import type { CustomOperatorEntry, DiagramNode, OperatorRole, StruktogrammDocument } from '../model/types.ts';
import { setCustomOperators } from './customOperators.ts';
import { convertProjectToCSharpDetailed } from './csharpExport.ts';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { convertProjectToJavaScriptDetailed } from './javascriptExport.ts';
import { listEntries } from './operatorLists.ts';
import { convertProjectToPythonDetailed } from './pythonExport.ts';
import { hasDotnet, runCSharpBatch } from './testUtils/csharp.ts';
import { hasJava, runJava } from './testUtils/java.ts';
import { runJs } from './testUtils/jsRun.ts';
import { hasPython, runPython } from './testUtils/python.ts';
import { doWhile, doc, forN, iff, project, seq, whileN } from './testUtils/pythonFuzz.ts';

afterEach(() => setCustomOperators([]));

type Lang = 'de' | 'en';

interface Built {
  label: string;
  lang: Lang;
  docs: StruktogrammDocument[];
  inputs: string[];
  expect: string;
  /** texts the program prints to ask for input (Python, Java and C# write them to the output) */
  prompts?: string[];
}

const norm = (s: string) => s.replace(/\r/g, '').trimEnd();
const withoutPrompts = (s: string, prompts: string[] = []) => prompts.reduce((acc, p) => acc.split(p).join(''), s);

/** Runs one built program in all four languages and returns the differences from the expected output. */
async function runAll(items: Built[], setOps: (b: Built) => void): Promise<string[]> {
  const bad: string[] = [];
  const converted = items.map((b) => {
    setOps(b);
    const p = project(b.docs);
    return {
      b,
      py: convertProjectToPythonDetailed(p, null, { lang: b.lang }),
      java: hasJava ? convertProjectToJavaDetailed(p, null, { lang: b.lang }) : null,
      js: convertProjectToJavaScriptDetailed(p, null, { lang: b.lang }),
      cs: hasDotnet ? convertProjectToCSharpDetailed(p, null, { lang: b.lang }) : null,
    };
  });
  setCustomOperators([]);

  const csRes = hasDotnet ? runCSharpBatch(converted.map((c) => ({ code: c.cs!.code, input: c.b.inputs.map((i) => `${i}\n`).join('') }))) : [];

  for (let k = 0; k < converted.length; k++) {
    const c = converted[k];
    const stdin = c.b.inputs.map((i) => `${i}\n`).join('');
    const want = norm(c.b.expect);
    const check = (name: string, got: string, code: string, extra = '') => {
      if (norm(withoutPrompts(got, c.b.prompts)) !== want) bad.push(`${name} | ${c.b.label}\n  want: ${JSON.stringify(want)}\n  got:  ${JSON.stringify(norm(got))} ${extra}\n${code}`);
    };
    if (hasPython) {
      if (/# TODO/.test(c.py.code)) bad.push(`Python TODO | ${c.b.label}\n${c.py.code}`);
      else check('Python', runPython(c.py.code, stdin).stdout, c.py.code);
    }
    if (/\/\/ TODO/.test(c.js.code)) bad.push(`JS TODO | ${c.b.label}\n${c.js.code}`);
    else {
      const r = await runJs(c.js.code, c.b.inputs);
      check('JS', r.stdout, c.js.code, r.error ?? '');
    }
    if (c.java) {
      if (/\/\/ TODO/.test(c.java.code)) bad.push(`Java TODO | ${c.b.label}\n${c.java.code}`);
      else {
        const r = runJava(c.java.code, stdin);
        if (r.compileError) bad.push(`Java COMPILE | ${c.b.label}\n${r.compileError}\n${c.java.code}`);
        else check('Java', r.stdout, c.java.code, r.stderr);
      }
    }
    if (c.cs) {
      if (/\/\/ TODO/.test(c.cs.code)) bad.push(`C# TODO | ${c.b.label}\n${c.cs.code}`);
      else {
        const r = csRes[k];
        if (r.compileError) bad.push(`C# COMPILE | ${c.b.label}\n${r.compileError}\n${c.cs.code}`);
        else check('C#', r.stdout, c.cs.code, r.error ?? '');
      }
    }
  }
  return bad;
}

// ---------------------------------------------------------------------------------------------
// complex programs in every English operator list
// ---------------------------------------------------------------------------------------------

interface Dialect {
  id: string;
  /** declare a variable with a start value (may need several lines) */
  decl(name: string, type: string, value: string): string[];
  set(name: string, value: string): string;
  outln(value: string): string;
  readInt(name: string): string[];
  /** read into a variable that already exists */
  readInto(name: string): string;
  ret(value: string): string;
  call(fn: string, args: string): string;
  eq: string;
}

const typeCam: Record<string, string> = { Integer: 'INTEGER', Real: 'REAL', String: 'STRING', Boolean: 'BOOLEAN' };

const DIALECTS: Dialect[] = [
  {
    id: 'plain-en',
    decl: (n, t, v) => [`Declare ${n} as ${t} = ${v}`],
    set: (n, v) => `Set ${n} to ${v}`,
    outln: (v) => `Print line ${v}`,
    readInt: (n) => [`Read ${n} as Integer`],
    readInto: (n) => `Read ${n}`,
    ret: (v) => `Return ${v}`,
    call: (f, a) => `Call ${f}(${a})`,
    eq: '==',
  },
  {
    id: 'cambridge',
    decl: (n, t, v) => [`DECLARE ${n} : ${typeCam[t]}`, `${n} <- ${v}`],
    set: (n, v) => `${n} ← ${v}`,
    outln: (v) => `OUTPUT ${v}`,
    readInt: (n) => [`DECLARE ${n} : INTEGER`, `INPUT ${n}`],
    readInto: (n) => `INPUT ${n}`,
    ret: (v) => `RETURN ${v}`,
    call: (f, a) => `CALL ${f}(${a})`,
    eq: '=',
  },
  {
    id: 'aqa',
    decl: (n, _t, v) => [`${n} ← ${v}`],
    set: (n, v) => `${n} <- ${v}`,
    outln: (v) => `OUTPUT ${v}`,
    readInt: (n) => [`${n} ← USERINPUT`],
    readInto: (n) => `${n} ← USERINPUT`,
    ret: (v) => `RETURN ${v}`,
    call: (f, a) => `${f}(${a})`,
    eq: '=',
  },
  {
    id: 'python-style',
    decl: (n, _t, v) => [`${n} = ${v}`],
    set: (n, v) => `${n} = ${v}`,
    outln: (v) => `print(${v})`,
    readInt: (n) => [`${n} = input()`],
    readInto: (n) => `${n} = input()`,
    ret: (v) => `return ${v}`,
    call: (f, a) => `${f}(${a})`,
    eq: '==',
  },
  {
    id: 'ap-csp',
    decl: (n, _t, v) => [`${n} ← ${v}`],
    set: (n, v) => `${n} ← ${v}`,
    outln: (v) => `DISPLAYNL(${v})`,
    readInt: (n) => [`${n} ← INPUT()`],
    readInto: (n) => `${n} ← INPUT()`,
    ret: (v) => `RETURN(${v})`,
    call: (f, a) => `${f}(${a})`,
    eq: '=',
  },
  {
    id: 'ib',
    decl: (n, _t, v) => [`${n} = ${v}`],
    set: (n, v) => `${n} = ${v}`,
    outln: (v) => `output ${v}`,
    readInt: (n) => [`input ${n}`],
    readInto: (n) => `input ${n}`,
    ret: (v) => `return ${v}`,
    call: (f, a) => `${f}(${a})`,
    eq: '==',
  },
];

interface Prog {
  name: string;
  prompts?: string[];
  inputs?: string[];
  expect: string;
  build(d: Dialect): StruktogrammDocument[];
}

const lines = (...ls: (string | string[])[]): DiagramNode[] => ls.flat().map((l) => seq(l));

const PROGRAMS: Prog[] = [
  {
    name: 'gcd (read two numbers, while with mod)',
    prompts: ['a: ', 'b: '],
    inputs: ['48', '18'],
    expect: '6',
    build: (d) => [
      doc('start', [
        ...lines(d.readInt('a'), d.readInt('b')),
        whileN('while b != 0', lines(d.decl('r', 'Integer', 'a mod b'), d.set('a', 'b'), d.set('b', 'r'))),
        ...lines(d.outln('a')),
      ]),
    ],
  },
  {
    name: 'digit sum with div and mod',
    expect: '35',
    build: (d) => [
      doc('start', [
        ...lines(d.decl('n', 'Integer', '98765'), d.decl('total', 'Integer', '0')),
        whileN('while n > 0', lines(d.set('total', 'total + n mod 10'), d.set('n', 'n div 10'))),
        ...lines(d.outln('total')),
      ]),
    ],
  },
  {
    name: 'recursive factorial and power in own structograms',
    expect: '3628800\n1024',
    build: (d) => [
      doc('fact(n as Integer)', [iff('n <= 1', lines(d.ret('1')), lines(d.ret('n * fact(n - 1)')))]),
      doc('power(b as Integer, e as Integer)', [iff(`e ${d.eq} 0`, lines(d.ret('1')), lines(d.ret('b * power(b, e - 1)')))]),
      doc('start', lines(d.outln('fact(10)'), d.outln('power(2, 10)'))),
    ],
  },
  {
    name: 'fibonacci with for loop',
    expect: '832040',
    build: (d) => [
      doc('start', [
        ...lines(d.decl('a', 'Integer', '0'), d.decl('b', 'Integer', '1')),
        forN('for i from 1 to 30', lines(d.decl('t', 'Integer', 'a + b'), d.set('a', 'b'), d.set('b', 't'))),
        ...lines(d.outln('a')),
      ]),
    ],
  },
  {
    name: 'collatz steps for 27',
    expect: '111',
    build: (d) => [
      doc('start', [
        ...lines(d.decl('n', 'Integer', '27'), d.decl('steps', 'Integer', '0')),
        whileN(
          'while n != 1',
          [
            iff(`n mod 2 ${d.eq} 0`, lines(d.set('n', 'n div 2')), lines(d.set('n', '3 * n + 1'))),
            ...lines(d.set('steps', 'steps + 1')),
          ],
        ),
        ...lines(d.outln('steps')),
      ]),
    ],
  },
  {
    name: 'primes below 50 with nested loops and a flag',
    expect: '15',
    build: (d) => [
      doc('start', [
        ...lines(d.decl('count', 'Integer', '0')),
        forN('for n from 2 to 49', [
          ...lines(d.decl('isPrime', 'Boolean', 'true')),
          forN('for d from 2 to n - 1', [iff(`n mod d ${d.eq} 0`, lines(d.set('isPrime', 'false')))]),
          iff('isPrime', lines(d.set('count', 'count + 1'))),
        ]),
        ...lines(d.outln('count')),
      ]),
    ],
  },
  {
    name: 'multiplication table sum 1..10',
    expect: '3025',
    build: (d) => [
      doc('start', [
        ...lines(d.decl('s', 'Integer', '0')),
        forN('for i from 1 to 10', [forN('for j from 1 to 10', lines(d.set('s', 's + i * j')))]),
        ...lines(d.outln('s')),
      ]),
    ],
  },
  {
    name: 'bubble sort of an array with a swap flag',
    expect: '1\n2\n4\n5\n8',
    build: (d) => [
      doc('start', [
        ...lines(d.decl('a', 'Array of Integers', '[5, 1, 4, 2, 8]')),
        forN('for i from 0 to 3', [
          forN('for j from 0 to 3 - i', [
            iff('a[j] > a[j + 1]', lines(d.decl('t', 'Integer', 'a[j]'), d.set('a[j]', 'a[j + 1]'), d.set('a[j + 1]', 't'))),
          ]),
        ]),
        forN('for k from 0 to 4', lines(d.outln('a[k]'))),
      ]),
    ],
  },
  {
    name: 'maximum of an array with a function',
    expect: '17',
    build: (d) => [
      doc('largest(values as Array of Integers)', [
        ...lines(d.decl('best', 'Integer', 'values[0]')),
        forN('for i from 1 to length of values - 1', [iff('values[i] > best', lines(d.set('best', 'values[i]')))]),
        ...lines(d.ret('best')),
      ]),
      doc('start', lines(d.decl('data', 'Array of Integers', '[3, 17, 9, 12, 4]'), d.outln('largest(data)'))),
    ],
  },
  {
    name: 'binary search with while and integer division',
    expect: '5',
    build: (d) => [
      doc('start', [
        ...lines(
          d.decl('a', 'Array of Integers', '[1, 3, 5, 7, 11, 13, 17, 19, 23, 29]'),
          d.decl('lo', 'Integer', '0'),
          d.decl('hi', 'Integer', '9'),
          d.decl('pos', 'Integer', '-1'),
        ),
        whileN('while lo <= hi AND pos < 0', [
          ...lines(d.decl('mid', 'Integer', '(lo + hi) div 2')),
          iff(`a[mid] ${d.eq} 13`, lines(d.set('pos', 'mid')), [iff('a[mid] < 13', lines(d.set('lo', 'mid + 1')), lines(d.set('hi', 'mid - 1')))]),
        ]),
        ...lines(d.outln('pos')),
      ]),
    ],
  },
  {
    name: 'text: count vowels and build a string',
    expect: '4\nmatik',
    build: (d) => [
      doc('start', [
        ...lines(d.decl('w', 'String', '"informatik"'), d.decl('v', 'Integer', '0'), d.decl('tail', 'String', '""')),
        forN('for i from 0 to length of w - 1', [
          iff(`w[i] ${d.eq} "a" OR w[i] ${d.eq} "e" OR w[i] ${d.eq} "i" OR w[i] ${d.eq} "o" OR w[i] ${d.eq} "u"`, lines(d.set('v', 'v + 1'))),
          iff('i >= 5', lines(d.set('tail', 'tail + w[i]'))),
        ]),
        ...lines(d.outln('v'), d.outln('tail')),
      ]),
    ],
  },
  {
    name: 'do-until loop with input check and a procedure call',
    prompts: ['n: '],
    inputs: ['0', '9', '4'],
    expect: 'ok 4\ndone',
    build: (d) => [
      doc('report(x as Integer)', lines(d.outln('"ok " + x'))),
      doc('start', [
        ...lines(d.decl('n', 'Integer', '0')),
        doWhile('until n >= 1 AND n <= 6', lines(d.readInto('n'))),
        ...lines(d.call('report', 'n'), d.outln('"done"')),
      ]),
    ],
  },
  {
    name: 'integer division, rounding and mixed text output',
    expect: 'q=3 r=2\n3.5\nx=7',
    build: (d) => [
      doc('start', lines(
        d.decl('a', 'Integer', '17'),
        d.decl('b', 'Integer', '5'),
        d.outln('"q=" + (a div b) + " r=" + (a mod b)'),
        d.decl('avg', 'Real', '7 / 2.0'),
        d.outln('avg'),
        d.outln('"x=" + 7'),
      )),
    ],
  },
  {
    name: 'selection sort in a procedure that changes the array, then output',
    expect: '2\n5\n7\n9\n11',
    build: (d) => [
      doc('sortieren(a as Array of Integers)', [
        forN('for i from 0 to length of a - 2', [
          ...lines(d.decl('m', 'Integer', 'i')),
          forN('for j from i + 1 to length of a - 1', [iff('a[j] < a[m]', lines(d.set('m', 'j')))]),
          ...lines(d.decl('t', 'Integer', 'a[i]'), d.set('a[i]', 'a[m]'), d.set('a[m]', 't')),
        ]),
      ]),
      doc('start', [
        ...lines(d.decl('x', 'Array of Integers', '[9, 5, 11, 2, 7]'), d.call('sortieren', 'x')),
        forN('for k from 0 to 4', lines(d.outln('x[k]'))),
      ]),
    ],
  },
  {
    name: 'palindrome check with two indices and string compare',
    expect: 'yes\nno',
    build: (d) => [
      doc('isPalindrome(w as String)', [
        ...lines(d.decl('lo', 'Integer', '0'), d.decl('hi', 'Integer', 'length of w - 1')),
        whileN('while lo < hi', [
          iff(`w[lo] != w[hi]`, lines(d.ret('false'))),
          ...lines(d.set('lo', 'lo + 1'), d.set('hi', 'hi - 1')),
        ]),
        ...lines(d.ret('true')),
      ]),
      doc('start', [
        iff('isPalindrome("racecar")', lines(d.outln('"yes"')), lines(d.outln('"no"'))),
        iff('isPalindrome("struktogramm")', lines(d.outln('"yes"')), lines(d.outln('"no"'))),
      ]),
    ],
  },
  {
    name: 'matrix: diagonal sum and transpose element',
    expect: '15\n8',
    build: (d) => [
      doc('start', [
        ...lines(...(d.id === 'plain-en' ? ['Set m to [[1, 2, 3], [4, 5, 6], [7, 8, 9]]'] : d.decl('m', 'Array of Array of Integers', '[[1, 2, 3], [4, 5, 6], [7, 8, 9]]')), d.decl('diag', 'Integer', '0')),
        forN('for i from 0 to 2', lines(d.set('diag', 'diag + m[i][i]'))),
        ...lines(d.outln('diag'), d.outln('m[2][1]')),
      ]),
    ],
  },
  {
    name: 'nested conditions with AND, OR, NOT and a counter',
    expect: '4',
    build: (d) => [
      doc('start', [
        ...lines(d.decl('c', 'Integer', '0')),
        forN('for i from 1 to 20', [
          iff('(i mod 3 = 0 OR i mod 5 = 0) AND NOT (i mod 2 = 0)', lines(d.set('c', 'c + 1'))),
        ]),
        ...lines(d.outln('c')),
      ]),
    ],
  },
];

const hasAll = hasPython && hasJava && hasDotnet;

describe.skipIf(!hasAll)('hard English programs run the same in Python, Java, JavaScript and C#', () => {
  const items: Built[] = [];
  for (const d of DIALECTS) {
    for (const p of PROGRAMS) {
      items.push({ label: `${d.id}: ${p.name}`, lang: 'en', docs: p.build(d), inputs: p.inputs ?? [], expect: p.expect, prompts: p.prompts });
    }
  }

  it(
    'every list, every program',
    async () => {
      const bad = await runAll(items, (b) => {
        const id = b.label.split(':')[0];
        setCustomOperators(listEntries(OPERATOR_LISTS.find((l) => l.id === id)!));
      });
      expect(bad.length, `${bad.map((b) => b.split('\n')[0]).join('\n')}\n\n${bad.slice(0, 4).join('\n=====\n')}`).toBe(0);
    },
    1_800_000,
  );
});

// ---------------------------------------------------------------------------------------------
// own operators with unusual shapes
// ---------------------------------------------------------------------------------------------

const op = (syntax: string, role: OperatorRole, id = syntax): CustomOperatorEntry => ({ id, title: id, syntax, role });

const OWN_SETS: { name: string; ops: CustomOperatorEntry[]; lines: string[]; inputs: string[]; expect: string; prompts?: string[] }[] = [
  {
    name: 'sentence-like German operators',
    ops: [
      op('Lege {name} als {type} mit {value} an', 'declinit'),
      op('Setze {name} auf {value}', 'assignment'),
      op('Zeige {value} an', 'outputln'),
      op('Lies {name} als {type} ein', 'input'),
    ],
    lines: ['Lies n als Ganzzahl ein', 'Lege summe als Ganzzahl mit 0 an', 'Lege i als Ganzzahl mit 1 an', '@while i <= n', 'Setze summe auf summe + i * i', 'Setze i auf i + 1', '@end', 'Zeige "Quadratsumme: " + summe an'],
    inputs: ['4'],
    prompts: ['n: '],
    expect: 'Quadratsumme: 30',
  },
  {
    name: 'suffix and bracket shapes',
    ops: [
      op('{value} ausgeben', 'outputln'),
      op('[{name}] wird {value}', 'assignment'),
      op('Neu: {name} = ({value}) als {type}', 'declinit'),
    ],
    lines: ['Neu: größe = ((3 + 4) * 2) als Ganzzahl', '[größe] wird größe + (1 + (2 * 3))', '"Größe " + größe ausgeben', 'Neu: text = ("Zoë") als Zeichenkette', 'text ausgeben'],
    inputs: [],
    expect: 'Größe 21\nZoë',
  },
  {
    name: 'function-style call, return and operator words inside strings',
    ops: [
      op('Ergebnis ist {value}', 'return'),
      op('Starte {function} mit ({arguments})', 'call'),
      op('Schreibe: {value}', 'outputln'),
      op('Merke {name} gleich {value}', 'declinit'),
    ],
    lines: ['Merke k gleich 6', 'Schreibe: "Setze x auf 5 und Schreibe: nichts"', 'Starte zeigeDoppelt mit (k)', 'Schreibe: verdoppeln(k) + 1'],
    inputs: [],
    expect: 'Setze x auf 5 und Schreibe: nichts\nDoppelt: 12\n13',
  },
];

describe.skipIf(!hasAll)('own operators run the same in all four languages', () => {
  it(
    'unusual shapes, umlauts, nesting, operator words inside strings',
    async () => {
      const items: Built[] = OWN_SETS.map((s) => {
        const body: DiagramNode[] = [];
        const stack: DiagramNode[][] = [body];
        for (const l of s.lines) {
          if (l.startsWith('@while ')) {
            const w = whileN(l.slice(7), []);
            stack[stack.length - 1].push(w);
            stack.push((w as { body: DiagramNode[] }).body);
          } else if (l === '@end') stack.pop();
          else stack[stack.length - 1].push(seq(l));
        }
        const helpers =
          s.name.startsWith('function-style')
            ? [doc('verdoppeln(x als Ganzzahl)', [seq('Ergebnis ist x * 2')]), doc('zeigeDoppelt(x als Ganzzahl)', [seq('Schreibe: "Doppelt: " + verdoppeln(x)')])]
            : [];
        return { label: s.name, lang: 'de' as Lang, docs: [...helpers, doc('start', body)], inputs: s.inputs, expect: s.expect, prompts: s.prompts };
      });
      const bad = await runAll(items, (b) => setCustomOperators(OWN_SETS.find((s) => s.name === b.label)!.ops));
      expect(bad.length, `${bad.map((b) => b.split('\n')[0]).join('\n')}\n\n${bad.slice(0, 4).join('\n=====\n')}`).toBe(0);
    },
    600_000,
  );
});
