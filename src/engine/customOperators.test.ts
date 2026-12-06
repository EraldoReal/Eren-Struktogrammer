import { OPERATOR_LISTS } from '../data/operatorLists';
import { listEntries } from './operatorLists';
import { afterEach, describe, expect, it } from 'vitest';
import type { CustomOperatorEntry, DiagramNode, OperatorRole, StruktogrammDocument } from '../model/types';
import { buildAutocompleteSuggestions } from './autocomplete';
import {
  ROLE_SLOTS,
  OPERATOR_ROLES,
  activeCustomOperators,
  applyCustomOperators,
  consumeLiteral,
  matchLine,
  normalizeLine,
  normalizeText,
  parseTemplate,
  placeholderWords,
  sampleLine,
  setCustomOperators,
  validateOperator,
  findSameTemplate,
  MAX_CUSTOM_OPERATORS,
} from './customOperators';
import { PYTHON_OPERATOR_EXAMPLE_DIAGRAM, convertDiagramToPython } from './pythonExport';
import { collectDiagramHints } from './structogramCheck';
import { collectDiagramWarnings } from './variableCheck';
import { collectVariablesInScope } from './variableContext';

const op = (syntax: string, role: OperatorRole, id = syntax): CustomOperatorEntry => ({ id, title: id, syntax, role });
const doc = (nodes: DiagramNode[], name = 'Test'): StruktogrammDocument => ({ id: name, name, x: 0, y: 0, zIndex: 1, nodes });
const seq = (id: string, text: string): DiagramNode => ({ id, type: 'sequence', text });

afterEach(() => setCustomOperators([]));

describe('templates', () => {
  it('splits text and placeholders', () => {
    expect(parseTemplate('Declare {name} as {type}').tokens).toEqual([
      { lit: 'Declare ' },
      { ph: 'name' },
      { lit: ' as ' },
      { ph: 'type' },
    ]);
    expect(parseTemplate('Call {function}({arguments})').tokens).toHaveLength(5);
  });

  it('reports every kind of mistake', () => {
    const codes = (syntax: string, role?: OperatorRole) => validateOperator(syntax, role).map((p) => p.code);
    expect(codes('', 'output')).toEqual(['empty', 'missing']);
    expect(codes('Print {value', 'output')).toContain('unclosed');
    expect(codes('Print {wert}', 'output')).toContain('unknown');
    expect(codes('Print {value} {value}', 'output')).toContain('duplicate');
    expect(codes('Set {name}{value}', 'assignment')).toContain('adjacent');
    expect(codes('{name} {value}', 'assignment')).toContain('noKeyword');
    expect(codes('Print line', 'output')).toEqual(['missing']);
    expect(codes('Print {value} as {type}', 'output')).toEqual(['notAllowed']);
    expect(codes('Print {value}', 'output')).toEqual([]);
    expect(codes('anything {goes', undefined)).toEqual([]); // plain text is never checked
  });

  it('knows what every role needs', () => {
    expect(OPERATOR_ROLES).toHaveLength(9);
    for (const role of OPERATOR_ROLES) expect(ROLE_SLOTS[role].required.length).toBeGreaterThan(0);
  });

  it('ignores operators with a mistake or without a role', () => {
    setCustomOperators([op('Print', 'output'), { id: 'p', title: 'p', syntax: 'plain {text}' }]);
    expect(normalizeLine('Print')).toBe('Print');
    expect(normalizeLine('plain {text}')).toBe('plain {text}');
  });
});

