import { describe, expect, it } from 'vitest';
import type { DiagramNode, StruktogrammDocument } from '../model/types';
import { convertDiagramToPythonDetailed, convertProjectToPythonDetailed } from './pythonExport';
import { checkNodeHints, collectDiagramHints, collectProjectHints } from './structogramCheck';
import { mulberry32, randomDoc } from './testUtils/pythonFuzz';
import { explainTodo } from './todoHelp';

let next = 0;
const seq = (text: string): DiagramNode => ({ id: `n${++next}`, type: 'sequence', text });
const ifNode = (text: string, thenBranch: DiagramNode[] = [], elseBranch: DiagramNode[] = []): DiagramNode =>
  ({ id: `n${++next}`, type: 'if', text, thenBranch, elseBranch }) as DiagramNode;
const loop = (type: 'while' | 'doWhile' | 'for', text: string, body: DiagramNode[] = []): DiagramNode =>
  ({ id: `n${++next}`, type, text, body }) as DiagramNode;
const doc = (nodes: DiagramNode[], extra: Partial<StruktogrammDocument> = {}): StruktogrammDocument => ({
  id: 'd1', name: 'Hauptprogramm', nodes, x: 0, y: 0, zIndex: 1, ...extra,
});

/** Messages of the last element after the given statements. */
function check(...texts: string[]): string[] {
  const nodes = texts.map(seq);
  const d = doc(nodes);
  return (collectDiagramHints(d, [d]).get(nodes[nodes.length - 1].id) ?? []).map((h) => h.message);
}

describe('invalid numbers', () => {
  it('reports letters glued to a number', () => {
    expect(check('Deklaration und Initialisierung: test als Dezimalzahl = 12f')).toEqual(['„12f“ ist keine gültige Zahl.']);
    expect(check('Deklaration: x als Ganzzahl = 12s')).toEqual(['„12s“ ist keine gültige Zahl.']);
    expect(check('Deklaration: x = 1', 'x = x + 3abc')).toEqual(['„3abc“ ist keine gültige Zahl.']);
    expect(check('Deklaration: x = 1.2.3')).toHaveLength(1);
  });

  it('suggests a multiplication sign', () => {
    expect(check('Deklaration: x = 2', 'Zuweisung: x = 3x')).toEqual(['„3x“ ist keine gültige Zahl. Zum Malnehmen schreibe 3 * x.']);
  });

  it.each([
    'a = 12', 'a = 12.5', 'a = 12,5', 'a = -0,5', 'a = 1e5', 'a = 1e-3', 'a = 0xFF', 'a = 1_000',
    'a = max(1,2,3)', 'a = round(2.5)', 'a = "12f"', 'a = 5 Euro', 'Ausgabe: 3x so groß', 'Ausgabe: "Raum 12b"',
    'Einlesen: x2', 'x2 = 4', 'a = 2²', 'a = 5 // 10er Gruppe',
  ])('accepts %s', (text) => {
    expect(check(text).filter((m) => m.includes('gültige Zahl'))).toEqual([]);
  });

  it('checks conditions and loop headers, but leaves prose alone', () => {
    const nodes = [seq('Deklaration: n = 1'), ifNode('n > 12f'), loop('for', 'Zähle i von 1 bis 10x'), ifNode('n ist eine 2er Potenz')];
    const d = doc(nodes);
    const hints = collectDiagramHints(d, [d]);
    expect(hints.get(nodes[1].id)?.map((h) => h.label)).toEqual(['12f']);
    expect(hints.get(nodes[2].id)?.map((h) => h.label)).toEqual(['10x']);
    expect(hints.get(nodes[3].id)?.some((h) => h.kind === 'invalidNumber') ?? false).toBe(false);
  });
});

