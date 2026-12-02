import { IS_EXAM_EDITION } from '../../config/edition.ts';

export type PythonFeatureState =
  /** Exam Edition: the feature does not exist. */
  | 'absent'
  /** Exam Mode: shown greyed out; code view, export and execution are locked. */
  | 'locked'
  | 'available';

export function pythonFeatureState(examMode: boolean, examEdition: boolean = IS_EXAM_EDITION): PythonFeatureState {
  if (examEdition) return 'absent';
  return examMode ? 'locked' : 'available';
}
