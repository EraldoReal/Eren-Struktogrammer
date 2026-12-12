/** Root of the separate desk-check window. It owns no project – everything comes from the main window. */
import React, { useEffect, useRef, useState } from 'react';
import { PanelRightClose } from 'lucide-react';
import {
  DESK_TO_MAIN_EVENT,
  DESK_TO_WINDOW_EVENT,
  type DeskToMain,
  type DeskWindowState,
} from '../engine/pythonRun/windowSync.ts';
import { DeskCheckPanel } from './DeskCheckPanel.tsx';
import { iconButton } from './PythonWorkspace.tsx';

async function tell(message: DeskToMain): Promise<void> {
  const { emitTo } = await import('@tauri-apps/api/event');
  await emitTo('main', DESK_TO_MAIN_EVENT, message);
}

export const DeskWindowApp: React.FC = () => {
  const [state, setState] = useState<DeskWindowState | null>(null);
  const received = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let retry: number | undefined;
    const cleanups: (() => void)[] = [];
    void (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      const stop = await listen<DeskWindowState>(DESK_TO_WINDOW_EVENT, ({ payload }) => {
        received.current = true;
        setState(payload);
      });
      if (cancelled) stop();
      else cleanups.push(stop);
      const ask = () => {
        if (cancelled || received.current) return;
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

  if (!state) return <div className="p-4 text-sm text-slate-500">…</div>;

  const isDe = state.language === 'de';
  const dockLabel = isDe ? 'Wieder andocken' : 'Dock again';

  return (
    <div className={`h-screen flex flex-col ${state.isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}`}>
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3">
        <h1 className="truncate text-[0.8125rem] font-semibold">{isDe ? 'Schreibtischtest' : 'Desk check'} · {state.project.name}</h1>
        <button
          type="button"
          className={iconButton}
          title={dockLabel}
          aria-label={dockLabel}
          onClick={() => void import('@tauri-apps/api/window').then(({ getCurrentWindow }) => getCurrentWindow().close())}
        >
          <PanelRightClose className="w-3.5 h-3.5" />
        </button>
      </div>
      <DeskCheckPanel
        isDe={isDe}
        isDark={state.isDark}
        project={state.project}
        onReveal={(diagramId, nodeId) => void tell({ type: 'reveal', diagramId, nodeId })}
      />
    </div>
  );
};
