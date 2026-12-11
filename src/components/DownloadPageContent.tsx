import React from 'react';
import { Apple, Download, ExternalLink, Globe, Lock, Monitor, Terminal } from 'lucide-react';
import { CHANGELOG_RELEASES } from '../data/changelog';
import { LINUX_FILES, linuxUrl, type LinuxPackage } from '../config/downloads';
import type { DownloadPlatform } from './DownloadNoticeModal';

const GITHUB_REPO_URL = 'https://github.com/EraldoReal/Eren-Struktogrammer';
const SHOWN_RELEASES = 5;

const LINUX_ROWS: { kind: LinuxPackage; label: string; de: string; en: string; command: string }[] = [
  {
    kind: 'appimage',
    label: 'AppImage',
    de: 'Läuft auf fast jeder Distribution, ohne Installation.',
    en: 'Runs on almost every distribution, no installation.',
    command: `chmod +x ${LINUX_FILES.appimage} && ./${LINUX_FILES.appimage}`,
  },
  {
    kind: 'deb',
    label: '.deb',
    de: 'Für Debian, Ubuntu, Linux Mint und Verwandte.',
    en: 'For Debian, Ubuntu, Linux Mint and relatives.',
    command: `sudo apt install ./${LINUX_FILES.deb}`,
  },
  {
    kind: 'rpm',
    label: '.rpm',
    de: 'Für Fedora, openSUSE und Verwandte.',
    en: 'For Fedora, openSUSE and relatives.',
    command: `sudo dnf install ./${LINUX_FILES.rpm}`,
  },
];

const formatDate = (date: string, isDe: boolean) =>
  new Intl.DateTimeFormat(isDe ? 'de-DE' : 'en-US', { dateStyle: 'long' }).format(new Date(`${date}T12:00:00`));

