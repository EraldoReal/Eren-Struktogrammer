/** What the desktop app tells the user at start-up: new features after an update, newer releases. */
import type { ChangelogRelease } from '../data/changelog.ts';

const parts = (version: string): number[] => version.split(/[.+-]/).slice(0, 3).map((p) => Number.parseInt(p, 10) || 0);

export function compareVersions(a: string, b: string): number {
  const x = parts(a);
  const y = parts(b);
  for (let i = 0; i < 3; i++) {
    const difference = (x[i] ?? 0) - (y[i] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

/**
 * Releases to introduce on this start: everything newer than the version seen last, up to the
 * running one. Without a remembered version (first start, or coming from an older app that did
 * not remember it) only the running release is shown.
 */
export function releasesToWelcome(
  lastSeen: string | undefined,
  current: string,
  releases: readonly ChangelogRelease[],
): ChangelogRelease[] {
  if (lastSeen && compareVersions(current, lastSeen) <= 0) return [];
  return releases.filter(
    (r) =>
      compareVersions(r.version, current) <= 0 &&
      (lastSeen ? compareVersions(r.version, lastSeen) > 0 : compareVersions(r.version, current) === 0),
  );
}

/** A found update is offered unless the user chose to skip exactly this version. */
export function shouldOfferUpdate(found: string, skipped: string | undefined): boolean {
  return found !== skipped;
}
