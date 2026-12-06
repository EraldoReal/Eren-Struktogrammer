import { afterEach, describe, expect, it } from 'vitest';
import { OPERATOR_LISTS } from '../data/operatorLists';
import type { AppSettings, CustomOperatorEntry, DiagramNode, StruktogrammDocument } from '../model/types';
import { createDefaultAppSettings } from '../model/defaults';
import { MAX_CUSTOM_OPERATORS, findSameTemplate, normalizeLine, normalizeText, sampleLine, setCustomOperators, validateOperator } from './customOperators';
import {
  activeListIds,
  addList,
  findList,
  listEntries,
  listsFor,
  migrateOperatorSettings,
  offerDefaultList,
  operatorsOf,
  operatorsPatch,
  removeList,
} from './operatorLists';
import { buildAutocompleteSuggestions } from './autocomplete';
import { convertDiagramToPython, convertProjectToPythonDetailed, translateSequenceLine } from './pythonExport';
import { collectDiagramHints } from './structogramCheck';
import { hasPython, pythonSyntaxErrors, runPython } from './testUtils/python';
import { doc, mulberry32, project, seq } from './testUtils/pythonFuzz';

afterEach(() => setCustomOperators([]));

const settings = (patch: Partial<AppSettings> = {}): AppSettings => ({ ...createDefaultAppSettings(), ...patch });
const allEntries = (): CustomOperatorEntry[] => OPERATOR_LISTS.reduce<CustomOperatorEntry[]>((all, list) => addList(all, list), []);

describe('the catalog of lists', () => {
  it('offers the dialects schools use', () => {
    expect(OPERATOR_LISTS.map((l) => l.id)).toEqual(['plain-en', 'cambridge', 'aqa', 'python-style', 'ap-csp', 'ib']);
    expect(listsFor('en')).toHaveLength(6);
    expect(listsFor('de')).toHaveLength(0);
    expect(findList('aqa')?.name).toBe('AQA GCSE');
  });

  it.each(OPERATOR_LISTS.map((l) => [l.id, l] as const))('%s is valid and consistent', (_id, list) => {
    expect(list.operators.length).toBeGreaterThan(3);
    const entries = listEntries(list);
    for (const entry of entries) {
      expect(validateOperator(entry.syntax, entry.role), entry.syntax).toEqual([]);
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.listId).toBe(list.id);
    }
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
    for (const entry of entries) expect(findSameTemplate(entry.syntax, entries, entry.id), entry.syntax).toBeUndefined();
  });

  it.each(OPERATOR_LISTS.map((l) => [l.id, l] as const))('%s: every operator understands its own example', (_id, list) => {
    setCustomOperators(listEntries(list));
    for (const entry of listEntries(list)) {
      const sample = sampleLine(entry.syntax, 'en');
      const german = normalizeLine(sample);
      expect(german, `${entry.syntax} → ${sample}`).not.toBe(sample);
      const python = translateSequenceLine(german).join('\n');
      expect(python, `${sample} → ${german}`).not.toMatch(/TODO/);
      expect(python.trim().length, sample).toBeGreaterThan(0);
    }
  });
});

