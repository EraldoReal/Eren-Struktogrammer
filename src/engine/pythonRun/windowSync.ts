/**
 * Sync between the editor in a separate window and the main window. The main window stays the only
 * owner of projects and files; the Python window just shows the document and reports typing.
 */
export const PYTHON_WINDOW_LABEL = 'python-editor';
export const TO_MAIN_EVENT = 'strukto:pyed-to-main';
export const TO_WINDOW_EVENT = 'strukto:pyed-to-window';

export interface PythonDocState {
  /** Identifies the edited document; changes with project, tab and exam session. */
  key: string;
  code: string;
  projectName: string;
  dirty: boolean;
  exam: boolean;
  examStartedAt: number | null;
  /** The project carries code written during an exam. */
  hasExamWork: boolean;
  viewingExamWork: boolean;
  /** Language of the editor (missing = Python). */
  codeLanguage?: import('../../model/types.ts').CodeLanguage;
}

export interface WindowState extends PythonDocState {
  language: 'de' | 'en';
  isDark: boolean;
  uiScale: number;
  /** Number of the last change from the Python window that the main window has seen. */
  ack: number;
}

export type ToMain =
  | { type: 'ready' }
  | { type: 'change'; key: string; code: string; seq: number }
  | { type: 'view'; showExamWork: boolean }
  | { type: 'save-project' };

export interface LocalDoc {
  key: string;
  code: string;
  /** Number of the last change made in the Python window. */
  seq: number;
}

/** Keeps newer typing when an older state of the same document arrives late. */
export function mergeState(local: LocalDoc | null, incoming: WindowState): LocalDoc {
  if (!local) return { key: incoming.key, code: incoming.code, seq: incoming.ack };
  if (local.key !== incoming.key || incoming.ack >= local.seq) {
    return { key: incoming.key, code: incoming.code, seq: Math.max(local.seq, incoming.ack) };
  }
  return local;
}

/** A change only applies to the document it was typed into. */
export function acceptsChange(doc: PythonDocState, change: { key: string }): boolean {
  return change.key === doc.key && !doc.viewingExamWork;
}

/** Separate desk-check window (desktop app): shows the trace of the project it is sent. */
export const DESK_WINDOW_LABEL = 'desk-check';
export const DESK_TO_MAIN_EVENT = 'strukto:desk-to-main';
export const DESK_TO_WINDOW_EVENT = 'strukto:desk-to-window';

export const DESK_RESULT_EVENT = 'strukto:desk-result-to-window';

export type DeskToMain =
  | { type: 'ready' }
  | { type: 'reveal'; diagramId: string; nodeId: string }
  // the result of a run in the window, kept in the main window for docking again
  | { type: 'result'; result: import('../../components/deskHandoff.ts').DeskResult | null }
  | { type: 'pos'; current: number };

export interface DeskWindowState {
  project: import('../../model/types.ts').ProjectDocument;
  language: 'de' | 'en';
  isDark: boolean;
  uiScale: number;
}
