import React from 'react';
import type { StructogramHint } from '../engine/structogramCheck.ts';
import type { StructogramCheckMode } from '../model/types.ts';

const MODES: StructogramCheckMode[] = ['on', 'check', 'off'];

/** Segmented choice "An · Nur beim Prüfen · Aus", used in the settings and in the check list. */
export const CheckModeControl: React.FC<{
  value: StructogramCheckMode;
  labels: Record<StructogramCheckMode, string>;
  name: string;
  label: string;
  disabled?: boolean;
  onChange: (mode: StructogramCheckMode) => void;
}> = ({ value, labels, name, label, disabled, onChange }) => (
  <div
    role="radiogroup"
    aria-label={label}
    className={`flex w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs ${disabled ? 'opacity-50' : ''}`}
  >
    {MODES.map((mode) => (
      <label
        key={mode}
        className={`flex-auto flex items-center justify-center whitespace-nowrap rounded px-2 py-1 select-none transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        } ${
          value === mode
            ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-semibold shadow-sm'
            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <input
          type="radio"
          className="sr-only"
          name={name}
          value={mode}
          checked={value === mode}
          disabled={disabled}
          onChange={() => onChange(mode)}
        />
        {labels[mode]}
      </label>
    ))}
  </div>
);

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
