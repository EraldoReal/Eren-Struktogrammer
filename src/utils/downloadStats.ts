export const DOWNLOADS_API_URL = 'https://strukto.best-tools.app/api/downloads';

export type DownloadPlatform = 'mac' | 'windows' | 'mac-exam' | 'windows-exam';

export interface VersionDownloadStats {
  version: string;
  total: number;
  mac: number;
  windows: number;
  macExam?: number;
  windowsExam?: number;
}

export interface DownloadStatsResponse {
  app: string;
  total: number;
  byPlatform: {
    mac: number;
    windows: number;
    macExam: number;
    windowsExam: number;
  };
  byVersion: VersionDownloadStats[];
  updatedAt: string | null;
}

export function getCurrentAppVersion(): string {
  return typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '0.0.0';
}

export function formatDownloadCount(count: number, lang: 'de' | 'en' = 'de'): string {
  return new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US').format(
    Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0,
  );
}

function toSafeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

export function normalizeDownloadStats(raw: unknown, fallbackApp = 'strukto'): DownloadStatsResponse {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const byPlatformRaw =
    obj.byPlatform && typeof obj.byPlatform === 'object'
      ? (obj.byPlatform as Record<string, unknown>)
      : {};
  const rawVersions = Array.isArray(obj.byVersion) ? obj.byVersion : [];

  const byVersion: VersionDownloadStats[] = rawVersions
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => {
      const mac = toSafeCount(item.mac);
      const windows = toSafeCount(item.windows);
      const macExam = toSafeCount(item.macExam);
      const windowsExam = toSafeCount(item.windowsExam);
      const total =
        item.total !== undefined ? toSafeCount(item.total) : mac + windows + macExam + windowsExam;
      return {
        version: typeof item.version === 'string' && item.version.trim() ? item.version.trim() : '0.0.0',
        total,
        mac,
        windows,
        macExam,
        windowsExam,
      };
    });

  const mac = toSafeCount(byPlatformRaw.mac);
  const windows = toSafeCount(byPlatformRaw.windows);
  const macExam = toSafeCount(byPlatformRaw.macExam);
  const windowsExam = toSafeCount(byPlatformRaw.windowsExam);
  const total =
    obj.total !== undefined ? toSafeCount(obj.total) : mac + windows + macExam + windowsExam;

  return {
    app: typeof obj.app === 'string' && obj.app ? obj.app : fallbackApp,
    total,
    byPlatform: { mac, windows, macExam, windowsExam },
    byVersion,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : null,
  };
}

export async function fetchDownloadStats(
  app = 'strukto',
  signal?: AbortSignal,
): Promise<DownloadStatsResponse> {
  const res = await fetch(`${DOWNLOADS_API_URL}?app=${encodeURIComponent(app)}`, {
    method: 'GET',
    cache: 'no-store',
    signal,
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const body: unknown = await res.json();
  return normalizeDownloadStats(body, app);
}

/** Fires an anonymous download counter increment without blocking the file download. */
export async function trackDownload(
  platform: DownloadPlatform,
  version: string = getCurrentAppVersion(),
): Promise<void> {
  try {
    await fetch(DOWNLOADS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        app: 'strukto',
        platform,
        version,
      }),
    });
  } catch {
    // Never block or break the installer download if stats tracking fails or user is offline.
  }
}
