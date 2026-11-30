import { describe, expect, it } from 'vitest';
import type { DiagramNode, StruktogrammDocument } from '../model/types';
import { buildAutocompleteSuggestions } from './autocomplete';
import { applySmartLowercaseOnDelimiter, applySmartLowercaseToText } from './smartLowercase';
import { collectDiagramWarnings, findUnknownVariablesInText } from './variableCheck';
import {
  collectAllScopes,
  collectProjectFunctions,
  collectVariablesInScope,
  extractVariablesFromNode,
  isCursorInString,
} from './variableContext';

const seq = (id: string, text: string): DiagramNode => ({ id, type: 'sequence', text });
const doc = (name: string, nodes: DiagramNode[], extra: Partial<StruktogrammDocument> = {}): StruktogrammDocument => ({
  id: `d-${name}`, name, x: 0, y: 0, zIndex: 1, nodes, ...extra,
});
const names = (vs: { name: string }[]) => vs.map((v) => v.name);
const varsOf = (text: string, type: DiagramNode['type'] = 'sequence') =>
  names(extractVariablesFromNode({ id: 'x', type, text, ...(type === 'for' ? { body: [] } : {}) } as DiagramNode));

describe('variable recognition', () => {
  it('recognizes := assignments (the usual school notation)', () => {
    expect(varsOf('summe := 0')).toEqual(['summe']);
    expect(varsOf('x := x + 1')).toEqual(['x']);
  });

  it('recognizes names with ß', () => {
    expect(varsOf('größe = 1.80')).toEqual(['größe']);
    expect(varsOf('maß := 3')).toEqual(['maß']);
  });

  it('recognizes type-first declarations, read statements and for-each loops', () => {
    expect(varsOf('int zahl = 5')).toEqual(['zahl']);
    expect(varsOf('Ganzzahl zahl ← 5')).toEqual(['zahl']);
    expect(varsOf('Lies x')).toEqual(['x']);
    expect(varsOf('eingabe(a, b)')).toEqual(['a', 'b']);
    expect(varsOf('für jedes element in liste', 'for')).toEqual(['element']);
  });

  it('keeps variables assigned inside branches visible after the block', () => {
    const after = seq('after', 'Ausgabe: ergebnis');
    const d = doc('t', [
      { id: 'if', type: 'if', text: 'a > 0', trueLabel: 'w', falseLabel: 'f',
        thenBranch: [seq('t1', 'ergebnis := 1')], elseBranch: [seq('e1', 'ergebnis := 2')] },
      after,
    ]);
    expect(names(collectVariablesInScope(d, 'after'))).toContain('ergebnis');
  });

  it('lets a do-while condition see the variables of its body', () => {
    const d = doc('t', [{ id: 'dw', type: 'doWhile', text: 'solange zahl < 0', body: [seq('b', 'Einlesen: zahl')] }]);
    expect(names(collectVariablesInScope(d, 'dw'))).toContain('zahl');
  });

  it('does not treat an apostrophe inside a word as a string', () => {
    expect(isCursorInString("Ausgabe: geht's ")).toBe(false);
    expect(isCursorInString('Ausgabe: „Hallo ')).toBe(true);
  });
});

describe('structograms as functions', () => {
  it('offers names with spaces, ß and the current diagram (recursion, listed last)', () => {
    const self = doc('fakultaet(n)', []);
    const list = collectProjectFunctions(
      [doc('Notendurchschnitt berechnen', []), doc('größterWert(liste)', []), self],
      self.id,
    );
    expect(list.map((f) => `${f.name}${f.typeHint}`)).toEqual([
      'Notendurchschnitt berechnen()',
      'größterWert(liste)',
      'fakultaet(n)',
    ]);
  });
});

describe('smart lower-casing only touches variable names', () => {
  const lc = (t: string, known: string[] = []) =>
    applySmartLowercaseToText(t, new Set(), { knownVariables: new Set(known) }).nextText;

  it('leaves free text, quotes, classes and calls alone', () => {
    expect(lc('Ausgabe: Hallo Welt')).toBe('Ausgabe: Hallo Welt');
    expect(lc('Ausgabe: „Hallo Max“', ['max'])).toBe('Ausgabe: „Hallo Max“');
    expect(lc('x = Math.sqrt(y)')).toBe('x = Math.sqrt(y)');
    expect(lc('Aufruf: Berechnen')).toBe('Aufruf: Berechnen');
  });

  it('lower-cases definitions and uses of known variables', () => {
    expect(lc('Monatspreis := 10')).toBe('monatspreis := 10');
    expect(lc('Ausgabe: Summe', ['summe'])).toBe('Ausgabe: summe');
  });

  it('does not treat a comparison in a condition as a definition', () => {
    const r = applySmartLowercaseToText('Note = 1', new Set(), { allowDefinitions: false });
    expect(r.nextText).toBe('Note = 1');
  });

  it('corrects while typing only at a definition', () => {
    const t = 'Monatspreis =';
    expect(applySmartLowercaseOnDelimiter(t, t.length, new Set()).nextText).toBe('monatspreis =');
    const u = 'Ausgabe: Hallo ';
    expect(applySmartLowercaseOnDelimiter(u, u.length, new Set()).correction).toBeNull();
  });
});

