/** Root of the separate Python window. It owns no projects – everything comes from the main window. */
import React, { useEffect, useRef, useState } from 'react';
import { PanelRightClose } from 'lucide-react';
import {
  TO_MAIN_EVENT,
  TO_WINDOW_EVENT,
  mergeState,
  type LocalDoc,
  type ToMain,
  type WindowState,
} from '../engine/pythonRun/windowSync.ts';
import { MIN_CONSOLE_HEIGHT } from '../store/pythonEditorStore.ts';
import { PythonWorkspace, iconButton } from './PythonWorkspace.tsx';

async function tell(message: ToMain): Promise<void> {
  const { emitTo } = await import('@tauri-apps/api/event');
  await emitTo('main', TO_MAIN_EVENT, message);
}

export const PythonWindowApp: React.FC = () => {
  const [state, setState] = useState<WindowState | null>(null);
  const [local, setLocal] = useState<LocalDoc | null>(null);
  const localRef = useRef<LocalDoc | null>(null);
  const [consoleHeight, setConsoleHeight] = useState(() => Math.round(window.innerHeight * 0.38));

  useEffect(() => {
    let cancelled = false;
    let received = false;
    const cleanups: (() => void)[] = [];
    const keep = (stop: () => void) => (cancelled ? stop() : cleanups.push(stop));
    let retry: number | undefined;
    void (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      keep(
        await listen<WindowState>(TO_WINDOW_EVENT, ({ payload }) => {
          received = true;
          localRef.current = mergeState(localRef.current, payload);
          setLocal(localRef.current);
          setState(payload);
        }),
      );
      keep(
        await listen<string>('menu-action', ({ payload }) => {
          // the native macOS menu is shared by all windows
          if (!document.hasFocus() || (payload !== 'edit-undo' && payload !== 'edit-redo')) return;
          document.querySelector('.cm-editor')?.dispatchEvent(
            new CustomEvent(payload === 'edit-redo' ? 'strukto:redo' : 'strukto:undo'),
          );
        }),
      );
      const ask = () => {
        if (cancelled || received) return;
        void tell({ type: 'ready' });
        retry = window.setTimeout(ask, 500);
      };
      ask();
    })();
    return () => {
      cancelled = true;
      window.clearTimeout(retry);
      cleanups.forEach((stop) => stop());
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(state.isDark ? 'dark' : 'light');
    root.style.fontSize = `${Math.round(16 * state.uiScale)}px`;
  }, [state]);

  if (!state || !local) return <div className="p-4 text-sm text-slate-500">…</div>;

  const isDe = state.language === 'de';
  const dockLabel = isDe ? 'Wieder andocken' : 'Dock again';

  return (
    <div
      data-testid="python-editor"
      className={`h-screen flex flex-col ${state.isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}`}
    >
      <PythonWorkspace
        doc={{ ...state, key: local.key, code: local.code }}
        isDe={isDe}
        isDark={state.isDark}
        consoleHeight={consoleHeight}
        onConsoleHeight={(h) => setConsoleHeight(Math.max(MIN_CONSOLE_HEIGHT, h))}
        onChange={(code) => {
          const next = { key: local.key, code, seq: (localRef.current?.seq ?? 0) + 1 };
          localRef.current = next;
          setLocal(next);
          void tell({ type: 'change', key: next.key, code, seq: next.seq });
        }}
        onShowExamWork={(showExamWork) => void tell({ type: 'view', showExamWork })}
        onSaveProject={() => void tell({ type: 'save-project' })}
        actions={
          <button
            type="button"
            className={iconButton}
            title={dockLabel}
            aria-label={dockLabel}
            onClick={() => void import('@tauri-apps/api/window').then(({ getCurrentWindow }) => getCurrentWindow().close())}
          >
            <PanelRightClose className="w-3.5 h-3.5" />
          </button>
        }
      />
    </div>
  );
};
