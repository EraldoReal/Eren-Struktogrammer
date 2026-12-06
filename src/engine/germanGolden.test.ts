/**
 * The German version must stay exactly as it is. This test runs a large fixed corpus (random diagrams, all
 * school operators, every typed prefix of them) through the converter, the checks and the suggestions and
 * compares a hash of every result with the one recorded from release v3.2.0 (before own operators existed).
 *
 * To record again from a release tree: GOLDEN_WRITE=1 npx vitest run src/engine/germanGolden.test.ts
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { DiagramNode, StruktogrammDocument } from '../model/types.ts';
import { buildAutocompleteSuggestions } from './autocomplete.ts';
import { convertDiagramToPythonDetailed, convertProjectToPythonDetailed, translateSequenceLine } from './pythonExport.ts';
import { checkNodeHints, collectDiagramHints } from './structogramCheck.ts';
import { call, doc, forN, iff, mulberry32, mutate, project, randomDoc, seq, VALID_CONDITIONS, VALID_HEADERS, VALID_STATEMENTS, whileN } from './testUtils/pythonFuzz.ts';
import { collectAllScopes, collectVariablesInScope } from './variableContext.ts';
import { collectDiagramWarnings, findUnknownVariablesInText } from './variableCheck.ts';

const env: Record<string, string | undefined> = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
const FIXTURE = new URL('./__golden__/german-v3.2.0.json', import.meta.url).pathname;
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value) ?? 'undefined').digest('hex').slice(0, 16);

function buildCases(): Record<string, string> {
  const out: Record<string, string> = {};
  const add = (name: string, value: unknown) => {
    out[name] = hash(value);
  };

  // 1. random diagrams: Python, warnings, hints, variables
  for (let seed = 1; seed <= 250; seed++) {
    const d = randomDoc(mulberry32(seed));
    const helper = doc('helfer(a)', [seq('Rückgabe: a')]);
    add(`py:${seed}`, convertDiagramToPythonDetailed(d));
    add(`project:${seed}`, convertProjectToPythonDetailed(project([helper, d]), null));
    add(`warnings:${seed}`, [...collectDiagramWarnings(d, [d, helper]).entries()]);
    add(`hints:${seed}`, [...collectDiagramHints(d, [d, helper]).entries()]);
    add(`scopes:${seed}`, [...collectAllScopes(d).entries()].map(([k, v]) => [k, [...v]]));
  }

  // 2. every statement, condition and header, plain and mutated
  const rnd = mulberry32(99);
  const texts = [...VALID_STATEMENTS, ...VALID_CONDITIONS, ...VALID_HEADERS];
  texts.forEach((t, i) => {
    add(`line:${i}`, translateSequenceLine(t));
    add(`unknown:${i}`, ['sequence', 'if', 'while', 'for'].map((type) => findUnknownVariablesInText(t, type as DiagramNode['type'], new Set(['x', 'a', 'summe']), new Set(['berechne']))));
    for (let m = 0; m < 3; m++) add(`mutated:${i}:${m}`, translateSequenceLine(mutate(rnd, t)));
  });

  // 3. live editing: hints and suggestions for every typed prefix
  const base: StruktogrammDocument = doc('Hauptprogramm', [
    seq('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
    seq('Deklaration: namen als Zeichenkette'),
    seq('Einlesen: zahl als Dezimalzahl'),
    forN('Zähle i von 0 bis 9', [seq('Zuweisung: summe = summe + i')]),
    iff('summe > 10', [seq('Ausgabe: summe')], [seq('Ausgabe: "klein"')]),
    whileN('summe < 100', [seq('')]),
    call(''),
  ]);
  const helper = doc('berechne(a, b)', [seq('Rückgabe: a + b')]);
  const target = (base.nodes[5] as { body: DiagramNode[] }).body[0];
  const callNode = base.nodes[6];
  for (const [i, text] of texts.entries()) {
    for (let cut = 0; cut <= text.length; cut += text.length > 24 ? 2 : 1) {
      const typed = text.slice(0, cut);
      add(`suggest:${i}:${cut}`, buildAutocompleteSuggestions({ doc: base, nodeId: target.id, nodeType: 'sequence', projectDiagrams: [base, helper], textValue: typed, cursorPos: typed.length, language: 'de' }));
    }
    add(`live:${i}`, checkNodeHints(base, target.id, 'sequence', text, [base, helper]));
    add(`suggest-call:${i}`, buildAutocompleteSuggestions({ doc: base, nodeId: callNode.id, nodeType: 'subroutine', projectDiagrams: [base, helper], textValue: text.slice(0, 6), cursorPos: 6, language: 'de' }));
  }
  // the suggestions stay off in English without own operators
  for (const text of ['Dekl', 'Zuw', 'Ausgabe: s']) {
    add(`suggest-en:${text}`, buildAutocompleteSuggestions({ doc: base, nodeId: target.id, nodeType: 'sequence', projectDiagrams: [base], textValue: text, cursorPos: text.length, language: 'en' }));
  }
  add('scope-last', collectVariablesInScope(base, callNode.id));
  return out;
}

describe('German stays exactly as in v3.2.0', () => {
  const current = buildCases();

  it('has a corpus that is large enough to mean something', () => {
    expect(Object.keys(current).length).toBeGreaterThan(3000);
  });

  it('matches the recorded results of the release', () => {
    if (env.GOLDEN_WRITE) {
      mkdirSync(dirname(FIXTURE), { recursive: true });
      writeFileSync(FIXTURE, JSON.stringify(current));
      return;
    }
    expect(existsSync(FIXTURE)).toBe(true);
    const recorded = JSON.parse(readFileSync(FIXTURE, 'utf8')) as Record<string, string>;
    expect(Object.keys(current).sort()).toEqual(Object.keys(recorded).sort());
    const different = Object.keys(recorded).filter((name) => recorded[name] !== current[name]);
    expect(different).toEqual([]);
  });
});
