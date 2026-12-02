import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DownloadPlatform } from '../utils/downloadStats.ts';
import { INSTALLER_FILES, installerUrl } from './downloads.ts';

const read = (path: string): string =>
  String(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));

describe('installer downloads', () => {
  const platforms = Object.keys(INSTALLER_FILES) as DownloadPlatform[];

  it('points every platform at the latest GitHub release', () => {
    for (const platform of platforms) {
      expect(installerUrl(platform)).toBe(
        `https://github.com/EraldoReal/Eren-Struktogrammer/releases/latest/download/${INSTALLER_FILES[platform]}`,
      );
    }
  });

  it('is published under exactly these names by the release workflow', () => {
    const workflow = read('.github/workflows/build-desktop.yml');
    for (const platform of platforms) expect(workflow).toContain(INSTALLER_FILES[platform]);
  });

  it('uses the same links in version.json and the noscript fallback', () => {
    const version = JSON.parse(read('public/downloads/version.json')) as { macUrl: string; winUrl: string };
    expect(version.macUrl).toBe(installerUrl('mac'));
    expect(version.winUrl).toBe(installerUrl('windows'));
    const html = read('index.html');
    expect(html).toContain(installerUrl('mac'));
    expect(html).toContain(installerUrl('windows'));
  });
});
