// The Java export must understand every operator the Python export understands: the German ones,
// the six English lists and own operators. Each of them goes through the same resolution step
// (applyCustomOperators / translateExpression), so Java only differs in the target language.
import { afterEach, describe, expect, it } from 'vitest';
import { OPERATOR_LISTS } from '../data/operatorLists.ts';
import { OPERATORS_LIST } from '../data/operators.ts';
import type { CustomOperatorEntry, DiagramNode, OperatorRole } from '../model/types.ts';
import { sampleLine, setCustomOperators } from './customOperators.ts';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { listEntries } from './operatorLists.ts';
import { convertProjectToPythonDetailed } from './pythonExport.ts';
import { compileBatch, hasJava, runJava } from './testUtils/java.ts';
import { hasPython, runPython } from './testUtils/python.ts';
import { doc, project, seq } from './testUtils/pythonFuzz.ts';

afterEach(() => setCustomOperators([]));

const code = (nodes: DiagramNode[], lang: 'de' | 'en' = 'de', helpers = true) => {
  const greet = doc('greet(name)', [seq('Ausgabe: "x"')]);
  const diagrams = helpers ? [greet, doc('start', nodes)] : [doc('start', nodes)];
  return convertProjectToJavaDetailed(project(diagrams), null, { lang });
};

/** What is left of the program when strings and comments are removed: raw operator words must not be in it. */
function bareCode(java: string): string {
  return java
    .split('\n')
    .map((l) => l.replace(/\/\/.*$/, ''))
    .join('\n')
    .replace(/"(?:[^"\\]|\\.)*"/g, '""');
}

describe('java export – German operators', () => {
  it('translates every operator of the operator table like the Python export does', () => {
    for (const o of OPERATORS_LIST) {
      const d = doc('t', [seq(o.example)]);
      const py = convertProjectToPythonDetailed(project([d]), null);
      const java = convertProjectToJavaDetailed(project([d]), null);
      const pyTodo = /# TODO/.test(py.code);
      const javaTodo = /\/\/ TODO/.test(java.code);
      // a call of a structogram that does not exist (Aufruf: einzahlen(betrag)) cannot compile in Java
      if (!pyTodo && o.id !== 'call') expect(javaTodo, `${o.example}\n${java.code}`).toBe(false);
      expect(bareCode(java.code), o.example).not.toMatch(/Deklaration|Initialisierung|Zuweisung|Einlesen|Ausgabe|Rückgabe|Aufruf/);
    }
  });

  it('stays quiet about the same lines as Python (no warning where Python has none)', () => {
    for (const o of OPERATORS_LIST) {
      const d = doc('t', [seq(o.example)]);
      const py = convertProjectToPythonDetailed(project([d]), null);
      const java = convertProjectToJavaDetailed(project([d]), null);
      if (py.warnings.length === 0 && o.id !== 'call') expect(java.warnings.filter((w) => w.kind !== 'type'), o.example).toEqual([]);
    }
  });
});

describe('java export – English operator lists', () => {
  it('every operator of every list becomes Java (no raw operator text, no TODO)', () => {
    for (const list of OPERATOR_LISTS) {
      setCustomOperators(listEntries(list));
      for (const o of list.operators) {
        const line = sampleLine(o.syntax, 'en');
        const java = code([seq(line)], 'en');
        const callRole = o.role === 'call';
        if (!callRole) {
          expect(java.code, `${list.id}: ${line}`).not.toMatch(/TODO/);
        }
        // the raw keyword of the operator must not survive in the code (outside strings and comments)
        const keyword = o.syntax.match(/^[A-Za-z]+/)?.[0];
        if (keyword && keyword.length > 2 && /^[A-Z]+$/.test(keyword)) {
          expect(bareCode(java.code), `${list.id}: ${line}`).not.toContain(keyword);
        }
      }
    }
  });

  it.skipIf(!hasJava)('and the code of all of them compiles', () => {
    const codes: string[] = [];
    const labels: string[] = [];
    for (const list of OPERATOR_LISTS) {
      setCustomOperators(listEntries(list));
      for (const o of list.operators) {
        const line = sampleLine(o.syntax, 'en');
        codes.push(code([seq(line)], 'en').code);
        labels.push(`${list.id}: ${line}`);
      }
    }
    const errors = compileBatch(codes);
    const bad = errors.map((e, i) => (e ? `${labels[i]} -> ${e}\n${codes[i]}` : null)).filter(Boolean);
    expect(bad).toEqual([]);
  });
});

