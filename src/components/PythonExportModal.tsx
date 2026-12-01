import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Code2, Copy, Download, FileCode2, Sparkles, X } from 'lucide-react';
import {
  PYTHON_OPERATOR_EXAMPLE_DIAGRAM,
  convertDiagramToPythonDetailed,
  convertProjectToPythonDetailed,
  diagramNeedsFunction,
  translateSequenceLine,
  type PythonExportResult,
  type SwitchPythonStyle,
} from '../engine/pythonExport.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { extractDiagramFunctionName } from '../engine/variableContext.ts';
import { useEditorStore } from '../store/editorStore.ts';

export interface PythonExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const OPERATOR_EXAMPLES: { operator: string; labelDe: string; labelEn: string }[] = [
  {
    operator: 'Deklaration: alter als Ganzzahl',
    labelDe: 'Variable deklarieren',
    labelEn: 'Declare variable',
  },
  {
    operator: 'Deklaration und Initialisierung: anzahl als Ganzzahl = 0',
    labelDe: 'Deklaration & Startwert',
    labelEn: 'Declare & initialize',
  },
  {
    operator: 'Zuweisung: qm = laenge * breite',
    labelDe: 'Zuweisung',
    labelEn: 'Assignment',
  },
  {
    operator: 'Einlesen: betrag als Dezimalzahl',
    labelDe: 'Eingabe mit Typ',
    labelEn: 'Typed input',
  },
  {
    operator: 'Ausgabe: "Fläche: " + qm + " m²"',
    labelDe: 'Ausgabe mit Text & Zahl',
    labelEn: 'Output text & number',
  },
  {
    operator: 'Deklaration und Initialisierung: personen = ["Sven", "Tina"]',
    labelDe: 'Array anlegen',
    labelEn: 'Initialize array',
  },
  {
    operator: 'Deklaration und Initialisierung: laenge = Anzahl der Elemente des Arrays personen',
    labelDe: 'Array-Länge',
    labelEn: 'Array length',
  },
  {
    operator: 'Aufruf: einzahlen(betrag)',
    labelDe: 'Unterprogramm aufrufen',
    labelEn: 'Call subroutine',
  },
  {
    operator: 'Rückgabe: strecke',
    labelDe: 'Rückgabewert',
    labelEn: 'Return value',
  },
];

interface ConversionStatusProps {
  warnings: PythonExportResult['warnings'];
  isDe: boolean;
  isDark: boolean;
}

const KIND_LABEL_DE: Record<string, string> = {
  statement: 'Anweisung',
  condition: 'Bedingung',
  loop: 'Schleifenkopf',
  switch: 'Fallunterscheidung',
  flow: 'Ablaufsteuerung',
};
const KIND_LABEL_EN: Record<string, string> = {
  statement: 'Statement',
  condition: 'Condition',
  loop: 'Loop header',
  switch: 'Switch',
  flow: 'Flow control',
};

