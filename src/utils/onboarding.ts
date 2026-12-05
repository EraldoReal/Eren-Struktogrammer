import type { AppSettings } from '../model/types.ts';

export const UI_SCALES = [0.9, 1, 1.15, 1.3] as const;

/**
 * What the very first start changes: the welcome dialog is due (it stays due until closed, also if
 * the visitor only saw the start page), and the language follows the system.
 */
export function firstStartPatch(languages: readonly string[], path: string): Partial<AppSettings> {
  const english = path === '/en' || path.startsWith('/en/') || !languages.some((l) => l.toLowerCase().startsWith('de'));
  return { onboardingPending: true, language: english ? 'en' : 'de' };
}
