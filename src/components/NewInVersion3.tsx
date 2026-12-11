import { Icon3D } from './Icon3D';
import React, { useMemo, useState } from 'react';
import { OPERATOR_LISTS } from '../data/operatorLists';
import { renderDiagramToSvgString } from '../engine/svgExport';
import { createDefaultStyle } from '../model/defaults';
import type { DiagramNode, StruktogrammDocument } from '../model/types';

/** The same little program in every pseudocode dialect: [lines before, loop condition, loop body]. */
const DIALECT_PROGRAMS: Record<string, { before: string[]; condition: string; body: string[] }> = {
  'plain-en': { before: ['Declare total as Integer = 0', 'Read limit as Integer'], condition: 'total < limit', body: ['Set total to total + 1', 'Print line total'] },
  cambridge: { before: ['DECLARE total : INTEGER', 'total ← 0', 'INPUT limit'], condition: 'total < limit', body: ['total ← total + 1', 'OUTPUT total'] },
  aqa: { before: ['total ← 0', 'limit ← USERINPUT'], condition: 'total < limit', body: ['total ← total + 1', 'OUTPUT total'] },
  'python-style': { before: ['total = 0', 'limit = input()'], condition: 'total < limit', body: ['total = total + 1', 'print(total)'] },
  'ap-csp': { before: ['total ← 0', 'limit ← INPUT()'], condition: 'total < limit', body: ['total ← total + 1', 'DISPLAY(total)'] },
  ib: { before: ['total = 0', 'input limit'], condition: 'total < limit', body: ['total = total + 1', 'output total'] },
};

const SHORT_NAMES: Record<string, string> = {
  'plain-en': 'Plain English',
  cambridge: 'Cambridge',
  aqa: 'AQA',
  'python-style': 'OCR / Edexcel',
  'ap-csp': 'AP CSP',
  ib: 'IB',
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

export const NewInVersion3: React.FC<{ isDe: boolean }> = ({ isDe }) => {
  const text = (de: string, en: string) => (isDe ? de : en);
  const [listId, setListId] = useState(OPERATOR_LISTS[1].id);

  const svgs = useMemo(() => {
    const out: Record<string, string> = {};
    for (const list of OPERATOR_LISTS) {
      out[list.id] = renderDiagramToSvgString(dialectDocument(list.id), createDefaultStyle(), { transparent: false, padding: 12 });
    }
    return out;
  }, []);
  const list = OPERATOR_LISTS.find((l) => l.id === listId) ?? OPERATOR_LISTS[0];

  return (
    <div data-testid="v3-lists">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 id="v3-heading" className="text-base font-semibold text-neutral-900">
            {text('Dein Pseudocode', 'Your pseudocode')}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-neutral-500">
            {text('Fertige englische Listen für Prüfungen im Ausland.', 'Ready-made lists for the exam you take.')}
          </p>
        </div>
        <Icon3D name="pseudocode" className="-mt-2 -mr-1 h-16 w-16 sm:h-20 sm:w-20" />
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {OPERATOR_LISTS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setListId(l.id)}
            aria-pressed={listId === l.id}
            title={l.name}
            className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
              listId === l.id ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            {SHORT_NAMES[l.id] ?? l.name}
          </button>
        ))}
      </div>
      <div className="mt-3 [&>svg]:h-auto [&>svg]:w-full" aria-label={list.name} dangerouslySetInnerHTML={{ __html: svgs[list.id] }} />
    </div>
  );
};
