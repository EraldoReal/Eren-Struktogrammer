import { useEffect, useState } from 'react';
import type { PythonDocState } from '../engine/pythonRun/windowSync.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { usePythonEditorStore } from '../store/pythonEditorStore.ts';

/** The code the Python editor currently works on (main window only). */
export function usePythonDocument(): PythonDocState & { setShowExamWork(show: boolean): void } {
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const project = useEditorStore((s) => s.getActiveProject());
  const exam = usePythonEditorStore((s) => s.exam);
  const [showExamWork, setShowExamWork] = useState(false);

  useEffect(() => {
    if (examMode && exam.startedAt === null) usePythonEditorStore.getState().startExam();
  }, [examMode, exam.startedAt]);

  useEffect(() => setShowExamWork(false), [project.id, examMode]);

  // Exam Mode only ever shows the exam buffer – never code that came with a file or link.
  const hasExamWork = !examMode && Boolean(project.examPythonCode);
  const viewingExamWork = hasExamWork && showExamWork;
  return {
    key: examMode ? `exam-${exam.startedAt}` : `${project.id}-${viewingExamWork ? 'exam' : 'own'}`,
    code: examMode ? exam.code : viewingExamWork ? project.examPythonCode! : (project.pythonCode ?? ''),
    projectName: project.name,
    dirty: Boolean(project.dirty),
    exam: examMode,
    examStartedAt: examMode ? exam.startedAt : null,
    hasExamWork,
    viewingExamWork,
    setShowExamWork,
  };
}