describe('rewriting into the built-in operators', () => {
  const cases: [OperatorRole, string, string, string][] = [
    ['declaration', 'Declare {name} as {type}', 'Declare counter as Integer', 'Deklaration: counter als Integer'],
    ['declaration', 'Declare {name}', 'Declare counter', 'Deklaration: counter'],
    ['init', 'Initialize {name} with {value}', 'Initialize total with 0', 'Initialisierung: total = 0'],
    ['declinit', 'Declare {name} as {type} = {value}', 'Declare total as Decimal = 1.5', 'Deklaration und Initialisierung: total als Decimal = 1.5'],
    ['assignment', 'Set {name} to {value}', 'Set total to total + 1', 'Zuweisung: total = total + 1'],
    ['input', 'Read {name} as {type}', 'Read age as Integer', 'Einlesen: age als Integer'],
    ['input', 'Read {name}', 'Read age', 'Einlesen: age'],
    ['output', 'Print {value}', 'Print "Hello" + name', 'Ausgabe: "Hello" + name'],
    ['outputln', 'Print line {value}', 'Print line total', 'Ausgabe: total + Zeilenumbruch'],
    ['return', 'Return {value}', 'Return total * 2', 'Rückgabe: total * 2'],
    ['call', 'Call {function}({arguments})', 'Call greet(name, 3)', 'Aufruf: greet(name, 3)'],
    ['call', 'Call {function}({arguments})', 'Call reset()', 'Aufruf: reset()'],
  ];
  it.each(cases)('%s: %s', (role, syntax, line, expected) => {
    setCustomOperators([op(syntax, role)]);
    expect(normalizeLine(line)).toBe(expected);
  });

  it('is not case sensitive and forgives extra blanks', () => {
    setCustomOperators([op('Set {name} to {value}', 'assignment')]);
    expect(normalizeLine('  set   x   TO   5 ')).toBe('  Zuweisung: x = 5');
    expect(normalizeLine('Set x to')).toBe('Set x to');
  });

  it('handles array elements, name lists and values containing the fixed words', () => {
    setCustomOperators([op('Set {name} to {value}', 'assignment'), op('Declare {name} as {type}', 'declaration')]);
    expect(normalizeLine('Set feld[i + 1] to feld[i]')).toBe('Zuweisung: feld[i + 1] = feld[i]');
    expect(normalizeLine('Set text to "go to bed"')).toBe('Zuweisung: text = "go to bed"');
    expect(normalizeLine('Declare a, b as Integer')).toBe('Deklaration: a, b als Integer');
    expect(normalizeLine('Declare a b as Integer')).toBe('Declare a b as Integer'); // not a valid name list
  });

  it('prefers the template with more fixed text', () => {
    setCustomOperators([op('Declare {name} as {type}', 'declaration', 'a'), op('Declare {name} as {type} = {value}', 'declinit', 'b')]);
    expect(normalizeLine('Declare x as Integer = 5')).toBe('Deklaration und Initialisierung: x als Integer = 5');
    expect(normalizeLine('Declare x as Integer')).toBe('Deklaration: x als Integer');
  });

  it('rewrites each line and each statement of a text', () => {
    setCustomOperators([op('Set {name} to {value}', 'assignment'), op('Print {value}', 'output')]);
    expect(normalizeText('Set a to 1\nzuweisung: b = 2\nPrint a; Set c to 3')).toBe(
      'Zuweisung: a = 1\nzuweisung: b = 2\nAusgabe: a; Zuweisung: c = 3',
    );
    expect(normalizeText('Print "a; b"')).toBe('Ausgabe: "a; b"');
    expect(normalizeText('')).toBe('');
  });

  it('leaves everything alone without operators', () => {
    const text = 'Zuweisung: a = 1\nAusgabe: a';
    expect(normalizeText(text)).toBe(text);
    const d = doc([seq('1', text)]);
    expect(applyCustomOperators(d)).toBe(d);
  });

  it('works in German, too', () => {
    setCustomOperators([op('Setze {name} auf {value}', 'assignment'), op('Zeige {value}', 'output')]);
    expect(normalizeText('Setze summe auf summe + 1\nZeige summe')).toBe('Zuweisung: summe = summe + 1\nAusgabe: summe');
  });

  it('gives a sample line and readable placeholder words', () => {
    expect(sampleLine('Declare {name} as {type}', 'en')).toBe('Declare x as Integer');
    expect(sampleLine('Setze {name} auf {value}', 'de')).toBe('Setze x auf 5');
    expect(placeholderWords('Declare {name} as {type}', 'en')).toBe('Declare variable as datatype');
    expect(placeholderWords('Setze {name} auf {value}', 'de')).toBe('Setze variable auf wert');
    expect(placeholderWords('Rufe {function}({arguments})', 'de')).toBe('Rufe methode(parameter)');
    expect(matchLine('Declare x as Integer')).toBeNull(); // nothing active
  });
});

