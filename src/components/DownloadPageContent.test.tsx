import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CHANGELOG_RELEASES } from '../data/changelog';
import { LINUX_FILES } from '../config/downloads';
import { DownloadPageContent } from './DownloadPageContent';

const render = (isDe: boolean) => renderToString(<DownloadPageContent isDe={isDe} onDownload={() => undefined} onLaunchEditor={() => undefined} />);

describe('download page', () => {
  it('lists Mac and Windows first, then Linux with all three packages, then the exam edition', () => {
    const html = render(false);
    const order = ['data-download="mac"', 'data-download="windows"', 'data-download="linux-appimage"', 'data-download="linux-deb"', 'data-download="linux-rpm"', 'data-download="mac-exam"', 'data-download="windows-exam"'].map((m) => html.indexOf(m));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const file of Object.values(LINUX_FILES)) expect(html).toContain(`releases/latest/download/${file}`);
  });

  it('shows the current version and the recent changes', () => {
    const html = render(true);
    expect(html).toContain(CHANGELOG_RELEASES[0].version);
    for (const release of CHANGELOG_RELEASES.slice(0, 5)) expect(html).toContain(`data-release="${release.version}"`);
    expect(html).toContain(CHANGELOG_RELEASES[0].changesDe[0].slice(0, 20));
  });

  it('speaks German and English', () => {
    expect(render(true)).toContain('Prüfungsversion');
    expect(render(false)).toContain('Exam Edition');
    expect(render(false)).toContain('little testing');
  });
});