describe('real programs of every dialect', () => {
  const PROGRAMS: Record<string, { lines: string[]; german: string[] }> = {
    'plain-en': {
      lines: ['Declare total as Integer = 0', 'Read limit as Integer', 'Set total to total + limit', 'Print line total', 'Declare note', 'Read name', 'Print "ok"', 'Call greet(name)', 'Call reset()', 'Return total'],
      german: ['Deklaration und Initialisierung: total als Integer = 0', 'Einlesen: limit als Integer', 'Zuweisung: total = total + limit', 'Ausgabe: total + Zeilenumbruch', 'Deklaration: note', 'Einlesen: name', 'Ausgabe: "ok"', 'Aufruf: greet(name)', 'Aufruf: reset()', 'Rückgabe: total'],
    },
    cambridge: {
      lines: ['DECLARE total : INTEGER', 'CONSTANT limit ← 10', 'total ← 0', 'total <- total + 1', 'INPUT name', 'OUTPUT total', 'CALL greet(name)', 'CALL reset', 'RETURN total', 'DECLARE price: REAL'],
      german: ['Deklaration: total als INTEGER', 'Initialisierung: limit = 10', 'Initialisierung: total = 0', 'Initialisierung: total = total + 1', 'Einlesen: name', 'Ausgabe: total', 'Aufruf: greet(name)', 'Aufruf: reset()', 'Rückgabe: total', 'Deklaration: price als REAL'],
    },
    aqa: {
      lines: ['CONSTANT limit ← 10', 'name ← USERINPUT', 'total ← 0', 'total <- total + 1', 'OUTPUT total', 'greet(name)', 'RETURN total'],
      german: ['Initialisierung: limit = 10', 'Einlesen: name', 'Initialisierung: total = 0', 'Initialisierung: total = total + 1', 'Ausgabe: total', 'Aufruf: greet(name)', 'Rückgabe: total'],
    },
    'python-style': {
      lines: ['name = input()', 'age = input("Age? ")', 'total = 0', 'total = total + 1', 'print(total)', 'greet(name)', 'return total'],
      german: ['Einlesen: name', 'Einlesen: age', 'Initialisierung: total = 0', 'Initialisierung: total = total + 1', 'Ausgabe: total', 'Aufruf: greet(name)', 'Rückgabe: total'],
    },
    'ap-csp': {
      lines: ['name ← INPUT()', 'total ← 0', 'total ← total + 1', 'DISPLAY(total)', 'DISPLAYNL(total)', 'greet(name)', 'RETURN(total)'],
      german: ['Einlesen: name', 'Initialisierung: total = 0', 'Initialisierung: total = total + 1', 'Ausgabe: total', 'Ausgabe: total + Zeilenumbruch', 'Aufruf: greet(name)', 'Rückgabe: total'],
    },
    ib: {
      lines: ['input name', 'total = 0', 'total = total + 1', 'output total', 'return total'],
      german: ['Einlesen: name', 'Initialisierung: total = 0', 'Initialisierung: total = total + 1', 'Ausgabe: total', 'Rückgabe: total'],
    },
  };
  const helpers = (): StruktogrammDocument[] => [doc('greet(name)', [seq('Ausgabe: name')], 'name'), doc('reset', [seq('Ausgabe: "reset"')])];
  const mainOf = (lines: string[]) => doc('Main', lines.map((l) => seq(l)));

  it.each(OPERATOR_LISTS.map((l) => [l.id] as const))('%s turns into the same Python as the German operators', (id) => {
    const program = PROGRAMS[id];
    setCustomOperators(listEntries(findList(id)!));
    const own = convertProjectToPythonDetailed(project([...helpers(), mainOf(program.lines)]), null);
    setCustomOperators([]);
    const german = convertProjectToPythonDetailed(project([...helpers(), mainOf(program.german)]), null);
    expect(own.code).toBe(german.code);
    expect(own.code).not.toMatch(/TODO/);
    expect(own.warnings).toEqual(german.warnings);
  });

  const TYPOS: Record<string, { setup: string[]; typo: string }> = {
    'plain-en': { setup: ['Declare total as Integer = 0'], typo: 'Print totl' },
    cambridge: { setup: ['DECLARE total : INTEGER', 'total ← 0'], typo: 'OUTPUT totl' },
    aqa: { setup: ['total ← 0'], typo: 'OUTPUT totl' },
    'python-style': { setup: ['total = 0'], typo: 'print(totl)' },
    'ap-csp': { setup: ['total ← 0'], typo: 'DISPLAY(totl)' },
    ib: { setup: ['total = 0'], typo: 'output totl' },
  };

  it.each(OPERATOR_LISTS.map((l) => [l.id] as const))('%s: correct programs raise no hints, a typo does', (id) => {
    setCustomOperators(listEntries(findList(id)!));
    const all = [...helpers(), mainOf(PROGRAMS[id].lines)];
    const main = all[all.length - 1];
    expect([...collectDiagramHints(main, all, 'en').values()].flat().map((h) => h.message)).toEqual([]);
    const { setup, typo } = TYPOS[id];
    const broken = mainOf([...setup, typo]);
    const messages = [...collectDiagramHints(broken, [broken, ...helpers()], 'en').values()].flat().map((h) => h.message);
    expect(messages, id).toEqual(['“totl” has not been declared yet. Did you mean “total”?']);
  });

  it.each(OPERATOR_LISTS.map((l) => [l.id] as const))('%s: Python that runs', (id) => {
    if (!hasPython) return;
    const program = PROGRAMS[id];
    setCustomOperators(listEntries(findList(id)!));
    const code = convertProjectToPythonDetailed(project([...helpers(), mainOf(program.lines)]), null).code;
    expect(pythonSyntaxErrors([code])).toEqual([null]);
  });

  it('keeps working when all lists are on at once', () => {
    setCustomOperators(allEntries());
    for (const [id, program] of Object.entries(PROGRAMS)) {
      const own = convertProjectToPythonDetailed(project([...helpers(), mainOf(program.lines)]), null).code;
      setCustomOperators([]);
      const german = convertProjectToPythonDetailed(project([...helpers(), mainOf(program.german)]), null).code;
      setCustomOperators(allEntries());
      expect(own, id).toBe(german);
    }
  });
});

