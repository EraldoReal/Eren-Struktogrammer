import { describe, expect, it } from 'vitest';
import { acceptsChange, mergeState, type WindowState } from './windowSync.ts';

const state = (patch: Partial<WindowState>): WindowState => ({
  key: 'a', code: '', projectName: 'p', dirty: false, exam: false, examStartedAt: null,
  hasExamWork: false, viewingExamWork: false, language: 'de', isDark: false, uiScale: 1, ack: 0, ...patch,
});

describe('python window sync', () => {
  it('adopts the first state', () => {
    expect(mergeState(null, state({ code: 'x', ack: 0 }))).toEqual({ key: 'a', code: 'x', seq: 0 });
  });

  it('never replaces newer typing with a late echo', () => {
    const local = { key: 'a', code: 'print', seq: 5 };
    expect(mergeState(local, state({ code: 'pri', ack: 3 }))).toBe(local);
    expect(mergeState(local, state({ code: 'print', ack: 5 })).code).toBe('print');
  });

  it('takes over changes made in the main window and document switches', () => {
    const local = { key: 'a', code: 'alt', seq: 2 };
    expect(mergeState(local, state({ code: 'neu', ack: 2 })).code).toBe('neu');
    expect(mergeState(local, state({ key: 'exam-1', code: '', ack: 0 }))).toEqual({ key: 'exam-1', code: '', seq: 2 });
  });

  it('drops changes for another document or a read-only view', () => {
    expect(acceptsChange(state({}), { key: 'a' })).toBe(true);
    expect(acceptsChange(state({ key: 'exam-2' }), { key: 'a' })).toBe(false);
    expect(acceptsChange(state({ viewingExamWork: true }), { key: 'a' })).toBe(false);
  });
});
