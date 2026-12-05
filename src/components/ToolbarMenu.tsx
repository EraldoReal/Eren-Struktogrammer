import React, { useEffect, useRef, useState } from 'react';

export interface ToolbarMenuEntry {
  id: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  checked?: boolean;
  title?: string;
  run: () => void;
}

/** A toolbar button with a drop-down list; closes on outside click, Escape and after a choice. */
export const ToolbarMenu: React.FC<{
  trigger: (open: boolean, toggle: () => void) => React.ReactNode;
  entries: ToolbarMenuEntry[];
  align?: 'left' | 'right';
}> = ({ trigger, entries, align = 'right' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {trigger(open, () => setOpen((v) => !v))}
      {open && (
        <div
          role="menu"
          className={`absolute ${align === 'left' ? 'left-0' : 'right-0'} top-full z-50 mt-1.5 min-w-[250px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-xl`}
        >
          {entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="menuitem"
              data-menu-entry={entry.id}
              disabled={entry.disabled}
              title={entry.title}
              onClick={() => {
                setOpen(false);
                entry.run();
              }}
              className="flex w-full items-center justify-between gap-6 rounded-lg px-3 py-2 text-left text-[0.8125rem] text-slate-800 dark:text-slate-100 enabled:hover:bg-blue-50 dark:enabled:hover:bg-blue-950/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span className={entry.checked ? 'font-semibold text-blue-700 dark:text-blue-300' : ''}>{entry.label}</span>
              {entry.hint && <span className="text-xs text-slate-400">{entry.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
