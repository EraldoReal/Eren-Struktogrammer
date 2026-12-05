import { describe, expect, it } from 'vitest';
import { fileName } from './fileName';

describe('file name', () => {
  it('takes the last part of Mac, Windows and web paths', () => {
    expect(fileName('/Users/a/Schule/Übung 1.stgp')).toBe('Übung 1.stgp');
    expect(fileName('C:\\Users\\a\\sort.stgr')).toBe('sort.stgr');
    expect(fileName('sort.stgr')).toBe('sort.stgr');
  });
});
