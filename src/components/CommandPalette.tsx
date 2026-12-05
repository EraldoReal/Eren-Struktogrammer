import React, { useEffect, useRef, useState } from 'react';
import { Search, Star } from 'lucide-react';
import { filterCommands, type Command } from '../utils/commands.ts';
import { MAX_FAVORITES, pinnedFirst } from '../utils/favorites.ts';
import { CommandIcon } from './commandIcons.tsx';
import { formatShortcut } from './MenuBar.tsx';

export const CommandPalette: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  commands: Command[];
  isDe: boolean;
  favorites: readonly string[];
  onToggleFavorite: (id: string) => void;
}> = ({ isOpen, onClose, commands, isDe, favorites, onToggleFavorite }) => {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  // the order is fixed while the search is open: pinning must not make the row jump away
  const [order, setOrder] = useState<readonly string[]>(favorites);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setIndex(0);
    setOrder(favorites);
    const before = document.activeElement as HTMLElement | null;
    return () => before?.focus?.();
  }, [isOpen]);

  // Escape closes the search even if the focus has wandered off
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [index, query]);

  if (!isOpen) return null;
  const matches = filterCommands(pinnedFirst(order, commands), query);
  const full = favorites.length >= MAX_FAVORITES;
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
        // clicks inside must not take the focus off the search field (Escape and arrows live there)
        onMouseDown={(e) => {
          if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
        }}
        className="anim-pop w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl"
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
                // ⌘/Ctrl+Enter pins the marked command instead of running it
                if (e.metaKey || e.ctrlKey) {
                  if (matches[active]) onToggleFavorite(matches[active].id);
                } else run(matches[active]);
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
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex w-5 shrink-0 justify-center text-slate-500 dark:text-slate-400"><CommandIcon id={command.id} /></span>
                <span className="truncate">{command.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {command.shortcut && <span className="text-xs text-slate-400">{formatShortcut(command.shortcut)}</span>}
                <button
                  type="button"
                  tabIndex={-1}
                  data-pin={command.id}
                  aria-pressed={favorites.includes(command.id)}
                  aria-disabled={full && !favorites.includes(command.id)}
                  title={
                    favorites.includes(command.id)
                      ? isDe ? 'Aus Favoriten entfernen' : 'Remove from favourites'
                      : full
                        ? isDe ? `Höchstens ${MAX_FAVORITES} Favoriten` : `At most ${MAX_FAVORITES} favourites`
                        : isDe ? 'Zu den Favoriten' : 'Add to favourites'
                  }
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(command.id);
                  }}
                  className={`rounded p-1 cursor-pointer aria-disabled:cursor-default aria-disabled:opacity-25 ${
                    favorites.includes(command.id) ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600 hover:text-amber-500'
                  }`}
                >
                  <Star className="w-4 h-4" fill={favorites.includes(command.id) ? 'currentColor' : 'none'} />
                </button>
              </span>
            </li>
          ))}
          {matches.length === 0 && (
            <li className="px-3 py-2 text-[0.8125rem] text-slate-500">{isDe ? 'Nichts gefunden' : 'Nothing found'}</li>
          )}
        </ul>
        <p className="border-t border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
          {isDe
            ? `★ legt einen Befehl in die Werkzeugleiste (${favorites.length}/${MAX_FAVORITES}) · auch mit ${formatShortcut('Ctrl+')}↵`
            : `★ pins a command to the toolbar (${favorites.length}/${MAX_FAVORITES}) · also ${formatShortcut('Ctrl+')}↵`}
        </p>
      </div>
    </div>
  );
};
