import { describe, expect, it } from 'vitest';
import type { StruktogrammDocument } from '../model/types';
import {
  applySmartLowercaseOnDelimiter,
  applySmartLowercaseToText,
} from './smartLowercase';
import {
  collectProjectFunctions,
  collectVariablesInScope,
  detectEditingContext,
} from './variableContext';

describe('variableContext', () => {
  it('collects function parameters and local declarations in order (Abo-Rechner example)', () => {
    const aboFunc: StruktogrammDocument = {
      id: 'd-func',
      name: 'abo_berechnen',
      parameterList: 'p_monate, p_monatspreis, p_aktivierung',
      x: 400,
      y: 40,
      zIndex: 2,
      nodes: [
        {
          id: 'fn1',
          type: 'sequence',
          text: 'Deklaration und Initialisierung: kosten als Dezimalzahl = (p_aktivierung + p_monatspreis * p_monate) * 1.10',
        },
        { id: 'fn2', type: 'sequence', text: 'Rückgabe: kosten' },
      ],
    };

    // Inside fn1: only parameters are in scope (kosten is being declared here)
    const varsAtFn1 = collectVariablesInScope(aboFunc, 'fn1').map((v) => v.name);
    expect(varsAtFn1).toEqual(['p_monate', 'p_monatspreis', 'p_aktivierung']);

    // Inside fn2 (Rückgabe: kosten): parameters + kosten are in scope
    const varsAtFn2 = collectVariablesInScope(aboFunc, 'fn2').map((v) => v.name);
    expect(varsAtFn2).toEqual(['p_monate', 'p_monatspreis', 'p_aktivierung', 'kosten']);
  });

  it('extracts variables from Hauptprogramm declarations and inputs', () => {
    const mainDoc: StruktogrammDocument = {
      id: 'd-main',
      name: 'Hauptprogramm',
      x: 40,
      y: 40,
      zIndex: 1,
      nodes: [
        { id: 'm1', type: 'sequence', text: 'Deklaration und Initialisierung: monatspreis als dezimalzahl = 12.50' },
        { id: 'm2', type: 'sequence', text: 'Deklaration und Initialisierung: aktivierungsgebuer als Dezimalzahl = 15.0' },
        { id: 'm3', type: 'sequence', text: 'Deklaration und Einlesen: tarif als Zeichenkette' },
        { id: 'm4', type: 'sequence', text: 'Deklaration und Einlesen: laufzeit als Zeichenkette' },
        {
          id: 'm5',
          type: 'sequence',
          text: 'Deklaration und Initialisierung und Aufruf: kosten als Dezimalzahl = abo_berechnen(laufzeit, monatspreis, aktivierungsgebuer)',
        },
        { id: 'm6', type: 'sequence', text: 'Ausgabe: "Die Kosten für den Tarif " + tarif + " betragen: " + kosten' },
      ],
    };

    const varsAtM5 = collectVariablesInScope(mainDoc, 'm5').map((v) => v.name);
    expect(varsAtM5).toEqual(['monatspreis', 'aktivierungsgebuer', 'tarif', 'laufzeit']);

    const varsAtM6 = collectVariablesInScope(mainDoc, 'm6').map((v) => v.name);
    expect(varsAtM6).toEqual(['monatspreis', 'aktivierungsgebuer', 'tarif', 'laufzeit', 'kosten']);
  });

  it('blocks suggestions during new declaration name, enables after = and in Ausgabe/Rückgabe, and skips strings', () => {
    // Writing the new variable name in a declaration -> no suggestions
    expect(detectEditingContext('Deklaration und Initialisierung: mo').allowSuggestions).toBe(false);

    // Writing after "=" in declaration+call -> suggestions enabled!
    const ctxCall = detectEditingContext(
      'Deklaration und Initialisierung und Aufruf: kosten als Dezimalzahl = abo_berechnen(la',
    );
    expect(ctxCall.allowSuggestions).toBe(true);
    expect(ctxCall.prefix).toBe('la');

    // Inside string literal -> no suggestions
    expect(detectEditingContext('Ausgabe: "Die Kosten für ta').allowSuggestions).toBe(false);

    // Outside string literal after + -> suggestions enabled
    const ctxOut = detectEditingContext('Ausgabe: "Die Kosten: " + ta');
    expect(ctxOut.allowSuggestions).toBe(true);
    expect(ctxOut.prefix).toBe('ta');
  });
});