const ConversionStatus: React.FC<ConversionStatusProps> = ({ warnings, isDe, isDark }) => {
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
          ? 'Der Code ist trotzdem lauffähig – diese Stellen sind im Code mit „# TODO“ markiert und müssen von Hand ergänzt werden:'
          : 'The code still runs – these spots are marked with “# TODO” in the code and need to be completed by hand:'}
      </p>
      <ul className="space-y-1 max-h-32 overflow-y-auto font-mono text-[11px]">
        {warnings.slice(0, 50).map((w, i) => (
          <li key={`${w.diagram}-${i}`} className="break-words">
            <span className="opacity-70">
              {(isDe ? KIND_LABEL_DE : KIND_LABEL_EN)[w.kind] ?? w.kind}
              {w.diagram ? ` · ${w.diagram}` : ''}:
            </span>{' '}
            {w.text.replace(/\s+/g, ' ').slice(0, 160)}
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

/** Tiny Python highlighter (comments, strings, numbers, keywords) – display only. */
function highlightLine(line: string, isDark: boolean): React.ReactNode[] {
  const c = isDark
    ? { kw: 'text-violet-400', str: 'text-emerald-400', num: 'text-amber-400', com: 'text-slate-500 italic', fn: 'text-sky-400' }
    : { kw: 'text-violet-700', str: 'text-emerald-700', num: 'text-amber-700', com: 'text-slate-400 italic', fn: 'text-sky-700' };
  const out: React.ReactNode[] = [];
  const re = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([\p{L}_][\p{L}\p{Nd}_]*)/giu;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const [text, com, str, num, word] = m;
    if (com) out.push(<span key={k++} className={c.com}>{text}</span>);
    else if (str) out.push(<span key={k++} className={c.str}>{text}</span>);
    else if (num) out.push(<span key={k++} className={c.num}>{text}</span>);
    else if (word && PY_KEYWORDS.has(word)) out.push(<span key={k++} className={c.kw}>{text}</span>);
    else if (word && PY_BUILTINS.has(word)) out.push(<span key={k++} className={c.fn}>{text}</span>);
    else out.push(text);
    last = m.index + text.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

const CodePanel: React.FC<{ code: string; fileName: string; isDark: boolean }> = ({ code, fileName, isDark }) => {
  const lines = code.split('\n');
  return (
    <div
      className={`rounded-lg border overflow-hidden ${
        isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-300 bg-slate-50 text-slate-900'
      }`}
    >
      <div
        className={`flex items-center justify-between px-4 py-2 border-b text-xs font-mono ${
          isDark ? 'border-slate-800 bg-slate-900 text-slate-400' : 'border-slate-200 bg-slate-100 text-slate-500'
        }`}
      >
        <span>{fileName}</span>
        <span>Python 3 · {lines.length}</span>
      </div>
      <pre className="py-3 text-[14px] leading-[1.65] font-mono overflow-auto select-text max-h-[52vh] min-h-[16rem]">
        <code className="block min-w-max">
          {lines.map((line, i) => (
            <div key={i} className="flex">
              <span
                className={`w-12 shrink-0 pr-4 text-right select-none ${isDark ? 'text-slate-600' : 'text-slate-400'}`}
              >
                {i + 1}
              </span>
              <span className="whitespace-pre pr-6">{highlightLine(line, isDark) || ' '}</span>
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

  const [tab, setTab] = useState<'code' | 'example'>('code');
  const [scope, setScope] = useState<'diagram' | 'project'>('diagram');
  const [asFunction, setAsFunction] = useState<boolean>(false);
  const [switchStyle, setSwitchStyle] = useState<SwitchPythonStyle>('if');
  const [copied, setCopied] = useState(false);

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
    if (!activeDiagram) return { code: '# Kein Struktogramm ausgewählt', warnings: [] };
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
  ]);
  const pythonCode = result.code;
  const warnings = result.warnings;

  const examplePythonCode = useMemo(
    () =>
      convertDiagramToPythonDetailed(PYTHON_OPERATOR_EXAMPLE_DIAGRAM, {
        asFunction: false,
        switchStyle: 'if',
      }).code,
    [],
  );

  if (!isOpen || examMode) return null;

  const displayedCode = tab === 'code' ? pythonCode : examplePythonCode;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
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
  const exportBaseName =
    scope === 'project' && hasMultipleDiagrams
      ? fileBaseName(project.name, 'projekt')
      : fileBaseName(activeDiagram?.name ?? '', 'struktogramm');

  const handleSavePy = async () => {
    const cleanName = tab === 'example' ? 'operatoren-beispiel' : exportBaseName;
    await getPlatformAdapter().saveFileDialog(displayedCode, {
      title: isDe ? 'Als Python-Datei speichern' : 'Save as Python file',
      defaultName: `${cleanName}.py`,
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
        aria-label={isDe ? 'In Python-Code umwandeln' : 'Convert to Python Code'}
        className={`w-full max-w-5xl rounded-xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${shellCls}`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-5 py-3.5 border-b ${subBarCls}`}>
          <div className="flex items-center gap-2.5">
            <Code2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-sm font-semibold leading-tight">
                {isDe ? 'In Python-Code umwandeln' : 'Convert to Python Code'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isDe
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

        {/* Tabs & Options Bar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 border-b text-xs ${
            isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('code')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                tab === 'code'
                  ? 'bg-blue-600 text-white'
                  : isDark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              {isDe ? 'Mein Python-Code' : 'My Python Code'}
            </button>
            <button
              type="button"
              onClick={() => setTab('example')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                tab === 'example'
                  ? 'bg-blue-600 text-white'
                  : isDark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isDe ? 'Beispiel & Operatoren' : 'Example & Operators'}
            </button>
          </div>

          {tab === 'code' && (
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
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
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'code' ? (
            <>
            <CodePanel code={pythonCode} fileName={`${exportBaseName}.py`} isDark={isDark} />
            <ConversionStatus warnings={warnings} isDe={isDe} isDark={isDark} />
            </>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isDe
                    ? 'Direkte Zuordnung: Schul-Operatoren → Python'
                    : 'Direct Mapping: Operators → Python'}
                </h3>
                <div
                  className={`rounded-lg border divide-y text-xs overflow-hidden ${
                    isDark
                      ? 'border-slate-800 divide-slate-800'
                      : 'border-slate-200 divide-slate-200'
                  }`}
                >
                  {OPERATOR_EXAMPLES.map((row) => {
                    const py = translateSequenceLine(row.operator).join('\n');
                    return (
                      <div
                        key={row.operator}
                        className="grid grid-cols-1 md:grid-cols-2 gap-2 px-3 py-2 items-center"
                      >
                        <div className="space-y-0.5">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            {isDe ? row.labelDe : row.labelEn}
                          </div>
                          <div className="font-mono text-[11px] text-slate-700 dark:text-slate-200">
                            {row.operator}
                          </div>
                        </div>
                        <div className={`font-mono text-xs px-2.5 py-1.5 rounded overflow-x-auto ${isDark ? 'bg-slate-950 text-emerald-300' : 'bg-slate-100 text-emerald-800'}`}>
                          {py}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isDe
                    ? 'Komplettes Beispiel-Programm (aus Operatoren generiert)'
                    : 'Complete Example Program (generated from operators)'}
                </h3>
                <CodePanel code={examplePythonCode} fileName="notenAuswerten.py" isDark={isDark} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`flex items-center justify-between gap-2.5 px-5 py-3.5 border-t ${subBarCls}`}>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isDe
              ? 'Tipp: Erkannte Operatoren aus der Seitenleiste werden 1:1 übersetzt.'
              : 'Tip: Built-in operators from the sidebar are translated 1:1.'}
          </span>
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
              {isDe ? 'Als .py speichern' : 'Save as .py'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
