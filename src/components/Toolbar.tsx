import React, { useMemo } from 'react';
import {
  Undo2,
  Redo2,
  BookOpen,
  ChevronDown,
  ListChecks,
  Code2,
  Share,
  Sun,
  Moon,
  Settings,
  MousePointer2,
  Plus,
} from 'lucide-react';
import { pythonFeatureState } from '../engine/pythonRun/availability';
import { effectiveCodeLanguage, languageLabel } from '../engine/javaRun/availability';
import { getPlatformAdapter } from '../platform/adapter';
import { collectProjectHints } from '../engine/structogramCheck';
import { FavoritesBar } from './FavoritesBar';
import type { Command } from '../utils/commands';
import { formatShortcut } from './MenuBar';
import { ToolbarMenu, type ToolbarMenuEntry } from './ToolbarMenu';
import { structogramCheckMode } from '../store/checkMode';
import { useEditorStore } from '../store/editorStore';
import { getTranslations } from '../store/i18n';
import type { DiagramNode, InsertionTarget, NodeType } from '../model/types';
import { exportActivePng, exportActiveSvg, screenshotProject } from '../utils/diagramActions';

export interface ToolbarProps {
  onOpenSettings: () => void;
  onOpenPrint: () => void;
  operatorsOpen?: boolean;
  onOpenPython?: () => void;
  pythonEditorOpen?: boolean;
  onTogglePythonEditor?: () => void;
  onToggleOperators?: () => void;
  checkOpen?: boolean;
  /** "Struktogramm prüfen" (greyed out in Exam Mode). */
  onToggleCheck?: () => void;
  /** which part of "Prüfen" is open */
  checkTab?: 'hints' | 'desk' | 'tests';
  /** opens the desk check (absent when it is not available) */
  onOpenDeskCheck?: () => void;
  onCreateShareLink?: () => void;
  /** Pinned commands that are available right now. */
  favorites?: Command[];
  pinnedCount?: number;
  onAddFavorite?: () => void;
  onRemoveFavorite?: (id: string) => void;
  onNotify?: (message: string) => void;
}

export const NODE_TOOL_ORDER: NodeType[] = [
  'sequence',
  'subroutine',
  'if',
  'switch',
  'while',
  'doWhile',
  'for',
];