describe.skipIf(!hasPython)('every list: the Python really runs and prints the same as the German program', () => {
  // a counting program with a function call, written once per dialect and once in German
  const RUNS: Record<string, { lines: string[]; german: string[]; whileCondition: string; body: string[]; germanBody: string[] }> = {
    'plain-en': { lines: ['Declare total as Integer = 0', 'Declare limit as Integer = 3'], german: ['Deklaration und Initialisierung: total als Integer = 0', 'Deklaration und Initialisierung: limit als Integer = 3'], whileCondition: 'total < limit', body: ['Set total to total + 1', 'Print line total', 'Call greet(total)'], germanBody: ['Zuweisung: total = total + 1', 'Ausgabe: total + Zeilenumbruch', 'Aufruf: greet(total)'] },
    cambridge: { lines: ['DECLARE total : INTEGER', 'total ← 0', 'CONSTANT limit ← 3'], german: ['Deklaration: total als INTEGER', 'Initialisierung: total = 0', 'Initialisierung: limit = 3'], whileCondition: 'total < limit', body: ['total <- total + 1', 'OUTPUT total', 'CALL greet(total)'], germanBody: ['Initialisierung: total = total + 1', 'Ausgabe: total', 'Aufruf: greet(total)'] },
    aqa: { lines: ['total ← 0', 'CONSTANT limit ← 3'], german: ['Initialisierung: total = 0', 'Initialisierung: limit = 3'], whileCondition: 'total < limit', body: ['total ← total + 1', 'OUTPUT total', 'greet(total)'], germanBody: ['Initialisierung: total = total + 1', 'Ausgabe: total', 'Aufruf: greet(total)'] },
    'python-style': { lines: ['total = 0', 'limit = 3'], german: ['Initialisierung: total = 0', 'Initialisierung: limit = 3'], whileCondition: 'total < limit', body: ['total = total + 1', 'print(total)', 'greet(total)'], germanBody: ['Initialisierung: total = total + 1', 'Ausgabe: total', 'Aufruf: greet(total)'] },
    'ap-csp': { lines: ['total ← 0', 'limit ← 3'], german: ['Initialisierung: total = 0', 'Initialisierung: limit = 3'], whileCondition: 'total < limit', body: ['total ← total + 1', 'DISPLAYNL(total)', 'greet(total)'], germanBody: ['Initialisierung: total = total + 1', 'Ausgabe: total + Zeilenumbruch', 'Aufruf: greet(total)'] },
    ib: { lines: ['total = 0', 'limit = 3'], german: ['Initialisierung: total = 0', 'Initialisierung: limit = 3'], whileCondition: 'total < limit', body: ['total = total + 1', 'output total', 'greet(total)'], germanBody: ['Initialisierung: total = total + 1', 'Ausgabe: total', 'Aufruf: greet(total)'] },
  };
  const greet = () => doc('greet(n)', [seq('Ausgabe: "ok " + n')], 'n');
  const mainDoc = (lines: string[], cond: string, body: string[]) =>
    doc('Main', [...lines.map((l) => seq(l)), { id: `w-${lines.length}`, type: 'while', text: cond, body: body.map((l) => seq(l)) } as DiagramNode]);

  it.each(OPERATOR_LISTS.map((l) => [l.id] as const))('%s', (id) => {
    const run = RUNS[id];
    setCustomOperators(listEntries(findList(id)!));
    const own = convertProjectToPythonDetailed(project([greet(), mainDoc(run.lines, run.whileCondition, run.body)]), null).code;
    setCustomOperators([]);
    const german = convertProjectToPythonDetailed(project([greet(), mainDoc(run.german, run.whileCondition, run.germanBody)]), null).code;
    const ownResult = runPython(own);
    const germanResult = runPython(german);
    expect(ownResult.status, ownResult.stderr).toBe(0);
    expect(ownResult.stdout.trim().length).toBeGreaterThan(0);
    expect(ownResult.stdout).toBe(germanResult.stdout);
    expect(ownResult.stdout).toContain('ok 3');
  });

  it('reads input in every dialect that has an input command', () => {
    const INPUTS: Record<string, string[]> = {
      'plain-en': ['Read name', 'Print name'],
      cambridge: ['INPUT name', 'OUTPUT name'],
      aqa: ['name ← USERINPUT', 'OUTPUT name'],
      'python-style': ['name = input()', 'print(name)'],
      'ap-csp': ['name ← INPUT()', 'DISPLAYNL(name)'],
      ib: ['input name', 'output name'],
    };
    for (const list of OPERATOR_LISTS) {
      setCustomOperators(listEntries(list));
      const code = convertDiagramToPython(doc('Main', INPUTS[list.id].map((l) => seq(l))));
      const result = runPython(code, 'Eren\n');
      expect(result.status, `${list.id}: ${result.stderr}`).toBe(0);
      expect(result.stdout.trim(), list.id).toBe('Eren');
    }
  });
});

