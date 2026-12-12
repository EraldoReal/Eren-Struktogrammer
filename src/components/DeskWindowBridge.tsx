/** Lives in the main window while the desk check is popped out: sends the project, applies "reveal". */
import React, { useEffect, useRef } from 'react';
import {
  DESK_RESULT_EVENT,
  DESK_TO_MAIN_EVENT,
  DESK_TO_WINDOW_EVENT,
  DESK_WINDOW_LABEL,
  type DeskToMain,
  type DeskWindowState,
} from '../engine/pythonRun/windowSync.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { getDeskResult, setDeskPosition, setDeskResult } from './deskHandoff.ts';
import { watchDeskWindow } from './deskWindow.ts';

export const DeskWindowBridge: React.FC<{ isDark: boolean; onClosed(): void }> = ({ isDark, onClosed }) => {
  const project = useEditorStore((s) => s.getActiveProject());
  const language = useEditorStore((s) => s.appSettings.language);
  const uiScale = useEditorStore((s) => s.appSettings.uiScale ?? 1);
  const state: DeskWindowState = { project, language, isDark, uiScale };
  const latest = useRef({ state, onClosed });
  latest.current = { state, onClosed };

  const send = useRef(async () => {
    const { emitTo } = await import('@tauri-apps/api/event');
    await emitTo(DESK_WINDOW_LABEL, DESK_TO_WINDOW_EVENT, latest.current.state);
  });

  useEffect(() => {
    let cancelled = false;
    const cleanups: (() => void)[] = [];
    const keep = (stop: () => void) => (cancelled ? stop() : cleanups.push(stop));
    void (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      keep(
        await listen<DeskToMain>(DESK_TO_MAIN_EVENT, ({ payload }) => {
          if (payload.type === 'ready') {
            // the result goes first: the window shows nothing before it has both
            void import('@tauri-apps/api/event').then(async ({ emitTo }) => {
              await emitTo(DESK_WINDOW_LABEL, DESK_RESULT_EVENT, { result: getDeskResult() });
              await send.current();
            });
          } else if (payload.type === 'result') setDeskResult(payload.result);
          else if (payload.type === 'pos') setDeskPosition(payload.current);
          else useEditorStore.getState().revealNode(payload.diagramId, payload.nodeId);
        }),
      );
      keep(await watchDeskWindow(() => latest.current.onClosed()));
      void send.current();
    })();
    return () => {
      cancelled = true;
      cleanups.forEach((stop) => stop());
    };
  }, []);

  // the project object changes with every edit (and not with a view change such as zoom or pan)
  const fingerprint = JSON.stringify([project.id, project.activeDiagramId, project.diagrams.map((d) => [d.id, d.name, d.parameterList, d.nodes])]);
  useEffect(() => {
    void send.current();
  }, [fingerprint, language, isDark, uiScale]);

  return null;
};
