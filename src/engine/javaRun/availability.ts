import { IS_EXAM_EDITION } from '../../config/edition.ts';
import type { AppSettings, CodeLanguage } from '../../model/types.ts';
import { pythonFeatureState, type PythonFeatureState } from '../pythonRun/availability.ts';

/**
 * The language of the export, the editor and the run. Java and C# need a JDK or .NET SDK and therefore only exist
 * in the desktop app: in the browser the setting is ignored and everything stays Python.
 */
export function effectiveCodeLanguage(
  settings: Pick<AppSettings, 'codeLanguage'>,
  isDesktop: boolean,
): CodeLanguage {
  if (settings.codeLanguage === 'java') return isDesktop ? 'java' : 'python';
  if (settings.codeLanguage === 'csharp') return isDesktop ? 'csharp' : 'python';
  if (settings.codeLanguage === 'javascript') return 'javascript';
  return 'python';
}

/** Java export and Java run follow exactly the rules of their Python counterparts (exam mode / exam edition). */
export function javaFeatureState(examMode: boolean, examEdition: boolean = IS_EXAM_EDITION): PythonFeatureState {
  return pythonFeatureState(examMode, examEdition);
}

/** Name of the file that is saved and compiled. */
export const JAVA_FILE_NAME = 'Main.java';

export function languageLabel(language: CodeLanguage): string {
  return language === 'java' ? 'Java' : language === 'javascript' ? 'JavaScript' : language === 'csharp' ? 'C#' : 'Python';
}

export const JAVASCRIPT_FILE_NAME = 'main.js';
export const CSHARP_FILE_NAME = 'Program.cs';

export interface LanguageInfo {
  label: string;
  /** file extension with dot */
  ext: string;
  /** name of the saved file, when the language fixes it (Java: Main.java) */
  fileName: string | null;
  /** extensions offered by the open dialog */
  openExtensions: string[];
  /** start of a comment line */
  comment: '//' | '#';
}

export function languageInfo(language: CodeLanguage): LanguageInfo {
  switch (language) {
    case 'java':
      return { label: 'Java', ext: '.java', fileName: JAVA_FILE_NAME, openExtensions: ['java', 'txt'], comment: '//' };
    case 'csharp':
      return { label: 'C#', ext: '.cs', fileName: CSHARP_FILE_NAME, openExtensions: ['cs', 'txt'], comment: '//' };
    case 'javascript':
      return { label: 'JavaScript', ext: '.js', fileName: null, openExtensions: ['js', 'mjs', 'txt'], comment: '//' };
    default:
      return { label: 'Python', ext: '.py', fileName: null, openExtensions: ['py', 'txt'], comment: '#' };
  }
}
