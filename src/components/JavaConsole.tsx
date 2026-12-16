/** Console of the Java run: compiles and runs `Main.java` through the desktop app. */
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Download, ExternalLink, Play, ShieldCheck, Square, Trash2 } from 'lucide-react';
import { IS_EXAM_EDITION } from '../config/edition.ts';
import {
  CSHARP_DOWNLOAD_CONSENT_KEY,
  CSHARP_NOTICE_KEY,
  JAVA_DOWNLOAD_CONSENT_KEY,
  JAVA_NOTICE_KEY,
  cancelDownload,
  fetchDownloadInfo,
  formatMegabytes,
  listenDownload,
  progressPercent,
  readFlag,
  startDownload,
  writeFlag,
  type DownloadEvent,
  type DownloadInfo,
} from '../engine/javaRun/download.ts';
import {
  JavaRunSession,
  tauriJavaBridge,
  type Runtime,
  type JavaChunk,
  type JavaOutcome,
  type JavaPhase,
} from '../engine/javaRun/session.ts';
import { openExternalUrl } from '../utils/bugReport.ts';
import type { PythonConsoleHandle, PythonConsoleProps } from './PythonConsole.tsx';

interface Entry {
  stream: JavaChunk['stream'] | 'info' | 'error';
  text: string;
}

const MAX_CONSOLE_CHARS = 300_000;

/** What differs between the two desktop toolchains the console can drive. */
const RUNTIMES = {
  java: {
    name: 'Java',
    noticeKey: JAVA_NOTICE_KEY,
    consentKey: JAVA_DOWNLOAD_CONSENT_KEY,
    site: 'adoptium.net',
    url: 'https://adoptium.net/temurin/releases/?version=21',
    checksumName: 'SHA-256',
  },
  csharp: {
    name: 'C#',
    noticeKey: CSHARP_NOTICE_KEY,
    consentKey: CSHARP_DOWNLOAD_CONSENT_KEY,
    site: 'dotnet.microsoft.com',
    url: 'https://dotnet.microsoft.com/download',
    checksumName: 'SHA-512',
  },
} as const;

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

/** What the console says when a run ends (`null` for the missing JDK, which has its own panel). */
export function describeJavaOutcome(outcome: JavaOutcome, isDe: boolean, runtime: Runtime = 'java'): Entry | null {
  switch (outcome.kind) {
    case 'success': {
      const seconds = (outcome.durationMs / 1000).toFixed(2);
      return { stream: 'info', text: isDe ? `Programm beendet (${seconds.replace('.', ',')} s)` : `Program finished (${seconds} s)` };
    }
    case 'exit':
      return {
        stream: 'error',
        text: isDe
          ? `Programm mit Fehler beendet${outcome.code !== null ? ` (Code ${outcome.code})` : ''}.`
          : `Program ended with an error${outcome.code !== null ? ` (code ${outcome.code})` : ''}.`,
      };
    case 'compile-error':
      return {
        stream: 'error',
        text: `${isDe ? 'Der Code lässt sich nicht übersetzen:' : 'The code does not compile:'}\n${outcome.text}`,
      };
    case 'stopped':
      return { stream: 'info', text: isDe ? 'Programm gestoppt.' : 'Program stopped.' };
    case 'timeout':
      return {
        stream: 'error',
        text: isDe
          ? 'Abgebrochen: 2 Minuten lang keine Ausgabe und keine Eingabe – vermutlich eine Endlosschleife.'
          : 'Aborted: no output and no input for 2 minutes – probably an endless loop.',
      };
    case 'output-limit':
      return {
        stream: 'error',
        text: isDe
          ? 'Abgebrochen: zu viele Ausgaben – vermutlich eine Endlosschleife.'
          : 'Aborted: too much output – probably an endless loop.',
      };
    case 'failed':
      const tool = runtime === 'csharp' ? '.NET' : 'Java';
      return { stream: 'error', text: `${isDe ? `${tool} konnte nicht gestartet werden:` : `${tool} could not be started:`}\n${outcome.message}` };
    case 'no-jdk':
      return null;
  }
}