describe('review findings', () => {
  it('finds names with nested brackets and dots', () => {
    setCustomOperators([op('Set {name} to {value}', 'assignment')]);
    expect(normalizeLine('Set arr[a[0]] to 5')).toBe('Zuweisung: arr[a[0]] = 5');
    expect(normalizeLine('Set arr[i][j + 1] to 5')).toBe('Zuweisung: arr[i][j + 1] = 5');
    expect(normalizeLine('Set person.age to 5')).toBe('Zuweisung: person.age = 5');
    expect(normalizeLine('Set a.b[0].c, d to 5')).toBe('Zuweisung: a.b[0].c, d = 5');
  });

  it('forgives blanks next to punctuation', () => {
    setCustomOperators([op('DECLARE {name} : {type}', 'declaration'), op('{name} <- {value}', 'init')].map((o, i) => (i === 1 ? { ...o, syntax: 'LET {name} <- {value}' } : o)));
    expect(normalizeLine('DECLARE total : INTEGER')).toBe('Deklaration: total als INTEGER');
    expect(normalizeLine('declare total: INTEGER')).toBe('Deklaration: total als INTEGER');
    expect(normalizeLine('DECLARE total :INTEGER')).toBe('Deklaration: total als INTEGER');
    expect(normalizeLine('LET x<-5')).toBe('Initialisierung: x = 5');
    expect(normalizeLine('DECLARETOTAL : INTEGER')).toBe('DECLARETOTAL : INTEGER'); // a word needs its blank
  });

  it('notices two operators with the same template', () => {
    const a = op('Set {name} to {value}', 'assignment', 'a');
    expect(findSameTemplate('set  {name}  TO {value}', [a])?.id).toBe('a');
    expect(findSameTemplate('Set {name} to {value}', [a], 'a')).toBeUndefined(); // editing itself
    expect(findSameTemplate('Set {value} to {name}', [a])).toBeUndefined();
    expect(findSameTemplate('Print {value}', [a])).toBeUndefined();
    expect(MAX_CUSTOM_OPERATORS).toBe(100);
  });
});

describe('review findings, second round', () => {
  it('does not split inside single quotes, but keeps apostrophes inside words as text', () => {
    setCustomOperators([op('Print {value}', 'output'), op('Set {name} to {value}', 'assignment')]);
    expect(normalizeLine("Print 'a;b'")).toBe("Ausgabe: 'a;b'");
    expect(normalizeLine('Print "a;b"')).toBe('Ausgabe: "a;b"');
    expect(normalizeLine('Print „a;b“')).toBe('Ausgabe: „a;b“');
    expect(normalizeLine("Print x; Set y to 2")).toBe('Ausgabe: x; Zuweisung: y = 2');
    expect(normalizeLine("Print don't; Set y to 2")).toBe('Ausgabe: don\'t; Zuweisung: y = 2');
  });

  it('follows a changed order of the operators', () => {
    const a = op('Say {value}', 'output', 'a');
    const b = op('Say hello {value}', 'output', 'b');
    setCustomOperators([a, b]);
    expect(activeCustomOperators().map((o) => o.index)).toEqual([1, 0]);
    setCustomOperators([b, a]);
    expect(activeCustomOperators().map((o) => o.index)).toEqual([0, 1]);
  });
});

describe('the whole diagram', () => {
  const english = [
    ...listEntries(OPERATOR_LISTS[0]),
  ];
  const nodes = [
    seq('n1', 'Declare total as Integer = 0'),
    seq('n2', 'Read limit as Integer'),
    {
      id: 'n3',
      type: 'while',
      text: 'total < limit',
      body: [seq('n4', 'Set total to total + 1'), seq('n5', 'Print line total')],
    } as DiagramNode,
    seq('n6', 'Print "done"'),
  ];
  const built = doc(nodes);

  it('translates English operators to the same Python as the German ones', () => {
    const german = doc([
      seq('n1', 'Deklaration und Initialisierung: total als Integer = 0'),
      seq('n2', 'Einlesen: limit als Integer'),
      {
        id: 'n3',
        type: 'while',
        text: 'total < limit',
        body: [seq('n4', 'Zuweisung: total = total + 1'), seq('n5', 'Ausgabe: total + Zeilenumbruch')],
      } as DiagramNode,
      seq('n6', 'Ausgabe: "done"'),
    ]);
    const expected = convertDiagramToPython(german);
    expect(convertDiagramToPython(built)).not.toBe(expected); // without operators the English lines stay untranslated
    setCustomOperators(english);
    expect(convertDiagramToPython(built)).toBe(expected);
    expect(expected).toContain('total = 0');
  });

  it('translates calls to other structograms', () => {
    setCustomOperators(english);
    const helper = { ...doc([seq('h1', 'Print "hi"')], 'sagHallo'), parameterList: '' };
    const main = doc([seq('m1', 'Call sagHallo()')], 'Main');
    const german = doc([seq('m1', 'Aufruf: sagHallo()')], 'Main');
    const py = convertDiagramToPython(main);
    setCustomOperators([]);
    expect(py).toContain('sagHallo()');
    expect(helper.name).toBe('sagHallo');
    expect(py).toBe(convertDiagramToPython(german));
  });

  it('knows the variables that own operators create', () => {
    setCustomOperators(english);
    const names = collectVariablesInScope(built, 'n6').map((v) => v.name);
    expect(names).toEqual(expect.arrayContaining(['total', 'limit']));
  });

  it('does not report variables that own operators created, but still unknown ones', () => {
    setCustomOperators(english);
    expect(collectDiagramWarnings(built, [built]).size).toBe(0);
    const broken = doc([seq('a', 'Declare x as Integer'), seq('b', 'Set x to y + 1')]);
    expect([...collectDiagramWarnings(broken, [broken]).values()].flatMap((w) => w.unknownNames)).toEqual(['y']);
  });

  it('feeds the type hints', () => {
    setCustomOperators(english);
    const typed = doc([seq('a', 'Declare age as Integer = "ten"')]);
    expect(collectDiagramHints(typed, [typed]).get('a')?.some((h) => h.kind === 'typeMismatch')).toBe(true);
  });

  it('is switched off again by an empty list (exam mode)', () => {
    setCustomOperators(english);
    setCustomOperators([]);
    expect(applyCustomOperators(built)).toBe(built);
  });

  it('caches per diagram and notices changed operators', () => {
    setCustomOperators(english);
    const a = applyCustomOperators(built);
    expect(applyCustomOperators(built)).toBe(a);
    setCustomOperators([op('Print {value}', 'output')]);
    expect(applyCustomOperators(built)).not.toBe(a);
  });
});

