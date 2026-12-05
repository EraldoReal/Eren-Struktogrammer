/**
 * Pinned commands in the free space of the toolbar. When the space is too small they move into a
 * "★" menu; when there is no room at all, they stay reachable at the top of the command search.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Plus, Star, StarOff } from 'lucide-react';
import type { Command } from '../utils/commands.ts';
import { MAX_FAVORITES } from '../utils/favorites.ts';
import { CommandIcon } from './commandIcons.tsx';
import { ToolbarMenu } from './ToolbarMenu.tsx';

const BUTTON =
  'flex h-8 w-9 shrink-0 items-center justify-center rounded-lg cursor-pointer transition-colors duration-150 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800';

export const FavoritesBar: React.FC<{
  favorites: Command[];
  /** Number of pinned commands, including ones that are locked right now. */
  pinned: number;
  isDe: boolean;
  onAdd: () => void;
  onRemove: (id: string) => void;
}> = ({ favorites, pinned, isDe, onAdd, onRemove }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<'inline' | 'menu' | 'none'>('none');
  const [removing, setRemoving] = useState<string | null>(null);
  const addLabel = isDe ? 'Favorit hinzufügen' : 'Add favourite';
  const full = pinned >= MAX_FAVORITES;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
      const buttons = favorites.length + (full ? 0 : 1);
      const needed = (buttons * 38 + 18) * unit;
      setRoom(el.clientWidth >= needed ? 'inline' : el.clientWidth >= 40 * unit ? 'menu' : 'none');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [favorites.length, full]);

  useEffect(() => {
    if (!removing) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element).closest?.('[data-remove-favorite]')) setRemoving(null);
    };
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('keydown', close);
    };
  }, [removing]);

  return (
    // takes exactly the space that is left over, whatever it contains
    <div ref={ref} data-favorites={room} className="flex h-8 min-w-0 flex-1 basis-0 items-center gap-0.5">
      {room === 'inline' && (
        <>
          {favorites.length > 0 && <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />}
          {favorites.map((command) => (
            <span key={command.id} className="relative">
              <button
                type="button"
                data-favorite={command.id}
                data-tip={command.label}
                aria-label={command.label}
                onClick={command.run}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setRemoving(command.id);
                }}
                className={`${removing === command.id ? '' : 'tip'} ${BUTTON}`}
              >
                <CommandIcon id={command.id} />
              </button>
              {removing === command.id && (
                <button
                  type="button"
                  data-remove-favorite
                  onClick={() => {
                    setRemoving(null);
                    onRemove(command.id);
                  }}
                  className="absolute left-0 top-full z-[70] mt-1.5 flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[0.8125rem] text-slate-800 dark:text-slate-100 shadow-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800"
                >
                  <StarOff className="w-4 h-4" />
                  {isDe ? 'Aus Favoriten entfernen' : 'Remove from favourites'}
                </button>
              )}
            </span>
          ))}
          {!full && (
            <button type="button" data-tool="add-favorite" data-tip={addLabel} aria-label={addLabel} onClick={onAdd} className={`tip ${BUTTON} text-slate-400 dark:text-slate-500`}>
              <Plus className="w-4 h-4" />
            </button>
          )}
        </>
      )}
      {room === 'menu' && (
        <ToolbarMenu
          align="left"
          entries={[
            ...favorites.map((c) => ({ id: `favorite-${c.id}`, label: c.label, run: c.run })),
            { id: 'add-favorite', label: full ? (isDe ? 'Favoriten bearbeiten' : 'Edit favourites') : addLabel, run: onAdd },
          ]}
          trigger={(open, toggle) => (
            <button type="button" data-tool="favorites" aria-haspopup="menu" aria-expanded={open} aria-label={isDe ? 'Favoriten' : 'Favourites'} title={isDe ? 'Favoriten' : 'Favourites'} onClick={toggle} className={BUTTON}>
              <Star className="w-4 h-4" />
            </button>
          )}
        />
      )}
    </div>
  );
};
