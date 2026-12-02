import { isTauriEnvironment } from '../platform/adapter.ts';

export const BUG_REPORT_GITHUB_REPO = 'https://github.com/EraldoReal/Eren-Struktogrammer';
export const BUG_REPORT_EMAIL = 'info@best-tools.app';

// GitHub rejects /issues/new URLs that are too long (~8 KB); stay well below.
const MAX_GITHUB_URL_LENGTH = 7000;
// Many mail clients truncate or refuse very long mailto: links.
const MAX_MAILTO_LENGTH = 1800;

export interface BugReportInput {
  title: string;
  description: string;
  steps: string;
  expected: string;
  lang: 'de' | 'en';
}

export interface BugReportDiagnostics {
  version: string;
  platform: 'Web' | 'Desktop';
  userAgent: string;
  language: string;
  examMode: boolean;
  screen: string;
}

export function collectDiagnostics(
  opts: { language: string; examMode: boolean },
): BugReportDiagnostics {
  const hasWindow = typeof window !== 'undefined';
  return {
    version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'unknown',
    platform: isTauriEnvironment() ? 'Desktop' : 'Web',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
    language: opts.language,
    examMode: opts.examMode,
    screen: hasWindow
      ? `${window.innerWidth}×${window.innerHeight} @${window.devicePixelRatio || 1}x`
      : 'unknown',
  };
}

export function buildBugReportTitle(input: BugReportInput): string {
  const title = input.title.trim();
  return `[Bug] ${title || (input.lang === 'de' ? 'Fehlerbericht' : 'Bug report')}`;
}

export function buildBugReportBody(
  input: BugReportInput,
  diag: BugReportDiagnostics,
): string {
  const de = input.lang === 'de';
  const none = de ? '_keine Angabe_' : '_not provided_';
  const section = (heading: string, text: string) =>
    `### ${heading}\n${text.trim() || none}\n`;

  return [
    section(de ? 'Was ist passiert?' : 'What happened?', input.description),
    section(de ? 'Schritte zum Reproduzieren' : 'Steps to reproduce', input.steps),
    section(de ? 'Erwartetes Verhalten' : 'Expected behavior', input.expected),
    `### ${de ? 'Umgebung' : 'Environment'}`,
    `- Version: ${diag.version}`,
    `- ${de ? 'Plattform' : 'Platform'}: ${diag.platform}`,
    `- ${de ? 'Sprache' : 'Language'}: ${diag.language}`,
    `- ${de ? 'Prüfungsmodus' : 'Exam mode'}: ${diag.examMode ? 'on' : 'off'}`,
    `- ${de ? 'Fenster' : 'Window'}: ${diag.screen}`,
    `- User-Agent: \`${diag.userAgent}\``,
  ].join('\n');
}

function truncateToFit(
  body: string,
  build: (b: string) => string,
  maxLength: number,
  note: string,
): string {
  let url = build(body);
  if (url.length <= maxLength) return url;
  // Shrink the body until the encoded URL fits (encoding can expand chars ~9x).
  let lo = 0;
  let hi = body.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (build(body.slice(0, mid) + note).length <= maxLength) lo = mid;
    else hi = mid - 1;
  }
  url = build(body.slice(0, lo) + note);
  return url;
}

export function buildGithubIssueUrl(input: BugReportInput, diag: BugReportDiagnostics): string {
  const title = buildBugReportTitle(input);
  const note = input.lang === 'de' ? '\n\n…(gekürzt)' : '\n\n…(truncated)';
  const build = (body: string) =>
    `${BUG_REPORT_GITHUB_REPO}/issues/new?` +
    new URLSearchParams({ title, body, labels: 'bug' }).toString();
  return truncateToFit(buildBugReportBody(input, diag), build, MAX_GITHUB_URL_LENGTH, note);
}

export function buildMailtoUrl(input: BugReportInput, diag: BugReportDiagnostics): string {
  const subject = buildBugReportTitle(input);
  const note = input.lang === 'de' ? '\n\n…(gekürzt)' : '\n\n…(truncated)';
  // mailto needs %20 instead of '+', so use encodeURIComponent (not URLSearchParams).
  const build = (body: string) =>
    `mailto:${BUG_REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return truncateToFit(buildBugReportBody(input, diag), build, MAX_MAILTO_LENGTH, note);
}

export const BUG_REPORT_API = 'https://strukto.best-tools.app/api/feedback';

/** Posts a report to our own feedback API (stored server-side, no account needed). */
export async function postFeedback(payload: Record<string, unknown>, lang: 'de' | 'en'): Promise<{ id: number }> {
  const de = lang === 'de';
  let res: Response;
  try {
    res = await fetch(BUG_REPORT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      de
        ? 'Server nicht erreichbar. Bist du offline? Du kannst den Bericht alternativ per E-Mail senden.'
        : 'Server unreachable. Are you offline? You can send the report via email instead.',
    );
  }
  if (res.status === 429) {
    throw new Error(
      de
        ? 'Zu viele Berichte in kurzer Zeit. Bitte versuche es später noch einmal.'
        : 'Too many reports in a short time. Please try again later.',
    );
  }
  if (!res.ok) {
    throw new Error(
      de
        ? `Senden fehlgeschlagen (HTTP ${res.status}). Bitte nutze alternativ E-Mail.`
        : `Sending failed (HTTP ${res.status}). Please use email instead.`,
    );
  }
  const data = (await res.json().catch(() => ({}))) as { id?: number };
  return { id: typeof data.id === 'number' ? data.id : 0 };
}

/** Sends a general bug report. */
export function submitBugReport(
  input: BugReportInput,
  diag: BugReportDiagnostics,
  extra: { contact: string; honeypot: string },
): Promise<{ id: number }> {
  return postFeedback(
    {
      app: 'strukto',
      type: 'bug',
      title: input.title.trim(),
      description: input.description.trim(),
      steps: input.steps.trim(),
      expected: input.expected.trim(),
      contact: extra.contact.trim(),
      website: extra.honeypot,
      diagnostics: diag,
    },
    input.lang,
  );
}

/** Opens an http(s)/mailto URL in the system browser / mail client (web + Tauri). */
export async function openExternalUrl(url: string): Promise<void> {
  if (isTauriEnvironment()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
    return;
  }
  if (url.startsWith('mailto:')) {
    window.location.href = url;
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