describe('the German version stays as it is', () => {
  const ownGerman = [op('Setze {name} auf {value}', 'assignment'), op('Zeige {value}', 'output'), op('Lege {name} an als {type}', 'declaration')];

  it('converts the built-in example exactly as before, whatever own operators exist', () => {
    const before = convertDiagramToPython(PYTHON_OPERATOR_EXAMPLE_DIAGRAM);
    setCustomOperators(ownGerman);
    expect(convertDiagramToPython(PYTHON_OPERATOR_EXAMPLE_DIAGRAM)).toBe(before);
    expect(applyCustomOperators(PYTHON_OPERATOR_EXAMPLE_DIAGRAM)).toBe(PYTHON_OPERATOR_EXAMPLE_DIAGRAM);
  });

  it('keeps variables, warnings and hints of built-in lines the same', () => {
    const d = doc([seq('a', 'Deklaration: summe als Ganzzahl'), seq('b', 'Zuweisung: summe = summe + zahl'), seq('c', 'Ausgabe: summe')]);
    const snapshot = () => ({
      vars: collectVariablesInScope(d, 'c').map((v) => v.name),
      warnings: [...collectDiagramWarnings(d, [d]).entries()],
      hints: [...collectDiagramHints(d, [d]).entries()],
    });
    const before = snapshot();
    setCustomOperators(ownGerman);
    expect(snapshot()).toEqual(before);
  });

  it('lets a German own operator do the same as the built-in one', () => {
    const builtin = doc([seq('a', 'Deklaration: n als Ganzzahl'), seq('b', 'Zuweisung: n = 3'), seq('c', 'Ausgabe: n')]);
    const own = doc([seq('a', 'Lege n an als Ganzzahl'), seq('b', 'Setze n auf 3'), seq('c', 'Zeige n')]);
    const expected = convertDiagramToPython(builtin);
    setCustomOperators(ownGerman);
    expect(convertDiagramToPython(own)).toBe(expected);
    expect(collectDiagramWarnings(own, [own]).size).toBe(0);
  });
});

