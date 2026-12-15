import { describe, expect, it } from 'vitest';
import { deskHint, readDeskPrefs, toggleHidden, visibleColumns } from './deskView.ts';

describe('deskHint', () => {
  const base = { hasResult: true, runContent: 'A', currentContent: 'A', runDiagramId: 'd1', activeDiagramId: 'd1' };
  it('shows nothing without a result or when nothing differs', () => {
    expect(deskHint({ ...base, hasResult: false, activeDiagramId: 'd2' })).toBe('none');
    expect(deskHint(base)).toBe('none');
  });
  it('blue hint: another structogram is selected, content unchanged (two real diagrams)', () => {
    expect(deskHint({ ...base, activeDiagramId: 'd2' })).toBe('other');
  });
  it('amber hint: content changed; it wins over the blue one', () => {
    expect(deskHint({ ...base, currentContent: 'B' })).toBe('edited');
    expect(deskHint({ ...base, currentContent: 'B', activeDiagramId: 'd2' })).toBe('edited');
  });
  it('no hint while the active diagram is unknown', () => {
    expect(deskHint({ ...base, activeDiagramId: undefined })).toBe('none');
  });
});

describe('desk prefs', () => {
  it('uses defaults for missing or damaged storage', () => {
    const d = readDeskPrefs(null);
    expect(d.hidden).toEqual([]);
    expect(d.window).toEqual({ width: 900, height: 720 });
    expect(readDeskPrefs('{kaputt').window.width).toBe(900);
    expect(readDeskPrefs('42').hidden).toEqual([]);
  });
  it('clamps the window size and cleans the hidden list', () => {
    const p = readDeskPrefs(JSON.stringify({ hidden: ['a', 'a', 3, '', 'b'], window: { width: 10, height: 99999 } }));
    expect(p.hidden).toEqual(['a', 'b']);
    expect(p.window).toEqual({ width: 420, height: 3000 });
    expect(readDeskPrefs(JSON.stringify({ window: { width: 'x', height: NaN } })).window.height).toBe(720);
  });
  it('hides and shows columns', () => {
    expect(visibleColumns(['a', 'b', 'c'], ['b', 'gone'])).toEqual(['a', 'c']);
    expect(toggleHidden(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleHidden(['a', 'b'], 'a')).toEqual(['b']);
  });
});
