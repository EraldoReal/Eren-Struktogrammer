import { operatorsOf } from '../engine/operatorLists';
import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Footprints, ListChecks, ExternalLink, Maximize2, Minimize2, X } from 'lucide-react';
import { TestCasesPanel } from './TestCasesPanel.tsx';
import { DeskCheckPanel } from './DeskCheckPanel.tsx';
import { collectProjectHints } from '../engine/structogramCheck.ts';
import { checkModePatch, structogramCheckMode } from '../store/checkMode.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { getTranslations } from '../store/i18n.ts';
import { CheckModeControl } from './HintViews.tsx';
import { startDrag } from './PythonWorkspace.tsx';

const WIDTH_KEY = 'strukto.checkWidth';
const MIN_WIDTH = 260;
const loadWidth = (): number | null => {
  try {
    const n = Number(window.localStorage.getItem(WIDTH_KEY));
    return Number.isFinite(n) && n >= MIN_WIDTH ? Math.min(n, 2000) : null;
  } catch {
    return null;
  }
};

export interface StructogramCheckSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after the checks were switched off here (the list and its button disappear). */
  onSwitchedOff: (message: string) => void;
  /** "hints" (default) or the desk check */
  tab?: CheckTab;
  onTabChange?: (tab: CheckTab) => void;
  isDark?: boolean;
  /** Desktop app: open the desk check in its own window. */
  onPopOutDesk?: () => void;
}

export type CheckTab = 'hints' | 'desk' | 'tests';

