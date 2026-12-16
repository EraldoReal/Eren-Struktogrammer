import { LanguageRequestDialog } from './components/LanguageRequestDialog';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MovedNotice } from './components/MovedNotice';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { BlogPage } from './components/BlogPages';
import { ContextMenu, type ContextMenuState } from './components/ContextMenu';
import { DownloadStatsModal } from './components/DownloadStatsModal';
import { HelpModal, type HelpTab } from './components/HelpModal';
import { LandingPage } from './components/LandingPage';
import { MenuBar } from './components/MenuBar';
import { NodeStyleModal } from './components/NodeStyleModal';
import { OperatorsSidebar } from './components/OperatorsSidebar';
import { PrintModal } from './components/PrintModal';
import { ProjectTabs } from './components/ProjectTabs';
import { PythonExportModal } from './components/PythonExportModal';
import { PythonEditorSidebar } from './components/PythonEditorSidebar';
import { StructogramCheckSidebar, type CheckTab } from './components/StructogramCheckSidebar';
import { TaskBanner } from './components/TaskBanner';
import { CommandPalette } from './components/CommandPalette';
import { Onboarding } from './components/Onboarding';
import { EmptyProject } from './components/StartScreens';
import { firstStartPatch } from './utils/onboarding';
import { formatShortcut } from './components/MenuBar';
import { NODE_TOOL_ORDER } from './components/Toolbar';
import { getTranslations } from './store/i18n';
import type { Command } from './utils/commands';
import { exportActivePng, exportActiveSvg, screenshotProject } from './utils/diagramActions';
import { isPristineProject } from './utils/pristineProject';
import { favoriteCommands, toggleFavorite } from './utils/favorites';
import { structogramCheckMode } from './store/checkMode';
import { applyWindowMode, startWindowMode, type StartWindowMode } from './platform/windowMode';
import { PythonWindowBridge } from './components/PythonWindowBridge';
import { closePythonWindow, openPythonWindow } from './components/pythonWindow';
import { DeskWindowBridge } from './components/DeskWindowBridge';
import { closeDeskWindow, openDeskWindow } from './components/deskWindow';
import { pythonEditorAvailable } from './engine/pythonRun/availability';
import { effectiveCodeLanguage, languageLabel } from './engine/javaRun/availability';
import { SeoSubPage, type SeoPageRoute } from './components/SeoPages';
import { SettingsModal } from './components/SettingsModal';
import { ShareModal } from './components/ShareModal';
import { CloudModal, type CloudMode } from './components/CloudModal';
import { findExample } from './data/examples';
import { serializeStruktogramm } from './model/serializer';
import { useCloudAutoSave } from './cloud/autoSave';
import { loadSession, useCloudSession } from './cloud/cloudClient';
import { useCloudLinks } from './cloud/cloudLinks';
import { isCloudProject, openCloudItem, saveToCloudQuietly, TOAST_EVENT } from './cloud/cloudSaved';
import { CloudStatus } from './components/CloudStatus';
import { BugReportModal } from './components/BugReportModal';
import { StatusBar } from './components/StatusBar';
import { Toolbar } from './components/Toolbar';
import { UpdateModal } from './components/UpdateModal';
import { WhatsNewModal } from './components/WhatsNewModal';
import { useStartupNotices } from './components/useStartupNotices';
import { WorkspaceCanvas } from './components/WorkspaceCanvas';
import type { DiagramNode, InsertionTarget, NodeType } from './model/types';
import { getPlatformAdapter, isTauriEnvironment } from './platform/adapter';
import { IS_EXAM_EDITION } from './config/edition';
import { useEditorStore } from './store/editorStore';
import { fetchAndDecryptShare, parseShareInput } from './utils/shareLink';

const TOOL_KEYS: NodeType[] = [
  'sequence',
  'subroutine',
  'if',
  'switch',
  'while',
  'doWhile',
  'for',
];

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
        const inThen = findAfterNodeTarget(node.thenBranch, nodeId, diagramId, node.id, 'then');
        if (inThen) return inThen;
        const inElse = findAfterNodeTarget(node.elseBranch, nodeId, diagramId, node.id, 'else');
        if (inElse) return inElse;
        break;
      }
      case 'switch': {
        for (const c of node.cases) {
          const inCase = findAfterNodeTarget(c.body, nodeId, diagramId, node.id, c.id);
          if (inCase) return inCase;
        }
        const inDefault = findAfterNodeTarget(
          node.defaultBranch,
          nodeId,
          diagramId,
          node.id,
          'default'
        );
        if (inDefault) return inDefault;
        break;
      }
      case 'while':
      case 'doWhile':
      case 'for': {
        const inBody = findAfterNodeTarget(node.body, nodeId, diagramId, node.id, 'body');
        if (inBody) return inBody;
        break;
      }
      case 'sequence':
      case 'subroutine':
        break;
    }
  }
  return null;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

const NO_FAVORITES: string[] = [];

