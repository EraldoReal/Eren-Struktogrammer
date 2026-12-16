import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bug, Check, CheckCircle2, Code2, Copy, Download, X } from 'lucide-react';
import { PythonConsole } from './PythonConsole.tsx';
import { JavaConsole } from './JavaConsole.tsx';
import { convertDiagramToJavaScriptDetailed, convertProjectToJavaScriptDetailed } from '../engine/javascriptExport.ts';
import { convertDiagramToCSharpDetailed, convertProjectToCSharpDetailed } from '../engine/csharpExport.ts';
import { convertDiagramToJavaDetailed, convertProjectToJavaDetailed } from '../engine/javaExport.ts';
import { CSHARP_FILE_NAME, JAVA_FILE_NAME, effectiveCodeLanguage, languageInfo } from '../engine/javaRun/availability.ts';
import { TranslationReportDialog } from './TranslationReportDialog.tsx';
import {
  convertDiagramToPythonDetailed,
  convertProjectToPythonDetailed,
  diagramNeedsFunction,
  type PythonExportResult,
  type PythonExportWarning,
  type SwitchPythonStyle,
} from '../engine/pythonExport.ts';
import { explainTodo } from '../engine/todoHelp.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { extractDiagramFunctionName } from '../engine/variableContext.ts';
import { structogramCheckMode } from '../store/checkMode.ts';
import { useEditorStore } from '../store/editorStore.ts';

export interface PythonExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ConversionStatusProps {
  warnings: PythonExportResult['warnings'];
  commentMark: '#' | '//';
  isDe: boolean;
  isDark: boolean;
  onJump: (warning: PythonExportWarning) => void;
}

const KIND_LABEL_DE: Record<string, string> = {
  statement: 'Anweisung',
  condition: 'Bedingung',
  loop: 'Schleifenkopf',
  switch: 'Fallunterscheidung',
  flow: 'Ablaufsteuerung',
  type: 'Datentyp',
};
const KIND_LABEL_EN: Record<string, string> = {
  statement: 'Statement',
  condition: 'Condition',
  loop: 'Loop header',
  switch: 'Switch',
  flow: 'Flow control',
  type: 'Data type',
};

const ConversionStatus: React.FC<ConversionStatusProps> = ({ warnings, commentMark, isDe, isDark, onJump }) => {
  if (warnings.length === 0) {
    return (
      <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        {isDe ? 'Alles konnte übersetzt werden.' : 'Everything could be translated.'}
      </div>
    );
  }
  return (
    <div
      role="status"
      className={`rounded-lg border px-3.5 py-3 text-xs space-y-2 ${
        isDark ? 'border-amber-700/60 bg-amber-950/30 text-amber-100' : 'border-amber-300 bg-amber-50 text-amber-900'
      }`}
    >
      <div className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        {isDe
          ? `${warnings.length} ${warnings.length === 1 ? 'Stelle konnte' : 'Stellen konnten'} nicht automatisch übersetzt werden`
          : `${warnings.length} ${warnings.length === 1 ? 'spot' : 'spots'} could not be translated automatically`}
      </div>
      <p className="opacity-80">
        {isDe
          ? `Der Code ist trotzdem lauffähig – diese Stellen sind im Code mit „${commentMark} TODO“ markiert. Ein Klick springt zum Kasten im Struktogramm:`
          : `The code still runs – these spots are marked with “${commentMark} TODO” in the code. Click one to jump to its element:`}
      </p>
      <ul className="space-y-1 max-h-32 overflow-y-auto font-mono text-[0.6875rem]">
        {warnings.slice(0, 50).map((w, i) => (
          <li key={`${w.diagram}-${i}`} className="break-words">
            <button
              type="button"
              disabled={!w.nodeId}
              onClick={() => onJump(w)}
              className="text-left w-full rounded px-1 -mx-1 enabled:cursor-pointer enabled:hover:bg-amber-500/15 enabled:hover:underline"
            >
              <span className="opacity-70">
                {(isDe ? KIND_LABEL_DE : KIND_LABEL_EN)[w.kind] ?? w.kind}
                {w.diagram ? ` · ${w.diagram}` : ''}:
              </span>{' '}
              {w.text.replace(/\s+/g, ' ').slice(0, 160)}
              {isDe && (w as { reason?: string }).reason ? <span className="block opacity-70">Grund: {(w as { reason?: string }).reason}</span> : null}
            </button>
          </li>
        ))}
        {warnings.length > 50 && <li className="opacity-70">… +{warnings.length - 50}</li>}
      </ul>
    </div>
  );
};

