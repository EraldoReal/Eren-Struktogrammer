import React from 'react';
import { MAX_CUSTOM_OPERATORS } from '../engine/customOperators';
import { activeListIds, addList, listsFor, operatorsOf, operatorsPatch, removeList } from '../engine/operatorLists';
import { useEditorStore } from '../store/editorStore';

/** The ready-made operator lists of the language that is set: tick to add them, untick to remove them. */
export const OperatorListPicker: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const settings = useEditorStore((s) => s.appSettings);
  const update = useEditorStore((s) => s.updateAppSettings);
  const lists = listsFor(settings.language);
  const current = operatorsOf(settings);
  const active = new Set(activeListIds(current));
  if (lists.length === 0) return null;

  const toggle = (id: string, on: boolean) => {
    const list = lists.find((l) => l.id === id);
    if (!list) return;
    update(operatorsPatch(settings, on ? addList(current, list) : removeList(current, id)));
  };

  return (
    <div data-testid="operator-lists" className="space-y-1.5">
      {lists.map((list) => (
        <label key={list.id} className="flex items-start gap-2 text-[0.8125rem] cursor-pointer select-none">
          <input
            type="checkbox"
            data-list={list.id}
            checked={active.has(list.id)}
            disabled={!active.has(list.id) && current.length >= MAX_CUSTOM_OPERATORS}
            onChange={(e) => toggle(list.id, e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-blue-600"
          />
          <span className="min-w-0">
            <span className="font-medium">{list.name}</span>
            <span className="block font-mono text-[0.6875rem] text-slate-500 dark:text-slate-400 truncate">{list.summary}</span>
            {!compact && <span className="block text-[0.6875rem] text-slate-500 dark:text-slate-400">{list.description}</span>}
          </span>
        </label>
      ))}
    </div>
  );
};