describe('type conflicts', () => {
  const decl = (type: string) => `Deklaration: v als ${type}`;
  it.each([
    ['Dezimalzahl', '"eren"', '„v“ ist eine Dezimalzahl, du weist aber Text zu.'],
    ['Dezimalzahl', 'wahr', '„v“ ist eine Dezimalzahl, du weist aber einen Wahrheitswert zu.'],
    ['Ganzzahl', '2.5', '„v“ ist eine Ganzzahl, du weist aber eine Zahl mit Nachkommastellen zu.'],
    ['Ganzzahl', '2,5', '„v“ ist eine Ganzzahl, du weist aber eine Zahl mit Nachkommastellen zu.'],
    ['Ganzzahl', '"5"', '„v“ ist eine Ganzzahl, du weist aber Text zu.'],
    ['Zeichenkette', '5', '„v“ ist eine Zeichenkette, du weist aber eine ganze Zahl zu.'],
    ['Zeichen', '"ab"', '„v“ ist ein einzelnes Zeichen, du weist aber mehrere Zeichen zu.'],
    ['Wahrheitswert', '"ja"', '„v“ ist ein Wahrheitswert, du weist aber Text zu.'],
    ['Ganzzahl', '"Hallo " + v', '„v“ ist eine Ganzzahl, du weist aber Text zu.'],
  ])('%s = %s', (type, value, message) => {
    expect(check(decl(type), `Zuweisung: v = ${value}`)).toEqual([message]);
    expect(check(`Deklaration und Initialisierung: v als ${type} = ${value}`)).toEqual([message]);
  });

  it.each([
    ['Dezimalzahl', '5'], ['Dezimalzahl', '2,5'], ['Dezimalzahl', '-3.5'], ['Dezimalzahl', '7 / 2'],
    ['Ganzzahl', '7 / 2'], ['Ganzzahl', '-4'], ['Ganzzahl', 'v + 1'], ['Ganzzahl', 'länge("abc")'],
    ['Zeichenkette', '"x"'], ['Zeichenkette', '"a" + 5'], ['Zeichenkette', "'abc'"], ['Zeichenkette', '„Hallo“'],
    ['Zeichen', '"a"'], ['Wahrheitswert', 'falsch'], ['Wahrheitswert', '3 > 2'], ['Wahrheitswert', '"a" == "b"'],
    ['Zahl', '2.5'], ['Ganzzahl[]', '"x"'],
  ])('accepts %s = %s', (type, value) => {
    expect(check(decl(type), `Zuweisung: v = ${value}`)).toEqual([]);
  });

  it('knows other spellings of declarations', () => {
    expect(check('int v = "a"')).toHaveLength(1);
    expect(check('v: Ganzzahl = "a"')).toHaveLength(1);
    expect(check('Deklaration: a, b als Ganzzahl', 'b = "x"')).toHaveLength(1);
    expect(check('Deklaration: a als Zeichenkette, b als Ganzzahl')).toEqual([]);
  });

  it('compares with the declared type of another variable', () => {
    expect(check('Deklaration: s als Zeichenkette', 'Deklaration: n als Ganzzahl', 'n = s')).toEqual(['„n“ ist eine Ganzzahl, du weist aber Text zu.']);
  });

  it('uses parameter types and stays silent when a name has two types', () => {
    const node = seq('p = "x"');
    const d = doc([node], { name: 'f(p als Ganzzahl)' });
    expect(collectDiagramHints(d, [d]).get(node.id)).toHaveLength(1);
    const a = seq('Deklaration: t als Ganzzahl');
    const b = seq('Deklaration: t als Zeichenkette');
    const use = seq('t = "x"');
    const twice = doc([ifNode('1 > 0', [a], [b]), use]);
    expect(collectDiagramHints(twice, [twice]).has(use.id)).toBe(false);
  });

  it('says nothing without a declared type', () => {
    expect(check('x = 5', 'x = "a"')).toEqual([]);
  });
});

describe('unknown variables', () => {
  it('suggests quotation marks for a text', () => {
    expect(check('Zuweisung: name = eren')).toContain('„eren“ wurde noch nicht deklariert. Meintest du den Text "eren"?');
  });
  it('does not suggest a text for a number variable', () => {
    expect(check('Deklaration: test als Dezimalzahl = 12', 'Zuweisung: test = eren')).toEqual(['„eren“ wurde noch nicht deklariert.']);
  });
  it('suggests the variable that differs by one typo', () => {
    expect(check('Deklaration: summe = 0', 'Ausgabe: sume + 1')).toEqual(['„sume“ wurde noch nicht deklariert. Meintest du „summe“?']);
  });
});

describe('phrases the converter understands are not unknown variables', () => {
  it.each(['z = Zufallszahl zwischen 1 und 6', 'w = eine Zufallszahl von 2 bis 9', 'n = Anzahl der Elemente des Arrays punkte', 'n = Anzahl der Elemente von punkte', 'n = anzahl elemente punkte'])(
    '%s', (text) => {
      expect(check('Deklaration: punkte = [1, 2]', text)).toEqual([]);
    },
  );
  it('still reports unknown names inside those phrases', () => {
    expect(check('z = Zufallszahl zwischen 1 und oben')).toEqual(['„oben“ wurde noch nicht deklariert.']);
    expect(check('n = Anzahl der Elemente von nix')).toEqual(['„nix“ wurde noch nicht deklariert.']);
  });
  it('knows the counter of a Java style loop', () => {
    const body = seq('Deklaration: t = i');
    const d = doc([loop('for', 'for (int i = 1; i <= 4; i++)', [body])]);
    expect(collectDiagramHints(d, [d]).size).toBe(0);
  });
});