/** "Struktogramm prüfen": all hints of the project as a list; a click jumps to the element. */
export const StructogramCheckSidebar: React.FC<StructogramCheckSidebarProps> = ({ isOpen, onClose, onSwitchedOff, tab = 'hints', onTabChange, isDark = false, onPopOutDesk }) => {
  const diagrams = useEditorStore((s) => s.getActiveProject().diagrams);
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const revealNode = useEditorStore((s) => s.revealNode);
  const mode = useEditorStore((s) => structogramCheckMode(s.appSettings));
  const updateAppSettings = useEditorStore((s) => s.updateAppSettings);
  const language = useEditorStore((s) => s.appSettings.language);
  const customOperators = useEditorStore((s) => operatorsOf(s.appSettings));
  const isDe = language === 'de';
  const [customWidth, setCustomWidth] = useState<number | null>(loadWidth);
  const [maximized, setMaximized] = useState(false);
  const resize = (width: number) => {
    const w = Math.round(Math.max(MIN_WIDTH, Math.min(2000, width)));
    setCustomWidth(w);
    try {
      window.localStorage.setItem(WIDTH_KEY, String(w));
    } catch {
      /* private mode: only for this session */
    }
  };
  const t = getTranslations(language).dialogs;

  const entries = useMemo(() => (isOpen && tab === 'hints' ? collectProjectHints(diagrams, language) : []), [isOpen, tab, diagrams, language, customOperators]);
  if (!isOpen) return null;

  const count = entries.reduce((sum, e) => sum + e.hints.length, 0);

  return (
    <aside
      aria-label={isDe ? 'Struktogramm prüfen' : 'Check structogram'}
      style={maximized ? undefined : customWidth ? { width: customWidth } : undefined}
      className={`no-print flex flex-col border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 ${
        maximized
          ? 'absolute inset-0 z-40'
          : `relative shrink-0 h-full max-w-[85%] order-1 border-l z-30 ${customWidth ? '' : tab !== 'hints' ? 'w-[26rem] max-w-[60vw]' : 'w-[18.75rem]'}`
      }`}
    >
      {!maximized && (
        <div
          onPointerDown={(e) => {
            const origin = e.currentTarget.parentElement!.getBoundingClientRect().width;
            startDrag(e, (dx) => resize(origin - dx));
          }}
          title={isDe ? 'Breite anpassen' : 'Resize width'}
          className="absolute left-0 top-0 bottom-0 w-2 -translate-x-1 touch-none cursor-ew-resize hover:bg-blue-500/50 active:bg-blue-500 z-40"
        />
      )}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 px-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
        <div className="flex items-center gap-1.5 min-w-0">
          <ListChecks className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <h2 className="text-[0.8125rem] font-semibold truncate">{isDe ? 'Struktogramm prüfen' : 'Check structogram'}</h2>
        </div>
        <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => setMaximized((v) => !v)}
          aria-label={maximized ? (isDe ? 'Verkleinern' : 'Restore size') : isDe ? 'Vergrößern' : 'Maximise'}
          title={maximized ? (isDe ? 'Verkleinern' : 'Restore size') : isDe ? 'Vergrößern' : 'Maximise'}
          className="p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
        >
          {maximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
        {onPopOutDesk && tab === 'desk' && (
          <button
            type="button"
            onClick={onPopOutDesk}
            aria-label={isDe ? 'In eigenem Fenster öffnen' : 'Open in separate window'}
            title={isDe ? 'In eigenem Fenster öffnen' : 'Open in separate window'}
            className="p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={isDe ? 'Schließen' : 'Close'}
          className="p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
        </div>
      </div>

      <div role="tablist" className="flex shrink-0 gap-1 border-b border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs">
        {([
          ['hints', ListChecks, isDe ? 'Hinweise' : 'Hints'],
          ['desk', Footprints, isDe ? 'Schreibtischtest' : 'Desk check'],
          ['tests', ClipboardList, isDe ? 'Aufgabe' : 'Task'],
        ] as const).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            data-check-tab={key}
            onClick={() => onTabChange?.(key)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium cursor-pointer transition-colors ${
              tab === key
                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* stays mounted while the hints are shown, so a finished desk check is not lost */}
      <DeskCheckPanel isDe={isDe} isDark={isDark} active={tab === 'desk'} />
      {tab === 'tests' && <TestCasesPanel isDe={isDe} isDark={isDark} />}
      {tab === 'hints' && (
      <>

      <div className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-800 space-y-1">
        <CheckModeControl
          name="check-mode-sidebar"
          label={t.checkModeLabel}
          value={mode}
          labels={{ on: t.checkModeOn, check: t.checkModeCheck, off: t.checkModeOff }}
          onChange={(next) => {
            updateAppSettings(checkModePatch(next));
            if (next === 'off') onSwitchedOff(isDe ? 'Prüfungen ausgeschaltet. Wieder einschalten: Einstellungen.' : 'Checks switched off. Switch them on again in the settings.');
          }}
        />
        <p className="text-[0.6875rem] leading-snug text-slate-500 dark:text-slate-400">
          {mode === 'on'
            ? isDe ? 'Hinweise stehen auch direkt am Kasten.' : 'Hints also appear right on the element.'
            : isDe ? 'Hinweise erscheinen nur in dieser Liste.' : 'Hints only appear in this list.'}
        </p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2 text-xs" aria-live="polite">
        {count === 0 ? (
          <div className="flex gap-2 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{isDe ? 'Keine Hinweise gefunden.' : 'No hints found.'}</span>
          </div>
        ) : (
          <>
            <p className="font-semibold">
              {count} {isDe ? (count === 1 ? 'Hinweis' : 'Hinweise') : count === 1 ? 'hint' : 'hints'}
            </p>
            <ul className="space-y-1.5">
              {entries.map((entry) => (
                <li key={`${entry.diagramId}-${entry.nodeId}`}>
                  <button
                    type="button"
                    data-check-entry={entry.nodeId}
                    onClick={() => revealNode(entry.diagramId, entry.nodeId)}
                    className={`w-full text-left rounded-md border px-2.5 py-2 space-y-1 cursor-pointer transition-colors hover:border-amber-500 ${
                      selectedNodeId === entry.nodeId
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400 truncate">
                      {entry.diagramName} · <span className="font-mono">{entry.nodeText.replace(/\s+/g, ' ')}</span>
                    </div>
                    {entry.hints.map((h) => (
                      <div key={h.message} className="flex gap-1.5 leading-snug">
                        <span aria-hidden="true" className="text-amber-600 dark:text-amber-400">⚠</span>
                        <span className="break-words min-w-0">{h.message}</span>
                      </div>
                    ))}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <p className="px-2.5 py-2 border-t border-slate-200 dark:border-slate-800 text-[0.6875rem] leading-snug text-slate-500 dark:text-slate-400">
        {isDe
          ? 'Geprüft werden Variablen, Zahlen und Datentypen. Ob die Aufgabe richtig gelöst ist, kann die Prüfung nicht erkennen.'
          : 'Variables, numbers and data types are checked. The check cannot tell whether the task is solved correctly.'}
      </p>
      </>
      )}
    </aside>
  );
};
