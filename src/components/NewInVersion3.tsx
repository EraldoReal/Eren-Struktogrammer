import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { OPERATOR_LISTS } from '../data/operatorLists';
import { renderDiagramToSvgString } from '../engine/svgExport';
import { createDefaultStyle } from '../model/defaults';
import type { DiagramNode, StruktogrammDocument } from '../model/types';
import { CHANGELOG_RELEASES } from '../data/changelog';

type Tab = 'lists' | 'operators' | 'checks';

/** The same little program in every pseudocode dialect: [lines before, loop condition, loop body]. */
const DIALECT_PROGRAMS: Record<string, { before: string[]; condition: string; body: string[] }> = {
  'plain-en': { before: ['Declare total as Integer = 0', 'Read limit as Integer'], condition: 'total < limit', body: ['Set total to total + 1', 'Print line total'] },
  cambridge: { before: ['DECLARE total : INTEGER', 'total ← 0', 'INPUT limit'], condition: 'total < limit', body: ['total ← total + 1', 'OUTPUT total'] },
  aqa: { before: ['total ← 0', 'limit ← USERINPUT'], condition: 'total < limit', body: ['total ← total + 1', 'OUTPUT total'] },
  'python-style': { before: ['total = 0', 'limit = input()'], condition: 'total < limit', body: ['total = total + 1', 'print(total)'] },
  'ap-csp': { before: ['total ← 0', 'limit ← INPUT()'], condition: 'total < limit', body: ['total ← total + 1', 'DISPLAY(total)'] },
  ib: { before: ['total = 0', 'input limit'], condition: 'total < limit', body: ['total = total + 1', 'output total'] },
};

let counter = 0;
const seq = (text: string): DiagramNode => ({ id: `d${(counter += 1)}`, type: 'sequence', text });

function dialectDocument(id: string): StruktogrammDocument {
  const program = DIALECT_PROGRAMS[id];
  return {
    id: `demo-${id}`,
    name: 'countUp',
    x: 0,
    y: 0,
    width: 420,
    zIndex: 1,
    nodes: [...program.before.map(seq), { id: `d${(counter += 1)}`, type: 'while', text: program.condition, body: program.body.map(seq) }],
  };
}

