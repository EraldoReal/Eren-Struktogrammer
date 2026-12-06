import { OPERATOR_LISTS } from '../data/operatorLists';
import { listEntries } from './operatorLists';
import { afterEach, describe, expect, it } from 'vitest';
import type { DiagramNode, StruktogrammDocument } from '../model/types';
import { placeholderWords, setCustomOperators } from './customOperators';
import { convertDiagramToPython } from './pythonExport';
import { collectDiagramHints, collectProjectHints } from './structogramCheck';

const starter = listEntries(OPERATOR_LISTS[0]);
const seq = (id: string, text: string): DiagramNode => ({ id, type: 'sequence', text });
const doc = (nodes: DiagramNode[], name = 'Main'): StruktogrammDocument => ({ id: name, name, x: 0, y: 0, zIndex: 1, nodes });
const hintsOf = (d: StruktogrammDocument, lang: 'de' | 'en' = 'en', all: StruktogrammDocument[] = [d]) =>
  [...collectDiagramHints(d, all, lang).values()].flat().map((h) => h.message);

afterEach(() => setCustomOperators([]));

describe('checks in English', () => {
  it('stay quiet for correct English pseudocode', () => {
    setCustomOperators(starter);
    const helper = doc([seq('h', 'Print "hi"')], 'greet');
    const loop = (id: string, text: string, body: DiagramNode[]): DiagramNode => ({ id, type: 'while', text, body });
    const main = doc([
      seq('a', 'Declare total as Integer = 0'),
      seq('b', 'Read limit as Integer'),
      seq('c', 'Declare done as Boolean = false'),
      seq('d', 'Declare names as Array'),
      loop('e', 'total < limit', [seq('e1', 'Set total to total + 1'), seq('e2', 'Print line total')]),
      loop('f', 'NOT done', [seq('f1', 'Set done to true')]),
      loop('g', 'total is less than limit', [seq('g1', 'Set total to total * 2')]),
      loop('h', 'the list is not empty', [seq('h1', 'Print "never"')]),
      loop('i', 'total mod 2 = 0 AND total > 3', [seq('i1', 'Set total to total - 1')]),
      loop('j', 'total equals limit', [seq('j1', 'Print total')]),
      { id: 'k', type: 'for', text: 'i = 1 to limit', body: [seq('k1', 'Print i')] } as DiagramNode,
      { id: 'l', type: 'for', text: 'for each item in names', body: [seq('l1', 'Print item')] } as DiagramNode,
      { id: 'm', type: 'if', text: 'total >= 10', trueLabel: 'True', falseLabel: 'False', thenBranch: [seq('m1', 'Print "big"')], elseBranch: [seq('m2', 'Call greet()')] } as DiagramNode,
      seq('n', 'Set total to total + 1.5'),
      seq('o', 'Return total * 2'),
    ]);
    expect(hintsOf(main, 'en', [main, helper])).toEqual([]);
    expect(collectProjectHints([main, helper], 'en')).toEqual([]);
  });

  it('report an unknown variable, an invalid number and a type conflict in English', () => {
    setCustomOperators(starter);
    expect(hintsOf(doc([seq('a', 'Declare total as Integer = 0'), seq('b', 'Set totl to total + 1')]))).toEqual([
      '“totl” has not been declared yet. Did you mean “total”?',
    ]);
    expect(hintsOf(doc([seq('a', 'Declare x as Integer = 12f')]))).toEqual(['“12f” is not a valid number.']);
    expect(hintsOf(doc([seq('a', 'Declare age as Integer = "ten"')]))).toEqual(['“age” is an integer, but you assign text.']);
    expect(hintsOf(doc([seq('a', 'Declare flag as Boolean = 1.5')]))).toEqual(['“flag” is a boolean, but you assign a number with decimals.']);
    expect(hintsOf(doc([seq('a', 'Declare c as Character = "ab"')]))).toEqual(['“c” is a single character, but you assign several characters.']);
    expect(hintsOf(doc([seq('a', 'Declare name as String'), seq('b', 'Set name to Eren')]))).toEqual([
      '“Eren” has not been declared yet. Did you mean the text "Eren"?',
    ]);
    expect(hintsOf(doc([seq('a', 'Declare x as Integer = 2x')]))).toEqual(['“2x” is not a valid number. To multiply, write 2 * x.']);
  });

  it('keep the German texts for German', () => {
    setCustomOperators(starter);
    const d = doc([seq('a', 'Declare total as Integer = 0'), seq('b', 'Set totl to total + 1')]);
    expect(hintsOf(d, 'de')).toEqual(['„totl“ wurde noch nicht deklariert. Meintest du „total“?']);
  });

  it('do not mistake the placeholder words of inserted operators for variables', () => {
    setCustomOperators(starter);
    const lines = starter.map((s) => placeholderWords(s.syntax, 'en'));
    const d = doc(lines.map((line, i) => seq(`n${i}`, line)));
    expect(hintsOf(d)).toEqual([]);
  });

  it('only know the English filler words in English mode', () => {
    const d = doc([{ id: 'w', type: 'while', text: 'total is greater than limit', body: [] } as DiagramNode, seq('a', 'Declare total as Integer'), seq('b', 'Declare limit as Integer')]);
    // total/limit are declared after the loop, so they are unknown there in both languages; the filler words are not
    const english = [...collectDiagramHints(d, [d], 'en').values()].flat().map((h) => h.token);
    expect(english).not.toContain('is');
    expect(english).not.toContain('greater');
    expect(english).not.toContain('than');
  });
});

describe('English type names reach the converter', () => {
  it('reads Decimal and Character like the German types', () => {
    setCustomOperators(starter);
    const english = doc([seq('a', 'Read price as Decimal'), seq('b', 'Read letter as Character'), seq('c', 'Declare total as Decimal = 1')]);
    const german = doc([seq('a', 'Einlesen: price als Dezimalzahl'), seq('b', 'Einlesen: letter als Zeichen'), seq('c', 'Deklaration und Initialisierung: total als Dezimalzahl = 1')]);
    expect(convertDiagramToPython(english)).toBe(convertDiagramToPython(german));
    expect(convertDiagramToPython(english)).toContain('price = float(input(');
  });

  it('knows Decimal and Character in the checks', () => {
    setCustomOperators(starter);
    expect(hintsOf(doc([seq('a', 'Declare d as Decimal = "x"')]))).toEqual(['“d” is a decimal number, but you assign text.']);
  });
});
