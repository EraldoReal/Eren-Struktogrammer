/** Decoration of the start screen: one of many small structograms, which builds itself up. */
import React, { useState } from 'react';
import { Shuffle } from 'lucide-react';
import { START_MOTIFS, type MotifPart } from '../data/startMotifs.ts';
import { pickForThisStart, remember } from '../utils/motifRotation.ts';

const STORAGE_KEY = 'strukto.motif';
const WIDTH = 360;
const BOX = 'fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600';
const LINE = 'stroke-slate-400 dark:stroke-slate-600';
const TEXT = 'fill-slate-700 dark:fill-slate-200';
const SMALL = 'fill-slate-500 dark:fill-slate-400';

/** Draws the parts below each other, starting at (x, top); returns the shapes and the height used. */
function draw(parts: MotifPart[], x: number, top: number, isDe: boolean, counter: { step: number }) {
  const shapes: React.ReactNode[] = [];
  const width = WIDTH - 1 - x;
  let y = top;
  const add = (node: React.ReactNode) => {
    const step = counter.step++;
    shapes.push(<g key={step} className="motif-part" style={{ animationDelay: `${step * 120}ms` }}>{node}</g>);
  };
  for (const part of parts) {
    if (typeof part === 'string') {
      const lines = part.split('\n');
      const height = 18 + lines.length * 18;
      add(<>
        <rect x={x} y={y} width={width} height={height} className={BOX} />
        {lines.map((line, i) => <text key={line} x={x + 15} y={y + 23 + i * 18} className={TEXT}>{line}</text>)}
      </>);
      y += height;
    } else if ('loop' in part) {
      const head = y;
      const slot = counter.step++;
      const body = draw(part.body, x + 32, head + 34, isDe, counter);
      const height = 34 + body.height;
      shapes.push(
        <g key={slot} className="motif-part" style={{ animationDelay: `${slot * 120}ms` }}>
          <rect x={x} y={head} width={width} height={height} className="fill-blue-50 dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-600" />
          <text x={x + 15} y={head + 22} fontWeight="600" className="fill-slate-800 dark:fill-slate-100">{part.loop}</text>
        </g>,
        ...body.shapes,
      );
      y += height;
    } else {
      const mid = x + width / 2;
      add(<>
        <rect x={x} y={y} width={width} height={60} className={BOX} />
        <path d={`M${x} ${y} L${mid} ${y + 40} L${x + width} ${y} M${mid} ${y + 40} V${y + 60}`} fill="none" className={LINE} />
        <text x={mid} y={y + 17} textAnchor="middle" className={TEXT}>{part.check}</text>
        <text x={x + 9} y={y + 54} fontSize="11" className={SMALL}>{isDe ? 'Wahr' : 'True'}</text>
        <text x={x + width - 9} y={y + 54} fontSize="11" textAnchor="end" className={SMALL}>{isDe ? 'Falsch' : 'False'}</text>
      </>);
      add(<>
        <rect x={x} y={y + 60} width={width / 2} height={46} className="fill-emerald-50 dark:fill-emerald-950 stroke-slate-400 dark:stroke-slate-600" />
        <text x={x + width / 4} y={y + 88} textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-200">{part.yes}</text>
        <rect x={mid} y={y + 60} width={width / 2} height={46} className="fill-amber-50 dark:fill-amber-950 stroke-slate-400 dark:stroke-slate-600" />
        <text x={mid + width / 4} y={y + 88} textAnchor="middle" className="fill-amber-800 dark:fill-amber-200">{part.no}</text>
      </>);
      y += 106;
    }
  }
  return { shapes, height: y - top };
}

export const StartMotif: React.FC<{ isDe: boolean; className?: string }> = ({ isDe, className }) => {
  const [index, setIndex] = useState(() => pickForThisStart(STORAGE_KEY, START_MOTIFS.length));
  const motif = START_MOTIFS[index];
  const { title, parts } = isDe ? motif.de : motif.en;
  const body = draw(parts, 1, 41, isDe, { step: 1 });
  const height = 42 + body.height;
  return (
    <figure data-testid="start-motif" className={`flex-col items-center gap-3 ${className ?? ''}`}>
      <svg key={index} viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={title} className="w-full drop-shadow-lg" fontSize="13" strokeWidth="1.5">
        <g className="motif-part">
          <path d="M1 41V9Q1 1 9 1H351Q359 1 359 9V41Z" className="fill-blue-600 stroke-blue-600" />
          <text x="16" y="26" fontWeight="600" className="fill-white">{title}</text>
        </g>
        {body.shapes}
      </svg>
      <figcaption className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        {motif.quote && <span>{isDe ? 'Originalzitat von Eren aus der Entwicklung' : 'Real quote by Eren from the making of this app'}</span>}
        <button
          type="button"
          onClick={() => setIndex(remember(STORAGE_KEY, (index + 1) % START_MOTIFS.length))}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
        >
          <Shuffle className="h-3.5 w-3.5" />
          {isDe ? 'Noch einer' : 'Another one'}
        </button>
      </figcaption>
    </figure>
  );
};
