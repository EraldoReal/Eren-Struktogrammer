/** Editor plus console – used by the docked sidebar and by the separate Python window. */
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { FolderOpen, Save, SquareTerminal } from 'lucide-react';
import type { PythonDocState } from '../engine/pythonRun/windowSync.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { confirmAction } from '../utils/confirm.ts';
import { PythonConsole, type PythonConsoleHandle } from './PythonConsole.tsx';
import { JavaConsole } from './JavaConsole.tsx';
import { CSHARP_FILE_NAME, JAVA_FILE_NAME, languageInfo } from '../engine/javaRun/availability.ts';

const PythonCodeEditor = lazy(() => import('./PythonCodeEditor.tsx'));

export const iconButton =
  'inline-flex items-center justify-center gap-1 p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:hover:text-slate-100 dark:hover:bg-slate-800 cursor-pointer';

/** Drag helper based on pointer events (mouse, touch and pen). */
export function startDrag(event: React.PointerEvent, onMove: (dx: number, dy: number) => void): void {
  if (event.button !== 0) return;
  event.preventDefault();
  const { clientX, clientY } = event;
  const move = (e: PointerEvent) => onMove(e.clientX - clientX, e.clientY - clientY);
  const stop = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
}

export interface PythonWorkspaceProps {
  doc: PythonDocState;
  isDe: boolean;
  isDark: boolean;
  consoleHeight: number;
  onConsoleHeight(height: number): void;
  onChange(code: string): void;
  onShowExamWork(show: boolean): void;
  onSaveProject(): void;
  /** Window controls of the surrounding container. */
  actions: React.ReactNode;
}

