/** Lives in the main window while the editor is popped out: sends the document, applies typing. */
import React, { useEffect, useRef } from 'react';
import {
  PYTHON_WINDOW_LABEL,
  TO_MAIN_EVENT,
  TO_WINDOW_EVENT,
  acceptsChange,
  type ToMain,
  type WindowState,
} from '../engine/pythonRun/windowSync.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { watchPythonWindow } from './pythonWindow.ts';
import { usePythonDocument } from './usePythonDocument.ts';

export const PythonWindowBridge: React.FC<{ isDark: boolean; onClosed(): void }> = ({ isDark, onClosed }) => {
  const { setShowExamWork, ...doc } = usePythonDocument();
  const language = useEditorStore((s) => s.appSettings.language);
  const uiScale = useEditorStore((s) => s.appSettings.uiScale ?? 1);
  const ack = useRef(0);
  const state: Omit<WindowState, 'ack'> = { ...doc, language, isDark, uiScale };
  const latest = useRef({ state, setShowExamWork, onClosed });
  latest.current = { state, setShowExamWork, onClosed };

  const send = useRef(async () => {
    const { emitTo } = await import('@tauri-apps/api/event');
    await emitTo(PYTHON_WINDOW_LABEL, TO_WINDOW_EVENT, { ...latest.current.state, ack: ack.current });
  });

  useEffect(() => {
    let cancelled = false;
    const cleanups: (() => void)[] = [];
    const keep = (stop: () => void) => (cancelled ? stop() : cleanups.push(stop));
    void (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      keep(
        await listen<ToMain>(TO_MAIN_EVENT, ({ payload }) => {
          const editor = useEditorStore.getState();
          if (payload.type === 'ready') {
            ack.current = 0;
            void send.current();
          } else if (payload.type === 'change') {
            ack.current = payload.seq;
            if (acceptsChange(latest.current.state, payload)) {
              const language = latest.current.state.codeLanguage;
              if (language === 'java') editor.setJavaCode(payload.code);
              else if (language === 'javascript') editor.setJavaScriptCode(payload.code);
              else if (language === 'csharp') editor.setCSharpCode(payload.code);
              else editor.setPythonCode(payload.code);
            }
          } else if (payload.type === 'view') {
            latest.current.setShowExamWork(payload.showExamWork);
          } else {
            // the save dialog belongs to the main window
            void import('@tauri-apps/api/window').then(async ({ getCurrentWindow }) => {
              if (!editor.getActiveProject().filePath) await getCurrentWindow().setFocus();
              await editor.saveProjectFile(false);
            });
          }
        }),
      );
      keep(await watchPythonWindow(() => latest.current.onClosed()));
      void send.current();
    })();
    return () => {
      cancelled = true;
      cleanups.forEach((stop) => stop());
    };
  }, []);

  const fingerprint = JSON.stringify(state);
  useEffect(() => {
    void send.current();
  }, [fingerprint]);

  return null;
};
