/** Python features in the website: visible but greyed out, with a pointer to the desktop app. */
import React, { useEffect } from 'react';
import { Monitor, X } from 'lucide-react';
import { DownloadHint } from './PythonConsole.tsx';

export const desktopOnlyText = (isDe: boolean): string =>
  isDe ? 'Bitte lade dir die Desktop-Version herunter.' : 'Please download the desktop version.';

/** Pop-up shown while the mouse rests on a greyed-out button (the parent needs `group relative`). */
export const DesktopOnlyBubble: React.FC<{ isDe: boolean }> = ({ isDe }) => (
  <span
    role="tooltip"
    className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-[0.6875rem] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-slate-700"
  >
    {desktopOnlyText(isDe)}
  </span>
);

export const DesktopOnlyModal: React.FC<{ isOpen: boolean; onClose(): void; isDe: boolean; isDark: boolean }> = ({
  isOpen,
  onClose,
  isDe,
  isDark,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isDe ? 'Nur in der Desktop-App' : 'Desktop app only'}
        className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Monitor className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            {isDe ? 'Nur in der Desktop-App' : 'Desktop app only'}
          </h2>
          <button type="button" onClick={onClose} aria-label={isDe ? 'Schließen' : 'Close'} className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4">
          <DownloadHint
            isDe={isDe}
            isDark={isDark}
            text={
              isDe
                ? 'Python-Umwandlung und Python-Editor: Bitte lade dir die Desktop-Version herunter.'
                : 'Python conversion and editor: please download the desktop version.'
            }
          />
        </div>
      </div>
    </div>
  );
};
