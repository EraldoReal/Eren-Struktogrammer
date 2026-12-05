/** Five days from the move to struktogrammer.dev (2026-12-05). */
export const MOVED_NOTICE_EXPIRES_AT = Date.parse('2026-12-10T23:59:59+01:00');
export const MOVED_NOTICE_DISMISSED_KEY = 'strukto.movedNotice.dismissed';

export function isMovedNoticeActive(now: number, dismissed: boolean): boolean {
  return !dismissed && now < MOVED_NOTICE_EXPIRES_AT;
}