export const DownloadPageContent: React.FC<{
  isDe: boolean;
  onDownload: (platform: DownloadPlatform) => void;
  onLaunchEditor: () => void;
}> = ({ isDe, onDownload, onLaunchEditor }) => {
  const text = (de: string, en: string) => (isDe ? de : en);
  const latest = CHANGELOG_RELEASES[0];
  const button =
    'inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer';

  return (
    <article data-testid="download-page" className="space-y-6">
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-3">
        <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900">
          {text('Eren Struktogrammer herunterladen', 'Download Eren Struktogrammer')}
        </h1>
        <p className="text-sm text-neutral-600 max-w-3xl leading-relaxed">
          {text(
            'Kostenlos, ohne Java, ohne Konto. Die App läuft komplett offline auf deinem Rechner; ein Update bietet sie beim Start selbst an.',
            'Free, no Java, no account. The app runs completely offline on your computer and offers updates itself at start-up.',
          )}
        </p>
        <p className="text-xs text-neutral-500">
          {text('Aktuelle Version', 'Current version')}{' '}
          <strong className="font-mono text-neutral-800">{latest.version}</strong> · {formatDate(latest.date, isDe)}
        </p>
      </div>

      <section aria-labelledby="dl-standard" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-xs space-y-3">
          <h2 id="dl-standard" className="flex items-center gap-2 text-base font-semibold text-neutral-900">
            <Apple className="w-4 h-4" /> macOS
          </h2>
          <p className="text-xs text-neutral-600">{text('Ein Installer für Apple Silicon und Intel (.dmg).', 'One installer for Apple Silicon and Intel (.dmg).')}</p>
          <button type="button" data-download="mac" onClick={() => onDownload('mac')} className={`${button} bg-blue-600 hover:bg-blue-700 text-white`}>
            <Download className="w-4 h-4" /> {text('macOS laden (.dmg)', 'Download for macOS (.dmg)')}
          </button>
        </div>
        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-xs space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-neutral-900">
            <Monitor className="w-4 h-4" /> Windows
          </h2>
          <p className="text-xs text-neutral-600">{text('Installer für Windows, 64 Bit (.exe).', 'Installer for Windows, 64-bit (.exe).')}</p>
          <button type="button" data-download="windows" onClick={() => onDownload('windows')} className={`${button} bg-blue-600 hover:bg-blue-700 text-white`}>
            <Download className="w-4 h-4" /> {text('Windows laden (.exe)', 'Download for Windows (.exe)')}
          </button>
        </div>
      </section>

      <section aria-labelledby="dl-linux" className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="space-y-1">
          <h2 id="dl-linux" className="flex items-center gap-2 text-base font-semibold text-neutral-900">
            <Terminal className="w-4 h-4" /> Linux
          </h2>
          <p className="text-xs text-neutral-600">
            {text(
              'Für 64-Bit-Systeme (x86-64). Die Linux-Version ist neu und wurde noch wenig getestet: Wenn etwas nicht klappt, melde es gern über „Fehler melden“ oder per E-Mail.',
              'For 64-bit systems (x86-64). The Linux version is new and has seen little testing: if something does not work, please tell us via “Report a bug” or by email.',
            )}
          </p>
        </div>
        <ul className="divide-y divide-neutral-200 border border-neutral-200 rounded-xl">
          {LINUX_ROWS.map((row) => (
            <li key={row.kind} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="text-sm font-semibold text-neutral-900">{row.label}</div>
                <div className="text-xs text-neutral-600">{isDe ? row.de : row.en}</div>
                <code className="block max-w-full overflow-x-auto whitespace-nowrap rounded bg-neutral-100 px-2 py-1 text-[0.6875rem] text-neutral-800">{row.command}</code>
              </div>
              <a
                href={linuxUrl(row.kind)}
                data-download={`linux-${row.kind}`}
                className={`${button} shrink-0 bg-neutral-100 text-neutral-900 hover:bg-neutral-200`}
              >
                <Download className="w-4 h-4" /> {text(`${row.label} laden`, `Download ${row.label}`)}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="dl-exam" className="bg-white border border-amber-300 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3">
        <h2 id="dl-exam" className="flex items-center gap-2 text-base font-semibold text-neutral-900">
          <Lock className="w-4 h-4 text-amber-700" /> {text('Prüfungsversion (macOS & Windows)', 'Exam Edition (macOS & Windows)')}
        </h2>
        <p className="text-xs text-neutral-600 leading-relaxed max-w-3xl">
          {text(
            'Für Klassenarbeiten und Prüfungen: Der Prüfungsmodus ist fest eingeschaltet, Hilfen, Python-Umwandlung, Teilen und Online-Zugriffe sind aus. Sie installiert sich parallel zur normalen App und aktualisiert sich nicht selbst: Bei einer neuen Version bitte neu installieren.',
            'For supervised exams: Exam Mode is permanently on; assistants, Python conversion, sharing and online access are off. It installs next to the regular app and does not update itself: install the new version when one comes out.',
          )}
        </p>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" data-download="mac-exam" onClick={() => onDownload('mac-exam')} className={`${button} border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100`}>
            <Download className="w-4 h-4" /> {text('macOS Prüfung (.dmg)', 'macOS Exam (.dmg)')}
          </button>
          <button type="button" data-download="windows-exam" onClick={() => onDownload('windows-exam')} className={`${button} border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100`}>
            <Download className="w-4 h-4" /> {text('Windows Prüfung (.exe)', 'Windows Exam (.exe)')}
          </button>
        </div>
      </section>

      <section className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-neutral-900">
          <Globe className="w-4 h-4" /> {text('Ohne Installation', 'Without installing')}
        </h2>
        <p className="text-xs text-neutral-600">
          {text('Im Browser läuft der Editor sofort, auch auf iPad und Chromebook. Python lädt dort nach deiner Zustimmung, in der Desktop-App ist es enthalten und läuft offline.', 'The editor runs right away in the browser, also on iPad and Chromebook. Python loads there after your consent; the desktop app includes it and works offline.')}
        </p>
        <button type="button" onClick={onLaunchEditor} className={`${button} bg-neutral-100 text-neutral-900 hover:bg-neutral-200`}>
          {text('Editor im Browser öffnen', 'Open the editor in the browser')}
        </button>
      </section>

      <section aria-labelledby="dl-versions" className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <h2 id="dl-versions" className="text-base font-semibold text-neutral-900">{text('Versionen und Änderungen', 'Versions and changes')}</h2>
        <ul className="space-y-4">
          {CHANGELOG_RELEASES.slice(0, SHOWN_RELEASES).map((release) => (
            <li key={release.version} data-release={release.version} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <span className="font-mono text-sm font-semibold text-neutral-900">{release.version}</span>
                <span className="text-xs text-neutral-500">{formatDate(release.date, isDe)}</span>
                <a
                  href={`${GITHUB_REPO_URL}/releases/tag/v${release.version}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-blue-700 hover:underline"
                >
                  GitHub <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-sm font-medium text-neutral-800">{isDe ? release.titleDe : release.titleEn}</p>
              <ul className="list-disc pl-5 text-xs text-neutral-600 space-y-0.5">
                {(isDe ? release.changesDe : release.changesEn).map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <a href={`${GITHUB_REPO_URL}/releases`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline">
          {text('Alle Versionen auf GitHub', 'All versions on GitHub')} <ExternalLink className="w-3 h-3" />
        </a>
      </section>
    </article>
  );
};
