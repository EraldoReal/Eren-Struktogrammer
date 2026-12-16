import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Apple, Monitor, Play, Square, Trash2 } from 'lucide-react';
import { PythonRunSession, type ConsoleChunk, type RunOutcome, type RunPhase, type WorkerLike } from '../engine/pythonRun/runSession.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { PyodideConsent, usePyodideConsent } from './PyodideConsent.tsx';
import { pyodideBaseUrl } from '../engine/pythonRun/pyodideSource.ts';
import { DownloadNoticeModal, type DownloadPlatform } from './DownloadNoticeModal.tsx';

export interface PythonConsoleProps {
  code: string;
  isDe: boolean;
  isDark: boolean;
  onErrorLine(line: number | null): void;
  /** Sizing inside the surrounding layout. */
  className?: string;
  /** JavaScript runs in a plain worker of its own: no download, no consent, also in the browser. */
  language?: 'python' | 'javascript';
}

export interface PythonConsoleHandle {
  /** Starts the program unless one is already running. */
  run(): void;
}

interface Entry {
  stream: ConsoleChunk['stream'] | 'info' | 'error';
  text: string;
}

const MAX_CONSOLE_CHARS = 300_000;

/** Merges chunks into as few entries as possible and drops the oldest text of very long sessions. */
function append(entries: Entry[], added: Entry[]): Entry[] {
  const next = entries.slice();
  for (const entry of added) {
    const last = next[next.length - 1];
    if (last && last.stream === entry.stream && last.text.length < 4000) {
      next[next.length - 1] = { stream: last.stream, text: last.text + entry.text };
    } else {
      next.push(entry);
    }
  }
  let size = next.reduce((sum, e) => sum + e.text.length, 0);
  while (next.length > 1 && size > MAX_CONSOLE_CHARS) size -= next.shift()!.text.length;
  return next;
}

export function describeOutcome(outcome: RunOutcome, isDe: boolean): Entry {
  switch (outcome.kind) {
    case 'success': {
      const seconds = (outcome.durationMs / 1000).toFixed(2);
      return {
        stream: 'info',
        text: isDe ? `Programm beendet (${seconds.replace('.', ',')} s)` : `Program finished (${seconds} s)`,
      };
    }
    case 'error':
      if (outcome.error.type === 'StepLimit') {
        return {
          stream: 'error',
          text: isDe
            ? 'Nach 10 000 Schritten angehalten – vermutlich eine Endlosschleife.'
            : 'Stopped after 10,000 steps – probably an endless loop.',
        };
      }
      if (outcome.error.type === 'OutputLimit') {
        return {
          stream: 'error',
          text: isDe
            ? 'Abgebrochen: zu viele Ausgaben – vermutlich eine Endlosschleife.'
            : 'Aborted: too much output – probably an endless loop.',
        };
      }
      return { stream: 'error', text: outcome.error.text.trimEnd() };
    case 'stopped':
      return { stream: 'info', text: isDe ? 'Programm gestoppt.' : 'Program stopped.' };
    case 'timeout': {
      const seconds = Math.round(outcome.limitMs / 1000);
      return {
        stream: 'error',
        text: isDe
          ? `Nach ${seconds} s abgebrochen – vermutlich eine Endlosschleife.`
          : `Aborted after ${seconds} s – probably an endless loop.`,
      };
    }
    case 'crash':
      return {
        stream: 'error',
        text:
          outcome.stage === 'load'
            ? `${isDe ? 'Python konnte nicht gestartet werden. Eventuell ist das Betriebssystem zu alt.' : 'Python could not be started. The operating system may be too old.'}\n${outcome.message}`
            : `${isDe ? 'Python wurde unerwartet beendet (z. B. durch zu tiefe Rekursion).' : 'Python terminated unexpectedly (e.g. recursion too deep).'}\n${outcome.message}`,
      };
  }
}

