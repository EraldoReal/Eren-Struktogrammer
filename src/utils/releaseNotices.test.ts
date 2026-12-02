import { describe, expect, it } from 'vitest';
import { CHANGELOG_RELEASES } from '../data/changelog.ts';
import pkg from '../../package.json';
import { compareVersions, releasesToWelcome, shouldOfferUpdate } from './releaseNotices.ts';

const release = (version: string) => ({ version, date: '', titleDe: '', titleEn: '', changesDe: [], changesEn: [] });
const list = ['3.1.0', '3.0.0', '2.2.1', '2.10.0', '2.2.0'].map(release);
const versions = (lastSeen: string | undefined, current: string) => releasesToWelcome(lastSeen, current, list).map((r) => r.version);

describe('start-up notices', () => {
  it('compares versions numerically', () => {
    expect(compareVersions('2.10.0', '2.9.9')).toBe(1);
    expect(compareVersions('3.0.0', '3.0.0')).toBe(0);
    expect(compareVersions('2.2.1', '3.0.0')).toBe(-1);
  });

  it('welcomes once after an update, with everything that was skipped', () => {
    expect(versions('2.2.1', '3.0.0')).toEqual(['3.0.0', '2.10.0']);
    expect(versions('3.0.0', '3.0.0')).toEqual([]);
    expect(versions(undefined, '3.0.0')).toEqual(['3.0.0']);
    expect(versions('3.1.0', '3.0.0')).toEqual([]);
  });

  it('does not ask again for a skipped version, but for the next one', () => {
    expect(shouldOfferUpdate('3.1.0', undefined)).toBe(true);
    expect(shouldOfferUpdate('3.1.0', '3.1.0')).toBe(false);
    expect(shouldOfferUpdate('3.2.0', '3.1.0')).toBe(true);
  });

  it('has release notes for the version that is being built', () => {
    expect(CHANGELOG_RELEASES[0].version).toBe(pkg.version);
  });
});
