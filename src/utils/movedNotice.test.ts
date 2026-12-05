import { describe, expect, it } from 'vitest';
import { isMovedNoticeActive, MOVED_NOTICE_EXPIRES_AT } from './movedNotice';

describe('moved notice', () => {
  it('shows for five days and then disappears', () => {
    expect(isMovedNoticeActive(Date.parse('2026-12-05T21:00:00+01:00'), false)).toBe(true);
    expect(isMovedNoticeActive(Date.parse('2026-12-10T20:00:00+01:00'), false)).toBe(true);
    expect(isMovedNoticeActive(MOVED_NOTICE_EXPIRES_AT, false)).toBe(false);
  });

  it('stays closed once dismissed', () => {
    expect(isMovedNoticeActive(Date.parse('2026-12-06T10:00:00+01:00'), true)).toBe(false);
  });
});
