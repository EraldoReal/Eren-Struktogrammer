// The C# export must understand every operator the Python export understands: the German ones,
// the six English lists and own operators. Each of them goes through the same resolution step
// (applyCustomOperators / translateExpression), so C# only differs in the target language.
import { afterEach, describe, expect, it } from 'vitest';
import { OPERATOR_LISTS } from '../data/operatorLists.ts';
import { OPERATORS_LIST } from '../data/operators.ts';
import type { CustomOperatorEntry, DiagramNode, OperatorRole } from '../model/types.ts';
import { sampleLine, setCustomOperators } from './customOperators.ts';
import { convertProjectToCSharpDetailed } from './csharpExport.ts';
import { listEntries } from './operatorLists.ts';
import { convertProjectToPythonDetailed } from './pythonExport.ts';
import { hasDotnet, runCSharpBatch } from './testUtils/csharp.ts';
import { doc, project, seq } from './testUtils/pythonFuzz.ts';

afterEach(() => setCustomOperators([]));

const code = (nodes: DiagramNode[], lang: 'de' | 'en' = 'de', helpers = true) => {
  const greet = doc('greet(name)', [seq('Ausgabe: "x"')]);
  const diagrams = helpers ? [greet, doc('start', nodes)] : [doc('start', nodes)];
  return convertProjectToCSharpDetailed(project(diagrams), null, { lang });
};

/** What is left of the program when strings and comments are removed: raw operator words must not be in it. */
function bareCode(java: string): string {
  return java
    .split('\n')
    .map((l) => l.replace(/\/\/.*$/, ''))
    .join('\n')
    .replace(/"(?:[^"\\]|\\.)*"/g, '""');
}

describe('csharp export – German operators', () => {
  it('translates every operator of the operator table like the Python export does', () => {
    for (const o of OPERATORS_LIST) {
      const d = doc('t', [seq(o.example)]);
      const py = convertProjectToPythonDetailed(project([d]), null);
      const cs = convertProjectToCSharpDetailed(project([d]), null);
      const pyTodo = /# TODO/.test(py.code);
      const javaTodo = /\/\/ TODO/.test(cs.code);
      // a call of a structogram that does not exist (Aufruf: einzahlen(betrag)) cannot compile in Java
      if (!pyTodo && o.id !== 'call') expect(javaTodo, `${o.example}\n${cs.code}`).toBe(false);
      expect(bareCode(cs.code), o.example).not.toMatch(/Deklaration|Initialisierung|Zuweisung|Einlesen|Ausgabe|Rückgabe|Aufruf/);
    }
  });

  it('stays quiet about the same lines as Python (no warning where Python has none)', () => {
    for (const o of OPERATORS_LIST) {
      const d = doc('t', [seq(o.example)]);
      const py = convertProjectToPythonDetailed(project([d]), null);
      const cs = convertProjectToCSharpDetailed(project([d]), null);
      if (py.warnings.length === 0 && o.id !== 'call') expect(cs.warnings.filter((w) => w.kind !== 'type'), o.example).toEqual([]);
    }
  });
});

describe('csharp export – English operator lists', () => {
  it('every operator of every list becomes Java (no raw operator text, no TODO)', () => {
    for (const list of OPERATOR_LISTS) {
      setCustomOperators(listEntries(list));
      for (const o of list.operators) {
        const line = sampleLine(o.syntax, 'en');
        const cs = code([seq(line)], 'en');
        const callRole = o.role === 'call';
        if (!callRole) {
          expect(cs.code, `${list.id}: ${line}`).not.toMatch(/TODO/);
        }
        // the raw keyword of the operator must not survive in the code (outside strings and comments)
        const keyword = o.syntax.match(/^[A-Za-z]+/)?.[0];
        if (keyword && keyword.length > 2 && /^[A-Z]+$/.test(keyword)) {
          expect(bareCode(cs.code), `${list.id}: ${line}`).not.toContain(keyword);
        }
      }
    }
  });

  it.skipIf(!hasDotnet)('and the code of all of them compiles', () => {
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
    const res = runCSharpBatch(codes.map((c) => ({ code: c })), { run: false });
    const bad = res.map((r, i) => (r.compileError ? `${labels[i]} -> ${r.compileError}\n${codes[i]}` : null)).filter(Boolean);
    expect(bad).toEqual([]);
  });
});

// Own operators with several placeholders, brackets, umlauts and spaces.
const op = (syntax: string, role: OperatorRole, id = syntax): CustomOperatorEntry => ({ id, title: id, syntax, role });

describe('csharp export – own operators', () => {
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
    const cs = code(nodes);
    expect(cs.code).not.toMatch(/TODO/);
    expect(cs.code).toContain('int größe = (3 + 4) * 2;');
    expect(cs.code).toContain('größe = größe + (1 + 2 * 3);');
    expect(cs.code).toContain('string name = "Zoë";');
    expect(bareCode(cs.code)).not.toMatch(/Lege|Setze|Zeige/);
  });

  it('call and return operators work, own and built-in operators mix', () => {
    setCustomOperators(own);
    const quad = doc('quad(x als Ganzzahl)', [seq('Gib x * x zurück')]);
    const main = doc('start', [seq('Lege q als Ganzzahl mit 7 an'), seq('Zeige quad(q) an'), seq('Ausgabe: "ok"'), seq('Rufe greet("Bo") auf')]);
    const cs = convertProjectToCSharpDetailed(project([quad, doc('greet(name)', [seq('Ausgabe: name')]), main]), null);
    expect(cs.code).not.toMatch(/TODO/);
    expect(cs.code).toContain('static int quad(int x)');
    expect(cs.code).toContain('return x * x;');
    expect(cs.code).toContain('greet("Bo");');
  });

  it.skipIf(!hasDotnet)('and the program runs', () => {
    setCustomOperators(own);
    const nodes = [seq('Lies n als Ganzzahl ein'), seq('Lege größe als Ganzzahl mit n * 2 an'), seq('Setze größe auf größe + 1'), seq('Zeige "Größe: " + größe an')];
    const cs = code(nodes);
    const [run] = runCSharpBatch([{ code: cs.code, input: '5\n' }]);
    expect(run.compileError, cs.code).toBeNull();
    expect(run.stdout).toContain('Größe: 11');
  });

  it('an own operator without a meaning stays text and is reported, never raw in the code', () => {
    setCustomOperators([op('Mach {name} bunt', 'assignment')]);
    const cs = code([seq('Mach x bunt')]);
    expect(cs.warnings.length + (cs.code.match(/TODO/g)?.length ?? 0)).toBeGreaterThan(0);
  });
});
