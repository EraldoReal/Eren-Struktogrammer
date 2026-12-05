/** The very first motif is a random one, after that they take turns. */
export function nextMotifIndex(stored: string | null, count: number, random: number): number {
  const last = stored === null ? NaN : Number(stored);
  return Number.isInteger(last) && last >= 0 ? (last + 1) % count : Math.floor(random * count) % count;
}

const ofThisStart = new Map<string, number>();

/** One entry of a list per app start, taking turns across starts. */
export function pickForThisStart(key: string, count: number): number {
  let index = ofThisStart.get(key);
  if (index === undefined) {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(key);
    } catch {
      // storage blocked: it stays random
    }
    index = remember(key, nextMotifIndex(stored, count, Math.random()));
    ofThisStart.set(key, index);
  }
  return index;
}

export function remember(key: string, index: number): number {
  try {
    window.localStorage.setItem(key, String(index));
  } catch {
    // see above
  }
  return index;
}
