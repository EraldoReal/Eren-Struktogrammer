import { describe, expect, it } from 'vitest';
import { IDLE_MS, MIN_INTERVAL_MS, nextDelay } from './autoSave';

describe('cloud autosave timing', () => {
  it('waits for a quiet moment after a change', () => {
    expect(nextDelay(1_000_000, 0, 0)).toBe(IDLE_MS);
  });
  it('never uploads the same project more often than every two minutes', () => {
    const now = 1_000_000;
    expect(nextDelay(now, now - 30_000, 0)).toBe(MIN_INTERVAL_MS - 30_000);
  });
  it('backs off after an error', () => {
    const now = 1_000_000;
    expect(nextDelay(now, 0, now + 300_000)).toBe(300_000);
  });
});
