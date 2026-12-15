/** Choice of the programming language for export, editor and run (onboarding and settings). */
import React, { useState } from 'react';
import { removeDownloadedJava } from '../engine/javaRun/download.ts';
import { IS_EXAM_EDITION } from '../config/edition.ts';
import type { CodeLanguage } from '../model/types.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';

export const CodeLanguageControl: React.FC<{
  value: CodeLanguage | undefined;
  onChange(value: CodeLanguage): void;
  isDe: boolean;
  name: string;
}> = ({ value, onChange, isDe, name }) => {
  const [removed, setRemoved] = useState<'idle' | 'done' | 'error'>('idle');
  // the exam edition has no code export or editor at all
  if (IS_EXAM_EDITION) return null;
  const isDesktop = getPlatformAdapter().isDesktop;
  const current: CodeLanguage = isDesktop && value === 'java' ? 'java' : 'python';
  const label = isDe ? 'Programmiersprache' : 'Programming language';
  const options: { value: CodeLanguage; label: string; disabled: boolean }[] = [
    { value: 'python', label: 'Python', disabled: false },
    { value: 'java', label: 'Java', disabled: !isDesktop },
  ];
  return (
    <div data-testid={`code-language-${name}`}>
      <div role="radiogroup" aria-label={label} className="flex rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={current === option.value}
            disabled={option.disabled}
            data-code-language={option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 whitespace-nowrap rounded px-2 py-1 ${option.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${
              current === option.value
                ? 'bg-white dark:bg-slate-950 font-semibold shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
        {isDesktop
          ? current === 'java'
            ? isDe
              ? 'Umwandeln, Editor und Ausführen laufen mit Java (Datei Main.java). Dafür wird ein JDK ab Version 11 gebraucht – fehlt es, bietet die App den Download an. Der Schreibtischtest bleibt bei Python.'
              : 'Convert, editor and run use Java (file Main.java). That needs a JDK, version 11 or newer – if it is missing, the app offers to download it. The desk check stays with Python.'
            : isDe
              ? 'Umwandeln, Editor und Ausführen laufen mit Python.'
              : 'Convert, editor and run use Python.'
          : isDe
            ? 'Java gibt es in der Desktop-App. Auf der Website bleibt alles bei Python.'
            : 'Java is part of the desktop app. On the website everything stays with Python.'}
      </p>
      {isDesktop && name === 'settings' && (
        <div className="mt-1.5 text-xs">
          <button
            type="button"
            data-testid="java-remove-download"
            className="cursor-pointer text-blue-600 hover:underline dark:text-blue-400"
            onClick={() => removeDownloadedJava().then(() => setRemoved('done'), () => setRemoved('error'))}
          >
            {isDe ? 'Von der App heruntergeladenes Java entfernen' : 'Remove the Java the app downloaded'}
          </button>
          {removed === 'done' && <span className="ml-2 text-emerald-600">{isDe ? 'Entfernt.' : 'Removed.'}</span>}
          {removed === 'error' && <span className="ml-2 text-red-600">{isDe ? 'Das ging nicht.' : 'That failed.'}</span>}
        </div>
      )}
    </div>
  );
};
