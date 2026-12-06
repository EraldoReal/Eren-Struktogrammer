import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DownloadPlatform } from '../utils/downloadStats.ts';
import { INSTALLER_FILES, LINUX_FILES, installerUrl, linuxUrl, type LinuxPackage } from './downloads.ts';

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

  it('publishes the Linux installers under version-free names, too', () => {
    const workflow = read('.github/workflows/build-desktop.yml');
    for (const kind of Object.keys(LINUX_FILES) as LinuxPackage[]) {
      expect(workflow).toContain(LINUX_FILES[kind]);
      expect(linuxUrl(kind)).toBe(`https://github.com/EraldoReal/Eren-Struktogrammer/releases/latest/download/${LINUX_FILES[kind]}`);
    }
    // the release is only published when every installer is there
    const verify = workflow.slice(workflow.indexOf('for name in'));
    for (const name of Object.values(LINUX_FILES)) expect(verify).toContain(name);
  });

  it('uses the same links in version.json and the noscript fallback', () => {
    const version = JSON.parse(read('public/downloads/version.json')) as { macUrl: string; winUrl: string; linuxAppImageUrl: string };
    expect(version.macUrl).toBe(installerUrl('mac'));
    expect(version.winUrl).toBe(installerUrl('windows'));
    expect(version.linuxAppImageUrl).toBe(linuxUrl('appimage'));
    const html = read('index.html');
    expect(html).toContain(installerUrl('mac'));
    expect(html).toContain(installerUrl('windows'));
    expect(html).toContain('/download');
  });
});