export const PythonWorkspace: React.FC<PythonWorkspaceProps> = (props) => {
  const { doc, isDe, isDark } = props;
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const consoleRef = useRef<PythonConsoleHandle>(null);
  const isDesktop = getPlatformAdapter().isDesktop;
  const lang = doc.codeLanguage ?? 'python';
  const isJava = lang === 'java';
  const isCSharp = lang === 'csharp';
  const info = languageInfo(lang);

  useEffect(() => setErrorLine(null), [doc.key]);

  const started =
    doc.exam && doc.examStartedAt !== null
      ? new Date(doc.examStartedAt).toLocaleString(isDe ? 'de-DE' : 'en-GB', {
          day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
        })
      : null;

  const [fileError, setFileError] = useState<string | null>(null);
  const reportingErrors = (action: () => Promise<void>) => () => {
    setFileError(null);
    action().catch((error: unknown) =>
      setFileError(`${isDe ? 'Datei-Fehler' : 'File error'}: ${error instanceof Error ? error.message : String(error)}`),
    );
  };

  const openPy = async () => {
    const file = await getPlatformAdapter().openFileDialog({
      title: isDe ? `${info.label}-Datei öffnen` : `Open ${info.label} file`,
      filters: [{ name: info.label, extensions: info.openExtensions }],
    });
    if (!file) return;
    if (doc.code.trim()) {
      const question = isDe
        ? `Den Code im Editor durch „${file.name}“ ersetzen?`
        : `Replace the code in the editor with "${file.name}"?`;
      if (!(await confirmAction(question))) return;
    }
    props.onChange(file.content.replace(/\r\n?/g, '\n'));
  };

  const savePy = async () => {
    if (isJava) {
      // the public class is called Main, so the file has to be Main.java
      await getPlatformAdapter().saveFileDialog(doc.code, {
        title: isDe ? 'Als Java-Datei speichern' : 'Save as Java file',
        defaultName: JAVA_FILE_NAME,
        filters: [{ name: 'Java', extensions: ['java'] }],
        mimeType: 'text/x-java-source;charset=utf-8',
      });
      return;
    }
    if (isCSharp) {
      await getPlatformAdapter().saveFileDialog(doc.code, {
        title: isDe ? 'Als C#-Datei speichern' : 'Save as C# file',
        defaultName: CSHARP_FILE_NAME,
        filters: [{ name: 'C#', extensions: ['cs'] }],
        mimeType: 'text/plain;charset=utf-8',
      });
      return;
    }
    await getPlatformAdapter().saveFileDialog(doc.code, {
      title: isDe ? `Als ${info.label}-Datei speichern` : `Save as ${info.label} file`,
      defaultName: `${(doc.projectName || 'programm').replace(/[^\p{L}\p{Nd}_-]+/gu, '_')}${info.ext}`,
      filters: [{ name: info.label, extensions: [info.ext.slice(1)] }],
      mimeType: lang === 'javascript' ? 'text/javascript;charset=utf-8' : 'text/x-python;charset=utf-8',
    });
  };

  const tab = (active: boolean) =>
    `px-2 py-0.5 rounded text-[0.6875rem] cursor-pointer ${active ? 'bg-blue-600 text-white font-medium' : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'}`;
  const ext = info.ext;
  const openLabel = isDe ? `${ext}-Datei öffnen` : `Open ${ext} file`;
  const saveLabel = isDe ? `Als ${ext} speichern` : `Save as ${ext}`;

  return (
    <>
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 px-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
        <div className="flex items-center gap-1.5 min-w-0">
          <SquareTerminal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <h2 className="text-[0.8125rem] font-semibold truncate">{isDe ? `${info.label}-Editor` : `${info.label} editor`}</h2>
          {started && (
            <span className="text-[0.625rem] font-semibold px-1.5 py-0.5 rounded bg-red-600 text-white whitespace-nowrap">
              {isDe ? `Prüfungs-Code seit ${started}` : `Exam code since ${started}`}
            </span>
          )}
          {doc.hasExamWork && (
            <span className="flex gap-1">
              <button type="button" className={tab(!doc.viewingExamWork)} onClick={() => props.onShowExamWork(false)}>
                {isDe ? 'Mein Code' : 'My code'}
              </button>
              <button type="button" className={tab(doc.viewingExamWork)} onClick={() => props.onShowExamWork(true)}>
                {isDe ? 'Prüfungs-Code' : 'Exam code'}
              </button>
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {isDesktop && !doc.exam && !doc.viewingExamWork && (
            <button type="button" className={iconButton} onClick={reportingErrors(openPy)} title={openLabel} aria-label={openLabel}>
              <FolderOpen className="w-3.5 h-3.5" />
            </button>
          )}
          {isDesktop && (
            <button type="button" className={iconButton} onClick={reportingErrors(savePy)} title={saveLabel} aria-label={saveLabel}>
              <Save className="w-3.5 h-3.5" />
              <span className="text-[0.625rem] font-mono">{ext}</span>
            </button>
          )}
          {props.actions}
        </div>
      </div>

      {(
        <>
          <div className="flex items-center justify-between gap-3 px-2.5 py-1 border-b border-slate-200 dark:border-slate-800 text-[0.6875rem] text-slate-500 dark:text-slate-400">
            <span className="truncate">
              {doc.viewingExamWork
                ? isDe ? 'In der Prüfung geschrieben · schreibgeschützt' : 'Written during the exam · read-only'
                : doc.exam
                ? isDe ? 'Prüfungs-Code · wird im Projekt gespeichert (⌘/Strg+S)' : 'Exam code · saved inside the project (⌘/Ctrl+S)'
                : isDe ? 'Zum Ausprobieren · wird im Projekt gespeichert (⌘/Strg+S)' : 'For experimenting · saved inside the project (⌘/Ctrl+S)'}
            </span>
            {doc.dirty && (
              <button type="button" onClick={props.onSaveProject} className="shrink-0 font-medium text-amber-600 dark:text-amber-400 hover:underline cursor-pointer">
                {isDe ? '● Projekt speichern' : '● Save project'}
              </button>
            )}
          </div>
          {fileError && (
            <div role="alert" className="px-2.5 py-1 bg-red-600 text-white text-[0.6875rem] break-words">
              {fileError}
            </div>
          )}
          <div className="flex-1 min-h-[6rem]">
            <Suspense fallback={<div className="p-3 text-xs text-slate-400">…</div>}>
              <PythonCodeEditor
                key={doc.key}
                value={doc.code}
                onChange={(value) => {
                  setErrorLine(null);
                  if (!doc.viewingExamWork) props.onChange(value);
                }}
                isDark={isDark}
                completion={!doc.exam}
                readOnly={doc.viewingExamWork}
                errorLine={errorLine}
                language={lang}
                placeholderText={
                  isJava
                    ? isDe ? '// Hier Java schreiben: public class Main { … } (Datei Main.java)' : '// Write Java here: public class Main { … } (file Main.java)'
                    : isCSharp
                      ? isDe ? '// Hier C# schreiben: class Program { static void Main() { … } } (Datei Program.cs)' : '// Write C# here: class Program { static void Main() { … } } (file Program.cs)'
                    : lang === 'javascript'
                      ? isDe ? '// Hier JavaScript schreiben, z. B. console.log("Hallo")' : '// Write JavaScript here, e.g. console.log("Hello")'
                      : isDe ? '# Hier Python schreiben, z. B. print("Hallo")' : '# Write Python here, e.g. print("Hello")'
                }
                onRun={() => consoleRef.current?.run()}
                onSave={props.onSaveProject}
              />
            </Suspense>
          </div>
          <div
            onPointerDown={(e) => {
              const origin = e.currentTarget.nextElementSibling!.getBoundingClientRect().height;
              startDrag(e, (_, dy) => props.onConsoleHeight(origin - dy));
            }}
            title={isDe ? 'Konsolenhöhe anpassen' : 'Resize console'}
            className="h-1.5 shrink-0 touch-none cursor-ns-resize bg-slate-200 dark:bg-slate-800 hover:bg-blue-500/60 active:bg-blue-500"
          />
          <div className="shrink-0 flex flex-col p-2 max-h-[75%]" style={{ height: props.consoleHeight }}>
            {/* one console per document: no program or output survives a switch of project, tab or exam */}
            {isJava || isCSharp ? (
              <JavaConsole key={doc.key} ref={consoleRef} runtime={isCSharp ? 'csharp' : 'java'} code={doc.code} isDe={isDe} isDark={isDark} onErrorLine={setErrorLine} className="flex-1 min-h-0" />
            ) : (
              <PythonConsole
                key={doc.key}
                ref={consoleRef}
                code={doc.code}
                language={lang === 'javascript' ? 'javascript' : 'python'}
                isDe={isDe}
                isDark={isDark}
                onErrorLine={setErrorLine}
                className="flex-1 min-h-0"
              />
            )}
          </div>
        </>
      )}
    </>
  );
};
