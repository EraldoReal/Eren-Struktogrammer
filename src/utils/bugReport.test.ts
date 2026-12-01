import { describe, expect, it } from 'vitest';
import {
  buildBugReportBody,
  buildBugReportTitle,
  buildGithubIssueUrl,
  buildMailtoUrl,
  type BugReportDiagnostics,
  type BugReportInput,
} from './bugReport.ts';

const diag: BugReportDiagnostics = {
  version: '2.0.2',
  platform: 'Web',
  userAgent: 'TestAgent/1.0',
  language: 'de',
  examMode: false,
  screen: '1280×800 @2x',
};

const input: BugReportInput = {
  title: 'Export kaputt',
  description: 'PNG ist leer & Text fehlt',
  steps: '1. Export\n2. PNG',
  expected: '',
  lang: 'de',
};

describe('bugReport', () => {
  it('builds a prefixed title with fallback', () => {
    expect(buildBugReportTitle(input)).toBe('[Bug] Export kaputt');
    expect(buildBugReportTitle({ ...input, title: '  ' })).toBe('[Bug] Fehlerbericht');
    expect(buildBugReportTitle({ ...input, title: '', lang: 'en' })).toBe('[Bug] Bug report');
  });

  it('includes sections, placeholders and diagnostics in the body', () => {
    const body = buildBugReportBody(input, diag);
    expect(body).toContain('### Was ist passiert?\nPNG ist leer & Text fehlt');
    expect(body).toContain('### Erwartetes Verhalten\n_keine Angabe_');
    expect(body).toContain('- Version: 2.0.2');
    expect(body).toContain('`TestAgent/1.0`');
  });

  it('creates a prefilled GitHub issue URL with bug label', () => {
    const url = new URL(buildGithubIssueUrl(input, diag));
    expect(url.origin + url.pathname).toBe(
      'https://github.com/EraldoReal/Eren-Struktogrammer/issues/new',
    );
    expect(url.searchParams.get('title')).toBe('[Bug] Export kaputt');
    expect(url.searchParams.get('labels')).toBe('bug');
    expect(url.searchParams.get('body')).toContain('PNG ist leer & Text fehlt');
  });

  it('creates a mailto URL using %20 instead of +', () => {
    const url = buildMailtoUrl(input, diag);
    expect(url.startsWith('mailto:info@best-tools.app?subject=')).toBe(true);
    expect(url).not.toContain('+');
    expect(decodeURIComponent(url)).toContain('PNG ist leer & Text fehlt');
  });

  it('truncates very long reports to stay within URL limits', () => {
    const long = { ...input, description: 'ä'.repeat(20000) };
    const gh = buildGithubIssueUrl(long, diag);
    const mail = buildMailtoUrl(long, diag);
    expect(gh.length).toBeLessThanOrEqual(7000);
    expect(mail.length).toBeLessThanOrEqual(1800);
    expect(new URL(gh).searchParams.get('body')).toMatch(/…\(gekürzt\)$/);
    expect(decodeURIComponent(mail)).toMatch(/…\(gekürzt\)$/);
  });
});
