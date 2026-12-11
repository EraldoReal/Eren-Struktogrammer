import { afterEach, describe, expect, it, vi } from 'vitest';

/** A minimal window with localStorage and events (tests run in node). */
function fakeWindow(storageWorks: boolean) {
  const data = new Map<string, string>();
  const events: string[] = [];
  const storage = {
    getItem: (k: string) => {
      if (!storageWorks) throw new Error('SecurityError');
      return data.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (!storageWorks) throw new Error('QuotaExceededError');
      data.set(k, v);
    },
    removeItem: (k: string) => {
      if (!storageWorks) throw new Error('SecurityError');
      data.delete(k);
    },
  };
  vi.stubGlobal('window', {
    localStorage: storage,
    location: { href: 'https://struktogrammer.dev/app' },
    dispatchEvent: (e: { type: string }) => events.push(e.type),
  });
  vi.stubGlobal('CustomEvent', class { constructor(public type: string) {} });
  return { data, events };
}

async function load() {
  vi.resetModules();
  return import('./pyodideSource.ts');
}

afterEach(() => vi.unstubAllGlobals());

describe('Pyodide consent', () => {
  it('is off by default and remembered when granted', async () => {
    const w = fakeWindow(true);
    const m = await load();
    expect(m.hasPyodideConsent()).toBe(false);
    m.setPyodideConsent(true);
    expect(m.hasPyodideConsent()).toBe(true);
    expect(w.data.get(m.PYODIDE_CONSENT_KEY)).toBe('granted');
    expect(w.events).toEqual([m.PYODIDE_CONSENT_EVENT]);
  });

  it('can be withdrawn', async () => {
    fakeWindow(true);
    const m = await load();
    m.setPyodideConsent(true);
    m.setPyodideConsent(false);
    expect(m.hasPyodideConsent()).toBe(false);
  });

  it('follows another tab (storage is the source of truth while it works)', async () => {
    const w = fakeWindow(true);
    const m = await load();
    m.setPyodideConsent(true);
    w.data.delete(m.PYODIDE_CONSENT_KEY); // withdrawn in another tab
    expect(m.hasPyodideConsent()).toBe(false);
  });

  it('still works for this page when storage is blocked', async () => {
    fakeWindow(false);
    const m = await load();
    expect(m.hasPyodideConsent()).toBe(false);
    m.setPyodideConsent(true);
    expect(m.hasPyodideConsent()).toBe(true);
    m.setPyodideConsent(false);
    expect(m.hasPyodideConsent()).toBe(false);
  });

  it('loads from jsDelivr on the web and from the bundle in the desktop app', async () => {
    fakeWindow(true);
    const m = await load();
    expect(m.pyodideBaseUrl(false)).toMatch(/^https:\/\/cdn\.jsdelivr\.net\/pyodide\/v[\d.]+\/full\/$/);
    expect(m.pyodideBaseUrl(true)).toBe('https://struktogrammer.dev/pyodide/');
    expect(m.needsPyodideConsent(false)).toBe(true);
    expect(m.needsPyodideConsent(true)).toBe(false);
  });
});