export const App: React.FC = () => {
  const loadAppSettings = useEditorStore((s) => s.loadAppSettings);
  const themeSetting = useEditorStore((s) => s.appSettings.theme);
  const uiScale = useEditorStore((s) => s.appSettings.uiScale ?? 1);
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const appLanguage = useEditorStore((s) => s.appSettings.language);
  const lastError = useEditorStore((s) => s.lastError);
  const clearError = useEditorStore((s) => s.clearError);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [pythonExportOpen, setPythonExportOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpTab, setHelpTab] = useState<HelpTab>('elements');
  const [updateOpen, setUpdateOpen] = useState(false);
  const [bugReportOpen, setBugReportOpen] = useState(false);
  const [languageRequestOpen, setLanguageRequestOpen] = useState(false);
  const requestLanguage = IS_EXAM_EDITION ? undefined : () => setLanguageRequestOpen(true);
  const [statsOpen, setStatsOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (isTauriEnvironment() || typeof window === 'undefined') return '/app';
    if (window.location.hash === '#app') return '/app';
    return window.location.pathname || '/';
  });

  useEffect(() => {
    if (isTauriEnvironment()) return;
    const onPopState = () => {
      setCurrentPath(
        window.location.hash === '#app' ? '/app' : window.location.pathname || '/'
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((path: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
  }, []);

  const handleLaunchEditor = useCallback(() => {
    navigateTo('/app');
  }, [navigateTo]);
  const [operatorsOpen, setOperatorsOpen] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  // start screen of an untouched project; remembered per project for this session
  const [startedProjects, setStartedProjects] = useState<ReadonlySet<string>>(new Set());
  // whoever follows a shared link sees the structogram first; the welcome dialog waits for the next visit
  const [openedByShareLink] = useState(() => typeof window !== 'undefined' && window.location.hash.startsWith('#s='));
  const onboardingPending = useEditorStore((s) => s.appSettings.onboardingPending === true);
  // the exam edition starts right on the start screen
  const showOnboarding = onboardingPending && !openedByShareLink && !IS_EXAM_EDITION;
  const showMotifs = useEditorStore((s) => s.appSettings.showMotifs !== false);
  const recentFiles = useEditorStore((s) => s.appSettings.recentFiles);
  const animations = useEditorStore((s) => s.appSettings.animations !== false);
  useEffect(() => {
    document.documentElement.dataset.motion = animations ? 'on' : 'off';
  }, [animations]);
  const checkMode = useEditorStore((s) => structogramCheckMode(s.appSettings));
  const checkAvailable = !IS_EXAM_EDITION && checkMode !== 'off';
  const [checkTab, setCheckTab] = useState<CheckTab>('hints');
  const deskCheckAvailable = !IS_EXAM_EDITION && !examMode;
  const [deskPoppedOut, setDeskPoppedOut] = useState(false);
  const popOutDesk = () => {
    void openDeskWindow(useEditorStore.getState().appSettings.language === 'de' ? 'Schreibtischtest' : 'Desk check').then(
      () => {
        setDeskPoppedOut(true);
        setCheckOpen(false);
      },
      (error) => useEditorStore.setState({ lastError: String(error) }),
    );
  };
  const openDeskCheck = () => {
    // while the desk check lives in its own window, the menu entry brings that window to the front
    if (deskPoppedOut) return popOutDesk();
    setCheckTab('desk');
    setCheckOpen(true);
  };
  useEffect(() => {
    if (examMode || (!checkAvailable && checkTab === 'hints')) setCheckOpen(false);
  }, [examMode, checkAvailable, checkTab]);
  const [pythonEditorOpen, setPythonEditorOpen] = useState(false);
  const [pythonPoppedOut, setPythonPoppedOut] = useState(false);

  const popOutPython = () => {
    void openPythonWindow().then(
      () => {
        setPythonPoppedOut(true);
        setPythonEditorOpen(false);
      },
      (error) => useEditorStore.setState({ lastError: String(error) }),
    );
  };
  // while the editor lives in its own window, the toolbar button brings that window to the front
  // Python runs offline in the desktop app and, after consent, in the browser (Pyodide from jsDelivr).
  const inDesktopApp = getPlatformAdapter().isDesktop;
  const openPythonExport = () => setPythonExportOpen(true);
  const togglePythonEditor = () => {
    if (inDesktopApp && pythonPoppedOut) popOutPython();
    else setPythonEditorOpen((v) => !v);
  };
  const [shareModalMode, setShareModalMode] = useState<'create' | 'open' | null>(null);
  const [cloudMode, setCloudMode] = useState<CloudMode | null>(null);
  useCloudAutoSave();
  const cloudSession = useCloudSession();
  /** Ctrl+S / File → Save: cloud projects go to the cloud, everything else to disk. */
  const saveActiveProject = useCallback(() => {
    const state = useEditorStore.getState();
    const id = state.activeProjectId;
    if (!IS_EXAM_EDITION && !state.appSettings.examMode && isCloudProject(id)) {
      void saveToCloudQuietly(id, state.appSettings.language === 'de').then((r) => {
        if (r === 'conflict') setCloudMode('save');
      });
      return;
    }
    void state.saveProjectFile(false);
  }, []);
  const cloudRecentAll = useCloudLinks((s) => s.recent);
  const cloudRecent = cloudSession ? cloudRecentAll.filter((r) => r.userId === cloudSession.user.id).slice(0, 3) : [];
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2500);
  }, []);

  useEffect(() => {
    const onToast = (e: Event) => showToast((e as CustomEvent<string>).detail);
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, [showToast]);
  const [nodeStyleTarget, setNodeStyleTarget] = useState<{
    diagramId: string;
    nodeId: string;
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null);

  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Desktop: open in full screen (or as chosen in the settings) once the settings are known
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const windowMode = useEditorStore((s) => startWindowMode(s.appSettings.startWindowMode));
  const appliedWindowMode = useRef<StartWindowMode | null>(null);
  useEffect(() => {
    if (!settingsLoaded || !getPlatformAdapter().isDesktop || appliedWindowMode.current === windowMode) return;
    const atStartup = appliedWindowMode.current === null;
    appliedWindowMode.current = windowMode;
    void applyWindowMode(windowMode, atStartup).catch(() => undefined);
  }, [settingsLoaded, windowMode]);

  const notices = useStartupNotices(settingsLoaded && !showOnboarding);

  // Load persisted settings on mount; the very first start follows the system language
  useEffect(() => {
    const neverUsed = getPlatformAdapter().loadSettings().then((saved) => !saved, () => false);
    void neverUsed.then(async (fresh) => {
      await loadAppSettings();
      const path = isTauriEnvironment() ? '/app' : window.location.pathname;
      const { updateAppSettings } = useEditorStore.getState();
      if (fresh) updateAppSettings(firstStartPatch(navigator.languages?.length ? navigator.languages : [navigator.language || 'de'], path));
      else if (path === '/en' || path.startsWith('/en/')) updateAppSettings({ language: 'en' });
      setSettingsLoaded(true);
    });
  }, [loadAppSettings]);

  // Link from the cloud portal (?cloudItem=ID): open that cloud file, signing in first if needed.
  useEffect(() => {
    if (IS_EXAM_EDITION || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const itemId = params.get('cloudItem');
    if (!itemId) return;
    setCurrentPath('/app');
    window.history.replaceState(null, '', '/app');
    if (useEditorStore.getState().appSettings.examMode) return;
    if (!loadSession()) {
      setCloudMode('open');
      return;
    }
    void openCloudItem(itemId, useEditorStore.getState().appSettings.language === 'de');
  }, []);

  // Built-in example (?example=bubblesort, ?example=blog:<slug>): opens it in the editor.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = new URLSearchParams(window.location.search).get('example');
    if (!id) return;
    const diagram = findExample(id);
    setCurrentPath('/app');
    window.history.replaceState(null, '', '/app');
    if (diagram) useEditorStore.getState().openDiagramFromContent(serializeStruktogramm(diagram));
  }, []);

  // Auto-open shared link (#s=ID.KEY) in URL hash (disabled in Exam Edition)
  useEffect(() => {
    if (IS_EXAM_EDITION || typeof window === 'undefined') return;
    const handleHashShare = async () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#s=')) return;
      if (!parseShareInput(hash)) return;

      setCurrentPath('/app');
      window.history.replaceState(null, '', '/app');
      try {
        const lang = useEditorStore.getState().appSettings.language;
        const json = await fetchAndDecryptShare(hash, lang);
        useEditorStore.getState().openProjectFromContent(json);
        showToast(
          lang === 'de'
            ? 'Geteiltes Projekt geöffnet.'
            : 'Shared project opened.',
        );
      } catch (err) {
        useEditorStore.setState({ lastError: (err as Error).message });
      }
    };
    void handleHashShare();
    window.addEventListener('hashchange', handleHashShare);
    return () => window.removeEventListener('hashchange', handleHashShare);
  }, [showToast]);

  // Listen to OS color scheme changes when theme === 'system'
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDark =
    themeSetting === 'dark' || (themeSetting === 'system' && systemDark);
  const themeClass = isDark ? 'dark' : 'light';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(themeClass);
  }, [themeClass]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${Math.round(16 * uiScale)}px`;
  }, [uiScale]);

  // Warn before closing browser tab or desktop window with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasDirty = useEditorStore.getState().projects.some((p) => p.dirty);
      if (hasDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    let unlistenClose: (() => void) | undefined;
    let cancelled = false;
    if (getPlatformAdapter().isDesktop) {
      void import('@tauri-apps/api/window').then(async ({ getCurrentWindow }) => {
        const unlisten = await getCurrentWindow().onCloseRequested(async (event) => {
          const state = useEditorStore.getState();
          const hasDirty = state.projects.some((p) => p.dirty);
          if (hasDirty) {
            const msg =
              state.appSettings.language === 'de'
                ? 'Es gibt ungespeicherte Änderungen. App trotzdem schließen?'
                : 'You have unsaved changes. Quit anyway?';
            const title =
              state.appSettings.language === 'de'
                ? 'Ungespeicherte Änderungen'
                : 'Unsaved Changes';
            const { confirm } = await import('@tauri-apps/plugin-dialog');
            const confirmed = await confirm(msg, { title, kind: 'warning' });
            if (!confirmed) {
              event.preventDefault();
              return;
            }
          }
          // otherwise the app would keep running with only the Python window left
          await closePythonWindow().catch(() => undefined);
          await closeDeskWindow().catch(() => undefined);
        });
        // Effect may have been cleaned up while the import/listen was pending (StrictMode).
        if (cancelled) unlisten();
        else unlistenClose = unlisten;
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('beforeunload', handleBeforeUnload);
      unlistenClose?.();
    };
  }, []);

  // Listen to native macOS menu bar events in Tauri desktop app
  useEffect(() => {
    if (!getPlatformAdapter().isDesktop) return;
    let unlisten: (() => void) | undefined;
    let cancelled = false;

    void import('@tauri-apps/api/event').then(async ({ listen }) => {
      const stop = await listen<string>('menu-action', (event) => {
        const state = useEditorStore.getState();
        const scale = state.appSettings.uiScale ?? 1;
        switch (event.payload) {
          case 'file-new-project':
            state.newProject();
            break;
          case 'file-new-diagram':
            state.addDiagram();
            break;
          case 'file-open-project':
            void state.openProjectFile();
            break;
          case 'file-save-project':
            saveActiveProject();
            break;
          case 'file-save-project-as':
            void state.saveProjectFile(true);
            break;
          case 'file-share-create':
            if (!IS_EXAM_EDITION) setShareModalMode('create');
            break;
          case 'file-share-open':
            if (!IS_EXAM_EDITION) setShareModalMode('open');
            break;
          case 'file-print':
            setPrintOpen(true);
            break;
          case 'edit-undo':
          case 'edit-redo': {
            if (!document.hasFocus()) break; // the Python window handles its own undo
            const redo = event.payload === 'edit-redo';
            // ⌘Z inside the Python editor belongs to its text, not to the structogram
            const editor = document.activeElement?.closest('.cm-editor');
            if (editor) editor.dispatchEvent(new CustomEvent(redo ? 'strukto:redo' : 'strukto:undo'));
            else if (redo) state.redo();
            else state.undo();
            break;
          }
          case 'view-zoom-in':
            state.setZoom(state.getActiveProject().zoom + 0.15);
            break;
          case 'view-zoom-out':
            state.setZoom(state.getActiveProject().zoom - 0.15);
            break;
          case 'view-reset':
            state.resetView();
            break;
          case 'view-ui-up':
            state.updateAppSettings({
              uiScale: Math.min(1.4, Number((scale + 0.1).toFixed(2))),
            });
            break;
          case 'view-ui-down':
            state.updateAppSettings({
              uiScale: Math.max(0.8, Number((scale - 0.1).toFixed(2))),
            });
            break;
          case 'view-ui-reset':
            state.updateAppSettings({ uiScale: 1 });
            break;
          case 'view-arrange':
            state.arrangeDiagramsGrid();
            break;
          case 'options-settings':
            setSettingsOpen(true);
            break;
          case 'help-shortcuts':
            setHelpTab('elements');
            setHelpOpen(true);
            break;
          case 'help-update':
            if (!IS_EXAM_EDITION) setUpdateOpen(true);
            break;
          case 'help-bug-report':
            if (!IS_EXAM_EDITION) setBugReportOpen(true);
            break;
          case 'help-about':
            setHelpTab('imprint');
            setHelpOpen(true);
            break;
        }
      });
      // Effect may have been cleaned up while the import/listen was pending (StrictMode).
      if (cancelled) stop();
      else unlisten = stop;
    });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = useEditorStore.getState();

      if (e.key === 'Escape') {
        if (contextMenu) setContextMenu(null);
        if (settingsOpen) setSettingsOpen(false);
        if (printOpen) setPrintOpen(false);
        if (pythonExportOpen) setPythonExportOpen(false);
        if (helpOpen) setHelpOpen(false);
        if (nodeStyleTarget) setNodeStyleTarget(null);
        if (state.activeInsertTool !== null) state.setActiveInsertTool(null);
        if (state.editingNodeId !== null) state.setEditingNode(null);
        return;
      }

      // ⌘K / Ctrl+K: command search (not in the Python editor, where it edits text)
      if (
        (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' &&
        !(e.target instanceof HTMLElement && e.target.closest('.cm-editor')) &&
        !document.querySelector('[aria-modal="true"]')
      ) {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }

      // Skip shortcuts while editing text or inside form controls
      if (state.editingNodeId !== null || isEditableTarget(e.target)) {
        return;
      }

      // Skip canvas/editor shortcuts when a modal is open
      if (settingsOpen || printOpen || pythonExportOpen || helpOpen || nodeStyleTarget !== null) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          state.redo();
        } else {
          state.undo();
        }
        return;
      }

      if (mod && key === 'y') {
        e.preventDefault();
        state.redo();
        return;
      }

      if (mod && key === 'c') {
        if (state.selectedDiagramId && state.selectedNodeId) {
          e.preventDefault();
          state.copyNode(state.selectedDiagramId, state.selectedNodeId);
        }
        return;
      }

      if (mod && key === 'x') {
        if (state.selectedDiagramId && state.selectedNodeId) {
          e.preventDefault();
          state.cutNode(state.selectedDiagramId, state.selectedNodeId);
        }
        return;
      }

      if (mod && key === 'v') {
        if (state.clipboardNode) {
          e.preventDefault();
          const project = state.getActiveProject();
          const diagId =
            state.selectedDiagramId ??
            project.activeDiagramId ??
            project.diagrams[0]?.id;
          const diag = project.diagrams.find((d) => d.id === diagId);
          if (!diag) return;

          const afterTarget = state.selectedNodeId
            ? findAfterNodeTarget(diag.nodes, state.selectedNodeId, diag.id)
            : null;
          const target: InsertionTarget = afterTarget ?? {
            diagramId: diag.id,
            parentId: null,
            index: diag.nodes.length,
          };
          state.pasteNode(target);
        }
        return;
      }

      if (mod && key === 's') {
        e.preventDefault();
        if (e.shiftKey) void state.saveProjectFile(true);
        else saveActiveProject();
        return;
      }

      if (mod && key === 'o') {
        e.preventDefault();
        void state.openProjectFile();
        return;
      }

      if (mod && key === 'n') {
        e.preventDefault();
        if (e.shiftKey) {
          state.addDiagram();
        } else {
          state.newProject();
        }
        return;
      }

      if (mod && key === 'd') {
        if (state.selectedDiagramId && state.selectedNodeId) {
          e.preventDefault();
          state.duplicateNode(state.selectedDiagramId, state.selectedNodeId);
        }
        return;
      }

      if (mod && key === ',') {
        e.preventDefault();
        setSettingsOpen(true);
        return;
      }

      if (mod && (key === '=' || key === '+')) {
        e.preventDefault();
        state.setZoom(state.getActiveProject().zoom + 0.15);
        return;
      }

      if (mod && key === '-') {
        e.preventDefault();
        state.setZoom(state.getActiveProject().zoom - 0.15);
        return;
      }

      if (mod && key === '0') {
        e.preventDefault();
        state.resetView();
        return;
      }

      if (e.altKey && !mod && e.key === 'ArrowUp') {
        if (state.selectedDiagramId && state.selectedNodeId) {
          e.preventDefault();
          state.moveNodeUp(state.selectedDiagramId, state.selectedNodeId);
        }
        return;
      }

      if (e.altKey && !mod && e.key === 'ArrowDown') {
        if (state.selectedDiagramId && state.selectedNodeId) {
          e.preventDefault();
          state.moveNodeDown(state.selectedDiagramId, state.selectedNodeId);
        }
        return;
      }

      if (e.key === 'F1') {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }

      if (mod && key === 'p') {
        e.preventDefault();
        setPrintOpen(true);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedDiagramId && state.selectedNodeId) {
          e.preventDefault();
          state.deleteNode(state.selectedDiagramId, state.selectedNodeId);
        }
        return;
      }

      if (!mod && !e.altKey && e.key >= '1' && e.key <= '7') {
        const tool = TOOL_KEYS[Number(e.key) - 1];
        if (tool) {
          e.preventDefault();
          state.setActiveInsertTool(
            state.activeInsertTool === tool ? null : tool
          );
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [contextMenu, settingsOpen, printOpen, pythonExportOpen, helpOpen, nodeStyleTarget]);

  const handleContextMenuNode = useCallback(
    (e: React.MouseEvent, diagramId: string, nodeId: string) => {
      e.preventDefault();
      e.stopPropagation();
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        diagramId,
        nodeId,
      });
    },
    []
  );

  const handleContextMenuCanvas = useCallback(
    (e: React.MouseEvent, diagramId?: string) => {
      e.preventDefault();
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        ...(diagramId ? { diagramId } : {}),
      });
    },
    []
  );

  const activeProject = useEditorStore((s) => s.getActiveProject());
  const activeInsertTool = useEditorStore((s) => s.activeInsertTool);
  const markStarted = useCallback((projectId: string) => setStartedProjects((old) => new Set(old).add(projectId)), []);
  const showStartScreen = isPristineProject(activeProject) && !startedProjects.has(activeProject.id) && !activeInsertTool;
  // choosing an element in the toolbar is a start, too
  useEffect(() => {
    if (activeInsertTool) markStarted(useEditorStore.getState().activeProjectId);
  }, [activeInsertTool, markStarted]);

  const buildCommands = (): Command[] => {
    const state = useEditorStore.getState();
    const t = getTranslations(appLanguage);
    const isDe = appLanguage === 'de';
    const text = (de: string, en: string) => (isDe ? de : en);
    const command = (id: string, label: string, run: () => void, shortcut?: string, keywords?: string): Command => ({ id, label, run, shortcut, keywords });
    const list: Command[] = [
      command('new-project', t.menu.newProject, () => state.newProject(), 'Ctrl+N'),
      command('new-diagram', text('Neues Struktogramm', 'New structogram'), () => state.addDiagram(), 'Ctrl+Shift+N', 'diagramm'),
      command('open', t.menu.openProject, () => void state.openProjectFile(), 'Ctrl+O', 'datei file'),
      command('save', text('Projekt speichern', 'Save project'), saveActiveProject, 'Ctrl+S'),
      command('save-as', text('Projekt speichern unter', 'Save project as'), () => void state.saveProjectFile(true), 'Ctrl+Shift+S'),
      ...NODE_TOOL_ORDER.map((type, i) => command(`insert-${type}`, `${text('Einfügen', 'Insert')}: ${t.tools[type]}`, () => state.setActiveInsertTool(type), String(i + 1), 'baustein element')),
      command('undo', t.menu.undo, () => state.undo(), 'Ctrl+Z'),
      command('redo', t.menu.redo, () => state.redo(), 'Ctrl+Y'),
      command('arrange', t.menu.arrangeGrid, () => state.arrangeDiagramsGrid(), undefined, 'anordnen raster'),
      command('zoom-in', t.menu.zoomIn, () => state.setZoom(state.getActiveProject().zoom + 0.15), 'Ctrl++', 'zoom'),
      command('zoom-out', t.menu.zoomOut, () => state.setZoom(state.getActiveProject().zoom - 0.15), 'Ctrl+-', 'zoom'),
      command('zoom-reset', t.menu.resetView, () => state.resetView(), 'Ctrl+0', 'zoom'),
      command('png', text('Als PNG speichern', 'Save as PNG'), () => void exportActivePng(2), undefined, 'bild export'),
      command('svg', text('Als SVG speichern', 'Save as SVG'), () => void exportActiveSvg(), undefined, 'bild export vektor'),
      command('screenshot', text('Bild in die Zwischenablage', 'Copy image to clipboard'), () => void screenshotProject(showToast), undefined, 'screenshot export'),
      command('print', text('Drucken', 'Print'), () => setPrintOpen(true), 'Ctrl+P', 'pdf'),
      command('operators', text('Operatoren ein- oder ausblenden', 'Show or hide operators'), () => setOperatorsOpen((v) => !v)),
      command('theme', isDark ? t.menu.themeLight : t.menu.themeDark, () => state.updateAppSettings({ theme: isDark ? 'light' : 'dark' }), undefined, 'hell dunkel dark light'),
      command('settings', t.menu.appSettings, () => setSettingsOpen(true), 'Ctrl+,'),
      command('shortcuts', t.menu.shortcuts, () => { setHelpTab('shortcuts'); setHelpOpen(true); }, 'F1', 'hilfe help'),
    ];
    if (checkAvailable && !examMode) list.push(command('check', isDe ? 'Struktogramm prüfen' : 'Check structogram', () => setCheckOpen(true), undefined, 'hinweise fehler hints errors check'));
    if (!IS_EXAM_EDITION && !examMode) list.push(command('task-tests', text('Aufgabe und Testfälle', 'Task and test cases'), () => { setCheckTab('tests'); setCheckOpen(true); }, undefined, 'aufgabe testfall lehrer task test cases teacher'));
    if (deskCheckAvailable) list.push(command('desk-check', isDe ? 'Schreibtischtest' : 'Desk check', openDeskCheck, undefined, 'trace tabelle schritt step simulator ablauf'));
    const langName = languageLabel(effectiveCodeLanguage(useEditorStore.getState().appSettings, getPlatformAdapter().isDesktop));
    if (pythonEditorAvailable()) list.push(command('python-editor', text(`${langName}-Editor ein- oder ausblenden`, `Show or hide ${langName} editor`), togglePythonEditor, undefined, 'python java javascript js editor code'));
    if (!IS_EXAM_EDITION) {
      if (!examMode) list.push(command('python', text(`In ${langName} umwandeln`, `Convert to ${langName}`), openPythonExport, undefined, 'code export python java javascript js csharp c# cs'));
      list.push(
        command('share', text('Link zum Teilen erstellen', 'Create share link'), () => setShareModalMode('create'), undefined, 'teilen share'),
        command('share-open', text('Geteilten Link öffnen', 'Open shared link'), () => setShareModalMode('open'), undefined, 'share'),
        command('cloud-open', text('Aus Cloud öffnen', 'Open from cloud'), () => setCloudMode('open'), undefined, 'cloud online laden'),
        command('cloud-save', text('In Cloud speichern', 'Save to cloud'), () => setCloudMode('save'), undefined, 'cloud online sync'),
        command('cloud-save-as', text('In Cloud speichern unter', 'Save to cloud as'), () => setCloudMode('saveAs'), undefined, 'cloud online'),
        command('bug', text('Fehler melden', 'Report a bug'), () => setBugReportOpen(true), undefined, 'bug feedback'),
        command('language', text('Sprache anfragen', 'Request a language'), () => setLanguageRequestOpen(true), undefined, 'sprache language übersetzung translation wunsch'),
      );
    }
    return list;
  };

  const pinned = useEditorStore((s) => s.appSettings.favoriteCommands) ?? NO_FAVORITES;
  const toggleFavoriteCommand = (id: string) => {
    const current = useEditorStore.getState().appSettings.favoriteCommands ?? NO_FAVORITES;
    useEditorStore.getState().updateAppSettings({ favoriteCommands: toggleFavorite(current, id) });
  };

  const handleOpenNodeStyle = useCallback((diagramId: string, nodeId: string) => {
    setNodeStyleTarget({ diagramId, nodeId });
  }, []);

  const seoRoutes: SeoPageRoute[] = [
    '/din-66261',
    '/operatorenliste-abitur',
    '/hus-struktogrammer-alternative',
    '/faq',
    '/download',
    '/datenschutz',
    '/en/privacy',
  ];

  const isBlogRoute =
    !isTauriEnvironment() &&
    (currentPath === '/blog' ||
      currentPath === '/en/blog' ||
      currentPath.startsWith('/blog/') ||
      currentPath.startsWith('/en/blog/'));

  if (isBlogRoute) {
    const blogSlug = currentPath
      .replace(/^\/en\/blog\/?/, '')
      .replace(/^\/blog\/?/, '')
      .replace(/\/+$/, '');
    return (
      <>
        <div className="flex h-screen w-screen flex-col">
          <MovedNotice />
          <BlogPage
            slug={blogSlug || undefined}
            onNavigate={navigateTo}
            onLaunchEditor={handleLaunchEditor}
            onOpenImprint={() => {
              setHelpTab('imprint');
              setHelpOpen(true);
            }}
            onOpenStats={() => setStatsOpen(true)}
          />
        </div>
        <HelpModal
          isOpen={helpOpen}
          onClose={() => setHelpOpen(false)}
          initialTab={helpTab}
        />
        <DownloadStatsModal
          isOpen={statsOpen}
          onClose={() => setStatsOpen(false)}
        />
      </>
    );
  }

  if (!isTauriEnvironment() && seoRoutes.includes(currentPath as SeoPageRoute)) {
    return (
      <>
        <div className="flex h-screen w-screen flex-col">
          <MovedNotice />
          <SeoSubPage
            route={currentPath as SeoPageRoute}
            onNavigate={navigateTo}
            onLaunchEditor={handleLaunchEditor}
            onOpenImprint={() => {
              setHelpTab('imprint');
              setHelpOpen(true);
            }}
            onOpenStats={() => setStatsOpen(true)}
          />
        </div>
        <HelpModal
          isOpen={helpOpen}
          onClose={() => setHelpOpen(false)}
          initialTab={helpTab}
        />
        <DownloadStatsModal
          isOpen={statsOpen}
          onClose={() => setStatsOpen(false)}
          language="de"
        />
      </>
    );
  }

  if (!isTauriEnvironment() && currentPath !== '/app') {
    return (
      <>
        <div className="flex h-screen w-screen flex-col">
          <MovedNotice />
          <LandingPage
            onLaunchEditor={handleLaunchEditor}
            onNavigate={navigateTo}
            onOpenImprint={() => {
              setHelpTab('imprint');
              setHelpOpen(true);
            }}
            onOpenStats={() => setStatsOpen(true)}
            onReportBug={() => setBugReportOpen(true)}
          />
        </div>
        <HelpModal
          isOpen={helpOpen}
          onClose={() => setHelpOpen(false)}
          initialTab={helpTab}
        />
        <BugReportModal
          isOpen={bugReportOpen}
          onClose={() => setBugReportOpen(false)}
          onOpenPrivacy={() => {
            setBugReportOpen(false);
            setHelpTab('imprint');
            setHelpOpen(true);
          }}
        />
        <DownloadStatsModal
          isOpen={statsOpen}
          onClose={() => setStatsOpen(false)}
        />
      </>
    );
  }

  return (
    <div
      className={`${themeClass} h-screen w-screen flex flex-col overflow-hidden select-none ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'
      }`}
    >
      {!examMode && <MovedNotice />}
      {/* Top Application Chrome */}
      <div className="no-print shrink-0 relative flex flex-col xl:flex-row xl:items-stretch">
        <div className="min-w-0 flex-1">
          <div className="relative z-[46] flex h-11 items-center gap-2 px-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
            <MenuBar
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenPrint={() => setPrintOpen(true)}
              onOpenPythonExport={IS_EXAM_EDITION ? undefined : openPythonExport}
              pythonEditorOpen={pythonEditorOpen || pythonPoppedOut}
              onTogglePythonEditor={pythonEditorAvailable() ? togglePythonEditor : undefined}
              onOpenDeskCheck={deskCheckAvailable ? openDeskCheck : undefined}
              onOpenHelp={(tab = 'elements') => {
                setHelpTab(IS_EXAM_EDITION && tab === 'download' ? 'elements' : tab);
                setHelpOpen(true);
              }}
              onOpenUpdate={IS_EXAM_EDITION ? undefined : () => setUpdateOpen(true)}
              onReportBug={IS_EXAM_EDITION ? undefined : () => setBugReportOpen(true)}
              onRequestLanguage={requestLanguage}
              onCreateShareLink={IS_EXAM_EDITION ? undefined : () => setShareModalMode('create')}
              onOpenShareLink={IS_EXAM_EDITION ? undefined : () => setShareModalMode('open')}
              onOpenCloud={IS_EXAM_EDITION ? undefined : setCloudMode}
              onSaveProject={saveActiveProject}
            />
            <ProjectTabs />
            {!IS_EXAM_EDITION && <CloudStatus onOpenCloud={() => setCloudMode('save')} />}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              data-tool="search"
              className="ml-2 flex h-8 shrink-0 items-center gap-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-[0.8125rem] text-slate-500 dark:text-slate-400 cursor-pointer hover:border-blue-500"
            >
              <span className="hidden md:inline">{appLanguage === 'de' ? 'Befehl suchen' : 'Search commands'}</span>
              <kbd className="font-sans text-[0.6875rem]">{formatShortcut('Ctrl+K')}</kbd>
            </button>
          </div>
          <Toolbar
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenPrint={() => setPrintOpen(true)}
            operatorsOpen={operatorsOpen}
            onToggleOperators={() => setOperatorsOpen((v) => !v)}
            onOpenPython={IS_EXAM_EDITION ? undefined : openPythonExport}
            pythonEditorOpen={pythonEditorOpen || pythonPoppedOut}
            onTogglePythonEditor={pythonEditorAvailable() ? togglePythonEditor : undefined}
            checkOpen={checkOpen && !examMode}
            onToggleCheck={checkAvailable ? () => { setCheckOpen((v) => !(v && checkTab === 'hints')); setCheckTab('hints'); } : undefined}
            checkTab={checkTab}
            onOpenDeskCheck={deskCheckAvailable ? () => { if (checkOpen && checkTab === 'desk') setCheckOpen(false); else openDeskCheck(); } : undefined}
            onCreateShareLink={IS_EXAM_EDITION ? undefined : () => setShareModalMode('create')}
            favorites={pinned.length ? favoriteCommands(pinned, buildCommands()) : []}
            pinnedCount={pinned.length}
            onAddFavorite={() => setPaletteOpen(true)}
            onRemoveFavorite={toggleFavoriteCommand}
            onNotify={showToast}
          />
        </div>
        {examMode && (
          <div
            title={
              appLanguage === 'de'
                ? 'Prüfungsmodus aktiv – alle v2-Hilfen sind deaktiviert'
                : 'Exam Mode active – all v2 assistant features are disabled'
            }
            // a red strip across the top in narrow windows, a large block beside both bars in wide ones
            data-exam-banner
            className="pointer-events-none select-none order-first xl:order-last shrink-0 h-9 xl:h-auto xl:m-1.5 xl:min-w-[230px] px-5 xl:rounded-xl bg-red-600 text-white border-red-800 border-b-2 xl:border-2 shadow-lg flex items-center justify-center gap-3"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 xl:w-9 xl:h-9 rounded-full bg-white text-red-600 font-black text-base xl:text-2xl leading-none shrink-0 shadow-xs">
              !
            </span>
            <span className="text-lg xl:text-2xl font-black uppercase tracking-wider leading-none">
              {appLanguage === 'de' ? 'Prüfung' : 'Exam'}
            </span>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {lastError && (
        <div className="no-print shrink-0 flex items-center justify-between gap-3 px-4 py-2 bg-red-600 text-white text-xs font-medium">
          <div className="flex items-center gap-2 truncate">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">{lastError}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            className="p-0.5 rounded hover:bg-red-700 transition-colors"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 2D Workspace + Sticky Operators Sidebar */}
      <div className="no-print flex-1 min-h-0 relative flex flex-row">
        <div className="flex-1 min-w-0 h-full relative order-0">
          <WorkspaceCanvas
            onContextMenuNode={handleContextMenuNode}
            onContextMenuCanvas={handleContextMenuCanvas}
          />
          {showStartScreen && (
            <EmptyProject
              isDe={appLanguage === 'de'}
              exam={examMode || IS_EXAM_EDITION}
              showRecent={IS_EXAM_EDITION || !examMode}
              motifs={showMotifs}
              recentFiles={recentFiles}
              mod={formatShortcut('Ctrl+')}
              onOpenRecent={(path) => void useEditorStore.getState().openRecentFile(path)}
              shortcutOpen={formatShortcut('Ctrl+O')}
              onStart={() => markStarted(activeProject.id)}
              onOpen={() => void useEditorStore.getState().openProjectFile()}
              onOpenCloud={!IS_EXAM_EDITION && !examMode && cloudSession ? () => setCloudMode('open') : undefined}
              cloudRecent={!IS_EXAM_EDITION && !examMode ? cloudRecent : []}
              onOpenCloudItem={(itemId) => void openCloudItem(itemId, appLanguage === 'de')}
            />
          )}
          {!showStartScreen && (
            <TaskBanner
              isDe={appLanguage === 'de'}
              onOpenTests={!IS_EXAM_EDITION && !examMode ? () => { setCheckTab('tests'); setCheckOpen(true); } : undefined}
            />
          )}
          {toastMessage && (
            <div className="anim-drop pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/95 dark:bg-slate-800/95 text-white text-xs font-medium shadow-lg border border-slate-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}
        </div>
        <StructogramCheckSidebar
          isOpen={checkOpen && !IS_EXAM_EDITION && !examMode && (checkAvailable || checkTab !== 'hints')}
          onClose={() => setCheckOpen(false)}
          tab={checkTab}
          onTabChange={setCheckTab}
          isDark={isDark}
          onSwitchedOff={showToast}
          onPopOutDesk={getPlatformAdapter().isDesktop ? popOutDesk : undefined}
        />
        <OperatorsSidebar
          isOpen={operatorsOpen}
          onClose={() => setOperatorsOpen(false)}
        />
        {pythonEditorAvailable() && (
          <PythonEditorSidebar
            isOpen={pythonEditorOpen}
            onClose={() => setPythonEditorOpen(false)}
            onPopOut={popOutPython}
            canSwap={operatorsOpen}
            isDark={isDark}
          />
        )}
      </div>

      {deskPoppedOut && (
        <DeskWindowBridge
          isDark={isDark}
          onClosed={() => {
            setDeskPoppedOut(false);
            setCheckTab('desk');
            setCheckOpen(true);
          }}
        />
      )}

      {pythonPoppedOut && (
        <PythonWindowBridge
          isDark={isDark}
          onClosed={() => {
            setPythonPoppedOut(false);
            setPythonEditorOpen(true);
          }}
        />
      )}

      {/* Bottom Status Bar */}
      <div className="no-print shrink-0">
        <StatusBar />
      </div>

      {/* Context Menu */}
      <ContextMenu
        state={contextMenu}
        onClose={() => setContextMenu(null)}
        onOpenNodeStyle={handleOpenNodeStyle}
      />

      {/* Modals */}
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={paletteOpen ? buildCommands() : []}
        isDe={appLanguage === 'de'}
        favorites={pinned}
        onToggleFavorite={toggleFavoriteCommand}
      />
      {showOnboarding && <Onboarding onRequestLanguage={requestLanguage} />}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} onRequestLanguage={requestLanguage} />
      <LanguageRequestDialog isOpen={languageRequestOpen} onClose={() => setLanguageRequestOpen(false)} />
      <PrintModal isOpen={printOpen} onClose={() => setPrintOpen(false)} />
      <PythonExportModal
        isOpen={!IS_EXAM_EDITION && pythonExportOpen && !examMode}
        onClose={() => setPythonExportOpen(false)}
      />
      <HelpModal
        isOpen={helpOpen}
        onClose={() => setHelpOpen(false)}
        initialTab={helpTab}
      />
      {!IS_EXAM_EDITION && (
        <>
          <UpdateModal
            isOpen={updateOpen || notices.offer !== null}
            offer={updateOpen ? null : notices.offer}
            onSkip={notices.skipOffer}
            onClose={() => {
              setUpdateOpen(false);
              notices.dismissOffer();
            }}
          />
          <WhatsNewModal
            releases={notices.welcome}
            version={__APP_VERSION__}
            isDe={appLanguage === 'de'}
            onClose={notices.closeWelcome}
          />
          <BugReportModal
            isOpen={bugReportOpen}
            onClose={() => setBugReportOpen(false)}
            onOpenPrivacy={() => {
              setBugReportOpen(false);
              setHelpTab('imprint');
              setHelpOpen(true);
            }}
          />
          {cloudMode && !IS_EXAM_EDITION && !examMode && <CloudModal mode={cloudMode} onClose={() => setCloudMode(null)} />}
          {shareModalMode && (
            <ShareModal
              mode={shareModalMode}
              onClose={() => setShareModalMode(null)}
            />
          )}
        </>
      )}
      <NodeStyleModal
        target={nodeStyleTarget}
        onClose={() => setNodeStyleTarget(null)}
      />
    </div>
  );
};

export default App;
