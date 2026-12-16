import { useEffect, useState } from 'react';
import type { PythonDocState } from '../engine/pythonRun/windowSync.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { usePythonEditorStore } from '../store/pythonEditorStore.ts';
import { effectiveCodeLanguage } from '../engine/javaRun/availability.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';

/** The code the Python editor currently works on (main window only). */
/** What a new Java file starts with (not stored until the user types something). */
export const JAVA_STARTER = `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);

        System.out.println("Hallo Welt");
    }
}
`;

/** What a new C# file starts with (not stored until the user types something). */
export const CSHARP_STARTER = `using System;

class Program
{
    static void Main(string[] args)
    {
        Console.WriteLine("Hallo Welt");
    }
}
`;

/** What a new JavaScript file starts with (not stored until the user types something). */
export const JAVASCRIPT_STARTER = `// Hier kann JavaScript stehen. Eingaben: prompt("Frage: ")
console.log("Hallo Welt");
`;

export function usePythonDocument(): PythonDocState & { setShowExamWork(show: boolean): void } {
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const project = useEditorStore((s) => s.getActiveProject());
  const exam = usePythonEditorStore((s) => s.exam);
  const codeLanguage = useEditorStore((s) => effectiveCodeLanguage(s.appSettings, getPlatformAdapter().isDesktop));
  const [showExamWork, setShowExamWork] = useState(false);

  useEffect(() => {
    if (examMode && exam.startedAt === null) usePythonEditorStore.getState().startExam();
  }, [examMode, exam.startedAt]);

  useEffect(() => setShowExamWork(false), [project.id, examMode]);

  // Exam Mode only ever shows the exam buffer – never code that came with a file or link.
  const hasExamWork = !examMode && Boolean(project.examPythonCode);
  const viewingExamWork = hasExamWork && showExamWork;
  return {
    key: examMode
      ? `exam-${exam.startedAt}-${codeLanguage}`
      : `${project.id}-${viewingExamWork ? 'exam' : 'own'}-${codeLanguage}`,
    code: examMode
      ? exam.code
      : viewingExamWork
        ? project.examPythonCode!
        : codeLanguage === 'java'
          ? (project.javaCode ?? JAVA_STARTER)
          : codeLanguage === 'csharp'
            ? (project.csharpCode ?? CSHARP_STARTER)
            : codeLanguage === 'javascript'
              ? (project.javascriptCode ?? JAVASCRIPT_STARTER)
              : (project.pythonCode ?? ''),
    codeLanguage,
    projectName: project.name,
    dirty: Boolean(project.dirty),
    exam: examMode,
    examStartedAt: examMode ? exam.startedAt : null,
    hasExamWork,
    viewingExamWork,
    setShowExamWork,
  };
}
