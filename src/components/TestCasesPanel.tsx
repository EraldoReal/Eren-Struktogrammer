/** "Aufgabe & Testfälle": the task text, inputs with expected outputs, and the check of the structogram against them. */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { CheckCircle2, CircleAlert, Play, Plus, Trash2, XCircle } from 'lucide-react';
import { pyodideBaseUrl } from '../engine/pythonRun/pyodideSource.ts';
import { PythonRunSession, type WorkerLike } from '../engine/pythonRun/runSession.ts';
import {
  MAX_TASK_TEXT,
  MAX_TEST_CASES,
  runTestCases,
  runWithSession,
  summarize,
  testProgram,
  type CaseResult,
} from '../engine/testCases.ts';
import type { TestCase } from '../model/types.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { PyodideConsent, usePyodideConsent } from './PyodideConsent.tsx';

const field =
  'w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:border-blue-500 outline-none';

function newId(): string {
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const TestCasesPanel: React.FC<{ isDe: boolean; isDark: boolean }> = ({ isDe, isDark }) => {
  const project = useEditorStore((s) => s.getActiveProject());
  const setTask = useEditorStore((s) => s.setTask);
  const setTestCases = useEditorStore((s) => s.setTestCases);
  const cases = project.testCases ?? [];
  const strict = project.testCasesStrict === true;
  const consent = usePyodideConsent();
  const needsConsent = !getPlatformAdapter().isDesktop && !consent;
  const [results, setResults] = useState<Record<string, CaseResult>>({});
  const [running, setRunning] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const stopRef = useRef(false);

  const runOne = useMemo(
    () =>
      runWithSession(
        (callbacks) =>
          new PythonRunSession({
            createWorker: () =>
              new Worker(new URL('../engine/pythonRun/pythonWorker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike,
            baseUrl: pyodideBaseUrl(),
            ...callbacks,
          }),
      ),
    [],
  );

  const update = (id: string, patch: Partial<TestCase>) =>
    setTestCases(cases.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const addCase = () => {
    if (cases.length >= MAX_TEST_CASES) return;
    setTestCases([...cases, { id: newId(), name: `${isDe ? 'Testfall' : 'Test case'} ${cases.length + 1}`, input: [], expectedOutput: '' }]);
  };

  const program = () => {
    const built = testProgram(useEditorStore.getState().getActiveProject(), isDe ? 'de' : 'en');
    setNote(
      built.warnings > 0
        ? isDe
          ? `${built.warnings} Stelle(n) im Struktogramm konnten nicht übersetzt werden – der Test läuft ohne sie.`
          : `${built.warnings} spot(s) in the structogram could not be translated – the test runs without them.`
        : null,
    );
    return built.code;
  };

  const checkAll = useCallback(async () => {
    if (running || cases.length === 0) return;
    stopRef.current = false;
    setRunning(true);
    setResults({});
    try {
      await runTestCases(
        cases,
        program(),
        runOne,
        { strict },
        (result) => setResults((current) => ({ ...current, [result.id]: result })),
        () => stopRef.current,
      );
    } finally {
      setRunning(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, cases, runOne, strict]);

  /** The teacher's own solution: its output becomes the expected output. */
  const takeOutput = async (testCase: TestCase) => {
    if (running) return;
    setRunning(true);
    try {
      const [result] = await runTestCases([testCase], program(), runOne, { strict }, undefined, () => false);
      const actual = result?.status.kind === 'passed' ? testCase.expectedOutput : result && 'actual' in result.status ? result.status.actual : '';
      if (result && result.status.kind !== 'error') update(testCase.id, { expectedOutput: actual.replace(/\n+$/, '') });
      else if (result && result.status.kind === 'error') setResults((c) => ({ ...c, [testCase.id]: result }));
    } finally {
      setRunning(false);
    }
  };

  const summary = summarize(Object.values(results), cases.length);
  const done = Object.keys(results).length;
  const label = 'text-[0.6875rem] font-semibold text-slate-600 dark:text-slate-300';

  return (
    <div data-testid="test-cases" className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-3 text-xs">
      <section className="space-y-1.5">
        <label className={label} htmlFor="task-text">{isDe ? 'Aufgabentext' : 'Task text'}</label>
        <textarea
          id="task-text"
          rows={4}
          maxLength={MAX_TASK_TEXT}
          value={project.taskText ?? ''}
          onChange={(e) => setTask({ text: e.target.value })}
          placeholder={isDe ? 'Was sollen die Schülerinnen und Schüler lösen?' : 'What should the students solve?'}
          className={field}
        />
        <input
          aria-label={isDe ? 'Aufgabe von' : 'Task from'}
          maxLength={200}
          value={project.taskAuthor ?? ''}
          onChange={(e) => setTask({ author: e.target.value })}
          placeholder={isDe ? 'Aufgabe von … (z. B. Frau Meier, 10b)' : 'Task from … (e.g. Ms Meier, 10b)'}
          className={field}
        />
        <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
          {isDe
            ? 'Der Text und die Testfälle werden mit dem Projekt gespeichert und mit einem Share-Link mitgeschickt. Wer das Projekt öffnet, sieht die Aufgabe.'
            : 'The text and the test cases are saved with the project and sent along with a share link. Whoever opens the project sees the task.'}
        </p>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[0.8125rem] font-semibold">{isDe ? 'Testfälle' : 'Test cases'}</h3>
          <button
            type="button"
            data-testid="test-add"
            onClick={addCase}
            disabled={cases.length >= MAX_TEST_CASES}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            {isDe ? 'Testfall' : 'Test case'}
          </button>
        </div>

        {cases.length === 0 && (
          <p className="text-slate-500 dark:text-slate-400">
            {isDe
              ? 'Ein Testfall gibt Eingaben vor (eine Zeile pro Eingabe) und sagt, was das Programm ausgeben muss. Die Texte vor der Eingabe („n: “) zählen nicht zur Ausgabe.'
              : 'A test case gives inputs (one line per input) and says what the program must print. The prompts in front of an input (“n: ”) are not part of the output.'}
          </p>
        )}

        {cases.map((c, index) => {
          const result = results[c.id];
          const status = result?.status;
          return (
            <div
              key={c.id}
              data-testid="test-case"
              className={`rounded-md border p-2 space-y-1.5 ${
                status?.kind === 'passed'
                  ? 'border-emerald-400 dark:border-emerald-700'
                  : status
                    ? 'border-red-400 dark:border-red-800'
                    : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {status?.kind === 'passed' && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label={isDe ? 'bestanden' : 'passed'} />}
                {status?.kind === 'failed' && <XCircle className="h-4 w-4 shrink-0 text-red-600" aria-label={isDe ? 'nicht bestanden' : 'failed'} />}
                {status?.kind === 'error' && <CircleAlert className="h-4 w-4 shrink-0 text-amber-600" aria-label={isDe ? 'Fehler' : 'error'} />}
                <input
                  aria-label={isDe ? `Name von Testfall ${index + 1}` : `Name of test case ${index + 1}`}
                  value={c.name}
                  maxLength={200}
                  onChange={(e) => update(c.id, { name: e.target.value })}
                  className={`${field} font-semibold`}
                />
                <button
                  type="button"
                  aria-label={isDe ? 'Testfall löschen' : 'Delete test case'}
                  title={isDe ? 'Testfall löschen' : 'Delete test case'}
                  onClick={() => setTestCases(cases.filter((x) => x.id !== c.id))}
                  className="p-1 rounded text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <label className={label}>
                {isDe ? 'Eingaben (eine Zeile je Eingabe)' : 'Inputs (one line per input)'}
                <textarea
                  rows={2}
                  value={c.input.join('\n')}
                  onChange={(e) => update(c.id, { input: e.target.value === '' ? [] : e.target.value.split('\n') })}
                  className={`${field} mt-0.5 font-mono font-normal`}
                />
              </label>
              <label className={label}>
                {isDe ? 'Erwartete Ausgabe' : 'Expected output'}
                <textarea
                  rows={2}
                  value={c.expectedOutput}
                  onChange={(e) => update(c.id, { expectedOutput: e.target.value })}
                  className={`${field} mt-0.5 font-mono font-normal`}
                />
              </label>
              <button
                type="button"
                onClick={() => void takeOutput(c)}
                disabled={running || needsConsent}
                title={isDe ? 'Führt das Struktogramm mit diesen Eingaben aus und übernimmt die Ausgabe als Soll (die eigene Lösung der Lehrkraft)' : 'Runs the structogram with these inputs and takes its output as the expected output (the teacher’s own solution)'}
                className="text-[0.6875rem] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer disabled:opacity-40"
              >
                {isDe ? 'Ausgabe meiner Lösung übernehmen' : 'Take the output of my solution'}
              </button>
              {status?.kind === 'failed' && (
                <div className="rounded bg-red-50 dark:bg-red-950/40 px-2 py-1.5 space-y-0.5" role="status">
                  <div className="font-semibold text-red-700 dark:text-red-300">
                    {isDe ? `Nicht bestanden – Zeile ${status.line}` : `Failed – line ${status.line}`}
                  </div>
                  <div>
                    {isDe ? 'erwartet' : 'expected'}: <code className="font-mono">{status.expectedLine || (isDe ? '(nichts)' : '(nothing)')}</code>
                  </div>
                  <div>
                    {isDe ? 'bekommen' : 'got'}: <code className="font-mono">{status.actualLine || (isDe ? '(nichts)' : '(nothing)')}</code>
                  </div>
                </div>
              )}
              {status?.kind === 'error' && (
                <div className="rounded bg-amber-50 dark:bg-amber-950/40 px-2 py-1.5 space-y-0.5" role="status">
                  <div className="font-semibold text-amber-800 dark:text-amber-300">
                    {status.reason === 'timeout' || status.reason === 'steps' || status.reason === 'output'
                      ? isDe ? 'Abgebrochen – vermutlich eine Endlosschleife' : 'Aborted – probably an endless loop'
                      : status.reason === 'missing-input'
                        ? isDe ? 'Es fehlen Eingaben' : 'Inputs are missing'
                        : isDe ? 'Das Programm hat einen Fehler' : 'The program has an error'}
                  </div>
                  {status.reason === 'missing-input' && (
                    <div>{isDe ? 'Das Programm liest mehr Zeilen, als der Testfall vorgibt.' : 'The program reads more lines than the test case gives.'}</div>
                  )}
                  {(status.reason === 'runtime' || status.reason === 'crash') && <pre className="whitespace-pre-wrap font-mono">{status.message}</pre>}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {cases.length > 0 && (
        <section className="space-y-2">
          <label className="flex items-center gap-2 select-none cursor-pointer">
            <input type="checkbox" checked={strict} onChange={(e) => setTestCases(cases, e.target.checked)} className="h-3.5 w-3.5 accent-blue-600" />
            <span>{isDe ? 'Genau vergleichen (auch Leerzeichen am Zeilenende)' : 'Compare exactly (also spaces at the end of lines)'}</span>
          </label>
          {needsConsent ? (
            <PyodideConsent isDe={isDe} isDark={isDark} />
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="test-run"
                onClick={() => void checkAll()}
                disabled={running}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5" />
                {running ? (isDe ? 'Prüft …' : 'Checking …') : isDe ? 'Alle Testfälle prüfen' : 'Check all test cases'}
              </button>
              {running && (
                <button type="button" onClick={() => (stopRef.current = true)} className="underline cursor-pointer">
                  {isDe ? 'Stopp' : 'Stop'}
                </button>
              )}
            </div>
          )}
          {done > 0 && !running && (
            <p role="status" data-testid="test-summary" className={`font-semibold ${summary.passed === cases.length ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
              {isDe ? `${summary.passed} von ${cases.length} bestanden` : `${summary.passed} of ${cases.length} passed`}
            </p>
          )}
          {note && <p className="text-amber-700 dark:text-amber-400">{note}</p>}
        </section>
      )}
    </div>
  );
};
