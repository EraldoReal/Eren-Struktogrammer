import React from 'react';
import { AlertTriangle, CloudOff } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import { useCloudLinks } from '../cloud/cloudLinks';
import { useAutoSaveStatus } from '../cloud/autoSave';

/**
 * Next to the project tabs, only when the cloud needs attention (conflict, offline).
 * The normal states are shown by the cloud icon inside the tab.
 */
export const CloudStatus: React.FC<{ onOpenCloud: () => void }> = ({ onOpenCloud }) => {
  const isDe = useEditorStore((s) => s.appSettings.language) === 'de';
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const projectId = useEditorStore((s) => s.activeProjectId);
  const link = useCloudLinks((s) => s.links[projectId]);
  const status = useAutoSaveStatus((s) => s.byProject[projectId]?.state);
  if (!link || examMode || (status !== 'conflict' && status !== 'error')) return null;
  const conflict = status === 'conflict';
  return (
    <button
      type="button"
      onClick={onOpenCloud}
      data-testid="cloud-status"
      className="ml-2 hidden shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 sm:flex cursor-pointer"
    >
      {conflict ? <AlertTriangle className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
      {conflict ? (isDe ? 'Cloud-Konflikt' : 'Cloud conflict') : isDe ? 'Cloud offline' : 'Cloud offline'}
    </button>
  );
};
