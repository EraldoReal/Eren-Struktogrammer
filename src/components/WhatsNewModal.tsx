import React, { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { ChangelogRelease } from '../data/changelog.ts';

export const WhatsNewModal: React.FC<{
  releases: readonly ChangelogRelease[];
  version: string;
  isDe: boolean;
  onClose(): void;
}> = ({ releases, version, isDe, onClose }) => {
  useEffect(() => {
    if (releases.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [releases.length, onClose]);

  if (releases.length === 0) return null;
  const title = isDe ? `Willkommen in Version ${version}` : `Welcome to version ${version}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900 shadow-2xl select-text dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 shrink-0 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-semibold">{title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{isDe ? 'Das ist neu:' : 'What’s new:'}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={isDe ? 'Schließen' : 'Close'} className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          {releases.map((r) => (
            <section key={r.version} className="space-y-2">
              <h3 className="text-sm font-semibold">
                <span className="mr-2 rounded bg-blue-600 px-1.5 py-0.5 text-[0.6875rem] text-white">v{r.version}</span>
                {isDe ? r.titleDe : r.titleEn}
              </h3>
              <ul className="list-disc space-y-1.5 pl-5 text-[0.8125rem] leading-relaxed text-slate-700 dark:text-slate-300">
                {(isDe ? r.changesDe : r.changesEn).map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="flex justify-end border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          <button type="button" autoFocus onClick={onClose} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer">
            {isDe ? 'Los geht’s' : 'Let’s go'}
          </button>
        </div>
      </div>
    </div>
  );
};
