import React, { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { filterCommands, type Command } from '../utils/commands.ts';
import { formatShortcut } from './MenuBar.tsx';

export const CommandPalette: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  commands: Command[];
  isDe: boolean;
}> = ({ isOpen, onClose, commands, isDe }) => {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setIndex(0);
    const before = document.activeElement as HTMLElement | null;
    return () => before?.focus?.();
  }, [isOpen]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [index, query]);

  if (!isOpen) return null;
  const matches = filterCommands(commands, query);
  const active = Math.min(index, matches.length - 1);

  const run = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    // after the dialog is gone, so that file dialogs and focus behave normally
    window.setTimeout(command.run, 0);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-slate-950/35 px-4 pt-[14vh] no-print"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isDe ? 'Befehl suchen' : 'Search commands'}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 px-4">
          <Search className="w-4 h-4 shrink-0 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              e.stopPropagation(); // keep the editor shortcuts out of the search field
              if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const step = e.key === 'ArrowDown' ? 1 : -1;
                if (matches.length) setIndex((active + step + matches.length) % matches.length);
              } else if (e.key === 'Enter') {
                e.preventDefault();
                run(matches[active]);
              } else if (e.key === 'Tab') {
                e.preventDefault();
              }
            }}
            placeholder={isDe ? 'Befehl suchen, z. B. „png“' : 'Search commands, e.g. “png”'}
            aria-label={isDe ? 'Befehl suchen' : 'Search commands'}
            className="w-full bg-transparent py-3.5 text-[0.9375rem] outline-none placeholder:text-slate-400"
          />
        </div>
        <ul ref={listRef} role="listbox" className="max-h-[320px] overflow-y-auto p-1.5">
          {matches.map((command, i) => (
            <li
              key={command.id}
              role="option"
              aria-selected={i === active}
              data-command={command.id}
              onPointerMove={() => setIndex(i)}
              onClick={() => run(command)}
              className={`flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2 text-[0.8125rem] ${
                i === active ? 'bg-blue-50 dark:bg-blue-950/60' : ''
              }`}
            >
              <span className="truncate">{command.label}</span>
              {command.shortcut && <span className="shrink-0 text-xs text-slate-400">{formatShortcut(command.shortcut)}</span>}
            </li>
          ))}
          {matches.length === 0 && (
            <li className="px-3 py-2 text-[0.8125rem] text-slate-500">{isDe ? 'Nichts gefunden' : 'Nothing found'}</li>
          )}
        </ul>
      </div>
    </div>
  );
};
