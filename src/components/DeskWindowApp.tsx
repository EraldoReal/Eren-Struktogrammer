/** Root of the separate desk-check window. It owns no project – everything comes from the main window. */
import React, { useEffect, useRef, useState } from 'react';
import { PanelRightClose } from 'lucide-react';
import {
  DESK_RESULT_EVENT,
  DESK_TO_MAIN_EVENT,
  DESK_TO_WINDOW_EVENT,
  type DeskToMain,
  type DeskWindowState,
} from '../engine/pythonRun/windowSync.ts';
import { saveDeskPrefs } from '../engine/deskView.ts';
import { DeskCheckPanel } from './DeskCheckPanel.tsx';
import type { DeskResult } from './deskHandoff.ts';
import { iconButton } from './PythonWorkspace.tsx';

async function tell(message: DeskToMain): Promise<void> {
  const { emitTo } = await import('@tauri-apps/api/event');
  await emitTo('main', DESK_TO_MAIN_EVENT, message);
}

export const DeskWindowApp: React.FC = () => {
  const [state, setState] = useState<DeskWindowState | null>(null);
  const received = useRef(false);
  const [result, setResult] = useState<{ value: DeskResult | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let retry: number | undefined;
    const cleanups: (() => void)[] = [];
    void (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      const stop = await listen<DeskWindowState>(DESK_TO_WINDOW_EVENT, ({ payload }) => setState(payload));
      const stopResult = await listen<{ result: DeskResult | null }>(DESK_RESULT_EVENT, ({ payload }) => {
        received.current = true;
        setResult({ value: payload.result });
      });
      for (const s of [stop, stopResult]) {
        if (cancelled) s();
        else cleanups.push(s);
      }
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

  // remember the size of the window for the next time
  useEffect(() => {
    let timer: number | undefined;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => saveDeskPrefs({ window: { width: window.innerWidth, height: window.innerHeight } }), 400);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(state.isDark ? 'dark' : 'light');
    root.style.fontSize = `${Math.round(16 * state.uiScale)}px`;
  }, [state]);

  if (!state || !result) return <div className="p-4 text-sm text-slate-500">…</div>;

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
        initial={result.value}
        onResult={(r) => void tell({ type: 'result', result: r })}
        onPosition={(current) => void tell({ type: 'pos', current })}
        onReveal={(diagramId, nodeId) => void tell({ type: 'reveal', diagramId, nodeId })}
      />
    </div>
  );
};