describe('robustness', () => {
  it('never throws on random diagrams and stays fast on large ones', () => {
    for (let seed = 1; seed <= 1500; seed++) {
      const d = randomDoc(mulberry32(seed));
      collectDiagramHints(d, [d]);
      convertDiagramToPythonDetailed(d);
    }
    const big = doc(Array.from({ length: 1200 }, (_, i) => seq(`Deklaration: v${i} als Ganzzahl = "x" + 3q + unbekannt`)));
    const started = performance.now();
    expect(collectDiagramHints(big, [big]).size).toBe(1200);
    expect(performance.now() - started).toBeLessThan(4000);
  });
  it('marks every TODO of random diagrams with a real line and element', () => {
    for (let seed = 1; seed <= 1500; seed++) {
      const d = randomDoc(mulberry32(seed));
      const { code, todos } = convertDiagramToPythonDetailed(d);
      expect(code).not.toMatch(/[\u0003\u0004]/);
      const lines = code.split('\n');
      for (const t of todos!) expect(lines[t.line - 1]).toContain('# TODO');
      expect(todos!.length).toBeLessThanOrEqual(lines.filter((l) => l.includes('# TODO')).length);
    }
  }, 30_000);
});

describe('while typing and for the whole project', () => {
  it('checks the typed text instead of the stored one', () => {
    const node = seq('Deklaration: v als Ganzzahl = 1');
    const d = doc([node]);
    expect(checkNodeHints(d, node.id, 'sequence', 'Deklaration: v als Ganzzahl = "a"', [d])).toHaveLength(1);
    expect(checkNodeHints(d, node.id, 'sequence', 'Deklaration: v als Zeichenkette = "a"', [d])).toEqual([]);
  });

  it('lists hints of all diagrams in reading order', () => {
    const first = doc([ifNode('1 > 0', [seq('a = 1x')]), seq('b = 2y')]);
    const second = doc([seq('c = 3z')], { id: 'd2', name: 'Zwei' });
    expect(collectProjectHints([first, second]).map((e) => [e.diagramId, e.hints[0].label])).toEqual([
      ['d1', '1x'], ['d1', '2y'], ['d2', '3z'],
    ]);
  });
});

describe('TODO lines remember their element', () => {
  const lineOf = (code: string, line: number) => code.split('\n')[line - 1];

  it('points at statements, conditions and loops, also nested ones', () => {
    const bad = seq('test als Dezimalzahl = 12f');
    const inner = seq('mache etwas ganz tolles!');
    const cond = ifNode('das Wetter schön ist?!', [inner]);
    const rep = loop('doWhile', 'bis der Arzt kommt!', [seq('x = 1')]);
    const wh = loop('while', 'noch Lust da ist!', [seq('und nochmal etwas?!')]);
    const result = convertDiagramToPythonDetailed(doc([bad, cond, rep, wh]));
    expect(result.code).not.toMatch(/[\u0003\u0004]/);
    const found = result.todos!.map((t) => [t.nodeId, lineOf(result.code, t.line)]);
    expect(found.map((f) => f[0])).toEqual([bad.id, cond.id, inner.id, rep.id, wh.id, (wh as { body: DiagramNode[] }).body[0].id]);
    for (const [, line] of found) expect(line).toContain('# TODO');
    for (const warning of result.warnings) {
      expect(warning.diagramId).toBe('d1');
      expect(warning.nodeId).toBeTruthy();
    }
  });

  it('keeps line numbers right behind imports and several diagrams', () => {
    const helper = doc([seq('tu was komisches!')], { id: 'h', name: 'helfer' });
    const main = doc([seq('x = wurzel(4)'), seq('noch was komisches!')]);
    const result = convertProjectToPythonDetailed(
      { id: 'p', name: 'p', diagrams: [main, helper] } as never, 'd1',
    );
    expect(result.todos!.map((t) => t.diagramId)).toEqual(['h', 'd1']);
    for (const t of result.todos!) expect(lineOf(result.code, t.line)).toContain('# TODO');
  });

  it('explains a TODO: concrete hint on the element, otherwise advice', () => {
    const bad = seq('Deklaration: test als Dezimalzahl = 12f');
    const vague = seq('mach was!');
    const d = doc([bad, vague]);
    const { warnings } = convertDiagramToPythonDetailed(d);
    expect(explainTodo(warnings[0], d, [d], 'de')).toBe('Nicht in Python übersetzt: „Deklaration: test als Dezimalzahl = 12f“.');
    expect(explainTodo(warnings[1], d, [d], 'de')).toContain('Zuweisung: x = 5');
    expect(explainTodo(warnings[1], d, [d], 'en')).toContain('Not translated');
  });
});
