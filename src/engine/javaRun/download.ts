/** "Java herunterladen" (standard edition only): events and commands of src-tauri/src/java_download.rs. */

export type DownloadEvent =
  | { kind: 'progress'; done: number; total: number }
  | { kind: 'verifying' }
  | { kind: 'unpacking' }
  | { kind: 'done' }
  | { kind: 'failed'; message: string }
  | { kind: 'cancelled' };

export interface DownloadInfo {
  name: string;
  size: number;
  url: string;
  checksum: string;
}

export const JAVA_NOTICE_KEY = 'strukto.javaRunNotice';
export const JAVA_DOWNLOAD_CONSENT_KEY = 'strukto.javaDownloadConsent';

export function readFlag(key: string): boolean {
  try {
    return globalThis.localStorage?.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function writeFlag(key: string, value: boolean): void {
  try {
    if (value) globalThis.localStorage?.setItem(key, '1');
    else globalThis.localStorage?.removeItem(key);
  } catch {
    // storage unavailable: the question is simply asked again
  }
}

export function formatMegabytes(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

export function progressPercent(event: DownloadEvent | null): number | null {
  if (!event || event.kind !== 'progress' || event.total <= 0) return null;
  return Math.min(100, Math.round((event.done / event.total) * 100));
}

export async function fetchDownloadInfo(): Promise<DownloadInfo> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<DownloadInfo>('java_download_info');
}

export async function startDownload(): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('java_download');
}

export async function cancelDownload(): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('java_download_cancel');
}

export async function removeDownloadedJava(): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('java_remove_download');
}

export async function listenDownload(handler: (event: DownloadEvent) => void): Promise<() => void> {
  const { listen } = await import('@tauri-apps/api/event');
  return listen<DownloadEvent>('java-download', ({ payload }) => handler(payload));
}