export const DownloadHint: React.FC<{ isDe: boolean; isDark: boolean; text?: string }> = ({ isDe, isDark, text }) => {
  const [platform, setPlatform] = useState<DownloadPlatform | null>(null);
  const button = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
    isDark ? 'border-slate-600 hover:bg-slate-700' : 'border-slate-300 bg-white hover:bg-slate-100'
  }`;
  return (
    <div
      className={`shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
        isDark ? 'border-slate-700 bg-slate-800/50' : 'border-slate-200 bg-slate-50'
      }`}
    >
      <span className="flex items-center gap-2">
        <Play className="w-4 h-4 text-blue-600 dark:text-blue-400" />
        {text ??
          (isDe
            ? 'Zum Ausführen des Programms bitte die Desktop-App herunterladen.'
            : 'To run the program, please download the desktop app.')}
      </span>
      <span className="flex gap-2">
        <button type="button" className={button} onClick={() => setPlatform('mac')}>
          <Apple className="w-3.5 h-3.5" /> macOS
        </button>
        <button type="button" className={button} onClick={() => setPlatform('windows')}>
          <Monitor className="w-3.5 h-3.5" /> Windows
        </button>
      </span>
      <DownloadNoticeModal platform={platform} onClose={() => setPlatform(null)} language={isDe ? 'de' : 'en'} />
    </div>
  );
};

const DesktopConsole = forwardRef<PythonConsoleHandle, PythonConsoleProps>(function DesktopConsole(
  { code, isDe, isDark, onErrorLine, className = 'flex-[2] min-h-[13rem]', language = 'python' },
  ref,
) {
  const [phase, setPhase] = useState<RunPhase>('idle');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState('');
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionRef = useRef<PythonRunSession | null>(null);
  // The session outlives renders; it always talks to the callbacks of the latest one.
  const latest = useRef({ isDe, onErrorLine });
  latest.current = { isDe, onErrorLine };

  const getSession = useCallback((): PythonRunSession => {
    sessionRef.current ??= new PythonRunSession({
      createWorker: () =>
        (language === 'javascript'
          ? new Worker(new URL('../engine/jsRun/jsWorker.ts', import.meta.url), { type: 'module' })
          : new Worker(new URL('../engine/pythonRun/pythonWorker.ts', import.meta.url), {
              type: 'module',
            })) as unknown as WorkerLike,
      baseUrl: language === 'javascript' ? '' : pyodideBaseUrl(),
      onPhase: setPhase,
      onChunks: (chunks) => setEntries((current) => append(current, chunks)),
      onOutcome: (outcome) => {
        setDraft('');
        setEntries((current) => {
          const last = current[current.length - 1];
          const entry = describeOutcome(outcome, latest.current.isDe);
          const lineBreak = last && !last.text.endsWith('\n') ? '\n' : '';
          return append(current, [{ stream: entry.stream, text: `${lineBreak}${entry.text}\n` }]);
        });
        latest.current.onErrorLine(outcome.kind === 'error' ? outcome.error.line : null);
      },
    });
    return sessionRef.current;
  }, [language]);

  // Closing the dialog ends a running program.
  useEffect(() => () => sessionRef.current?.dispose(), []);

  // A marked error line belongs to the code that was run.
  useEffect(() => latest.current.onErrorLine(null), [code]);

  useEffect(() => {
    const el = outputRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    if (phase === 'input') inputRef.current?.focus();
  }, [entries, phase]);

  const running = phase !== 'idle';

  const start = () => {
    setEntries([]);
    setDraft('');
    onErrorLine(null);
    getSession().run(code);
  };

  useImperativeHandle(ref, () => ({
    run: () => {
      if (!running) start();
    },
  }));

  const status: Record<RunPhase, string> = {
    idle: '',
    loading: language === 'javascript' ? (isDe ? 'wird gestartet…' : 'starting…') : isDe ? 'Python wird gestartet…' : 'Starting Python…',
    running: isDe ? 'läuft…' : 'running…',
    input: isDe ? 'wartet auf Eingabe' : 'waiting for input',
  };

  const colors: Record<Entry['stream'], string> = {
    stdout: '',
    stderr: isDark ? 'text-red-300' : 'text-red-700',
    error: isDark ? 'text-red-300' : 'text-red-700',
    input: isDark ? 'text-sky-300 font-semibold' : 'text-blue-700 font-semibold',
    info: isDark ? 'text-slate-500 italic' : 'text-slate-500 italic',
  };

  const secondary = `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-default ${
    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 bg-white hover:bg-slate-100'
  }`;

  return (
    <div
      className={`${className} flex flex-col rounded-lg border overflow-hidden ${
        isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-300 bg-white text-slate-900'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-3 px-3 py-1.5 border-b ${
          isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-100'
        }`}
      >
        <span className="flex items-baseline gap-2 text-xs">
          <span className="font-semibold">{isDe ? 'Konsole' : 'Console'}</span>
          <span role="status" className="text-slate-500">{status[phase]}</span>
        </span>
        <span className="flex gap-2">
          <button type="button" className={secondary} disabled={running || entries.length === 0} onClick={() => setEntries([])}>
            <Trash2 className="w-3.5 h-3.5" />
            {isDe ? 'Leeren' : 'Clear'}
          </button>
          <button type="button" className={secondary} disabled={!running} onClick={() => sessionRef.current?.stop()}>
            <Square className="w-3.5 h-3.5 text-red-600" />
            {isDe ? 'Stopp' : 'Stop'}
          </button>
          <button
            type="button"
            disabled={running}
            onClick={start}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            <Play className="w-3.5 h-3.5" />
            {isDe ? 'Ausführen' : 'Run'}
          </button>
        </span>
      </div>
      <div
        ref={outputRef}
        data-testid="python-console"
        onClick={() => {
          if (!window.getSelection()?.toString()) inputRef.current?.focus();
        }}
        className="flex-1 min-h-0 overflow-auto px-3 py-2 font-mono text-[0.875rem] leading-[1.6] select-text"
      >
        {entries.length === 0 && !running && (
          <span className="text-slate-400">
            {isDe ? 'Klicke auf „Ausführen“, um das Programm zu starten.' : 'Click “Run” to start the program.'}
          </span>
        )}
        <div className="whitespace-pre-wrap break-words">
          {entries.map((entry, i) => (
            <span key={i} className={colors[entry.stream]}>{entry.text}</span>
          ))}
          {phase === 'input' && (
            <input
              ref={inputRef}
              value={draft}
              aria-label={isDe ? 'Eingabe für das Programm' : 'Program input'}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                // Keys typed here belong to the program, not to editor shortcuts (Escape included).
                e.stopPropagation();
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  sessionRef.current?.sendInput(draft);
                  setDraft('');
                }
              }}
              style={{ width: `${Math.max(12, draft.length + 2)}ch` }}
              className={`max-w-full border-b-2 border-blue-500 bg-transparent outline-none font-semibold ${
                isDark ? 'text-sky-300' : 'text-blue-700'
              }`}
            />
          )}
        </div>
      </div>
    </div>
  );
});

/** Runs the program: offline in the desktop app, on the website after consent to load Python from jsDelivr. */
export const PythonConsole = forwardRef<PythonConsoleHandle, PythonConsoleProps>(function PythonConsole(props, ref) {
  const consent = usePyodideConsent();
  if (props.language === 'javascript' || getPlatformAdapter().isDesktop || consent) return <DesktopConsole {...props} ref={ref} />;
  return (
    <div className={`${props.className ?? 'flex-[2] min-h-[13rem]'} flex items-center justify-center p-3`}>
      <PyodideConsent isDe={props.isDe} isDark={props.isDark} />
    </div>
  );
});
