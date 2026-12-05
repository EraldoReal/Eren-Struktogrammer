import { describe, expect, it } from 'vitest';
import { favoriteCommands, MAX_FAVORITES, pinnedFirst, toggleFavorite } from './favorites';

const commands = ['a', 'b', 'c'].map((id) => ({ id }));

describe('favorites', () => {
  it('pins and unpins', () => {
    expect(toggleFavorite([], 'a')).toEqual(['a']);
    expect(toggleFavorite(['a', 'b'], 'a')).toEqual(['b']);
  });
  it('stops at the limit but still allows unpinning', () => {
    const full = Array.from({ length: MAX_FAVORITES }, (_, i) => `f${i}`);
    expect(toggleFavorite(full, 'x')).toEqual(full);
    expect(toggleFavorite(full, 'f0')).toHaveLength(MAX_FAVORITES - 1);
  });
  it('keeps the pinned order and hides commands that are not available', () => {
    expect(favoriteCommands(['c', 'python', 'a'], commands).map((c) => c.id)).toEqual(['c', 'a']);
  });
  it('lists pinned commands first', () => {
    expect(pinnedFirst(['c'], commands).map((c) => c.id)).toEqual(['c', 'a', 'b']);
  });
});
