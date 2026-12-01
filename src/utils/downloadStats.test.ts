import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DOWNLOADS_API_URL,
  fetchDownloadStats,
  formatDownloadCount,
  normalizeDownloadStats,
  trackDownload,
} from './downloadStats.ts';

describe('downloadStats', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes valid and partial download stats responses safely', () => {
    const normalized = normalizeDownloadStats({
      app: 'strukto',
      total: 15,
      byPlatform: { mac: 6, windows: 9 },
      byVersion: [
        { version: '2.0.2', total: 10, mac: 4, windows: 6 },
        { version: '2.0.1', mac: 2, windows: 3 },
      ],
      updatedAt: '2026-12-01T08:00:00.000Z',
    });

    expect(normalized).toEqual({
      app: 'strukto',
      total: 15,
      byPlatform: { mac: 6, windows: 9, macExam: 0, windowsExam: 0 },
      byVersion: [
        { version: '2.0.2', total: 10, mac: 4, windows: 6, macExam: 0, windowsExam: 0 },
        { version: '2.0.1', total: 5, mac: 2, windows: 3, macExam: 0, windowsExam: 0 },
      ],
      updatedAt: '2026-12-01T08:00:00.000Z',
    });

    expect(normalizeDownloadStats(null)).toEqual({
      app: 'strukto',
      total: 0,
      byPlatform: { mac: 0, windows: 0, macExam: 0, windowsExam: 0 },
      byVersion: [],
      updatedAt: null,
    });
  });

  it('fetches download stats from the backend endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        app: 'strukto',
        total: 42,
        byPlatform: { mac: 12, windows: 30 },
        byVersion: [{ version: '2.0.2', total: 42, mac: 12, windows: 30 }],
        updatedAt: '2026-12-01T08:30:00.000Z',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const stats = await fetchDownloadStats('strukto');
    expect(fetchMock).toHaveBeenCalledWith(
      `${DOWNLOADS_API_URL}?app=strukto`,
      expect.objectContaining({ method: 'GET', cache: 'no-store' }),
    );
    expect(stats.total).toBe(42);
    expect(stats.byPlatform).toEqual({ mac: 12, windows: 30, macExam: 0, windowsExam: 0 });
  });

  it('throws on non-ok stats fetch response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );
    await expect(fetchDownloadStats()).rejects.toThrow('HTTP 503');
  });

  it('tracks downloads via POST with keepalive and swallows network errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await trackDownload('mac', '2.0.2');
    expect(fetchMock).toHaveBeenCalledWith(
      DOWNLOADS_API_URL,
      expect.objectContaining({
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app: 'strukto', platform: 'mac', version: '2.0.2' }),
      }),
    );

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(trackDownload('windows', '2.0.2')).resolves.toBeUndefined();
  });

  it('formats download counts cleanly for DE and EN locales', () => {
    expect(formatDownloadCount(0, 'de')).toBe('0');
    expect(formatDownloadCount(1248, 'de')).toBe('1.248');
    expect(formatDownloadCount(1248, 'en')).toBe('1,248');
    expect(formatDownloadCount(-5, 'de')).toBe('0');
  });
});
