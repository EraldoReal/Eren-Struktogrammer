import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Columns3, Download, Pause, Play, RotateCcw, Square, TriangleAlert } from 'lucide-react';
import { buildDeskCheckProgram, buildDeskCheckTable, deskCheckToCsv, indexNodes, type DeskCheckTable } from '../engine/deskCheck.ts';
import { MANY_COLUMNS, deskHint, loadDeskPrefs, saveDeskPrefs, toggleHidden, visibleColumns } from '../engine/deskView.ts';
import type { TraceStep } from '../engine/pythonRun/protocol.ts';
import { pyodideBaseUrl } from '../engine/pythonRun/pyodideSource.ts';
import { PythonRunSession, type RunOutcome, type RunPhase, type WorkerLike } from '../engine/pythonRun/runSession.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { useEditorStore } from '../store/editorStore.ts';
import type { ProjectDocument } from '../model/types.ts';
import { getDeskResult, setDeskPosition, setDeskResult, type DeskResult } from './deskHandoff.ts';
import { describeOutcome } from './PythonConsole.tsx';
import { PyodideConsent, usePyodideConsent } from './PyodideConsent.tsx';

/** Rows rendered around the current one (a trace can have 10 000 steps). */
const WINDOW = 150;
const SPEEDS = [1200, 600, 250] as const;

const BTN =
  'inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none cursor-pointer';

/**
 * "Schreibtischtest": runs the structogram step by step (Python via Pyodide), highlights the
 * current element and fills a trace table. Lives in the "Prüfen" sidebar.
 */
