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

export type { Runtime } from './session.ts';
import type { Runtime } from './session.ts';

export const JAVA_NOTICE_KEY = 'strukto.javaRunNotice';
export const JAVA_DOWNLOAD_CONSENT_KEY = 'strukto.javaDownloadConsent';
export const CSHARP_NOTICE_KEY = 'strukto.csharpRunNotice';
export const CSHARP_DOWNLOAD_CONSENT_KEY = 'strukto.csharpDownloadConsent';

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

export async function fetchDownloadInfo(runtime: Runtime = 'java'): Promise<DownloadInfo> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<DownloadInfo>(`${runtime}_download_info`);
}

export async function startDownload(runtime: Runtime = 'java'): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke(`${runtime}_download`);
}

export async function cancelDownload(runtime: Runtime = 'java'): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke(`${runtime}_download_cancel`);
}

export async function removeDownloadedJava(runtime: Runtime = 'java'): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke(`${runtime}_remove_download`);
}

export async function listenDownload(handler: (event: DownloadEvent) => void, runtime: Runtime = 'java'): Promise<() => void> {
  const { listen } = await import('@tauri-apps/api/event');
  return listen<DownloadEvent>(`${runtime}-download`, ({ payload }) => handler(payload));
}
