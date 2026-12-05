import { describe, expect, it } from 'vitest';
import { filterCommands, type Command } from './commands';

const command = (label: string, keywords?: string): Command => ({ id: label, label, keywords, run: () => undefined });
const all = [command('Als PNG speichern', 'bild export'), command('Rückgängig'), command('Projekt speichern'), command('Vergrößern', 'zoom')];
const find = (query: string) => filterCommands(all, query).map((c) => c.label);

describe('command search', () => {
  it('shows everything without a query', () => {
    expect(find('  ')).toHaveLength(4);
  });
  it('matches all words in any order, also through keywords', () => {
    expect(find('speichern png')).toEqual(['Als PNG speichern']);
    expect(find('bild')).toEqual(['Als PNG speichern']);
    expect(find('zoom')).toEqual(['Vergrößern']);
  });
  it('ignores umlaut spelling and case', () => {
    expect(find('rueckgaengig')).toEqual(['Rückgängig']);
    expect(find('VERGRÖSS')).toEqual(['Vergrößern']);
  });
  it('puts names that start with the query first', () => {
    expect(find('p')[0]).toBe('Projekt speichern');
  });
  it('finds nothing for nonsense', () => {
    expect(find('xyzzy')).toEqual([]);
  });
});