describe('lists belong to the language', () => {
  it('keeps German where it always was and gives every language its own list', () => {
    const base = settings({ language: 'de', customOperators: [{ id: 'g', title: 'Setzen', syntax: 'Setze {name} auf {value}', role: 'assignment' }] });
    expect(operatorsOf(base).map((o) => o.id)).toEqual(['g']);
    const english = { ...base, language: 'en' as const, operatorsByLanguage: { en: listEntries(OPERATOR_LISTS[0]) } };
    expect(operatorsOf(english)[0].listId).toBe('plain-en');
    expect(operatorsOf({ ...english, language: 'de' }).map((o) => o.id)).toEqual(['g']);
    expect(operatorsOf(settings({ language: 'en' }))).toEqual([]);
  });

  it('writes to the list of the language that is set', () => {
    const entry = listEntries(OPERATOR_LISTS[0]).slice(0, 1);
    expect(operatorsPatch(settings({ language: 'de' }), entry)).toEqual({ customOperators: entry });
    const en = operatorsPatch(settings({ language: 'en', operatorsByLanguage: { en: [] } }), entry);
    expect(en).toEqual({ operatorsByLanguage: { en: entry } });
    expect('customOperators' in en).toBe(false);
  });

  it('adds and removes lists without doubles and without touching own operators', () => {
    const own: CustomOperatorEntry = { id: 'mine', title: 'Mine', syntax: 'Do {name}', role: 'declaration' };
    let current = addList([own], OPERATOR_LISTS[0]);
    expect(activeListIds(current)).toEqual(['plain-en']);
    expect(addList(current, OPERATOR_LISTS[0])).toEqual(current);
    current = addList(current, OPERATOR_LISTS[1]);
    expect(activeListIds(current)).toEqual(['plain-en', 'cambridge']);
    current = removeList(current, 'plain-en');
    expect(activeListIds(current)).toEqual(['cambridge']);
    expect(current.find((o) => o.id === 'mine')).toBeDefined();
    expect(removeList(current, 'unknown')).toEqual(current);
  });

  it('skips a command that two lists share', () => {
    const both = addList(addList([], OPERATOR_LISTS[2]), OPERATOR_LISTS[1]);
    expect(both.filter((o) => o.syntax === '{name} ← {value}')).toHaveLength(1);
    expect(both.find((o) => o.syntax === '{name} ← {value}')?.listId).toBe('aqa');
  });

  it('never goes beyond the limit', () => {
    const filler = Array.from({ length: MAX_CUSTOM_OPERATORS - 3 }, (_, i): CustomOperatorEntry => ({ id: `f${i}`, title: `F${i}`, syntax: `Word${i} {name}`, role: 'declaration' }));
    expect(addList(filler, OPERATOR_LISTS[0]).length).toBe(MAX_CUSTOM_OPERATORS);
  });

  it('offers the default list to English once', () => {
    const fresh = offerDefaultList(settings({ language: 'en' }), false);
    expect(activeListIds(operatorsOf(fresh))).toEqual(['plain-en']);
    expect(offerDefaultList(settings({ language: 'de' }), false)).toEqual(settings({ language: 'de' }));
    expect(operatorsOf(offerDefaultList(settings({ language: 'en', operatorsByLanguage: { en: [] } }), false))).toEqual([]);
    expect(offerDefaultList(settings({ language: 'en' }), true).operatorsByLanguage).toBeUndefined();
    expect(offerDefaultList(fresh, false)).toBe(fresh);
  });

  it('moves what development builds stored in the German list', () => {
    const moved = listEntries(OPERATOR_LISTS[0]);
    const legacy = settings({ language: 'en', customOperators: moved, starterSetOffered: true });
    const migrated = migrateOperatorSettings(legacy);
    expect(migrated.customOperators).toEqual([]);
    expect(migrated.operatorsByLanguage?.en).toEqual(moved);
    expect('starterSetOffered' in migrated).toBe(false);
    const clean = settings({ language: 'de' });
    expect(migrateOperatorSettings(clean)).toBe(clean);
  });
});