export const DeskCheckPanel: React.FC<{
  isDe: boolean;
  isDark: boolean;
  active?: boolean;
  /** Separate window: the project comes from the main window and "reveal" goes back to it. */
  project?: ProjectDocument;
  onReveal?: (diagramId: string, nodeId: string) => void;
  /** Result to show right away (after closing and reopening, or when moving to another window). */
  initial?: DeskResult | null;
  onResult?: (result: DeskResult | null) => void;
  onPosition?: (current: number) => void;
}> = ({ isDe, isDark, active = true, project: given, onReveal, initial: initialGiven = getDeskResult(), onResult = setDeskResult, onPosition = setDeskPosition }) => {
  const storeProject = useEditorStore((s) => s.getActiveProject());
  const project = given ?? storeProject;
  const projectRef = useRef(project);
  projectRef.current = project;
  const storeReveal = useEditorStore((s) => s.revealNode);
  const revealNode = onReveal ?? storeReveal;
  const consent = usePyodideConsent();
  const needsConsent = !getPlatformAdapter().isDesktop && !consent;

  const initial = useRef<DeskResult | null>(
    initialGiven && initialGiven.runProject.id === project.id ? initialGiven : null,
  ).current;
  const [phase, setPhase] = useState<RunPhase>('idle');
  const [output, setOutput] = useState(initial?.output ?? '');
  const [steps, setSteps] = useState<TraceStep[] | null>(initial?.steps ?? null);
  const [outcome, setOutcome] = useState<RunOutcome | null>(initial?.outcome ?? null);
  const [warnings, setWarnings] = useState(initial?.warnings ?? 0);
  const [current, setCurrent] = useState(initial?.current ?? 0);
  const [runLabel, setRunLabel] = useState(initial?.runLabel ?? '');
  const [runDiagramId, setRunDiagramId] = useState<string | null>(initial?.runDiagramId ?? null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [draft, setDraft] = useState('');
  const sessionRef = useRef<PythonRunSession | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const runProject = useRef(initial?.runProject ?? project);

  const getSession = useCallback((): PythonRunSession => {
    sessionRef.current ??= new PythonRunSession({
      createWorker: () =>
        new Worker(new URL('../engine/pythonRun/pythonWorker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike,
      baseUrl: pyodideBaseUrl(),
      onPhase: setPhase,
      onChunks: (chunks) =>
        setOutput((text) => text + chunks.filter((c) => c.stream !== 'input').map((c) => c.text).join('')),
      onTrace: setSteps,
      onOutcome: setOutcome,
    });
    return sessionRef.current;
  }, []);

  useEffect(() => () => sessionRef.current?.dispose(), []);

  const table: DeskCheckTable | null = useMemo(
    () => (steps ? buildDeskCheckTable(steps, indexNodes(runProject.current), isDe ? 'de' : 'en') : null),
    [steps, isDe],
  );
  const rows = table?.rows ?? [];
  // the structogram was edited after the run: the table shows the old version
  const contentOf = (p: typeof project) => p.diagrams.map((d) => `${d.id}|${d.name}|${d.parameterList ?? ''}|${JSON.stringify(d.nodes)}`).join('\n');
  const currentContent = useMemo(() => contentOf(project), [project]);
  const [runContent, setRunContent] = useState<string | null>(initial?.runContent ?? null);
  const activeDiagram = project.diagrams.find((d) => d.id === (project.activeDiagramId ?? project.diagrams[0]?.id));
  const labelOf = (d?: { name: string; parameterList?: string }) =>
    d ? (d.parameterList && !d.name.includes('(') ? `${d.name}(${d.parameterList})` : d.name) : '';
  const activeLabel = labelOf(activeDiagram);
  const hint = deskHint({
    hasResult: steps !== null,
    runContent,
    currentContent,
    runDiagramId,
    activeDiagramId: activeDiagram?.id,
  });
  const stale = hint === 'edited';
  const otherSelected = hint === 'other';
  const [hidden, setHidden] = useState<string[]>(() => loadDeskPrefs().hidden);
  const [columnMenu, setColumnMenu] = useState(false);
  const shownColumns = table ? visibleColumns(table.columns, hidden) : [];
  const flipColumn = (c: string) => setHidden((h) => saveDeskPrefs({ hidden: toggleHidden(h, c) }).hidden);
  const row = rows[current];

  const start = () => {
    const activeId = project.activeDiagramId ?? project.diagrams[0]?.id ?? null;
    const program = buildDeskCheckProgram(project, activeId, isDe ? 'de' : 'en');
    runProject.current = project;
    setRunContent(contentOf(project));
    onResult(null);
    setRunLabel(activeLabel);
    setRunDiagramId(activeDiagram?.id ?? null);
    setWarnings(program.warnings.length);
    setOutput('');
    setSteps(null);
    setOutcome(null);
    setCurrent(0);
    setPlaying(false);
    getSession().run(program.code);
  };

  const go = useCallback(
    (index: number) => {
      if (rows.length === 0) return;
      const next = Math.max(0, Math.min(rows.length - 1, index));
      setCurrent(next);
      const target = rows[next];
      if (target && projectRef.current.diagrams.some((d) => d.id === target.diagramId)) {
        revealNode(target.diagramId, target.nodeId);
      }
    },
    [rows, revealNode],
  );

  // show the first step as soon as the trace arrives
  // a restored result keeps its position; only a new trace jumps to step 1
  const restoredTable = useRef(initial ? table : null);
  useEffect(() => {
    if (restoredTable.current && table === restoredTable.current) return;
    if (rows.length > 0) go(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table]);

  // keep the finished result outside the panel (closing the sidebar, moving to another window)
  useEffect(() => {
    if (phase !== 'idle') return;
    if (!steps || runContent === null) return;
    onResult({ steps, output, outcome, warnings, current, runProject: runProject.current, runContent, runLabel, runDiagramId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, steps, output, outcome, warnings, runContent, runLabel, runDiagramId]);

  useEffect(() => {
    onPosition(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);

  useEffect(() => {
    if (!playing) return;
    if (current >= rows.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => go(current + 1), SPEEDS[speed]);
    return () => clearTimeout(timer);
  }, [playing, current, rows.length, speed, go]);

  useEffect(() => {
    // scroll only the table: scrollIntoView would also move the canvas and the page around it
    const box = tableRef.current;
    const tr = box?.querySelector<HTMLElement>('[data-current="true"]');
    if (!box || !tr) return;
    const head = box.querySelector('thead')?.getBoundingClientRect().height ?? 0;
    const top = tr.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    if (top - head < box.scrollTop) box.scrollTop = top - head;
    else if (top + tr.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top + tr.offsetHeight - box.clientHeight;
  }, [current]);

  // Arrow keys step through the trace wherever the focus is, as long as nobody is typing.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (!active || !rows.length || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.closest('[role=dialog]'))) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') go(current + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') go(current - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(rows.length - 1);
    // Space only inside the panel: on the canvas it pans (Space + drag)
    else if (e.key === ' ' && t?.tagName !== 'BUTTON' && t?.closest('[data-testid=desk-check]')) setPlaying((p) => !p);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);

  const exportCsv = async () => {
    if (!table) return;
    await getPlatformAdapter().saveFileDialog(deskCheckToCsv(table, isDe ? 'de' : 'en'), {
      title: isDe ? 'Schreibtischtest speichern' : 'Save desk check',
      defaultName: isDe ? 'schreibtischtest.csv' : 'desk-check.csv',
      filters: [{ name: 'CSV', extensions: ['csv'] }],
      mimeType: 'text/csv;charset=utf-8',
    });
  };

  if (!active) return null;

  if (needsConsent) {
    return (
      <div className="p-2.5">
        <PyodideConsent isDe={isDe} isDark={isDark} />
      </div>
    );
  }

  const busy = phase !== 'idle';
  const first = Math.max(0, current - WINDOW);
  const visible = rows.slice(first, current + WINDOW);
  const shownOutput = row ? output.slice(0, row.out) : output;
  const ending = outcome && outcome.kind !== 'success' ? describeOutcome(outcome, isDe).text : null;

  return (
    <div className="flex flex-1 min-h-0 flex-col text-xs" data-testid="desk-check">
      <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 px-2.5 py-2">
        <p className="leading-snug text-slate-500 dark:text-slate-400">
          {isDe
            ? 'Das Programm läuft einmal komplett durch. Danach gehst du Schritt für Schritt durch und siehst nach jedem Element die Werte aller Variablen.'
            : 'The program runs once. Then step through it and see the value of every variable after each element.'}
        </p>
        {activeLabel && (
          <p className="leading-snug" data-testid="desk-check-target">
            <span className="text-slate-500 dark:text-slate-400">{isDe ? 'Getestet wird: ' : 'Testing: '}</span>
            <span className="font-mono font-medium">{steps && runLabel ? runLabel : activeLabel}</span>
            {project.diagrams.length > 1 && !steps && (
              <span className="block text-slate-500 dark:text-slate-400">
                {isDe ? 'Das Struktogramm, das du im Arbeitsbereich ausgewählt hast. Wähle ein anderes an, um es zu testen.' : 'The structogram selected on the canvas. Select another one to test it.'}
              </span>
            )}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          {busy ? (
            <button type="button" className={`${BTN} px-2.5`} onClick={() => sessionRef.current?.stop()}>
              <Square className="h-3.5 w-3.5" /> {isDe ? 'Stopp' : 'Stop'}
            </button>
          ) : (
            <button
              type="button"
              data-testid="desk-check-start"
              onClick={start}
              disabled={project.diagrams.length === 0}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-blue-600 px-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
            >
              {steps ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {steps ? (isDe ? 'Neu starten' : 'Restart') : isDe ? 'Schreibtischtest starten' : 'Start desk check'}
            </button>
          )}
          {phase === 'loading' && <span className="text-slate-500">{isDe ? 'Python wird geladen …' : 'Loading Python …'}</span>}
          {phase === 'running' && <span className="text-slate-500">{isDe ? 'Läuft …' : 'Running …'}</span>}
        </div>
        {stale && (
          <p className="flex gap-1.5 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-2 py-1.5 leading-snug" data-testid="desk-check-stale">
            <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0 text-amber-600" />
            {isDe
              ? 'Das Struktogramm wurde seitdem geändert. Starte neu, um die aktuelle Fassung zu prüfen.'
              : 'The structogram has changed since. Restart to check the current version.'}
          </p>
        )}
        {otherSelected && (
          <p className="flex gap-1.5 rounded-md border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-2 py-1.5 leading-snug" data-testid="desk-check-other">
            <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0 text-blue-600" />
            {isDe
              ? `Die Tabelle zeigt „${runLabel}“. Du hast jetzt „${activeLabel}“ ausgewählt: Starte neu, um dieses zu testen.`
              : `The table shows "${runLabel}". You have now selected "${activeLabel}": restart to test that one.`}
          </p>
        )}
        {warnings > 0 && (
          <p className="flex gap-1.5 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-2 py-1.5 leading-snug">
            <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0 text-amber-600" />
            {isDe
              ? `${warnings} ${warnings === 1 ? 'Element konnte' : 'Elemente konnten'} nicht übersetzt werden und ${warnings === 1 ? 'wird' : 'werden'} übersprungen. Details unter „Python“.`
              : `${warnings} element${warnings === 1 ? '' : 's'} could not be translated and ${warnings === 1 ? 'is' : 'are'} skipped. See "Python" for details.`}
          </p>
        )}
        {phase === 'input' && (
          <form
            className="space-y-1"
            onSubmit={(e) => {
              e.preventDefault();
              sessionRef.current?.sendInput(draft);
              setDraft('');
            }}
          >
            <label className="block font-medium">{output.split('\n').at(-1) || (isDe ? 'Eingabe:' : 'Input:')}</label>
            <input
              autoFocus
              data-testid="desk-check-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full rounded-md border border-blue-400 bg-white dark:bg-slate-950 px-2 py-1 font-mono outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </form>
        )}
      </div>

      {rows.length > 0 && table && (
        <>
          <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 px-2.5 py-1.5">
            <button type="button" className={BTN} onClick={() => go(0)} disabled={current === 0} aria-label={isDe ? 'Zum Anfang' : 'First step'}>
              <ChevronFirst className="h-3.5 w-3.5" />
            </button>
            <button type="button" className={BTN} onClick={() => go(current - 1)} disabled={current === 0} aria-label={isDe ? 'Schritt zurück' : 'Step back'}>
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={`${BTN} px-2`}
              onClick={() => (current >= rows.length - 1 ? (go(0), setPlaying(true)) : setPlaying((p) => !p))}
              aria-label={playing ? 'Pause' : isDe ? 'Abspielen' : 'Play'}
              data-testid="desk-check-play"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              className={BTN}
              onClick={() => go(current + 1)}
              disabled={current >= rows.length - 1}
              aria-label={isDe ? 'Nächster Schritt' : 'Next step'}
              data-testid="desk-check-next"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button type="button" className={BTN} onClick={() => go(rows.length - 1)} disabled={current >= rows.length - 1} aria-label={isDe ? 'Zum Ende' : 'Last step'}>
              <ChevronLast className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className={`${BTN} ml-0.5 w-9 tabular-nums`}
              onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
              title={isDe ? 'Geschwindigkeit' : 'Speed'}
            >
              {['1×', '2×', '5×'][speed]}
            </button>
            <span className="ml-auto tabular-nums text-slate-500 dark:text-slate-400" data-testid="desk-check-position">
              {current + 1} / {rows.length}
            </span>
            {table.columns.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  className={BTN}
                  onClick={() => setColumnMenu((o) => !o)}
                  title={isDe ? 'Variablenspalten ein- oder ausblenden' : 'Show or hide variable columns'}
                  aria-expanded={columnMenu}
                  data-testid="desk-check-columns"
                >
                  <Columns3 className="h-3.5 w-3.5" />
                  {hidden.some((h) => table.columns.includes(h)) && <span className="tabular-nums">{shownColumns.length}/{table.columns.length}</span>}
                </button>
                {columnMenu && (
                  <div className="absolute right-0 top-8 z-20 max-h-64 w-44 overflow-auto rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-lg" data-testid="desk-check-column-menu">
                    {table.columns.map((c) => (
                      <label key={c} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 font-mono hover:bg-slate-100 dark:hover:bg-slate-800">
                        <input type="checkbox" checked={!hidden.includes(c)} onChange={() => flipColumn(c)} />
                        <span className="truncate">{c}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
            <button type="button" className={BTN} onClick={exportCsv} title={isDe ? 'Als Tabelle (CSV) speichern' : 'Save as table (CSV)'}>
              <Download className="h-3.5 w-3.5" />
            </button>
          </div>

          {row && (
            <div className="border-b border-slate-200 dark:border-slate-800 bg-blue-50/70 dark:bg-blue-950/30 px-2.5 py-1.5 leading-snug" aria-live="polite">
              <span className="font-mono break-words" data-testid="desk-check-current">{row.label}</span>
              {row.scope && <span className="ml-1.5 text-slate-500">· {row.scope}()</span>}
              <div className="mt-0.5 text-[0.625rem] text-slate-500 dark:text-slate-400" data-testid="desk-check-keys">
                {isDe ? '← → Schritt · Pos1/Ende' : '← → step · Home/End'}
              </div>
            </div>
          )}

          {table.columns.length > MANY_COLUMNS && (
            <p className="border-b border-slate-200 dark:border-slate-800 px-2.5 py-1 text-[0.625rem] text-slate-500 dark:text-slate-400" data-testid="desk-check-scroll-note">
              {isDe
                ? `${table.columns.length} Variablen: Die Tabelle scrollt seitlich, „#“ und „Element“ bleiben stehen. Mit dem Spaltensymbol blendest du Variablen aus.`
                : `${table.columns.length} variables: the table scrolls sideways, "#" and "Element" stay in place. Use the columns icon to hide variables.`}
            </p>
          )}
          <div ref={tableRef} className="flex-1 min-h-0 overflow-auto">
            <table className="w-max min-w-full border-collapse font-mono text-[0.6875rem]">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900">
                <tr className="text-left text-slate-500 dark:text-slate-400">
                  <th className="sticky left-0 z-20 w-8 min-w-8 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-2 py-1 font-medium">#</th>
                  <th className="sticky left-8 z-20 w-44 min-w-44 max-w-44 bg-slate-50 dark:bg-slate-900 border-b border-r border-slate-200 dark:border-slate-700 px-2 py-1 font-sans font-medium">{isDe ? 'Element' : 'Element'}</th>
                  {shownColumns.map((c) => (
                    <th key={c} title={c} className="max-w-[9rem] truncate border-b border-l border-slate-200 dark:border-slate-700 px-2 py-1 font-semibold text-slate-700 dark:text-slate-200">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((r, k) => {
                  const index = first + k;
                  const isCurrent = index === current;
                  const future = index > current;
                  return (
                    <tr
                      key={index}
                      data-current={isCurrent}
                      onClick={() => go(index)}
                      className={`cursor-pointer ${isCurrent ? 'bg-blue-100 dark:bg-blue-900/50' : 'hover:bg-slate-100 dark:hover:bg-slate-800'} ${future ? 'opacity-35' : ''}`}
                    >
                      <td className={`sticky left-0 z-10 w-8 min-w-8 border-b border-slate-100 dark:border-slate-800 px-2 py-0.5 text-slate-400 tabular-nums ${isCurrent ? 'bg-blue-100 dark:bg-blue-950' : 'bg-white dark:bg-slate-900'}`}>{index + 1}</td>
                      <td
                        className={`sticky left-8 z-10 w-44 min-w-44 max-w-44 truncate border-b border-r border-slate-100 dark:border-slate-800 px-2 py-0.5 font-sans ${isCurrent ? 'bg-blue-100 dark:bg-blue-950' : 'bg-white dark:bg-slate-900'}`}
                        style={{ paddingLeft: `${0.5 + Math.max(0, r.depth - 1) * 0.6}rem` }}
                        title={r.label}
                      >
                        {r.label}
                      </td>
                      {shownColumns.map((c) => (
                        <td
                          key={c}
                          className={`max-w-[9rem] truncate border-b border-l border-slate-100 dark:border-slate-800 px-2 py-0.5 ${
                            r.changed.includes(c) ? 'font-bold text-blue-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300'
                          }`}
                          title={r.values[c]}
                        >
                          {r.values[c] ?? ''}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {(shownOutput || ending) && (
        <div className="max-h-32 shrink-0 overflow-auto border-t border-slate-200 dark:border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-[0.6875rem] text-slate-100">
          <div className="mb-0.5 font-sans text-[0.625rem] uppercase tracking-wide text-slate-500">{isDe ? 'Ausgabe' : 'Output'}</div>
          <pre className="whitespace-pre-wrap break-words" data-testid="desk-check-output">{shownOutput}</pre>
          {ending && (!row || current === rows.length - 1) && <pre className="whitespace-pre-wrap text-red-400">{ending}</pre>}
        </div>
      )}
    </div>
  );
};