describe('typing', () => {
  it('compares fixed text with typed text', () => {
    expect(consumeLiteral('Declare ', 'Declare x')).toEqual({ status: 'full', used: 8 });
    expect(consumeLiteral('Declare ', 'dec')).toEqual({ status: 'partial', litIndex: 3 });
    expect(consumeLiteral('Declare ', 'Declare')).toEqual({ status: 'partial', litIndex: 7 });
    expect(consumeLiteral(' as ', ' a')).toEqual({ status: 'partial', litIndex: 2 });
    expect(consumeLiteral('Declare ', 'Set')).toEqual({ status: 'no' });
  });

  // the commands with a type: they create the variable, so no variable is offered for the name
  const english = listEntries(OPERATOR_LISTS[0]).filter((o) => !o.title.includes('no type'));
  const base = doc([seq('a', 'Declare count as Integer'), seq('b', '')]);
  const suggest = (text: string, language: 'de' | 'en' = 'en', nodeType: DiagramNode['type'] = 'sequence') =>
    buildAutocompleteSuggestions({ doc: base, nodeId: 'b', nodeType, projectDiagrams: [base], textValue: text, cursorPos: text.length, language });
  const labels = (text: string, language: 'de' | 'en' = 'en') => suggest(text, language).suggestions.map((s) => s.insertText);

  it('offers own operators while typing a keyword – in English, too', () => {
    setCustomOperators(english);
    const found = suggest('Dec').suggestions;
    expect(found.map((s) => s.insertText)).toEqual(['Declare ', 'Declare ']);
    expect(found[0].replaceStart).toBe(0);
    expect(suggest('P').suggestions.map((s) => s.label)).toEqual(['Print {value}', 'Print line {value}']);
    expect(suggest('').suggestions).toEqual([]);
    expect(suggest('Xyz').suggestions).toEqual([]);
  });

  it('offers the variables that exist where a variable is meant', () => {
    setCustomOperators(english);
    expect(labels('Set ')).toEqual(['count']);
    expect(labels('Set c')).toEqual(['count']);
    expect(suggest('Set c').suggestions[0].replaceStart).toBe(4);
    expect(labels('Print c')).toEqual(['count']);
    expect(labels('Print ')).toEqual(['Print line ']); // no variable until something is typed
  });

  it('offers nothing where a new variable gets its name', () => {
    setCustomOperators(english);
    expect(labels('Declare ')).toEqual([]);
    expect(labels('Read ')).toEqual([]); // "Read {name} as {type}" creates the variable
  });

  it('offers the fixed text that follows a placeholder, then the types', () => {
    setCustomOperators(english);
    expect(labels('Declare total')).toEqual([' as ']);
    expect(labels('Declare total as ')).toEqual(['Integer', 'Decimal', 'String', 'Boolean', 'Character', 'Array']);
    expect(labels('Declare total as Str')).toEqual(['String']);
    expect(suggest('Declare total as Str').suggestions[0].replaceStart).toBe(17);
    expect(labels('Declare total as Integer')).toEqual([' = ']);
  });

  it('completes a half typed fixed word', () => {
    setCustomOperators(english);
    expect(labels('Declare total a')).toEqual(['s ']); // the rest of "as "
  });

  it('offers German type names in German', () => {
    setCustomOperators([op('Lege {name} an als {type}', 'declaration')]);
    expect(labels('Lege x an als ', 'de')).toContain('Ganzzahl');
  });

  it('offers functions after "Call"', () => {
    const lib = { ...doc([seq('h', 'Print "x"')], 'sagHallo(name)'), parameterList: 'name' };
    const main = doc([seq('m', '')], 'Main');
    setCustomOperators(english);
    const result = buildAutocompleteSuggestions({ doc: main, nodeId: 'm', nodeType: 'sequence', projectDiagrams: [main, lib], textValue: 'Call sa', cursorPos: 7, language: 'en' });
    expect(result.suggestions.map((s) => s.label)).toEqual(['sagHallo']);
  });

  it('suggests only for text before the cursor, and on the current line', () => {
    setCustomOperators(english);
    const text = 'Declare x as Integer\nSet c';
    expect(buildAutocompleteSuggestions({ doc: base, nodeId: 'b', nodeType: 'sequence', projectDiagrams: [base], textValue: text, cursorPos: text.length, language: 'en' }).suggestions.map((s) => s.label)).toEqual(['count']);
  });

  it('stays quiet for conditions and without operators', () => {
    setCustomOperators(english);
    expect(suggest('Set c', 'en', 'if').suggestions).toEqual([]);
    setCustomOperators([]);
    expect(suggest('Set c', 'en').suggestions).toEqual([]);
  });

  it('adds own operators to the German list without changing it', () => {
    const german = suggest('Zu', 'de').suggestions.map((s) => s.label);
    setCustomOperators([op('Zeige {value}', 'output')]);
    const withOwn = suggest('Ze', 'de').suggestions.map((s) => s.label);
    expect(withOwn).toContain('Zeige {value}');
    // a built-in operator that merely contains the letters comes after the own one that starts with them
    setCustomOperators([op('Setze {name} auf {value}', 'assignment')]);
    const se = suggest('Se', 'de').suggestions.map((s) => s.label);
    expect(se.indexOf('Setze {name} auf {value}')).toBeLessThan(se.indexOf('Einlesen:'));
    expect(suggest('Zu', 'de').suggestions.map((s) => s.label)).toEqual(german);
    expect(german).toContain('Zuweisung:');
  });
});
