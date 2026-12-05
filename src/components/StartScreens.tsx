/** What a new user sees: the choice of light or dark, and a pointer into an empty project. */
import React from 'react';
import { FilePlus2, FolderOpen } from 'lucide-react';
import { useEditorStore } from '../store/editorStore.ts';
import { AppLogo } from './AppLogo.tsx';

const CHOICE =
  'flex w-48 flex-col items-start gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3.5 text-left shadow-sm cursor-pointer transition-colors duration-150 hover:border-blue-500';

/** Lies over the canvas of a project in which nothing has happened yet. */
export const EmptyProject: React.FC<{
  isDe: boolean;
  shortcutOpen: string;
  onStart: () => void;
  onOpen: () => void;
}> = ({ isDe, shortcutOpen, onStart, onOpen }) => (
  <div
    data-testid="empty-project"
    className="no-print absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 overflow-auto bg-slate-100 dark:bg-slate-950 p-6 text-center text-slate-900 dark:text-slate-100"
  >
    <h2 className="text-lg font-semibold">{isDe ? 'Womit fängst du an?' : 'How do you want to start?'}</h2>
    <p className="text-[0.8125rem] text-slate-500 dark:text-slate-400">
      {isDe ? 'Wähle oben einen Baustein oder:' : 'Pick an element above, or:'}
    </p>
    <div className="mt-1 flex flex-wrap justify-center gap-3">
      <button type="button" className={CHOICE} onClick={onStart}>
        <FilePlus2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <span className="text-[0.8125rem] font-semibold">{isDe ? 'Leeres Struktogramm' : 'Empty structogram'}</span>
      </button>
      <button type="button" className={CHOICE} onClick={onOpen}>
        <FolderOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <span className="text-[0.8125rem] font-semibold">{isDe ? 'Datei öffnen' : 'Open a file'}</span>
        <span className="text-xs text-slate-400">{shortcutOpen}</span>
      </button>
    </div>
  </div>
);

/** First start of the desktop app (no saved settings yet): light or dark. */
export const FirstStart: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const theme = useEditorStore((s) => s.appSettings.theme);
  const isDe = useEditorStore((s) => s.appSettings.language) === 'de';
  const updateAppSettings = useEditorStore((s) => s.updateAppSettings);
  const options = [
    { value: 'light' as const, label: isDe ? 'Hell' : 'Light', preview: 'bg-slate-100 border-slate-300' },
    { value: 'dark' as const, label: isDe ? 'Dunkel' : 'Dark', preview: 'bg-slate-900 border-slate-700' },
  ];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isDe ? 'Hell oder dunkel?' : 'Light or dark?'}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-4 bg-white dark:bg-slate-950 p-6 text-center text-slate-900 dark:text-slate-100 no-print"
    >
      <AppLogo className="w-14 h-14" />
      <h2 className="text-xl font-semibold">{isDe ? 'Hell oder dunkel?' : 'Light or dark?'}</h2>
      <p className="text-[0.8125rem] text-slate-500 dark:text-slate-400">
        {isDe ? 'Du kannst das jederzeit in den Einstellungen ändern.' : 'You can change this at any time in the settings.'}
      </p>
      <div role="radiogroup" className="mt-1 flex gap-3">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={theme === option.value}
            data-theme-choice={option.value}
            onClick={() => updateAppSettings({ theme: option.value })}
            className={`w-44 rounded-2xl border-2 p-3 text-[0.8125rem] font-semibold cursor-pointer ${
              theme === option.value ? 'border-blue-600' : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <span className={`mb-2 block h-20 rounded-lg border ${option.preview}`} />
            {option.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        autoFocus
        onClick={() => {
          updateAppSettings({ theme });
          onDone();
        }}
        className="mt-2 rounded-lg bg-blue-600 px-7 py-2 text-[0.8125rem] font-semibold text-white hover:bg-blue-700 cursor-pointer"
      >
        {isDe ? 'Weiter' : 'Continue'}
      </button>
    </div>
  );
};