/** Shown when no JDK >= 11 was found: explains and offers the download (standard edition only). */
export const JavaSetupPanel: React.FC<{
  isDe: boolean;
  isDark: boolean;
  tooOld: number | null;
  onInstalled(): void;
  runtime?: Runtime;
}> = ({ isDe, isDark, tooOld, onInstalled, runtime = 'java' }) => {
  const rt = RUNTIMES[runtime];
  const cs = runtime === 'csharp';
  const [info, setInfo] = useState<DownloadInfo | null>(null);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<DownloadEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = state !== null && state.kind !== 'failed' && state.kind !== 'cancelled' && state.kind !== 'done';

  useEffect(() => {
    if (IS_EXAM_EDITION) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    void listenDownload((event) => {
      setState(event);
      if (event.kind === 'failed') setError(event.message);
      if (event.kind === 'done') onInstalled();
    }, runtime).then((fn) => (cancelled ? fn() : (stop = fn)));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [onInstalled, runtime]);

  const askConsent = async () => {
    setError(null);
    try {
      setInfo(await fetchDownloadInfo(runtime));
      setConsent(true);
    } catch (e) {
      setError(String(e));
    }
  };

  const begin = async () => {
    writeFlag(rt.consentKey, true);
    setConsent(false);
    setState({ kind: 'progress', done: 0, total: info?.size ?? 0 });
    try {
      await startDownload(runtime);
    } catch (e) {
      setError(String(e));
      setState(null);
    }
  };

  const box = isDark ? 'border-slate-700 bg-slate-800/60 text-slate-300' : 'border-slate-200 bg-white text-slate-600';
  const percent = progressPercent(state);
  const btn = 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium';

  return (
    <div data-testid={`${runtime}-setup`} className={`mt-2 rounded-xl border p-4 text-xs leading-relaxed ${box}`}>
      <div className={`flex items-center gap-2 text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
        <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        {tooOld !== null
          ? isDe ? `Dein ${cs ? '.NET SDK' : 'Java'} ist zu alt (Version ${tooOld})` : `Your ${cs ? '.NET SDK' : 'Java'} is too old (version ${tooOld})`
          : cs
            ? isDe ? 'Zum Ausführen wird das .NET SDK gebraucht' : 'The .NET SDK is needed to run the program'
            : isDe ? 'Zum Ausführen wird Java gebraucht' : 'Java is needed to run the program'}
      </div>
      <p className="mt-2">
        {cs
          ? isDe
            ? 'Es wurde kein .NET SDK (Version 6 oder neuer) gefunden. Installiere es von dotnet.microsoft.com und klicke danach noch einmal auf „Ausführen“.'
            : 'No .NET SDK (version 6 or newer) was found. Install it from dotnet.microsoft.com and click “Run” again.'
          : isDe
            ? 'Es wurde kein Java-Entwicklungspaket (JDK, Version 11 oder neuer) gefunden. Installiere eines, zum Beispiel Temurin von adoptium.net, und klicke danach noch einmal auf „Ausführen“.'
            : 'No Java development kit (JDK, version 11 or newer) was found. Install one, for example Temurin from adoptium.net, and click “Run” again.'}
      </p>
      {IS_EXAM_EDITION ? (
        <p className="mt-1.5">
          {isDe
            ? `Diese Prüfungsversion arbeitet ohne Internet: ${cs ? 'Das .NET SDK' : 'Java'} muss vorher auf diesem Rechner installiert werden.`
            : `This exam edition works offline: ${cs ? 'The .NET SDK' : 'Java'} must be installed on this computer beforehand.`}
        </p>
      ) : (
        <>
          {!consent && !busy && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" data-testid={`${runtime}-download`} onClick={() => void askConsent()} className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}>
                <Download className="h-3.5 w-3.5" />
                {cs ? (isDe ? '.NET SDK herunterladen' : 'Download the .NET SDK') : isDe ? 'Java herunterladen' : 'Download Java'}
              </button>
              <button
                type="button"
                onClick={() => void openExternalUrl(rt.url)}
                className={`${btn} border ${isDark ? 'border-slate-600 hover:bg-slate-700' : 'border-slate-300 hover:bg-slate-100'}`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {rt.site}
              </button>
            </div>
          )}
          {consent && info && (
            <div className="mt-3 rounded-lg border border-blue-500/40 p-3">
              <p>
                {cs
                  ? isDe
                    ? `Die App lädt das .NET SDK (${formatMegabytes(info.size)}; entpackt etwa das Doppelte) von Microsoft (dotnet.microsoft.com) und legt es in ihrem eigenen Datenordner ab. Dabei sieht Microsoft deine IP-Adresse; dein Programm, dein Projekt und deine Eingaben werden nicht übertragen. Die Datei wird vor dem Entpacken mit der veröffentlichten SHA-512-Prüfsumme verglichen. .NET gehört Microsoft und der .NET Foundation, nicht uns; für Inhalt und Verfügbarkeit der Dateien sind wir nicht verantwortlich. Du kannst es in den Einstellungen wieder entfernen.`
                    : `The app downloads the .NET SDK (${formatMegabytes(info.size)}; about twice that unpacked) from Microsoft (dotnet.microsoft.com) and stores it in its own data folder. Microsoft sees your IP address; your program, your project and your input are not sent. The file is checked against the published SHA-512 checksum before it is unpacked. .NET belongs to Microsoft and the .NET Foundation, not to us; we are not responsible for the content or availability of the files. You can remove it again in the settings.`
                  : isDe
                  ? `Die App lädt Java (Eclipse Temurin 21, ${formatMegabytes(info.size)}) von adoptium.net bzw. GitHub und legt es in ihrem eigenen Datenordner ab. Dabei sehen diese Dienste deine IP-Adresse; dein Programm, dein Projekt und deine Eingaben werden nicht übertragen. Die Datei wird vor dem Entpacken mit der veröffentlichten SHA-256-Prüfsumme verglichen. Java ist ein eigenständiges Open-Source-Projekt Dritter (Eclipse Foundation); für Inhalt und Verfügbarkeit der Dateien sind wir nicht verantwortlich. Du kannst es in den Einstellungen wieder entfernen.`
                  : `The app downloads Java (Eclipse Temurin 21, ${formatMegabytes(info.size)}) from adoptium.net and GitHub and stores it in its own data folder. These services see your IP address; your program, your project and your input are not sent. The file is checked against the published SHA-256 checksum before it is unpacked. Java is an independent third-party open-source project (Eclipse Foundation); we are not responsible for the content or availability of the files. You can remove it again in the settings.`}
              </p>
              <p className="mt-1.5 break-all font-mono text-[0.625rem] opacity-70">
                {info.name} · {rt.checksumName} {info.checksum}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" data-testid={`${runtime}-download-accept`} onClick={() => void begin()} className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}>
                  <Download className="h-3.5 w-3.5" />
                  {isDe ? 'Zustimmen und herunterladen' : 'Agree and download'}
                </button>
                <button type="button" onClick={() => setConsent(false)} className={`${btn} border ${isDark ? 'border-slate-600' : 'border-slate-300'}`}>
                  {isDe ? 'Abbrechen' : 'Cancel'}
                </button>
              </div>
            </div>
          )}
          {busy && (
            <div className="mt-3" role="status">
              <div className="mb-1 flex justify-between">
                <span>
                  {state?.kind === 'verifying'
                    ? isDe ? 'Prüfsumme wird geprüft…' : 'Checking the checksum…'
                    : state?.kind === 'unpacking'
                      ? isDe ? 'Wird entpackt…' : 'Unpacking…'
                      : isDe ? 'Wird heruntergeladen…' : 'Downloading…'}
                  {percent !== null ? ` ${percent} %` : ''}
                </span>
                <button type="button" className="cursor-pointer underline" onClick={() => void cancelDownload(runtime)}>
                  {isDe ? 'Abbrechen' : 'Cancel'}
                </button>
              </div>
              <div className={`h-1.5 overflow-hidden rounded ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${percent ?? 5}%` }} />
              </div>
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
};

export const JavaConsole = forwardRef<PythonConsoleHandle, PythonConsoleProps & { runtime?: Runtime }>(function JavaConsole(
  { code, isDe, isDark, onErrorLine, className = 'flex-[2] min-h-[13rem]', runtime = 'java' },
  ref,
) {
  const [phase, setPhase] = useState<JavaPhase>('idle');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState('');
  const [noJdk, setNoJdk] = useState<{ tooOld: number | null } | null>(null);
  const [needsNotice, setNeedsNotice] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionRef = useRef<JavaRunSession | null>(null);
  const latest = useRef({ isDe, onErrorLine, code });
  latest.current = { isDe, onErrorLine, code };

  const getSession = useCallback((): JavaRunSession => {
    sessionRef.current ??= new JavaRunSession({
      bridge: tauriJavaBridge(runtime),
      onPhase: setPhase,
      onChunks: (chunks) => setEntries((current) => append(current, chunks)),
      onOutcome: (outcome) => {
        setDraft('');
        if (outcome.kind === 'no-jdk') setNoJdk({ tooOld: outcome.tooOld });
        const entry = describeJavaOutcome(outcome, latest.current.isDe, runtime);
        if (entry) {
          setEntries((current) => {
            const last = current[current.length - 1];
            const lineBreak = last && !last.text.endsWith('\n') ? '\n' : '';
            return append(current, [{ stream: entry.stream, text: `${lineBreak}${entry.text}\n` }]);
          });
        }
        const line = outcome.kind === 'compile-error' || outcome.kind === 'exit' ? outcome.line : null;
        latest.current.onErrorLine(line);
      },
    });
    return sessionRef.current;
  }, [runtime]);

  useEffect(() => () => sessionRef.current?.dispose(), []);
  useEffect(() => latest.current.onErrorLine(null), [code]);
  useEffect(() => {
    const el = outputRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries, phase]);
  useEffect(() => {
    if (phase === 'running') inputRef.current?.focus();
  }, [phase]);

  const running = phase !== 'idle';

  const start = (skipNotice = false) => {
    // A Java or C# program can do everything the user can (files, network): the first run says so once.
    if (!skipNotice && !readFlag(RUNTIMES[runtime].noticeKey)) {
      setNeedsNotice(true);
      return;
    }
    setNeedsNotice(false);
    setNoJdk(null);
    setEntries([]);
    setDraft('');
    latest.current.onErrorLine(null);
    void getSession().run(latest.current.code);
  };

  useImperativeHandle(ref, () => ({
    run: () => {
      if (!running) start();
    },
  }));

  const status: Record<JavaPhase, string> = {
    idle: '',
    compiling: isDe ? 'wird übersetzt…' : 'compiling…',
    running: isDe ? 'läuft…' : 'running…',
  };

  const colors: Record<Entry['stream'], string> = {
    stdout: '',
    stderr: isDark ? 'text-red-300' : 'text-red-700',
    error: isDark ? 'text-red-300' : 'text-red-700',
    input: isDark ? 'text-sky-300 font-semibold' : 'text-blue-700 font-semibold',
    info: 'text-slate-500 italic',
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
      <div className={`flex items-center justify-between gap-3 px-3 py-1.5 border-b ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-100'}`}>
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
            data-testid={`${runtime}-run`}
            disabled={running}
            onClick={() => start()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            <Play className="w-3.5 h-3.5" />
            {isDe ? 'Ausführen' : 'Run'}
          </button>
        </span>
      </div>
      <div
        ref={outputRef}
        data-testid={`${runtime}-console`}
        onClick={() => {
          if (!window.getSelection()?.toString()) inputRef.current?.focus();
        }}
        className="flex-1 min-h-0 overflow-auto px-3 py-2 font-mono text-[0.875rem] leading-[1.6] select-text"
      >
        {needsNotice && (
          <div role="alert" className={`mb-2 rounded-lg border p-3 font-sans text-xs leading-relaxed ${isDark ? 'border-amber-700/60 bg-amber-950/30 text-amber-100' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
            <p>
              {isDe
                ? `Ein ${RUNTIMES[runtime].name}-Programm läuft direkt auf deinem Rechner und darf dort alles, was du darfst (Dateien lesen, ins Netz gehen). Führe deshalb nur Code aus, den du selbst geschrieben oder verstanden hast – nie Code aus einem fremden Link oder einer fremden Datei, den du nicht kennst.`
                : `A ${RUNTIMES[runtime].name} program runs directly on your computer and may do everything you may (read files, use the network). Only run code you wrote or understand – never code from an unknown link or file.`}
            </p>
            <button
              type="button"
              data-testid={`${runtime}-notice-ok`}
              className="mt-2 cursor-pointer rounded-md bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
              onClick={() => {
                writeFlag(RUNTIMES[runtime].noticeKey, true);
                start(true);
              }}
            >
              {isDe ? 'Verstanden – Ausführen' : 'Understood – run'}
            </button>
          </div>
        )}
        {entries.length === 0 && !running && !needsNotice && !noJdk && (
          <span className="text-slate-400">
            {isDe ? 'Klicke auf „Ausführen“, um das Programm zu starten.' : 'Click “Run” to start the program.'}
          </span>
        )}
        <div className="whitespace-pre-wrap break-words">
          {entries.map((entry, i) => (
            <span key={i} className={colors[entry.stream]}>{entry.text}</span>
          ))}
          {phase === 'running' && (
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
                e.stopPropagation();
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  sessionRef.current?.sendInput(draft);
                  setDraft('');
                }
              }}
              style={{ width: `${Math.max(12, draft.length + 2)}ch` }}
              className={`max-w-full border-b-2 border-blue-500 bg-transparent outline-none font-semibold ${isDark ? 'text-sky-300' : 'text-blue-700'}`}
            />
          )}
        </div>
        {noJdk && (
          <JavaSetupPanel
            runtime={runtime}
            isDe={isDe}
            isDark={isDark}
            tooOld={noJdk.tooOld}
            onInstalled={() => {
              setNoJdk(null);
              start(true);
            }}
          />
        )}
      </div>
    </div>
  );
});
