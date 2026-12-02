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