const PY_KEYWORDS = new Set([
  'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'and', 'or', 'not', 'is', 'break',
  'continue', 'pass', 'import', 'from', 'match', 'case', 'True', 'False', 'None',
]);
const PY_BUILTINS = new Set(['print', 'input', 'int', 'float', 'str', 'len', 'range', 'bool']);
const JAVA_KEYWORDS = new Set([
  'public', 'private', 'static', 'void', 'class', 'new', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case',
  'default', 'break', 'continue', 'import', 'true', 'false', 'null', 'int', 'long', 'double', 'boolean', 'String', 'char',
  'final', 'try', 'catch', 'throws', 'throw',
  // C#
  'using', 'string', 'bool', 'foreach', 'in', 'var', 'namespace',
]);
const JAVA_BUILTINS = new Set(['System', 'Math', 'Scanner', 'ArrayList', 'Arrays', 'List', 'Random', 'Integer', 'Double', 'Console', 'Convert', 'Helpers']);

/** Tiny Python highlighter (comments, strings, numbers, keywords) – display only. */
function highlightLine(line: string, isDark: boolean, java = false): React.ReactNode[] {
  const KW = java ? JAVA_KEYWORDS : PY_KEYWORDS;
  const BI = java ? JAVA_BUILTINS : PY_BUILTINS;
  const c = isDark
    ? { kw: 'text-violet-400', str: 'text-emerald-400', num: 'text-amber-400', com: 'text-slate-500 italic', fn: 'text-sky-400' }
    : { kw: 'text-violet-700', str: 'text-emerald-700', num: 'text-amber-700', com: 'text-slate-400 italic', fn: 'text-sky-700' };
  const out: React.ReactNode[] = [];
  const re = java
    ? /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([\p{L}_][\p{L}\p{Nd}_]*)/giu
    : /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([\p{L}_][\p{L}\p{Nd}_]*)/giu;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const [text, com, str, num, word] = m;
    if (com) out.push(<span key={k++} className={c.com}>{text}</span>);
    else if (str) out.push(<span key={k++} className={c.str}>{text}</span>);
    else if (num) out.push(<span key={k++} className={c.num}>{text}</span>);
    else if (word && KW.has(word)) out.push(<span key={k++} className={c.kw}>{text}</span>);
    else if (word && BI.has(word)) out.push(<span key={k++} className={c.fn}>{text}</span>);
    else out.push(text);
    last = m.index + text.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

interface CodePanelProps {
  code: string;
  fileName: string;
  isDark: boolean;
  /** Line (1-based) that raised an error when the program was run. */
  errorLine: number | null;
  /** Lines carrying a "# TODO"; clicking one jumps to the element. */
  todos: NonNullable<PythonExportResult['todos']>;
  onJumpLine: (line: number) => void;
  isDe: boolean;
  java: boolean;
  label: string;
}

const CodePanel: React.FC<CodePanelProps> = ({ code, fileName, isDark, errorLine, todos, onJumpLine, isDe, java, label }) => {
  const todoLines = new Set(todos.map((t) => t.line));
  const lines = code.split('\n');
  return (
    <div
      className={`flex-[3] min-h-[12rem] flex flex-col rounded-lg border overflow-hidden ${
        isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-300 bg-slate-50 text-slate-900'
      }`}
    >
      <div
        className={`flex items-center justify-between px-4 py-2 border-b text-xs font-mono ${
          isDark ? 'border-slate-800 bg-slate-900 text-slate-400' : 'border-slate-200 bg-slate-100 text-slate-500'
        }`}
      >
        <span>{fileName}</span>
        <span>{label} · {lines.length}</span>
      </div>
      <pre className="flex-1 min-h-0 py-3 text-[0.9375rem] leading-[1.65] font-mono overflow-auto select-text">
        <code className="block min-w-max">
          {lines.map((line, i) => (
            <div
              key={i}
              {...(todoLines.has(i + 1)
                ? {
                    role: 'button',
                    tabIndex: 0,
                    'data-todo-line': i + 1,
                    title: isDe ? 'Zum Kasten im Struktogramm springen' : 'Jump to the element in the structogram',
                    onClick: () => {
                      // marking code for copying must not jump away
                      if (!window.getSelection()?.toString()) onJumpLine(i + 1);
                    },
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === 'Enter') onJumpLine(i + 1);
                    },
                  }
                : {})}
              className={`flex ${
                errorLine === i + 1
                  ? isDark ? 'bg-red-950/70' : 'bg-red-100'
                  : todoLines.has(i + 1)
                    ? isDark ? 'bg-amber-950/50 hover:bg-amber-900/60' : 'bg-amber-100/70 hover:bg-amber-200/80'
                    : ''
              } ${todoLines.has(i + 1) ? 'cursor-pointer' : ''}`}
            >
              <span
                className={`w-12 shrink-0 pr-4 text-right select-none ${isDark ? 'text-slate-600' : 'text-slate-400'}`}
              >
                {i + 1}
              </span>
              <span className="whitespace-pre pr-6">{highlightLine(line, isDark, java) || ' '}</span>
              {todoLines.has(i + 1) && (
                <span
                  className={`sticky right-2 ml-auto self-center shrink-0 rounded px-1.5 text-[0.6875rem] font-sans font-semibold select-none ${
                    isDark ? 'bg-amber-700 text-white' : 'bg-amber-500 text-white'
                  }`}
                >
                  {isDe ? 'Zum Kasten →' : 'Show element →'}
                </span>
              )}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
};

export const PythonExportModal: React.FC<PythonExportModalProps> = ({ isOpen, onClose }) => {
  const theme = useEditorStore((s) => s.appSettings.theme);
  const language = useEditorStore((s) => s.appSettings.language);
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const codeLanguage = useEditorStore((s) => effectiveCodeLanguage(s.appSettings, getPlatformAdapter().isDesktop));
  const isJava = codeLanguage === 'java';
  const isJs = codeLanguage === 'javascript';
  const isCSharp = codeLanguage === 'csharp';
  const info = languageInfo(codeLanguage);
  /** Java and JavaScript: the Python-only options and the translation report do not apply */
  const otherLanguage = isJava || isJs || isCSharp;
  const selectedDiagramId = useEditorStore((s) => s.selectedDiagramId);
  const project = useEditorStore((s) => s.getActiveProject());

  const isDe = language === 'de';
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const activeDiagram =
    project.diagrams.find((d) => d.id === (selectedDiagramId ?? project.activeDiagramId)) ??
    project.diagrams[0] ??
    null;

  const hasMultipleDiagrams = project.diagrams.length > 1;
  // A diagram with parameters or a "Rückgabe" is only valid Python as a function.
  const needsFunction = activeDiagram ? diagramNeedsFunction(activeDiagram) : false;

  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [scope, setScope] = useState<'diagram' | 'project'>('diagram');
  const [asFunction, setAsFunction] = useState<boolean>(false);
  const [switchStyle, setSwitchStyle] = useState<SwitchPythonStyle>('if');
  const [copied, setCopied] = useState(false);
  const [reporting, setReporting] = useState(false);

  // If exam mode is enabled while open, close immediately.
  useEffect(() => {
    if (isOpen && examMode) {
      onClose();
    }
  }, [isOpen, examMode, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    setAsFunction(false);
    setScope('diagram');
    setCopied(false);
    setReporting(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const result = useMemo<PythonExportResult>(() => {
    if (!isOpen || examMode) return { code: '', warnings: [] };
    if (!activeDiagram) return { code: otherLanguage ? '// Kein Struktogramm ausgewählt' : '# Kein Struktogramm ausgewählt', warnings: [] };
    if (isJs) {
      const jsOptions = { includeMainCall: true, lang: language } as const;
      const js =
        scope === 'project' && hasMultipleDiagrams
          ? convertProjectToJavaScriptDetailed(project, activeDiagram.id, jsOptions)
          : convertDiagramToJavaScriptDetailed(activeDiagram, jsOptions);
      return js as unknown as PythonExportResult;
    }
    if (isCSharp) {
      const csOptions = { includeMainCall: true, lang: language } as const;
      const cs =
        scope === 'project' && hasMultipleDiagrams
          ? convertProjectToCSharpDetailed(project, activeDiagram.id, csOptions)
          : convertDiagramToCSharpDetailed(activeDiagram, csOptions);
      return cs as unknown as PythonExportResult;
    }
    if (isJava) {
      const javaOptions = { includeMainCall: true, lang: language } as const;
      const java =
        scope === 'project' && hasMultipleDiagrams
          ? convertProjectToJavaDetailed(project, activeDiagram.id, javaOptions)
          : convertDiagramToJavaDetailed(activeDiagram, javaOptions);
      return java as unknown as PythonExportResult;
    }
    const options = {
      asFunction: asFunction || needsFunction,
      includeMainCall: true,
      switchStyle,
      lang: language,
    } as const;
    if (scope === 'project' && hasMultipleDiagrams) {
      return convertProjectToPythonDetailed(project, activeDiagram.id, options);
    }
    return convertDiagramToPythonDetailed(activeDiagram, options);
  }, [
    isOpen,
    examMode,
    activeDiagram,
    scope,
    hasMultipleDiagrams,
    project,
    asFunction,
    needsFunction,
    switchStyle,
    language,
    isJava,
    isJs,
    isCSharp,
  ]);
  const pythonCode = result.code;
  const warnings = result.warnings;

  if (!isOpen || examMode) return null;

  const jumpTo = (warning: PythonExportWarning) => {
    const diagram = project.diagrams.find((d) => d.id === warning.diagramId);
    if (!diagram || !warning.nodeId) return;
    const withHints = structogramCheckMode(useEditorStore.getState().appSettings) !== 'off';
    const note = explainTodo(warning, diagram, project.diagrams, language, withHints);
    onClose();
    useEditorStore.getState().revealNode(diagram.id, warning.nodeId, note);
  };

  const jumpToLine = (line: number) => {
    const todo = result.todos?.find((t) => t.line === line);
    if (!todo) return;
    const ofNode = warnings.filter((w) => w.nodeId === todo.nodeId && w.diagramId === todo.diagramId);
    const text = pythonCode.split('\n')[line - 1] ?? '';
    const warning = ofNode.find((w) => text.includes(w.text.replace(/\s+/g, ' ').trim())) ?? ofNode[0];
    if (warning) jumpTo(warning);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pythonCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard denied: ignore cleanly
    }
  };

  const fileBaseName = (name: string, fallback: string): string =>
    extractDiagramFunctionName(name)
      .replace(/[^\p{L}\p{Nd}_-]+/gu, '_')
      .replace(/^_+|_+$/g, '') || fallback;
  const exportBaseName = isJava
    ? 'Main'
    : isCSharp
      ? 'Program'
    : scope === 'project' && hasMultipleDiagrams
      ? fileBaseName(project.name, 'projekt')
      : fileBaseName(activeDiagram?.name ?? '', 'struktogramm');

  const handleSavePy = async () => {
    if (isJs) {
      await getPlatformAdapter().saveFileDialog(pythonCode, {
        title: isDe ? 'Als JavaScript-Datei speichern' : 'Save as JavaScript file',
        defaultName: `${exportBaseName}.js`,
        filters: [{ name: 'JavaScript', extensions: ['js'] }],
        mimeType: 'text/javascript;charset=utf-8',
      });
      return;
    }
    if (isCSharp) {
      await getPlatformAdapter().saveFileDialog(pythonCode, {
        title: isDe ? 'Als C#-Datei speichern' : 'Save as C# file',
        defaultName: CSHARP_FILE_NAME,
        filters: [{ name: 'C#', extensions: ['cs'] }],
        mimeType: 'text/plain;charset=utf-8',
      });
      return;
    }
    if (isJava) {
      await getPlatformAdapter().saveFileDialog(pythonCode, {
        title: isDe ? 'Als Java-Datei speichern' : 'Save as Java file',
        defaultName: JAVA_FILE_NAME,
        filters: [{ name: 'Java', extensions: ['java'] }],
        mimeType: 'text/x-java-source;charset=utf-8',
      });
      return;
    }
    await getPlatformAdapter().saveFileDialog(pythonCode, {
      title: isDe ? 'Als Python-Datei speichern' : 'Save as Python file',
      defaultName: `${exportBaseName}.py`,
      filters: [{ name: 'Python', extensions: ['py'] }],
      mimeType: 'text/x-python;charset=utf-8',
    });
  };

  const shellCls = isDark
    ? 'border-slate-700 bg-slate-900 text-slate-100'
    : 'border-slate-300 bg-white text-slate-900';
  const subBarCls = isDark
    ? 'border-slate-800 bg-slate-900/80'
    : 'border-slate-200 bg-slate-50';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isDe ? `In ${info.label}-Code umwandeln` : `Convert to ${info.label} code`}
        className={`w-[96vw] max-w-[1500px] h-[94vh] rounded-xl border shadow-2xl overflow-hidden flex flex-col ${shellCls}`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-5 py-3.5 border-b ${subBarCls}`}>
          <div className="flex items-center gap-2.5">
            <Code2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-sm font-semibold leading-tight">
                {isDe ? `In ${info.label}-Code umwandeln` : `Convert to ${info.label} code`}
              </h2>
              <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                {isJs
                  ? isDe
                    ? 'Übersetzt DIN-66261-Struktogramme & Schul-Operatoren in einfaches JavaScript (läuft direkt hier, ohne Installation)'
                    : 'Converts DIN 66261 structograms & operators into plain JavaScript (runs right here, nothing to install)'
                  : isCSharp
                  ? isDe
                    ? 'Übersetzt DIN-66261-Struktogramme & Schul-Operatoren in einfaches C# (Datei Program.cs, .NET SDK 6 oder neuer)'
                    : 'Converts DIN 66261 structograms & operators into plain C# (file Program.cs, .NET SDK 6 or newer)'
                  : isJava
                  ? isDe
                    ? 'Übersetzt DIN-66261-Struktogramme & Schul-Operatoren in einfaches Java (Datei Main.java, JDK 11 oder neuer)'
                    : 'Converts DIN 66261 structograms & operators into plain Java (file Main.java, JDK 11 or newer)'
                  : isDe
                    ? 'Übersetzt DIN-66261-Struktogramme & Schul-Operatoren 1:1 in einfaches Python'
                    : 'Converts DIN 66261 structograms & operators into clean Python code'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isDe ? 'Schließen' : 'Close'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Options Bar */}
        <div
          className={`flex flex-wrap items-center justify-end gap-3 px-5 py-2.5 border-b text-xs ${
            isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3 text-[0.6875rem]">
            {hasMultipleDiagrams && (
              <div
                className={`inline-flex rounded-md border p-0.5 ${
                  isDark ? 'border-slate-700 bg-slate-800/60' : 'border-slate-300 bg-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setScope('diagram')}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    scope === 'diagram'
                      ? isDark
                        ? 'bg-slate-700 text-white font-medium'
                        : 'bg-white text-slate-900 shadow-2xs font-medium'
                      : 'text-slate-500'
                  }`}
                >
                  {isDe ? 'Aktuelles Diagramm' : 'Active Diagram'}
                </button>
                <button
                  type="button"
                  onClick={() => setScope('project')}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    scope === 'project'
                      ? isDark
                        ? 'bg-slate-700 text-white font-medium'
                        : 'bg-white text-slate-900 shadow-2xs font-medium'
                      : 'text-slate-500'
                  }`}
                >
                  {isDe ? 'Ganzes Projekt' : 'Entire Project'}
                </button>
              </div>
            )}

            {!otherLanguage && (<>
            <label
              className={`inline-flex items-center gap-1.5 select-none ${needsFunction ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
              title={
                needsFunction
                  ? isDe
                    ? 'Dieses Struktogramm hat Parameter oder eine Rückgabe – in Python geht das nur als Funktion.'
                    : 'This structogram has parameters or a return value – in Python that requires a function.'
                  : undefined
              }
            >
              <input
                type="checkbox"
                checked={asFunction || needsFunction}
                disabled={needsFunction}
                onChange={(e) => setAsFunction(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>{isDe ? 'Als Funktion (def)' : 'As function (def)'}</span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={switchStyle === 'match'}
                onChange={(e) => setSwitchStyle(e.target.checked ? 'match' : 'if')}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>match / case (3.10+)</span>
            </label>
            </>)}
          </div>
        </div>

        {/* Body: code on top, console below */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-3">
          <CodePanel
            code={pythonCode}
            fileName={isJava ? JAVA_FILE_NAME : isCSharp ? CSHARP_FILE_NAME : `${exportBaseName}${info.ext}`}
            isDark={isDark}
            errorLine={errorLine}
            todos={result.todos ?? []}
            onJumpLine={jumpToLine}
            isDe={isDe}
            java={otherLanguage}
            label={info.label}
          />
          <ConversionStatus warnings={warnings} commentMark={info.comment} isDe={isDe} isDark={isDark} onJump={jumpTo} />
          {isJava || isCSharp ? (
            <JavaConsole runtime={isCSharp ? 'csharp' : 'java'} code={pythonCode} isDe={isDe} isDark={isDark} onErrorLine={setErrorLine} />
          ) : (
            <PythonConsole code={pythonCode} language={isJs ? 'javascript' : 'python'} isDe={isDe} isDark={isDark} onErrorLine={setErrorLine} />
          )}
        </div>

        {/* Footer */}
        <div className={`flex items-center justify-between gap-2.5 px-5 py-3.5 border-t ${subBarCls}`}>
          {otherLanguage ? <span /> : <button
            type="button"
            disabled={!activeDiagram}
            onClick={() => setReporting(true)}
            className="inline-flex items-center gap-1.5 text-[0.6875rem] text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer"
          >
            <Bug className="w-3.5 h-3.5" />
            {isDe ? 'Falsche Übersetzung melden' : 'Report a wrong translation'}
          </button>}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                isDark
                  ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                  : 'border-slate-300 hover:bg-slate-100 text-slate-700'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  {isDe ? 'Kopiert!' : 'Copied!'}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  {isDe ? 'Code kopieren' : 'Copy code'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleSavePy()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              {isJava ? (isDe ? 'Als Main.java speichern' : 'Save as Main.java') : isCSharp ? (isDe ? 'Als Program.cs speichern' : 'Save as Program.cs') : isDe ? `Als ${info.ext} speichern` : `Save as ${info.ext}`}
            </button>
          </div>
        </div>
      </div>
      {reporting && activeDiagram && (
        <TranslationReportDialog
          report={{
            diagrams: scope === 'project' && hasMultipleDiagrams ? project.diagrams : [activeDiagram],
            activeDiagramId: activeDiagram.id,
            style: project.globalStyle,
            python: pythonCode,
            warnings,
            options: {
              scope: scope === 'project' && hasMultipleDiagrams ? 'project' : 'diagram',
              asFunction: asFunction || needsFunction,
              switchStyle,
            },
          }}
          onClose={() => setReporting(false)}
        />
      )}
    </div>
  );
};
