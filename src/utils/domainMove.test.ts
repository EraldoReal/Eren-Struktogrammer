import { describe, expect, it } from 'vitest';
import { PYTHON_EDITOR_STORAGE_KEY } from '../store/pythonEditorStore';
import { acceptMove, buildMoveUrl, MAX_FRAGMENT_LENGTH, MOVED_KEYS, NEW_ORIGIN, OLD_ORIGIN } from './domainMove';

const [SETTINGS, , RECENT] = MOVED_KEYS;

function storage(init: Record<string, string> = {}) {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

const at = (hash = '') => ({ pathname: '/app', search: '', hash });
const hashOf = (url: string) => new URL(url).hash;

describe('domain move', () => {
  it('moves the Python editor key that the store really uses', () => {
    expect(MOVED_KEYS).toContain(PYTHON_EDITOR_STORAGE_KEY);
  });

  it('carries settings and recent files over to the new address', () => {
    const old = storage({ [SETTINGS]: '{"theme":"dark","t":"ä # % &"}', [RECENT]: '{"a.stgp":"{}"}' });
    const url = buildMoveUrl(at(), old);
    expect(url.startsWith(`${NEW_ORIGIN}/app#umzug=`)).toBe(true);
    const fresh = storage();
    expect(acceptMove(hashOf(url), `${OLD_ORIGIN}/`, fresh)).toBe(true);
    expect(fresh.map).toEqual(old.map);
  });

  it('keeps share links untouched', () => {
    expect(buildMoveUrl(at('#s=AB.cd'), storage({ [SETTINGS]: '{}' }))).toBe(`${NEW_ORIGIN}/app#s=AB.cd`);
  });

  it('redirects plainly when there is nothing to carry or storage is blocked', () => {
    expect(buildMoveUrl(at(), storage())).toBe(`${NEW_ORIGIN}/app`);
    expect(buildMoveUrl(at(), null)).toBe(`${NEW_ORIGIN}/app`);
  });

  it('never overwrites what the new address already has', () => {
    const url = buildMoveUrl(at(), storage({ [SETTINGS]: 'old' }));
    const target = storage({ [SETTINGS]: 'new' });
    acceptMove(hashOf(url), OLD_ORIGIN, target);
    expect(target.getItem(SETTINGS)).toBe('new');
  });

  it('ignores hand-overs that do not come from the old address', () => {
    const hash = hashOf(buildMoveUrl(at(), storage({ [SETTINGS]: 'x' })));
    for (const referrer of ['', 'https://evil.example/', `${OLD_ORIGIN}.evil.example/`]) {
      const target = storage();
      expect(acceptMove(hash, referrer, target)).toBe(true);
      expect(target.map.size).toBe(0);
    }
  });

  it('takes only the known keys and survives damaged data', () => {
    const target = storage();
    acceptMove(`#umzug=${encodeURIComponent('{"foreign":"1"}')}`, OLD_ORIGIN, target);
    acceptMove('#umzug=%%%', OLD_ORIGIN, target);
    acceptMove('#umzug=null', OLD_ORIGIN, target);
    expect(target.map.size).toBe(0);
    expect(acceptMove('#s=AB.cd', OLD_ORIGIN, target)).toBe(false);
  });

  it('drops the oldest recent files when the address would get too long', () => {
    const big = 'x'.repeat(400_000);
    const url = buildMoveUrl(at(), storage({ [SETTINGS]: '{}', [RECENT]: JSON.stringify({ new: big, mid: big, old: big }) }));
    expect(hashOf(url).length).toBeLessThanOrEqual(MAX_FRAGMENT_LENGTH);
    const target = storage();
    acceptMove(hashOf(url), OLD_ORIGIN, target);
    expect(Object.keys(JSON.parse(target.getItem(RECENT)!))).toEqual(['new', 'mid']);
    expect(target.getItem(SETTINGS)).toBe('{}');
  });
});
