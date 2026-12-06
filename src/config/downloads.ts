import type { DownloadPlatform } from '../utils/downloadStats.ts';

/**
 * Installer downloads are served by GitHub Releases. `latest/download/<name>` always points at the
 * newest release, so every release must carry assets with exactly these (version-free) names –
 * see the jobs `stable-names` and `build-exam` in .github/workflows/build-desktop.yml.
 */
export const RELEASE_DOWNLOAD_BASE =
  'https://github.com/EraldoReal/Eren-Struktogrammer/releases/latest/download';

export const INSTALLER_FILES: Record<DownloadPlatform, string> = {
  mac: 'Eren-Struktogrammer-macOS.dmg',
  windows: 'Eren-Struktogrammer-Windows.exe',
  'mac-exam': 'Eren-Struktogrammer-Pruefung-macOS.dmg',
  'windows-exam': 'Eren-Struktogrammer-Pruefung-Windows.exe',
};

export function installerUrl(platform: DownloadPlatform): string {
  return `${RELEASE_DOWNLOAD_BASE}/${INSTALLER_FILES[platform]}`;
}

/** Linux installers (not counted by the download counter, whose server only knows the four platforms above). */
export const LINUX_FILES = {
  appimage: 'Eren-Struktogrammer-Linux.AppImage',
  deb: 'Eren-Struktogrammer-Linux.deb',
  rpm: 'Eren-Struktogrammer-Linux.rpm',
} as const;

export type LinuxPackage = keyof typeof LINUX_FILES;

export function linuxUrl(kind: LinuxPackage): string {
  return `${RELEASE_DOWNLOAD_BASE}/${LINUX_FILES[kind]}`;
}

/** The page that lists every installer. */
export const DOWNLOAD_PAGE_PATH = '/download';
