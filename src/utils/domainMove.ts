/**
 * Move from strukto.best-tools.app to struktogrammer.dev.
 *
 * Browser storage belongs to one address. The old address therefore hands settings, the Python
 * editor state and the recently used files over in the URL fragment (which never reaches a server).
 * The new address only accepts that coming from the old one and never overwrites anything it already has.
 */
export const OLD_HOST = 'strukto.best-tools.app';
export const OLD_ORIGIN = `https://${OLD_HOST}`;
export const NEW_ORIGIN = 'https://struktogrammer.dev';

const PREFIX = '#umzug=';
const RECENT_KEY = 'hus-struktogrammer:recent-cache';
export const MOVED_KEYS = ['hus-struktogrammer:settings', 'strukto.pythonEditor', RECENT_KEY] as const;
/** Browsers refuse very long URLs; the recent files are dropped, oldest first, to stay below this. */
export const MAX_FRAGMENT_LENGTH = 1_000_000;

type ReadStorage = Pick<Storage, 'getItem'>;
type WriteStorage = Pick<Storage, 'getItem' | 'setItem'>;

function encode(data: Record<string, string>): string {
  return Object.keys(data).length ? PREFIX + encodeURIComponent(JSON.stringify(data)) : '';
}

function collect(storage: ReadStorage): string {
  const data: Record<string, string> = {};
  for (const key of MOVED_KEYS) {
    const value = storage.getItem(key);
    if (value !== null) data[key] = value;
  }
  let fragment = encode(data);
  if (fragment.length <= MAX_FRAGMENT_LENGTH || !(RECENT_KEY in data)) return fragment;

  let recent: [string, unknown][] = [];
  try {
    recent = Object.entries(JSON.parse(data[RECENT_KEY]) as Record<string, unknown>);
  } catch {
    // damaged cache: leave it behind
  }
  while (fragment.length > MAX_FRAGMENT_LENGTH && recent.length > 0) {
    recent.pop(); // newest entries come first
    data[RECENT_KEY] = JSON.stringify(Object.fromEntries(recent));
    fragment = encode(data);
  }
  if (recent.length === 0) {
    delete data[RECENT_KEY];
    fragment = encode(data);
  }
  return fragment.length <= MAX_FRAGMENT_LENGTH ? fragment : '';
}

/** Where a visitor of the old address has to go. An existing fragment (share link) is kept as it is. */
export function buildMoveUrl(
  location: { pathname: string; search: string; hash: string },
  storage: ReadStorage | null,
): string {
  let fragment = location.hash;
  if (!fragment && storage) {
    try {
      fragment = collect(storage);
    } catch {
      // storage blocked: move without it
    }
  }
  return NEW_ORIGIN + location.pathname + location.search + fragment;
}

/** Takes over what the old address sent along. Returns true if the fragment was a hand-over. */
export function acceptMove(hash: string, referrer: string, storage: WriteStorage): boolean {
  if (!hash.startsWith(PREFIX)) return false;
  if (referrer !== OLD_ORIGIN && !referrer.startsWith(`${OLD_ORIGIN}/`)) return true;
  try {
    const data = JSON.parse(decodeURIComponent(hash.slice(PREFIX.length))) as Record<string, unknown>;
    for (const key of MOVED_KEYS) {
      const value = data?.[key];
      if (typeof value === 'string' && storage.getItem(key) === null) storage.setItem(key, value);
    }
  } catch {
    // damaged hand-over or full storage: start fresh
  }
  return true;
}
