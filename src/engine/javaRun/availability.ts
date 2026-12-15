import { IS_EXAM_EDITION } from '../../config/edition.ts';
import type { AppSettings, CodeLanguage } from '../../model/types.ts';
import { pythonFeatureState, type PythonFeatureState } from '../pythonRun/availability.ts';

/**
 * The language of the export, the editor and the run. Java needs a JDK and therefore only exists in the
 * desktop app: in the browser the setting is ignored and everything stays Python.
 */
export function effectiveCodeLanguage(
  settings: Pick<AppSettings, 'codeLanguage'>,
  isDesktop: boolean,
): CodeLanguage {
  return isDesktop && settings.codeLanguage === 'java' ? 'java' : 'python';
}

/** Java export and Java run follow exactly the rules of their Python counterparts (exam mode / exam edition). */
export function javaFeatureState(examMode: boolean, examEdition: boolean = IS_EXAM_EDITION): PythonFeatureState {
  return pythonFeatureState(examMode, examEdition);
}

/** Name of the file that is saved and compiled. */
export const JAVA_FILE_NAME = 'Main.java';

export function languageLabel(language: CodeLanguage): string {
  return language === 'java' ? 'Java' : 'Python';
}
