import { describe, expect, it } from 'vitest';
import type { ProjectDocument, StruktogrammDocument } from '../model/types.ts';
import { createDefaultPrintSettings, createDefaultStyle } from '../model/defaults.ts';
import {
  PYTHON_OPERATOR_EXAMPLE_DIAGRAM,
  convertDiagramToPython,
  convertProjectToPython,
  translateExpression,
  translateSequenceLine,
} from './pythonExport.ts';

function makeDoc(
  nodes: StruktogrammDocument['nodes'],
  overrides: Partial<StruktogrammDocument> = {},
): StruktogrammDocument {
  return {
    id: 'doc-1',
    name: 'TestProgramm',
    parameterList: '',
    x: 0,
    y: 0,
    zIndex: 1,
    nodes,
    ...overrides,
  };
}

describe('pythonExport', () => {
  it('translates all school variable, I/O, array, and subroutine operators cleanly', () => {
    expect(translateSequenceLine('Deklaration: alter als Ganzzahl')).toEqual([
      'alter = 0  # Ganzzahl',
    ]);
    expect(translateSequenceLine('Initialisierung: guthaben = 10')).toEqual([
      'guthaben = 10',
    ]);
    expect(translateSequenceLine('Deklaration und Initialisierung: anzahl als Ganzzahl = 0')).toEqual([
      'anzahl = 0',
    ]);
    expect(translateSequenceLine('Zuweisung: qm = laenge * breite')).toEqual([
      'qm = laenge * breite',
    ]);
    expect(translateSequenceLine('Deklaration und Einlesen: betrag als Dezimalzahl')).toEqual([
      'betrag = float(input("betrag: "))',
    ]);
    expect(translateSequenceLine('Einlesen: alter als Ganzzahl')).toEqual([
      'alter = int(input("alter: "))',
    ]);
    expect(
      translateSequenceLine('Ausgabe: "Die Fläche beträgt " + qm + " Quadratmeter."'),
    ).toEqual([
      'print("Die Fläche beträgt " + str(qm) + " Quadratmeter.")',
    ]);
    expect(translateSequenceLine('Ausgabe: "Hallo!" + Zeilenumbruch')).toEqual([
      'print("Hallo!")',
    ]);
    expect(translateSequenceLine('Ausgabe: a + b')).toEqual(['print(a + b)']);
    expect(translateSequenceLine('Rückgabe: strecke')).toEqual(['return strecke']);
    expect(translateSequenceLine('Aufruf: einzahlen(betrag)')).toEqual(['einzahlen(betrag)']);
    expect(
      translateSequenceLine('Deklaration und Initialisierung: personen = ["Sven", "Tina", "Anja"]'),
    ).toEqual(['personen = ["Sven", "Tina", "Anja"]']);
    expect(
      translateSequenceLine('Deklaration und Initialisierung: zahlen als Array = [ ]'),
    ).toEqual(['zahlen = []']);
    expect(translateSequenceLine('Zuweisung: personen[2] = "Kay"')).toEqual([
      'personen[2] = "Kay"',
    ]);
    expect(
      translateSequenceLine('Deklaration und Initialisierung: laenge = Anzahl der Elemente des Arrays personen'),
    ).toEqual(['laenge = len(personen)']);
    expect(translateSequenceLine('Ausgabe: personen[i]')).toEqual(['print(personen[i])']);
  });

  it('preserves string literals while converting logical and comparison operators', () => {
    expect(
      translateExpression('alter > 18 AND geschlecht == "w" OR NOT gesperrt', {
        conditionMode: true,
      }),
    ).toBe('alter > 18 and geschlecht == "w" or not gesperrt');

    expect(
      translateExpression('status = "AND OR NOT" UND aktiv = wahr', {
        conditionMode: true,
      }),
    ).toBe('status == "AND OR NOT" and aktiv == True');

    expect(translateExpression('17 DIV 5 + (17 MOD 5)')).toBe('17 // 5 + (17 % 5)');
  });

  it('converts if, switch (if & match), while, doWhile, and both for-loop variants', () => {
    const doc = makeDoc([
      {
        id: 'n1',
        type: 'for',
        text: 'Zähle i von 0 bis 4, Schrittweite 1',
        body: [{ id: 'n1a', type: 'sequence', text: 'Ausgabe: i' }],
      },
      {
        id: 'n2',
        type: 'for',
        text: 'Wiederhole von k = 0 solange k < 5, Schrittweite 1',
        body: [{ id: 'n2a', type: 'sequence', text: 'Ausgabe: k' }],
      },
      {
        id: 'n3',
        type: 'while',
        text: 'Wiederhole solange inhalt > 10',
        body: [{ id: 'n3a', type: 'sequence', text: 'Zuweisung: inhalt = inhalt - 1' }],
      },
      {
        id: 'n4',
        type: 'doWhile',
        text: 'eingabe == "geheim123"',
        body: [{ id: 'n4a', type: 'sequence', text: 'Einlesen: eingabe' }],
      },
      {
        id: 'n5',
        type: 'switch',
        text: 'note',
        cases: [
          {
            id: 'c1',
            label: '1',
            body: [{ id: 'c1a', type: 'sequence', text: 'Ausgabe: "Sehr gut"' }],
          },
          {
            id: 'c2',
            label: '2, 3',
            body: [{ id: 'c2a', type: 'sequence', text: 'Ausgabe: "Gut/Befriedigend"' }],
          },
        ],
        hasDefault: true,
        defaultLabel: 'Sonst',
        defaultBranch: [{ id: 'cd', type: 'sequence', text: 'Ausgabe: "Sonst"' }],
      },
    ]);

    const pyIf = convertDiagramToPython(doc, { asFunction: false, switchStyle: 'if' });
    expect(pyIf).toContain('for i in range(0, 5):');
    expect(pyIf).toContain('for k in range(0, 5):');
    expect(pyIf).toContain('while inhalt > 10:');
    expect(pyIf).toContain('while True:\n    eingabe = input("eingabe: ")\n    if not (eingabe == "geheim123"):\n        break');
    expect(pyIf).toContain('if note == 1:');
    expect(pyIf).toContain('elif note in (2, 3):');
    expect(pyIf).toContain('else:\n    print("Sonst")');

    const pyMatch = convertDiagramToPython(doc, { asFunction: false, switchStyle: 'match' });
    expect(pyMatch).toContain('match note:');
    expect(pyMatch).toContain('    case 1:');
    expect(pyMatch).toContain('    case 2 | 3:');
    expect(pyMatch).toContain('    case _:');
  });

  it('converts parameterized diagrams and multi-diagram projects into functions', () => {
    const helper = makeDoc(
      [{ id: 'h1', type: 'sequence', text: 'Rückgabe: a + b' }],
      { id: 'helper', name: 'addiere', parameterList: 'a: Ganzzahl, b: Ganzzahl' },
    );
    const main = makeDoc(
      [
        { id: 'm1', type: 'subroutine', text: 'addiere(3, 4)' },
      ],
      { id: 'main', name: 'Hauptprogramm' },
    );

    const project: ProjectDocument = {
      id: 'p1',
      name: 'Demo',
      diagrams: [helper, main],
      activeDiagramId: main.id,
      zoom: 1,
      panX: 0,
      panY: 0,
      globalStyle: createDefaultStyle(),
      printSettings: createDefaultPrintSettings(),
    };

    const py = convertProjectToPython(project, main.id, { asFunction: true });
    expect(py).toContain('def addiere(a, b):\n    return a + b');
    expect(py).toContain('def Hauptprogramm():\n    addiere(3, 4)');
    expect(py).toContain('if __name__ == "__main__":\n    Hauptprogramm()');
  });

  it('renders the curated operator example diagram cleanly', () => {
    const py = convertDiagramToPython(PYTHON_OPERATOR_EXAMPLE_DIAGRAM, { asFunction: false });
    expect(py).toContain('punkte = [12, 8, 15, 10]');
    expect(py).toContain('summe = 0');
    expect(py).toContain('anzahl = len(punkte)');
    expect(py).toContain('bonus = int(input("bonus: "))');
    expect(py).toContain('for i in range(0, anzahl):');
    expect(py).toContain('if anzahl > 0 and summe >= 40:');
    expect(py).toContain('print("Bestanden mit " + str(summe) + " Punkten")');
  });
});