// A small program per dialect: it computes and prints; Python and Java must print the same.
const greetBody: Record<string, string> = {
  'plain-en': 'Print "Hi " + name',
  cambridge: 'OUTPUT "Hi " + name',
  aqa: 'OUTPUT "Hi " + name',
  'python-style': 'print("Hi " + name)',
  'ap-csp': 'DISPLAY("Hi " + name)',
  ib: 'output "Hi " + name',
};
const dialectPrograms: Record<string, { lines: string[]; inputs: string[]; expect: string }> = {
  'plain-en': {
    lines: ['Declare total as Integer = 0', 'Read n as Integer', 'Set total to total + n * 2', 'Print total', 'Print line total + 1', 'Call greet("Bo")'],
    inputs: ['5'],
    expect: '10\n11\nHi Bo',
  },
  cambridge: {
    lines: ['DECLARE total : Integer', 'DECLARE n : Integer', 'INPUT n', 'total ← n * 2', 'total <- total + 1', 'OUTPUT total', 'CALL greet("Bo")'],
    inputs: ['5'],
    expect: '11\nHi Bo',
  },
  aqa: { lines: ['total ← 5', 'total <- total * 2', 'OUTPUT total', 'greet("Bo")'], inputs: [], expect: '10\nHi Bo' },
  'python-style': { lines: ['total = 5', 'total = total * 2', 'print(total)', 'name = input("Name? ")', 'print("Hallo " + name)', 'greet("Bo")'], inputs: ['Ida'], expect: '10\nHallo Ida\nHi Bo' },
  'ap-csp': { lines: ['total ← 5', 'total ← total * 2', 'DISPLAY(total)', 'DISPLAYNL(total + 1)', 'greet("Bo")'], inputs: [], expect: '10\n11\nHi Bo' },
  ib: { lines: ['total = 5', 'total = total * 2', 'output total', 'greet("Bo")'], inputs: [], expect: '10\nHi Bo' },
};

describe.skipIf(!hasJava || !hasPython)('java and python print the same for every dialect', () => {
  it.each(OPERATOR_LISTS.map((l) => [l.id] as const))('%s', (id) => {
    const list = OPERATOR_LISTS.find((l) => l.id === id)!;
    setCustomOperators(listEntries(list));
    const prog = dialectPrograms[id];
    const diagrams = [doc('greet(name)', [seq(greetBody[id])]), doc('start', prog.lines.map((l) => seq(l)))];
    const p = project(diagrams);
    const java = convertProjectToJavaDetailed(p, null, { lang: 'en' });
    const py = convertProjectToPythonDetailed(p, null, { lang: 'en' });
    expect(java.code).not.toMatch(/TODO/);
    const stdin = prog.inputs.map((i) => `${i}\n`).join('');
    const jr = runJava(java.code, stdin);
    expect(jr.compileError, java.code).toBeNull();
    const pr = runPython(py.code, stdin);
    // Java prints the prompt of an input line ("n: "), the Python run in the test does not: known difference
    const javaOut = jr.stdout.replace(/^[a-z]+: /gm, '').trimEnd();
    expect(javaOut).toBe(prog.expect);
    expect(pr.stdout.trimEnd()).toBe(prog.expect);
  });
});

// Own operators with several placeholders, brackets, umlauts and spaces.
const op = (syntax: string, role: OperatorRole, id = syntax): CustomOperatorEntry => ({ id, title: id, syntax, role });

describe('java export – own operators', () => {
  const own: CustomOperatorEntry[] = [
    op('Lege {name} als {type} mit {value} an', 'declinit'),
    op('Setze {name} auf {value}', 'assignment'),
    op('Zeige {value} an', 'outputln'),
    op('Lies {name} als {type} ein', 'input'),
    op('Gib {value} zurück', 'return'),
    op('Rufe {function}({arguments}) auf', 'call'),
  ];

  it('are resolved before the translation (several placeholders, nesting, umlauts)', () => {
    setCustomOperators(own);
    const nodes = [
      seq('Lege größe als Ganzzahl mit (3 + 4) * 2 an'),
      seq('Setze größe auf größe + (1 + (2 * 3))'),
      seq('Zeige "Größe: " + größe an'),
      seq('Lege name als Text mit "Zoë" an'),
      seq('Zeige name an'),
    ];
    const java = code(nodes);
    expect(java.code).not.toMatch(/TODO/);
    expect(java.code).toContain('int größe = (3 + 4) * 2;');
    expect(java.code).toContain('größe = größe + (1 + 2 * 3);');
    expect(java.code).toContain('String name = "Zoë";');
    expect(bareCode(java.code)).not.toMatch(/Lege|Setze|Zeige/);
  });

  it('call and return operators work, own and built-in operators mix', () => {
    setCustomOperators(own);
    const quad = doc('quad(x als Ganzzahl)', [seq('Gib x * x zurück')]);
    const main = doc('start', [seq('Lege q als Ganzzahl mit 7 an'), seq('Zeige quad(q) an'), seq('Ausgabe: "ok"'), seq('Rufe greet("Bo") auf')]);
    const java = convertProjectToJavaDetailed(project([quad, doc('greet(name)', [seq('Ausgabe: name')]), main]), null);
    expect(java.code).not.toMatch(/TODO/);
    expect(java.code).toContain('static int quad(int x)');
    expect(java.code).toContain('return x * x;');
    expect(java.code).toContain('greet("Bo");');
  });

  it.skipIf(!hasJava)('and the program runs', () => {
    setCustomOperators(own);
    const nodes = [
      seq('Lies n als Ganzzahl ein'),
      seq('Lege größe als Ganzzahl mit n * 2 an'),
      seq('Setze größe auf größe + 1'),
      seq('Zeige "Größe: " + größe an'),
    ];
    const java = code(nodes);
    const run = runJava(java.code, '5\n');
    expect(run.compileError, java.code).toBeNull();
    expect(run.stdout).toContain('Größe: 11');
  });

  it('an own operator without a meaning stays text and is reported, never raw in the code', () => {
    setCustomOperators([op('Mach {name} bunt', 'assignment')]);
    const java = code([seq('Mach x bunt')]);
    expect(java.warnings.length + (java.code.match(/TODO/g)?.length ?? 0)).toBeGreaterThan(0);
  });
});
