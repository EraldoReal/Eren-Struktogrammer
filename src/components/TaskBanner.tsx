/** Shown when a project with a task text is opened (file, link or cloud): what the task is and who gave it. */
import React, { useEffect, useState } from 'react';
import { ClipboardList, X } from 'lucide-react';
import { useEditorStore } from '../store/editorStore.ts';

export const TaskBanner: React.FC<{ isDe: boolean; onOpenTests?: () => void }> = ({ isDe, onOpenTests }) => {
  const project = useEditorStore((s) => s.getActiveProject());
  const [hiddenFor, setHiddenFor] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const text = project.taskText?.trim();
  useEffect(() => setExpanded(false), [project.id]);
  if (!text || hiddenFor === project.id) return null;
  const long = text.length > 220 || text.split('\n').length > 4;
  const casesCount = project.testCases?.length ?? 0;

  return (
    <aside
      role="note"
      aria-label={isDe ? 'Aufgabe' : 'Task'}
      data-testid="task-banner"
      className="no-print absolute left-3 bottom-3 z-30 w-[min(26rem,calc(100%-1.5rem))] rounded-xl border border-blue-300 dark:border-blue-800 bg-blue-50/95 dark:bg-slate-900/95 p-3 text-xs text-slate-800 dark:text-slate-100 shadow-lg backdrop-blur-sm"
    >
      <div className="flex items-start gap-2">
        <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">
            {project.taskAuthor ? (isDe ? `Aufgabe von ${project.taskAuthor}` : `Task from ${project.taskAuthor}`) : isDe ? 'Aufgabe' : 'Task'}
          </div>
          <p className={`mt-1 whitespace-pre-wrap break-words ${expanded || !long ? '' : 'line-clamp-4'}`}>{text}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            {long && (
              <button type="button" onClick={() => setExpanded((v) => !v)} className="text-blue-700 dark:text-blue-300 hover:underline cursor-pointer">
                {expanded ? (isDe ? 'Weniger' : 'Less') : isDe ? 'Mehr' : 'More'}
              </button>
            )}
            {casesCount > 0 && onOpenTests && (
              <button type="button" onClick={onOpenTests} className="text-blue-700 dark:text-blue-300 hover:underline cursor-pointer">
                {isDe ? (casesCount === 1 ? '1 Testfall ansehen' : `${casesCount} Testfälle ansehen`) : casesCount === 1 ? 'View 1 test case' : `View ${casesCount} test cases`}
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          aria-label={isDe ? 'Aufgabe ausblenden' : 'Hide task'}
          title={isDe ? 'Ausblenden (bis zum nächsten Öffnen)' : 'Hide (until it is opened again)'}
          onClick={() => setHiddenFor(project.id)}
          className="rounded p-0.5 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
};