export function DinNodeIcon({
  type,
  className = 'w-5 h-4',
}: {
  type: NodeType;
  className?: string;
}) {
  switch (type) {
    case 'sequence':
      return (
        <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="14" rx="1" stroke="currentColor" strokeWidth="1.6" />
          <line x1="6" y1="8" x2="18" y2="8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="6" y1="12" x2="14" y2="12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'subroutine':
      return (
        <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="3" width="20" height="14" rx="1" stroke="currentColor" strokeWidth="1.6" />
          <line x1="5.5" y1="3" x2="5.5" y2="17" stroke="currentColor" strokeWidth="1.4" />
          <line x1="18.5" y1="3" x2="18.5" y2="17" stroke="currentColor" strokeWidth="1.4" />
          <line x1="8.5" y1="10" x2="15.5" y2="10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'if':
      return (
        <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2.5" width="20" height="15" rx="1" stroke="currentColor" strokeWidth="1.6" />
          <line x1="2" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="1.3" />
          <line x1="2" y1="2.5" x2="12" y2="10" stroke="currentColor" strokeWidth="1.3" />
          <line x1="22" y1="2.5" x2="12" y2="10" stroke="currentColor" strokeWidth="1.3" />
          <line x1="12" y1="10" x2="12" y2="17.5" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case 'switch':
      return (
        <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2.5" width="20" height="15" rx="1" stroke="currentColor" strokeWidth="1.6" />
          <line x1="2" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="1.3" />
          <line x1="2" y1="2.5" x2="16" y2="10" stroke="currentColor" strokeWidth="1.3" />
          <line x1="22" y1="2.5" x2="16" y2="10" stroke="currentColor" strokeWidth="1.3" />
          <line x1="9" y1="10" x2="9" y2="17.5" stroke="currentColor" strokeWidth="1.3" />
          <line x1="16" y1="10" x2="16" y2="17.5" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case 'while':
      return (
        <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M2 2.5 H22 V7.5 H7 V17.5 H2 Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="7" y="7.5" width="15" height="10" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case 'doWhile':
      return (
        <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M2 2.5 H7 V12.5 H22 V17.5 H2 Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="7" y="2.5" width="15" height="10" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case 'for':
      return (
        <svg viewBox="0 0 24 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M2 2.5 H22 V7.5 H7 V17.5 H2 Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line x1="5" y1="5" x2="19" y2="5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="7" y="7.5" width="15" height="10" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
  }
}

function findAfterNodeTarget(
  nodes: readonly DiagramNode[],
  nodeId: string,
  diagramId: string,
  parentId: string | null = null,
  branchKey?: InsertionTarget['branchKey']
): InsertionTarget | null {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.id === nodeId) {
      return {
        diagramId,
        parentId,
        ...(branchKey !== undefined ? { branchKey } : {}),
        index: i + 1,
      };
    }
    switch (node.type) {
      case 'if': {
        const t = findAfterNodeTarget(node.thenBranch, nodeId, diagramId, node.id, 'then');
        if (t) return t;
        const e = findAfterNodeTarget(node.elseBranch, nodeId, diagramId, node.id, 'else');
        if (e) return e;
        break;
      }
      case 'switch': {
        for (const c of node.cases) {
          const hit = findAfterNodeTarget(c.body, nodeId, diagramId, node.id, c.id);
          if (hit) return hit;
        }
        const d = findAfterNodeTarget(node.defaultBranch, nodeId, diagramId, node.id, 'default');
        if (d) return d;
        break;
      }
      case 'while':
      case 'doWhile':
      case 'for': {
        const b = findAfterNodeTarget(node.body, nodeId, diagramId, node.id, 'body');
        if (b) return b;
        break;
      }
      case 'sequence':
      case 'subroutine':
        break;
    }
  }
  return null;
}

/** One toolbar button; the label is hidden when the window is narrow. */
const TOOL =
  'relative flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[0.8125rem] font-medium transition-colors duration-150 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed';
const IDLE = 'text-slate-700 dark:text-slate-200 enabled:hover:bg-blue-50 dark:enabled:hover:bg-slate-800';
const ACTIVE = 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300';
const Divider = () => <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />;

export const Toolbar: React.FC<ToolbarProps> = ({
  onOpenSettings,
  onOpenPrint,
  operatorsOpen = false,
  onOpenPython,
  pythonEditorOpen = false,
  onTogglePythonEditor,
  onToggleOperators,
  checkOpen = false,
  onToggleCheck,
  checkTab = 'hints',
  onOpenDeskCheck,
  onCreateShareLink,
  favorites = [],
  pinnedCount = 0,
  onAddFavorite,
  onRemoveFavorite,
  onNotify,
}) => {
  const activeInsertTool = useEditorStore((s) => s.activeInsertTool);
  const setActiveInsertTool = useEditorStore((s) => s.setActiveInsertTool);
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const selectedDiagramId = useEditorStore((s) => s.selectedDiagramId);
  const insertNode = useEditorStore((s) => s.insertNode);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.canUndo);
  const canRedo = useEditorStore((s) => s.canRedo);
  const appSettings = useEditorStore((s) => s.appSettings);
  const updateAppSettings = useEditorStore((s) => s.updateAppSettings);
  const project = useEditorStore((s) => s.getActiveProject());

  const t = getTranslations(appSettings.language);
  const isDe = appSettings.language === 'de';
  const examMode = appSettings.examMode ?? false;
  const pythonState = pythonFeatureState(examMode);
  const codeLang = languageLabel(effectiveCodeLanguage(appSettings, getPlatformAdapter().isDesktop));
  // the website shows the Python button greyed out; clicking it offers the desktop app
  const isDark =
    appSettings.theme === 'dark' ||
    (appSettings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const activeDiagram =
    project.diagrams.find((d) => d.id === (selectedDiagramId ?? project.activeDiagramId)) ??
    project.diagrams[0] ??
    null;

  // the number on "Prüfen" only appears while hints are shown on the elements anyway
  const countHints = Boolean(onToggleCheck) && !examMode && structogramCheckMode(appSettings) === 'on';
  const hintCount = useMemo(
    () => (countHints ? collectProjectHints(project.diagrams, appSettings.language).reduce((sum, e) => sum + e.hints.length, 0) : 0),
    [countHints, project.diagrams],
  );

  const handleQuickAdd = () => {
    if (!activeDiagram) return;
    const toolToAdd: NodeType = activeInsertTool ?? 'sequence';
    let target: InsertionTarget | null = null;
    if (selectedNodeId) {
      target = findAfterNodeTarget(activeDiagram.nodes, selectedNodeId, activeDiagram.id);
    }
    if (!target) {
      target = {
        diagramId: activeDiagram.id,
        parentId: null,
        index: activeDiagram.nodes.length,
      };
    }
    insertNode(target, toolToAdd);
  };

  const exportEntries: ToolbarMenuEntry[] = [
    { id: 'png', label: isDe ? 'Als PNG speichern' : 'Save as PNG', run: () => void exportActivePng(2) },
    { id: 'svg', label: isDe ? 'Als SVG speichern' : 'Save as SVG', run: () => void exportActiveSvg() },
    {
      id: 'screenshot',
      label: isDe ? 'Bild in die Zwischenablage' : 'Copy image to clipboard',
      run: () => void screenshotProject(onNotify),
    },
    { id: 'print', label: isDe ? 'Drucken' : 'Print', hint: formatShortcut('Ctrl+P'), run: onOpenPrint },
    ...(onCreateShareLink ? [{ id: 'share', label: isDe ? 'Link zum Teilen' : 'Share link', run: onCreateShareLink }] : []),
  ];

  const lockedTitle = isDe ? 'Im Prüfungsmodus gesperrt' : 'Locked in Exam Mode';
  const checkEntries: ToolbarMenuEntry[] = [
    ...(onToggleCheck
      ? [{
          id: 'hints',
          label: hintCount > 0 ? `${isDe ? 'Hinweise' : 'Hints'} (${hintCount})` : isDe ? 'Hinweise' : 'Hints',
          checked: checkOpen && checkTab === 'hints',
          disabled: examMode,
          title: examMode ? lockedTitle : undefined,
          run: onToggleCheck,
        }]
      : []),
    ...(onOpenDeskCheck || (examMode && onToggleCheck)
      ? [{
          id: 'desk',
          label: isDe ? 'Schreibtischtest' : 'Desk check',
          checked: checkOpen && checkTab === 'desk',
          disabled: examMode || !onOpenDeskCheck,
          title: examMode ? lockedTitle : undefined,
          run: () => onOpenDeskCheck?.(),
        }]
      : []),
  ];

  const pythonEntries: ToolbarMenuEntry[] = [
    ...(onOpenPython && pythonState !== 'absent'
      ? [{
          id: 'convert',
          label: isDe ? `In ${codeLang} umwandeln` : `Convert to ${codeLang}`,
          disabled: !activeDiagram || pythonState === 'locked',
          title: pythonState === 'locked' ? (isDe ? 'Im Prüfungsmodus gesperrt' : 'Locked in Exam Mode') : undefined,
          run: onOpenPython,
        }]
      : []),
    ...(onTogglePythonEditor
      ? [{ id: 'editor', label: isDe ? `${codeLang}-Editor` : `${codeLang} editor`, checked: pythonEditorOpen, run: onTogglePythonEditor }]
      : []),
  ];

  return (
    <div className="@container relative z-[45] min-w-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 select-none">
      <div role="toolbar" aria-label={isDe ? 'Werkzeugleiste' : 'Editor toolbar'} className="flex min-h-12 flex-wrap items-center gap-x-1 gap-y-1 px-2 py-1">
        <button
          type="button"
          onClick={() => setActiveInsertTool(null)}
          data-tip={`${t.tools.select} (Esc)`}
          aria-label={t.tools.select}
          aria-pressed={activeInsertTool === null}
          className={`tip ${TOOL} ${activeInsertTool === null ? ACTIVE : IDLE}`}
        >
          <MousePointer2 className="w-4 h-4" />
        </button>

        {/* the seven DIN 66261 elements, names shown when there is room */}
        <div className="flex shrink-0 items-center gap-px rounded-[10px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-0.5">
          {NODE_TOOL_ORDER.map((type, idx) => {
            const isActive = activeInsertTool === type;
            const label = t.tools[type];
            const desc = t.tools[`${type}Desc` as keyof typeof t.tools] as string;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setActiveInsertTool(isActive ? null : type)}
                data-tip={`${label} (${idx + 1})`}
                aria-label={`${label} (${idx + 1}) – ${desc}`}
                aria-pressed={isActive}
                className={`tip ${pinnedCount > 0 ? 'tip-narrow-pinned' : 'tip-narrow'} ${TOOL} h-7 px-2 ${isActive ? 'bg-blue-600 text-white' : IDLE}`}
              >
                <DinNodeIcon type={type} className="w-5 h-4 shrink-0" />
                <span className={`hidden whitespace-nowrap ${pinnedCount > 0 ? '@min-[132rem]:inline' : '@min-[113.125rem]:inline'}`}>{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={!activeDiagram}
            data-tip={`${isDe ? 'Schnell einfügen' : 'Quick add'}: ${t.tools[activeInsertTool ?? 'sequence']}`}
            aria-label={isDe ? 'Schnell einfügen' : 'Quick add'}
            className={`tip ${TOOL} h-7 px-2 text-emerald-700 dark:text-emerald-300 enabled:hover:bg-emerald-50 dark:enabled:hover:bg-emerald-950/60`}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <Divider />
        <button type="button" onClick={undo} disabled={!canUndo()} data-tip={`${t.menu.undo} (${formatShortcut('Ctrl+Z')})`} aria-label={t.menu.undo} className={`tip ${TOOL} ${IDLE}`}>
          <Undo2 className="w-4 h-4" />
        </button>
        <button type="button" onClick={redo} disabled={!canRedo()} data-tip={`${t.menu.redo} (${formatShortcut('Ctrl+Y')})`} aria-label={t.menu.redo} className={`tip ${TOOL} ${IDLE}`}>
          <Redo2 className="w-4 h-4" />
        </button>

        {onAddFavorite && onRemoveFavorite ? (
          <FavoritesBar favorites={favorites} pinned={pinnedCount} isDe={isDe} onAdd={onAddFavorite} onRemove={onRemoveFavorite} />
        ) : (
          <div className="flex-1" />
        )}

        {onToggleOperators && (
          <button
            type="button"
            onClick={onToggleOperators}
            aria-pressed={operatorsOpen}
            data-tool="operators"
            title={isDe ? 'Operatorenliste (BW Abitur v2.2) ein-/ausblenden' : 'Show/hide operators'}
            className={`${TOOL} ${operatorsOpen ? ACTIVE : IDLE}`}
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden @min-[66.25rem]:inline">{isDe ? 'Operatoren' : 'Operators'}</span>
          </button>
        )}

        {checkEntries.length > 0 && (
          <ToolbarMenu
            entries={checkEntries}
            trigger={(open, toggle) => (
              <button
                type="button"
                onClick={toggle}
                aria-haspopup="menu"
                aria-expanded={open}
                data-tool="check"
                title={examMode ? lockedTitle : isDe ? 'Hinweise und Schreibtischtest' : 'Hints and desk check'}
                className={`${TOOL} ${open || checkOpen ? ACTIVE : IDLE}`}
              >
                <ListChecks className="w-4 h-4" />
                <span className="hidden @min-[66.25rem]:inline">{isDe ? 'Prüfen' : 'Check'}</span>
                {hintCount > 0 && (
                  <span data-hint-count className="min-w-[1.125rem] rounded-full bg-amber-400 px-1 text-center text-[0.6875rem] font-bold leading-[1.125rem] text-amber-950 tabular-nums">
                    {hintCount}
                  </span>
                )}
                <ChevronDown className="w-3.5 h-3.5 opacity-60" />
              </button>
            )}
          />
        )}

        {pythonEntries.length > 0 && (
            <ToolbarMenu
              entries={pythonEntries}
              trigger={(open, toggle) => (
                <button type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={open} data-tool="python" className={`${TOOL} ${open || pythonEditorOpen ? ACTIVE : IDLE}`}>
                  <Code2 className="w-4 h-4" />
                  <span className="hidden @min-[66.25rem]:inline">{codeLang}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                </button>
              )}
            />
        )}

        <ToolbarMenu
          entries={exportEntries}
          trigger={(open, toggle) => (
            <button type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={open} data-tool="export" className={`${TOOL} bg-blue-600 text-white enabled:hover:bg-blue-700`}>
              <Share className="w-4 h-4" />
              <span className="hidden @min-[66.25rem]:inline">{isDe ? 'Exportieren' : 'Export'}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>
          )}
        />

        <Divider />
        <button
          type="button"
          onClick={() => updateAppSettings({ theme: isDark ? 'light' : 'dark' })}
          data-tip={isDark ? t.menu.themeLight : t.menu.themeDark}
          aria-label={isDark ? t.menu.themeLight : t.menu.themeDark}
          className={`tip tip-end ${TOOL} ${IDLE}`}
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <button type="button" onClick={onOpenSettings} data-tip={t.menu.appSettings} aria-label={t.menu.appSettings} className={`tip tip-end ${TOOL} ${IDLE}`}>
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