export const NewInVersion3: React.FC<{
  isDe: boolean;
  onLaunchEditor: () => void;
  onNavigate?: (path: string) => void;
}> = ({ isDe, onLaunchEditor, onNavigate }) => {
  const text = (de: string, en: string) => (isDe ? de : en);
  const [tab, setTab] = useState<Tab>('lists');
  const [listId, setListId] = useState(OPERATOR_LISTS[1].id);
  const latest = CHANGELOG_RELEASES[0];

  const svgs = useMemo(() => {
    const out: Record<string, string> = {};
    for (const list of OPERATOR_LISTS) {
      out[list.id] = renderDiagramToSvgString(dialectDocument(list.id), createDefaultStyle(), { transparent: false, padding: 12 });
    }
    return out;
  }, []);
  const list = OPERATOR_LISTS.find((l) => l.id === listId) ?? OPERATOR_LISTS[0];

  const tabs: { id: Tab; label: string }[] = [
    { id: 'lists', label: text('Pseudocode-Listen', 'Pseudocode lists') },
    { id: 'operators', label: text('Eigene Operatoren', 'Own operators') },
    { id: 'checks', label: text('Prüfung', 'Checks') },
  ];

  return (
    <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
      <div className="lg:col-span-6 space-y-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[0.6875rem] font-mono font-semibold tracking-wider uppercase">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>{`VERSION ${latest.version} LIVE`}</span>
        </div>

        <h2
          id="v3-heading"
          className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.15] bg-gradient-to-r from-white via-blue-100 to-indigo-300 bg-clip-text text-transparent"
        >
          {text('Dein Pseudocode, dein Struktogramm.', 'Your pseudocode, your structogram.')}
        </h2>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
          {text(
            'Schreib so, wie dein Unterricht oder deine Prüfung es verlangt: Fertige Listen für Cambridge, AQA, OCR/Edexcel, AP CSP und IB, eigene Befehle mit Platzhaltern und die Struktogramm-Prüfung jetzt auch auf Englisch. Das Programm versteht, was du meinst, und macht daraus Python.',
            'Write the way your class or exam expects it: ready-made lists for Cambridge, AQA, OCR/Edexcel, AP CSP and IB, own commands with placeholders, and the structogram checks now in English, too. The program understands what you mean and turns it into Python.',
          )}
        </p>

        <div className="grid grid-cols-3 gap-3 pt-1 max-w-md">
          {[
            { value: '6', label: text('Pseudocode-Listen', 'pseudocode lists') },
            { value: '2', label: text('Sprachen mit Prüfung', 'languages with checks') },
            { value: '3', label: text('Windows · Mac · Linux', 'Windows · Mac · Linux') },
          ].map((spec) => (
            <div key={spec.label} className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2.5">
              <div className="text-base sm:text-lg font-extrabold text-white font-mono">{spec.value}</div>
              <div className="text-[0.6875rem] text-slate-400">{spec.label}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onLaunchEditor}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
          >
            {text('Jetzt ausprobieren', 'Try it now')}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <a
            href="/download"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate('/download');
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold border border-slate-600 text-slate-100 hover:bg-slate-800 transition-colors"
          >
            {text('Alle Downloads', 'All downloads')}
          </a>
        </div>
      </div>

      <div className="lg:col-span-6">
        <div className="rounded-xl border border-slate-700 bg-slate-900/90 shadow-xl overflow-hidden">
          <div role="tablist" aria-label={text('Neu in Version 3', 'New in version 3')} className="flex border-b border-slate-700 bg-slate-900">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  tab === t.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'lists' && (
            <div className="p-4 space-y-3" data-testid="v3-lists">
              <div className="flex flex-wrap gap-1.5">
                {OPERATOR_LISTS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setListId(l.id)}
                    aria-pressed={listId === l.id}
                    className={`rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium cursor-pointer transition-colors ${
                      listId === l.id ? 'border-blue-400 bg-blue-500/20 text-blue-200' : 'border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
              <div className="rounded-md bg-white p-2 overflow-x-auto" dangerouslySetInnerHTML={{ __html: svgs[list.id] }} />
              <p className="text-[0.6875rem] text-slate-400 leading-relaxed">
                {list.description}{' '}
                {text('Diese Zeilen versteht der Struktogrammer: Umwandlung nach Python, Variablen und Prüfung.', 'The Struktogrammer understands these lines: Python conversion, variables and checks.')}
              </p>
            </div>
          )}

          {tab === 'operators' && (
            <div className="p-4 space-y-3 text-xs" data-testid="v3-operators">
              <p className="text-slate-300">{text('Eigenen Befehl anlegen: Platzhalter sagen dem Programm, was gemeint ist.', 'Create your own command: placeholders tell the program what you mean.')}</p>
              <div className="rounded-md border border-slate-700 bg-slate-950 p-3 space-y-2 font-mono">
                <div className="text-slate-400">{text('Befehl', 'Command')}</div>
                <div className="text-sm text-white">{text('Setze {name} auf {value}', 'Set {name} to {value}')}</div>
                <div className="flex flex-wrap gap-1.5 pt-1 font-sans">
                  {['{name}', '{type}', '{value}', '{function}', '{arguments}'].map((chip) => (
                    <span key={chip} className="rounded border border-blue-400/40 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[0.6875rem] text-blue-200">
                      {chip}
                    </span>
                  ))}
                </div>
                <div className="text-slate-400 pt-1">{text('Bedeutung', 'Meaning')}</div>
                <div className="font-sans text-emerald-300">{text('Wert zuweisen', 'Assign a value')}</div>
              </div>
              <div className="rounded-md border border-emerald-700/60 bg-emerald-950/40 p-3 font-mono space-y-1">
                <div className="text-white">{text('Setze x auf 5', 'Set x to 5')}</div>
                <div className="text-slate-300">Python: <span className="text-emerald-300">x = 5</span></div>
              </div>
              <ul className="space-y-1 text-slate-300">
                {[
                  text('Wird in Python umgewandelt', 'Converted to Python'),
                  text('Variablen werden erkannt und vorgeschlagen', 'Variables are recognised and suggested'),
                  text('Auch auf Deutsch: eigene Schreibweisen für den Unterricht', 'In German, too: your own wording for class'),
                ].map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'checks' && (
            <div className="p-4 space-y-3 text-xs" data-testid="v3-checks">
              <p className="text-slate-300">{text('Tippfehler fallen sofort auf, auf Deutsch und auf Englisch.', 'Typos stand out right away, in German and in English.')}</p>
              <div className="rounded-md bg-white p-3 font-mono text-sm text-slate-900 space-y-1">
                <div className="border border-slate-800 px-2 py-1">{text('Deklaration: summe als Ganzzahl', 'DECLARE total : INTEGER')}</div>
                <div className="border border-slate-800 border-l-4 border-l-amber-400 px-2 py-1">
                  {text('Ausgabe: ', 'OUTPUT ')}
                  <span className="underline decoration-wavy decoration-amber-500">{text('sume', 'totl')}</span>
                </div>
              </div>
              <div role="note" className="rounded-md border border-amber-500/60 bg-amber-950/40 p-2.5 text-amber-100">
                ⚠ {text('„sume“ wurde noch nicht deklariert. Meintest du „summe“?', '“totl” has not been declared yet. Did you mean “total”?')}
              </div>
              <p className="text-slate-400">{text('Gemeldet wird nur, wenn es sicher ist. Ob die Aufgabe richtig gelöst ist, erkennt die Prüfung nicht.', 'It only reports what is certain. The check cannot tell whether the task is solved correctly.')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
