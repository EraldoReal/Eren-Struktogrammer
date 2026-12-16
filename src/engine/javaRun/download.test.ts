import { describe, expect, it } from 'vitest';
import { formatMegabytes, progressPercent, readFlag, writeFlag } from './download.ts';

describe('java download helpers', () => {
  it('formats sizes and progress', () => {
    expect(formatMegabytes(199_772_678)).toBe('191 MB');
    expect(progressPercent({ kind: 'progress', done: 50, total: 200 })).toBe(25);
    expect(progressPercent({ kind: 'progress', done: 500, total: 200 })).toBe(100);
    expect(progressPercent({ kind: 'progress', done: 1, total: 0 })).toBeNull();
    expect(progressPercent({ kind: 'verifying' })).toBeNull();
    expect(progressPercent(null)).toBeNull();
  });

  it('flags survive missing storage', () => {
    expect(() => writeFlag('x', true)).not.toThrow();
    expect(typeof readFlag('x')).toBe('boolean');
  });
});
