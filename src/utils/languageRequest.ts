import { collectDiagnostics, postFeedback } from './bugReport.ts';

export interface LanguageRequest {
  /** The language the visitor wishes for, as they wrote it ("Español", "French"). */
  language: string;
  note: string;
  contact: string;
  honeypot: string;
}

export const LANGUAGE_SUGGESTIONS = [
  'Español', 'Français', 'Nederlands', 'Čeština', 'Polski', 'Italiano', 'Português', 'Türkçe', 'Русский', 'Українська', 'Magyar', 'Română', 'हिन्दी', '中文', '日本語', '한국어', 'العربية',
] as const;

/** The report title the wishes are collected under; they show up next to the bug reports on the server. */
export function languageRequestTitle(language: string): string {
  return `[Language] ${language.trim().replace(/\s+/g, ' ').slice(0, 60)}`;
}

export function canSendLanguageRequest(language: string): boolean {
  return language.trim().length >= 2;
}

/** Sends a language wish to the feedback service as an "idea" (no server change needed). */
export function submitLanguageRequest(
  request: LanguageRequest,
  appLanguage: 'de' | 'en',
  examMode: boolean,
): Promise<{ id: number }> {
  return postFeedback(
    {
      app: 'strukto',
      type: 'idea',
      title: languageRequestTitle(request.language),
      description: request.note.trim() || request.language.trim(),
      steps: '',
      expected: '',
      contact: request.contact.trim(),
      website: request.honeypot,
      diagnostics: collectDiagnostics({ language: appLanguage, examMode }),
    },
    appLanguage,
  );
}