describe('smartLowercase', () => {
  it('auto-lowercases accidentally capitalized variable names while preserving keywords, types, and strings', () => {
    const ignored = new Set<string>();

    // Capitalized variable after "Deklaration und Initialisierung: "
    const res1 = applySmartLowercaseOnDelimiter(
      'Deklaration und Initialisierung: Monatspreis ',
      'Deklaration und Initialisierung: Monatspreis '.length,
      ignored,
    );
    expect(res1.nextText).toBe('Deklaration und Initialisierung: monatspreis ');
    expect(res1.correction).toEqual({
      original: 'Monatspreis',
      corrected: 'monatspreis',
      start: 33,
    });

    // Type after "als" stays capitalized
    const res2 = applySmartLowercaseOnDelimiter(
      'Deklaration und Initialisierung: monatspreis als Dezimalzahl ',
      'Deklaration und Initialisierung: monatspreis als Dezimalzahl '.length,
      ignored,
    );
    expect(res2.correction).toBeNull();

    // Strings stay untouched
    const res3 = applySmartLowercaseOnDelimiter(
      'Ausgabe: "Willkommen ',
      'Ausgabe: "Willkommen '.length,
      ignored,
    );
    expect(res3.correction).toBeNull();

    // Ignored (user consciously kept uppercase) stays capitalized
    ignored.add('Monatspreis');
    const res4 = applySmartLowercaseOnDelimiter(
      'Deklaration und Initialisierung: Monatspreis ',
      'Deklaration und Initialisierung: Monatspreis '.length,
      ignored,
    );
    expect(res4.correction).toBeNull();

    // Operator prefixes before ":" like "Zuweisung:" or "Deklartion:" are NEVER lowercased
    const res5 = applySmartLowercaseOnDelimiter('Zuweisung:', 'Zuweisung:'.length, ignored);
    expect(res5.correction).toBeNull();
    const res6 = applySmartLowercaseOnDelimiter('Deklartion ', 'Deklartion '.length, ignored);
    expect(res6.correction).toBeNull();
  });

  it('extracts parameters from doc.name and variables from colon-separated initializers with typos', () => {
    const doc: StruktogrammDocument = {
      id: 'd-fn',
      name: 'funktion(name, alter)',
      x: 40,
      y: 40,
      zIndex: 1,
      nodes: [
        {
          id: 'n1',
          type: 'sequence',
          text: 'deklartion und iniatlaisrung: random als Zeichenkette: name+alter',
        },
        { id: 'n2', type: 'sequence', text: 'Rückgabe: ra' },
      ],
    };

    const varsAtN1 = collectVariablesInScope(doc, 'n1').map((v) => v.name);
    expect(varsAtN1).toEqual(['name', 'alter']);

    const varsAtN2 = collectVariablesInScope(doc, 'n2').map((v) => v.name);
    expect(varsAtN2).toEqual(['name', 'alter', 'random']);

    const ctxAfterSecondColon = detectEditingContext(
      'deklartion und iniatlaisrung: random als Zeichenkette: na',
    );
    expect(ctxAfterSecondColon.allowSuggestions).toBe(true);
    expect(ctxAfterSecondColon.prefix).toBe('na');
  });

  it('normalizes variables on commit (Alter/Random -> alter/random) while keeping operators, types, and strings uppercase', () => {
    const ignored = new Set<string>();
    expect(
      applySmartLowercaseToText(
        'Deklaration und Initialisierung: Alter als Dezimalzahl = wert',
        ignored,
      ).nextText,
    ).toBe('Deklaration und Initialisierung: alter als Dezimalzahl = wert');

    expect(
      applySmartLowercaseToText('Zuweisung: Name = "Hallo Welt"', ignored).nextText,
    ).toBe('Zuweisung: name = "Hallo Welt"');

    // A used word is lower-cased only when it is a known variable ...
    const known = { knownVariables: new Set(['random']) };
    expect(
      applySmartLowercaseToText('Rückgabe: Random', ignored, known).nextText,
    ).toBe('Rückgabe: random');
    // ... otherwise it may be free text or another structogram and stays as typed.
    expect(applySmartLowercaseToText('Rückgabe: Random', ignored).nextText).toBe('Rückgabe: Random');

    ignored.add('Random');
    expect(
      applySmartLowercaseToText('Rückgabe: Random', ignored, known).nextText,
    ).toBe('Rückgabe: Random');
  });

  it('collects other structograms in the project as callable functions and prefers them after Aufruf:', () => {
    const mainDoc: StruktogrammDocument = {
      id: 'd-main',
      name: 'Hauptprogramm',
      x: 40,
      y: 40,
      zIndex: 1,
      nodes: [],
    };
    const fnDoc: StruktogrammDocument = {
      id: 'd-fn',
      name: 'funktion(name, alter)',
      x: 380,
      y: 40,
      zIndex: 2,
      nodes: [],
    };
    const aboDoc: StruktogrammDocument = {
      id: 'd-abo',
      name: 'abo_berechnen',
      parameterList: 'p_monate, p_monatspreis',
      x: 720,
      y: 40,
      zIndex: 3,
      nodes: [],
    };

    const funcs = collectProjectFunctions([mainDoc, fnDoc, aboDoc], 'd-main');
    expect(funcs).toEqual([
      {
        name: 'funktion',
        source: 'function',
        signature: 'name, alter',
        typeHint: '(name, alter)',
      },
      {
        name: 'abo_berechnen',
        source: 'function',
        signature: 'p_monate, p_monatspreis',
        typeHint: '(p_monate, p_monatspreis)',
      },
      // The diagram itself comes last (recursive calls).
      { name: 'Hauptprogramm', source: 'function', signature: '', typeHint: '()' },
    ]);

    const callCtx = detectEditingContext('Aufruf: ');
    expect(callCtx.preferFunctions).toBe(true);
    expect(callCtx.allowSuggestions).toBe(true);
  });
});
