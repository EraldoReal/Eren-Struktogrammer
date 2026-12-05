import { describe, expect, it } from 'vitest';
import type { DiagramNode, StruktogrammDocument } from '../model/types';
import { checkNodeVariables, collectDiagramWarnings } from './variableCheck';
import { createNode } from '../model/defaults';

const seq = (id: string, text: string): DiagramNode => ({ id, type: 'sequence', text });
const makeDoc = (
  name: string,
  nodes: DiagramNode[],
  extra: Partial<StruktogrammDocument> = {},
): StruktogrammDocument => ({
  id: `doc-${name}`,
  name,
  x: 0,
  y: 0,
  zIndex: 1,
  nodes,
  ...extra,
});

describe('variableCheck', () => {
  it('flags unknown variables in Ausgabe, Rückgabe, Zuweisung, Aufruf and Deklaration RHS', () => {
    const fnDoc = makeDoc('abo_berechnen(p_monate, p_preis)', [
      seq('fn1', 'Deklaration und Initialisierung: kosten als Dezimalzahl = p_monate * p_preis'),
      seq('fn2', 'Rückgabe: koosten'),
    ]);

    const mainDoc = makeDoc('Hauptprogramm', [
      seq('n1', 'Deklaration und Initialisierung: monatspreis als Dezimalzahl = 12.50'),
      seq('n2', 'Deklaration und Einlesen: laufzeit als Ganzzahl'),
      seq('n3', 'Zuweisung: laufzeiit = 12'),
      seq('n4', 'Ausgabe: "Preis: " + monatspreiss'),
      {
        id: 'n5',
        type: 'subroutine',
        text: 'Deklaration und Initialisierung und Aufruf: summe als Dezimalzahl = abo_berechnen(laufzeit, monatspreis)',
      },
      seq('n6', 'Deklaration und Initialisierung: rabatt als Dezimalzahl = unbestimmt * 0.1'),
    ]);

    const mainWarnings = collectDiagramWarnings(mainDoc, [mainDoc, fnDoc]);
    expect(mainWarnings.get('n1')).toBeUndefined();
    expect(mainWarnings.get('n2')).toBeUndefined();
    expect(mainWarnings.get('n3')?.unknownNames).toEqual(['laufzeiit']);
    expect(mainWarnings.get('n4')?.unknownNames).toEqual(['monatspreiss']);
    expect(mainWarnings.get('n5')).toBeUndefined();
    expect(mainWarnings.get('n6')?.unknownNames).toEqual(['unbestimmt']);

    const fnWarnings = collectDiagramWarnings(fnDoc, [mainDoc, fnDoc]);
    expect(fnWarnings.get('fn1')).toBeUndefined();
    expect(fnWarnings.get('fn2')?.unknownNames).toEqual(['koosten']);
  });

  it('ignores placeholders, string literals, prose, Math.* builtins and for-loop counters', () => {
    const d = makeDoc('ProsaUndSchleife', [
      seq('p1', 'Anweisung'),
      seq('p2', 'Deklaration: variable als datentyp'),
      seq('p3', 'Ausgabe: "Hallo unbekannt"'),
      seq('p4', 'Ausgabe: Hallo Welt'),
      seq('p5', 'Begrüßung auf Bildschirm anzeigen'),
      seq('p6', 'x := 25'),
      seq('p7', 'y = Math.sqrt(x)'),
      {
        id: 'f1',
        type: 'for',
        text: 'Zähle i von 1 bis 10',
        body: [seq('fb1', 'Ausgabe: i')],
      },
      {
        id: 'if1',
        type: 'if',
        text: 'noch Elemente vorhanden',
        trueLabel: 'wahr',
        falseLabel: 'falsch',
        thenBranch: [seq('t1', 'Ausgabe: "ok"')],
        elseBranch: [],
      },
      {
        id: 'if2',
        type: 'if',
        text: 'x > 0 UND fehlt > 1',
        trueLabel: 'wahr',
        falseLabel: 'falsch',
        thenBranch: [],
        elseBranch: [],
      },
    ]);

    const warnings = collectDiagramWarnings(d, [d]);
    expect(warnings.get('p1')).toBeUndefined();
    expect(warnings.get('p2')).toBeUndefined();
    expect(warnings.get('p3')).toBeUndefined();
    expect(warnings.get('p4')).toBeUndefined();
    expect(warnings.get('p5')).toBeUndefined();
    expect(warnings.get('p6')).toBeUndefined();
    expect(warnings.get('p7')).toBeUndefined();
    expect(warnings.get('f1')).toBeUndefined();
    expect(warnings.get('fb1')).toBeUndefined();
    expect(warnings.get('if1')).toBeUndefined();
    expect(warnings.get('if2')?.unknownNames).toEqual(['fehlt']);
  });

  it('supports live checking on edited text before commit', () => {
    const d = makeDoc('Live', [seq('a', 'preis := 10'), seq('b', '')]);
    const w = checkNodeVariables(d, 'b', 'sequence', 'Ausgabe: preis + mwst', [d]);
    expect(w?.unknownNames).toEqual(['mwst']);
    expect(w?.message).toBe('Unbekannte Variable: mwst');
  });
});

describe('freshly inserted boxes', () => {
  const settings = { defaultSwitchCases: 2 };
  const types = ['sequence', 'subroutine', 'if', 'switch', 'while', 'doWhile', 'for'] as const;

  it.each(types)('reports nothing for an untouched %s box', (type) => {
    const doc = makeDoc('neu', [createNode(type, settings)]);
    expect(collectDiagramWarnings(doc, [doc]).size).toBe(0);
  });

  it('still checks real variables with similar names', () => {
    const doc = makeDoc('echt', [
      { ...createNode('switch', settings), text: 'auswahl' } as DiagramNode,
      { ...createNode('for', settings), text: 'Für i = 1 bis m' } as DiagramNode,
    ]);
    expect([...collectDiagramWarnings(doc, [doc]).values()].flatMap((w) => w.unknownNames)).toEqual(['auswahl', 'm']);
  });
});