describe('suggestions of a list', () => {
  it('offer the commands of the dialect', () => {
    setCustomOperators(listEntries(findList('cambridge')!));
    const base = doc('Main', [seq('DECLARE total : INTEGER'), seq('')]);
    const ask = (text: string) =>
      buildAutocompleteSuggestions({ doc: base, nodeId: base.nodes[1].id, nodeType: 'sequence', projectDiagrams: [base], textValue: text, cursorPos: text.length, language: 'en' }).suggestions;
    expect(ask('OUT').map((s) => s.insertText)).toEqual(['OUTPUT ']);
    expect(ask('DECLARE x : ').map((s) => s.label)).toContain('Integer');
    expect(ask('INPUT t').map((s) => s.label)).toEqual(['total']);
    expect(ask('tot').map((s) => s.label)).toEqual(['total']); // a variable that starts like that
    expect(ask('total').map((s) => s.insertText)).toEqual([' ← ', ' <- ']); // known variable: the arrow is next
    expect(ask('x').map((s) => s.insertText)).toEqual([]); // an unknown word is not guessed to be a variable
  });
});

// ---------------------------------------------------------------------------
// Stress
// ---------------------------------------------------------------------------

describe('stress: patterns and speed', () => {
  const timed = (fn: () => void) => {
    const start = performance.now();
    fn();
    return performance.now() - start;
  };

  it('survives adversarial lines without backtracking blow-ups', () => {
    setCustomOperators(allEntries());
    const evil = [
      `Set a${'['.repeat(400)} to 1`,
      `Set a${'[x'.repeat(400)} to 1`,
      `Set ${'a,'.repeat(400)} to 1`,
      `Set ${'a.'.repeat(400)}b to 1`,
      `DECLARE ${'a'.repeat(5000)} : ${'b'.repeat(5000)}`,
      `x ← ${'('.repeat(2000)}`,
      `${' '.repeat(5000)}!`,
      `Declare x as ${'Integer '.repeat(500)}`,
      `CALL f(${'('.repeat(1000)}`,
      `a${'[[]'.repeat(500)}`,
      `${'a['.repeat(300)}${']'.repeat(300)} ← 1`,
      `${'"'.repeat(3000)}; ${';'.repeat(3000)}`,
    ];
    for (const line of evil) expect(timed(() => normalizeLine(line)), line.slice(0, 40)).toBeLessThan(150);
  });

  it('is fast with many operators and big texts', () => {
    const many: CustomOperatorEntry[] = Array.from({ length: MAX_CUSTOM_OPERATORS }, (_, i) => ({
      id: `m${i}`,
      title: `M${i}`,
      syntax: i % 2 ? `Cmd${i} {name} to {value}` : `Cmd${i} {value}`,
      role: i % 2 ? 'assignment' : 'output',
    }));
    setCustomOperators(many);
    const text = Array.from({ length: 300 }, (_, i) => (i % 3 ? `Cmd${i % 100} x${i} to ${i} + y` : `unrelated line number ${i} with some words`)).join('\n');
    expect(timed(() => normalizeText(text))).toBeLessThan(300);
    const big = doc('Big', Array.from({ length: 200 }, (_, i) => seq(`Cmd${i % 100} v${i} to ${i}`)));
    expect(timed(() => convertDiagramToPython(big))).toBeLessThan(2000);
  });

  it('completes a very long typed line quickly', () => {
    setCustomOperators(allEntries());
    const base = doc('Main', [seq('')]);
    const text = `DECLARE ${'a, '.repeat(300)}b : `;
    const ms = timed(() => buildAutocompleteSuggestions({ doc: base, nodeId: base.nodes[0].id, nodeType: 'sequence', projectDiagrams: [base], textValue: text, cursorPos: text.length, language: 'en' }));
    expect(ms).toBeLessThan(300);
  });
});