describe('suggestions', () => {
  const d = doc('Haupt', [seq('a', 'n := 5'), seq('b', 'name := "x"'), seq('z', '')]);
  const run = (text: string, nodeType: DiagramNode['type'] = 'sequence') =>
    buildAutocompleteSuggestions({
      doc: d, nodeId: 'z', nodeType, projectDiagrams: [d], textValue: text, cursorPos: text.length, language: 'de',
    }).suggestions.map((s) => s.label);

  it('suggests variables declared with :=', () => {
    expect(run('Ausgabe: na')).toContain('name');
  });

  it('does not match a single letter in the middle of words', () => {
    expect(run('a')).toEqual(['Ausgabe:', 'Aufruf:']);
  });
});


describe('structogram check (unknown variables)', () => {
  const unknown = (text: string, type: DiagramNode['type'], known: string[] = []) =>
    findUnknownVariablesInText(text, type, new Set(known), new Set());

  it('does not report function calls, filler words or number exponents', () => {
    expect(unknown('Ausgabe: Länge(text)', 'sequence', ['text'])).toEqual([]);
    expect(unknown('ergebnis := wurzel(summe)', 'sequence', ['summe'])).toEqual([]);
    expect(unknown('zahl MOD 2 = 0 und zahl ist positiv', 'if', ['zahl'])).toEqual([]);
    expect(unknown('i < länge der liste', 'while', ['i'])).toEqual([]);
    expect(unknown('x := 1.5e3', 'sequence')).toEqual([]);
  });

  it('still reports real mistakes', () => {
    expect(unknown('x := y + 1', 'sequence')).toEqual(['y']);
    expect(unknown('Zuweisung: ergebniss = 5', 'sequence', ['ergebnis'])).toEqual(['ergebniss']);
    expect(unknown('zaehler < 10', 'while', ['zähler'])).toEqual(['zaehler']);
  });

  it('computes every scope in one walk exactly like the per-node lookup', () => {
    const nodes: DiagramNode[] = [
      seq('a', 'summe := 0'),
      { id: 'f', type: 'for', text: 'für i von 1 bis n', body: [seq('f1', 'x := i')] },
      { id: 'if', type: 'if', text: 'summe > 0', trueLabel: 'w', falseLabel: 'f',
        thenBranch: [seq('t1', 'erg := 1')], elseBranch: [seq('e1', 'erg := 2')] },
      { id: 'dw', type: 'doWhile', text: 'solange z < 0', body: [seq('d1', 'Einlesen: z')] },
      { id: 'sw', type: 'switch', text: 'erg', cases: [{ id: 'c', label: '1', body: [seq('c1', 'k := 1')] }],
        hasDefault: true, defaultLabel: 'sonst', defaultBranch: [seq('df', 'k := 2')] },
      seq('end', 'Ausgabe: k'),
    ];
    const d = doc('t', nodes, { parameterList: 'n: Ganzzahl' });
    const all = collectAllScopes(d);
    for (const id of ['a', 'f', 'f1', 'if', 't1', 'e1', 'dw', 'd1', 'sw', 'c1', 'df', 'end']) {
      const perNode = new Set(collectVariablesInScope(d, id).map((v) => v.name.toLowerCase()));
      expect([...(all.get(id) ?? [])].sort(), id).toEqual([...perNode].sort());
    }
  });

  it('checks a large diagram quickly (no per-node rescans)', () => {
    const nodes: DiagramNode[] = [];
    for (let i = 0; i < 1500; i++) nodes.push(seq(`n${i}`, `v${i} := v${Math.max(0, i - 1)} + 1`));
    const d = doc('gross', nodes);
    const t = performance.now();
    collectDiagramWarnings(d, [d]);
    expect(performance.now() - t).toBeLessThan(1000);
  });
});

describe('structogram check – common variable names', () => {
  it('reports undeclared "zahl" and "text" (frequent variable names, also type words)', () => {
    expect(findUnknownVariablesInText('x := zahl + 1', 'sequence', new Set(), new Set())).toEqual(['zahl']);
    expect(findUnknownVariablesInText('Ausgabe: text', 'sequence', new Set(), new Set())).toEqual(['text']);
    expect(findUnknownVariablesInText('Deklaration: zahl als Zahl', 'sequence', new Set(), new Set())).toEqual([]);
  });
});
