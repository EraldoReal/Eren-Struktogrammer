import { describe, expect, it } from 'vitest';
import type { StruktogrammDocument } from '../model/types';
import {
  analyzeCompletionPhase,
  buildAutocompleteSuggestions,
} from './autocomplete';
import { applySmartLowercaseToText } from './smartLowercase';
import { collectVariablesInScope } from './variableContext';

const mainDoc: StruktogrammDocument = {
  id: 'doc-main',
  name: 'Hauptprogramm',
  x: 40,
  y: 40,
  zIndex: 1,
  nodes: [
    {
      id: 'n1',
      type: 'sequence',
      text: 'Deklaration und Initialisierung: monatspreis als Dezimalzahl = 12.50',
    },
    {
      id: 'n2',
      type: 'sequence',
      text: 'Deklaration und Einlesen: tarif als Zeichenkette',
    },
    {
      id: 'n3',
      type: 'if',
      text: 'tarif == "Pro"',
      trueLabel: 'wahr',
      falseLabel: 'falsch',
      thenBranch: [
        { id: 'n3-then-1', type: 'sequence', text: 'Deklaration und Initialisierung: rabatt als Dezimalzahl = 0.2' },
        { id: 'n3-then-2', type: 'sequence', text: 'Zuweisung: monatspreis = ' },
      ],
      elseBranch: [
        { id: 'n3-else-1', type: 'sequence', text: 'Ausgabe: ' },
      ],
    },
    {
      id: 'n4',
      type: 'for',
      text: 'zaehler = 1 bis 3',
      body: [{ id: 'n4-body', type: 'sequence', text: 'Ausgabe: z' }],
    },
    {
      id: 'n5',
      type: 'subroutine',
      text: '',
    },
  ],
};

const aboFunc: StruktogrammDocument = {
  id: 'doc-abo',
  name: 'abo_berechnen(p_monate, p_monatspreis)',
  x: 500,
  y: 40,
  zIndex: 2,
  nodes: [
    {
      id: 'fn1',
      type: 'sequence',
      text: 'Deklaration und Initialisierung: kosten als Dezimalzahl = p_monate * p_monatspreis',
    },
    { id: 'fn2', type: 'sequence', text: 'Rückgabe: ko' },
  ],
};

const diagrams = [mainDoc, aboFunc];

