import React from 'react';
import type { StructogramHint } from '../engine/structogramCheck.ts';

/** Explanation box for the hints of one element (hover on the badge, or after jumping to it). */
export const HintBubble: React.FC<{
  title?: string;
  hints: readonly Pick<StructogramHint, 'message'>[];
  note?: string;
}> = ({ title, hints, note }) => (
  <div
    role="tooltip"
    className="w-max max-w-[300px] rounded-md border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-slate-900 text-amber-950 dark:text-amber-100 shadow-lg px-2.5 py-2 text-xs leading-snug font-sans font-normal text-left whitespace-normal space-y-1"
  >
    {title && <div className="font-semibold">{title}</div>}
    {note && <div className="break-words">{note}</div>}
    {hints.map((h) => (
      <div key={h.message} className="flex gap-1.5">
        <span aria-hidden="true">⚠</span>
        <span className="break-words">{h.message}</span>
      </div>
    ))}
  </div>
);