describe('stress: random input', () => {
  const PIECES = ['Declare', 'DECLARE', 'Set', 'to', 'as', 'Integer', 'x', 'total', 'a[0]', 'a[i + 1]', '←', '<-', '=', ':', '(', ')', ',', ';', '"', '"text"', '5', '1.5', '12f', 'CALL', 'OUTPUT', 'INPUT', 'print', 'Print line', 'RETURN', 'USERINPUT', 'input()', 'DISPLAY(', '\n', ' ', '  ', '.', '[', ']', '{name}', 'ä', 'ß'];
  const randomLine = (rnd: () => number) => Array.from({ length: 1 + Math.floor(rnd() * 12) }, () => PIECES[Math.floor(rnd() * PIECES.length)]).join(rnd() < 0.7 ? ' ' : '');

  it('never throws and always returns text, for every combination of lists', () => {
    const rnd = mulberry32(2024);
    const combos: CustomOperatorEntry[][] = [];
    for (let mask = 0; mask < 1 << OPERATOR_LISTS.length; mask++) {
      combos.push(OPERATOR_LISTS.reduce<CustomOperatorEntry[]>((all, list, i) => (mask & (1 << i) ? addList(all, list) : all), []));
    }
    for (const combo of combos) {
      setCustomOperators(combo);
      for (let i = 0; i < 120; i++) {
        const line = randomLine(rnd);
        const out = normalizeText(line);
        expect(typeof out).toBe('string');
        expect(normalizeText(out), `idempotent: ${JSON.stringify(line)}`).toBe(out);
      }
    }
  });

  it('keeps the converter, the checks and the suggestions alive on random diagrams', () => {
    const rnd = mulberry32(7);
    setCustomOperators(allEntries());
    const codes: string[] = [];
    for (let n = 0; n < 400; n++) {
      const nodes: DiagramNode[] = Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => {
        const kind = Math.floor(rnd() * 4);
        if (kind === 0) return { id: `w${n}-${Math.floor(rnd() * 1e6)}`, type: 'while', text: randomLine(rnd), body: [seq(randomLine(rnd))] } as DiagramNode;
        return seq(randomLine(rnd));
      });
      const d = doc(`T${n}`, nodes);
      const result = convertDiagramToPython(d);
      codes.push(result);
      collectDiagramHints(d, [d], 'en');
      const last = d.nodes[d.nodes.length - 1];
      const typed = randomLine(rnd);
      buildAutocompleteSuggestions({ doc: d, nodeId: last.id, nodeType: 'sequence', projectDiagrams: [d], textValue: typed, cursorPos: typed.length, language: 'en' });
    }
    if (hasPython) {
      const errors = pythonSyntaxErrors(codes);
      expect(errors.filter(Boolean).slice(0, 5)).toEqual([]);
    }
  });

  it('leaves German lines alone when a language list is active', () => {
    setCustomOperators(allEntries());
    const german = ['Deklaration: summe als Ganzzahl', 'Zuweisung: summe = summe + 1', 'Ausgabe: summe', 'Einlesen: n', 'Rückgabe: summe', 'Aufruf: berechne(a, b)', 'Deklaration und Initialisierung: x als Dezimalzahl = 3,5'];
    for (const line of german) expect(normalizeLine(line), line).toBe(line);
  });
});