describe('autocomplete state machine & guided flow', () => {
  it('guides the user step-by-step: De -> operator -> name -> als -> data type -> = -> function -> vars', () => {
    // 1. Typing "Dek" at line start -> operators
    const step1 = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n1',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Dek',
      cursorPos: 3,
      language: 'de',
    });
    expect(step1.analysis.phase).toBe('operator_prefix');
    expect(step1.suggestions.map((s) => s.kind).every((k) => k === 'operator')).toBe(true);
    expect(step1.suggestions.map((s) => s.label)).toContain('Deklaration und Initialisierung:');

    // 2. After "Deklaration und Initialisierung: " typing new variable name -> NO suggestions!
    const step2 = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-then-1',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Deklaration und Initialisierung: mo',
      cursorPos: 'Deklaration und Initialisierung: mo'.length,
      language: 'de',
    });
    expect(step2.analysis.phase).toBe('decl_name');
    expect(step2.suggestions).toHaveLength(0);

    // 3. Space after variable name -> suggests "als " (keepOpenAfterInsert: true)
    const step3 = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-then-1',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Deklaration und Initialisierung: bonus ',
      cursorPos: 'Deklaration und Initialisierung: bonus '.length,
      language: 'de',
    });
    expect(step3.analysis.phase).toBe('decl_after_name');
    expect(step3.suggestions[0]?.insertText).toBe('als ');
    expect(step3.suggestions[0]?.keepOpenAfterInsert).toBe(true);

    // 4. Right after "als " -> immediately suggests all data types, and in initializer appends " = "
    const step4 = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-then-1',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Deklaration und Initialisierung: bonus als ',
      cursorPos: 'Deklaration und Initialisierung: bonus als '.length,
      language: 'de',
    });
    expect(step4.analysis.phase).toBe('decl_type');
    expect(step4.suggestions.every((s) => s.kind === 'type')).toBe(true);
    const dec = step4.suggestions.find((s) => s.label === 'Dezimalzahl');
    expect(dec?.insertText).toBe('Dezimalzahl = ');

    // 5. After typing partial type "Zei" -> narrows to Zeichenkette & Zeichen
    const step5 = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n2',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Deklaration und Einlesen: x als Zei',
      cursorPos: 'Deklaration und Einlesen: x als Zei'.length,
      language: 'de',
    });
    expect(step5.suggestions.map((s) => s.label)).toEqual(['Zeichenkette', 'Zeichen']);
    // Non-initializer "Deklaration und Einlesen" does NOT append " = "
    expect(step5.suggestions[0]?.insertText).toBe('Zeichenkette ');
  });

  it('never suggests Deklaration or types after Zuweisung: or inside Ausgabe:', () => {
    const assignCtx = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-then-2',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Zuweisung: ',
      cursorPos: 'Zuweisung: '.length,
      language: 'de',
    });
    expect(assignCtx.analysis.phase).toBe('assign_target');
    const kinds = new Set(assignCtx.suggestions.map((s) => s.kind));
    expect(kinds.has('operator')).toBe(false);
    expect(kinds.has('type')).toBe(false);
    expect(assignCtx.suggestions.map((s) => s.label)).toEqual([
      'monatspreis',
      'tarif',
      'rabatt',
    ]);
    // Selecting variable after Zuweisung: appends " = " automatically
    expect(assignCtx.suggestions[0]?.insertText).toBe('monatspreis = ');

    // Inside Ausgabe: "Dek" should NOT suggest "Deklaration:"
    const outCtx = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-then-2',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Ausgabe: mo',
      cursorPos: 'Ausgabe: mo'.length,
      language: 'de',
    });
    expect(outCtx.analysis.phase).toBe('expression');
    expect(outCtx.suggestions.some((s) => s.kind === 'operator')).toBe(false);
    expect(outCtx.suggestions.some((s) => s.kind === 'type')).toBe(false);
    expect(outCtx.suggestions.map((s) => s.label)).toContain('monatspreis');
  });

  it('handles weird user behavior: branch isolation, typos, strings with fake operators, mid-line cursor, and multi-line boxes', () => {
    // 1. Variable declared in thenBranch MUST NOT leak into elseBranch
    const elseVars = collectVariablesInScope(mainDoc, 'n3-else-1').map((v) => v.name);
    expect(elseVars).toEqual(['monatspreis', 'tarif']);
    expect(elseVars).not.toContain('rabatt');

    // 2. For-loop counter ONLY exists inside the loop body, not after it
    const loopVars = collectVariablesInScope(mainDoc, 'n4-body').map((v) => v.name);
    expect(loopVars).toContain('zaehler');
    const afterLoopVars = collectVariablesInScope(mainDoc, 'n5').map((v) => v.name);
    expect(afterLoopVars).not.toContain('zaehler');

    // 3. String literal containing fake "Deklaration: foo = 1" must NOT trigger completions or declare vars
    const inStr = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-else-1',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Ausgabe: "Deklaration: mo',
      cursorPos: 'Ausgabe: "Deklaration: mo'.length,
      language: 'de',
    });
    expect(inStr.analysis.phase).toBe('string');
    expect(inStr.suggestions).toHaveLength(0);

    // 4. Typing mid-line (cursor inside parentheses before trailing text)
    const textMid = 'Zuweisung: monatspreis = abo_berechnen(ta) + 5';
    const cursorMid = 'Zuweisung: monatspreis = abo_berechnen(ta'.length;
    const midRes = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-then-2',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: textMid,
      cursorPos: cursorMid,
      language: 'de',
    });
    expect(midRes.suggestions[0]?.label).toBe('tarif');
    expect(midRes.suggestions[0]?.replaceStart).toBe(cursorMid - 2);

    // 5. Multi-word operator prefix with spaces: "Deklaration und I" -> replaces from line start!
    const multiWordOp = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n1',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Deklaration und I',
      cursorPos: 'Deklaration und I'.length,
      language: 'de',
    });
    expect(multiWordOp.analysis.phase).toBe('operator_prefix');
    expect(multiWordOp.analysis.replaceStart).toBe(0);
    expect(multiWordOp.suggestions.map((s) => s.label)).toContain(
      'Deklaration und Initialisierung:',
    );

    // 6. Subroutine node automatically prioritizes project functions AND offers subroutine operators even with empty text
    const subCtx = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n5',
      nodeType: 'subroutine',
      projectDiagrams: diagrams,
      textValue: '',
      cursorPos: 0,
      language: 'de',
    });
    expect(subCtx.analysis.phase).toBe('operator_prefix');
    expect(subCtx.suggestions[0]?.kind).toBe('function');
    expect(subCtx.suggestions[0]?.insertText).toBe('abo_berechnen()');
    expect(subCtx.suggestions[0]?.cursorOffset).toBe('abo_berechnen('.length);
    expect(subCtx.suggestions.map((s) => s.label)).toContain(
      'Deklaration und Initialisierung und Aufruf:',
    );

    // Typing "Dek" inside a subroutine offers declaration/call operators instead of nothing
    const subDeclPrefix = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n5',
      nodeType: 'subroutine',
      projectDiagrams: diagrams,
      textValue: 'Deklaration und Initialisierung und A',
      cursorPos: 'Deklaration und Initialisierung und A'.length,
      language: 'de',
    });
    expect(subDeclPrefix.analysis.phase).toBe('operator_prefix');
    expect(subDeclPrefix.analysis.replaceStart).toBe(0);
    expect(subDeclPrefix.suggestions[0]?.label).toBe(
      'Deklaration und Initialisierung und Aufruf:',
    );

    // Chaining Deklaration und Initialisierung und Aufruf inside subroutine -> suggests functions after '='
    const subDeclExpr = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n5',
      nodeType: 'subroutine',
      projectDiagrams: diagrams,
      textValue: 'Deklaration und Initialisierung und Aufruf: kosten als Dezimalzahl = abo',
      cursorPos:
        'Deklaration und Initialisierung und Aufruf: kosten als Dezimalzahl = abo'.length,
      language: 'de',
    });
    expect(subDeclExpr.analysis.phase).toBe('expression');
    expect(subDeclExpr.analysis.isCallDecl).toBe(true);
    expect(subDeclExpr.suggestions[0]?.kind).toBe('function');
    expect(subDeclExpr.suggestions[0]?.label).toBe('abo_berechnen');

    // 7. Condition node suggests logical keywords like "UND" when typing "un"
    const condCtx = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3',
      nodeType: 'if',
      projectDiagrams: diagrams,
      textValue: 'tarif == "Pro" un',
      cursorPos: 'tarif == "Pro" un'.length,
      language: 'de',
    });
    expect(condCtx.analysis.inCondition).toBe(true);
    expect(condCtx.suggestions.map((s) => s.label)).toContain('UND');

    // 8. Smart-lowercase preserves ALL_CAPS constants, types, and operator words in messy multi-line text
    const messy =
      'Deklaration und Initialisierung: MWST als Dezimalzahl = 0.19\n' +
      'Deklaration und Initialisierung: Preis als Dezimalzahl = 10\n' +
      'Ausgabe: "Preis: " + Preis * MWST';
    const cleaned = applySmartLowercaseToText(messy, new Set());
    expect(cleaned.nextText).toBe(
      'Deklaration und Initialisierung: MWST als Dezimalzahl = 0.19\n' +
        'Deklaration und Initialisierung: preis als Dezimalzahl = 10\n' +
        'Ausgabe: "Preis: " + preis * MWST',
    );
  });

  it('handles Deklaration und Initialisierung und Aufruf chaining cleanly', () => {
    const phase = analyzeCompletionPhase(
      'Deklaration und Initialisierung und Aufruf: kosten als Dezimalzahl = ',
      'sequence',
    );
    expect(phase.phase).toBe('expression');
    expect(phase.isCallDecl).toBe(true);

    const res = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-then-2',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Deklaration und Initialisierung und Aufruf: kosten als Dezimalzahl = ',
      cursorPos:
        'Deklaration und Initialisierung und Aufruf: kosten als Dezimalzahl = '.length,
      language: 'de',
    });
    expect(res.suggestions[0]?.kind).toBe('function');
    expect(res.suggestions[0]?.label).toBe('abo_berechnen');
  });

  it('disables suggestions completely when language is set to English', () => {
    const enSeq = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n3-then-2',
      nodeType: 'sequence',
      projectDiagrams: diagrams,
      textValue: 'Deklaration',
      cursorPos: 'Deklaration'.length,
      language: 'en',
    });
    expect(enSeq.suggestions).toEqual([]);

    const enSub = buildAutocompleteSuggestions({
      doc: mainDoc,
      nodeId: 'n5',
      nodeType: 'subroutine',
      projectDiagrams: diagrams,
      textValue: '',
      cursorPos: 0,
      language: 'en',
    });
    expect(enSub.suggestions).toEqual([]);
  });
});
