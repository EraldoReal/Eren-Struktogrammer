/**
 * True when compiled as the native Exam Edition ("Eren Struktogrammer Prüfung").
 * Controlled at build time via VITE_EXAM_EDITION=true (`npm run build:exam`).
 */
export const IS_EXAM_EDITION: boolean =
  typeof __IS_EXAM_EDITION__ !== 'undefined' && __IS_EXAM_EDITION__ === true;

/**
 * Normalizes persisted/patched AppSettings so Exam Mode cannot be turned off
 * in the Exam Edition build.
 */
export function enforceEditionSettings<T extends { examMode: boolean }>(settings: T): T {
  if (!IS_EXAM_EDITION || settings.examMode) return settings;
  return { ...settings, examMode: true };
}
