import { describe, expect, it } from 'vitest';
import { findToken } from './findToken';

describe('findToken', () => {
  it('finds whole words only', () => {
    expect(findToken('x12 = 12', '12')).toBe(6);
    expect(findToken('summe = sum', 'sum')).toBe(8);
    expect(findToken('n = "gut"', '"gut"')).toBe(4);
    expect(findToken('a = 12f', '12f')).toBe(4);
    expect(findToken('ärger = är', 'är')).toBe(8);
  });
  it('returns -1 when the text is not there', () => {
    expect(findToken('abc', 'b')).toBe(-1);
    expect(findToken('abc', '')).toBe(-1);
  });
});
