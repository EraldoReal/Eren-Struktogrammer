/** Choice of the programming language for export, editor and run (onboarding and settings). */
import React, { useState } from 'react';
import { removeDownloadedJava } from '../engine/javaRun/download.ts';
import { IS_EXAM_EDITION } from '../config/edition.ts';
import type { CodeLanguage } from '../model/types.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { effectiveCodeLanguage } from '../engine/javaRun/availability.ts';
import { LanguageLogo } from './LanguageLogo.tsx';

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
  const current: CodeLanguage = effectiveCodeLanguage({ codeLanguage: value }, isDesktop);
  const label = isDe ? 'Programmiersprache' : 'Programming language';
  const options: { value: CodeLanguage; label: string; disabled: boolean }[] = [
    { value: 'python', label: 'Python', disabled: false },
    { value: 'java', label: 'Java', disabled: !isDesktop },
    { value: 'javascript', label: 'JavaScript', disabled: false },
    { value: 'csharp', label: 'C#', disabled: !isDesktop },
  ];
  const explanation: Record<CodeLanguage, string> = isDe
    ? {
        python: 'Umwandeln, Editor und Ausführen laufen mit Python.',
        java: 'Umwandeln, Editor und Ausführen laufen mit Java (Datei Main.java). Dafür wird ein JDK ab Version 11 gebraucht – fehlt es, bietet die App den Download an. Der Schreibtischtest bleibt bei Python.',
        javascript: 'Umwandeln, Editor und Ausführen laufen mit JavaScript – direkt im Programm, ohne Installation, auch auf der Website. Der Schreibtischtest bleibt bei Python.',
        csharp: 'Umwandeln, Editor und Ausführen laufen mit C# (Datei Program.cs). Dafür wird das .NET SDK ab Version 6 gebraucht – fehlt es, bietet die App den Download an. Der Schreibtischtest bleibt bei Python.',
      }
    : {
        python: 'Convert, editor and run use Python.',
        java: 'Convert, editor and run use Java (file Main.java). That needs a JDK, version 11 or newer – if it is missing, the app offers to download it. The desk check stays with Python.',
        javascript: 'Convert, editor and run use JavaScript – right inside the app, nothing to install, also on the website. The desk check stays with Python.',
        csharp: 'Convert, editor and run use C# (file Program.cs). That needs the .NET SDK, version 6 or newer – if it is missing, the app offers to download it. The desk check stays with Python.',
      };
  return (
    <div data-testid={`code-language-${name}`}>
      <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={current === option.value}
            disabled={option.disabled}
            data-code-language={option.value}
            onClick={() => onChange(option.value)}
            className={`flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 ${option.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${
              current === option.value
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 font-semibold ring-1 ring-blue-500'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500'
            }`}
          >
            <LanguageLogo language={option.value} />
            <span className="whitespace-nowrap">{option.label}</span>
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
        {isDesktop || current === 'javascript'
          ? explanation[current]
          : isDe
            ? 'Java und C# gibt es in der Desktop-App. Auf der Website gehen Python und JavaScript.'
            : 'Java and C# are part of the desktop app. On the website Python and JavaScript work.'}
      </p>
      {isDesktop && name === 'settings' && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {(['java', 'csharp'] as const).map((runtime) => (
            <button
              key={runtime}
              type="button"
              data-testid={`${runtime}-remove-download`}
              className="cursor-pointer text-blue-600 hover:underline dark:text-blue-400"
              onClick={() => removeDownloadedJava(runtime).then(() => setRemoved('done'), () => setRemoved('error'))}
            >
              {runtime === 'java'
                ? isDe ? 'Von der App heruntergeladenes Java entfernen' : 'Remove the Java the app downloaded'
                : isDe ? 'Von der App heruntergeladenes .NET entfernen' : 'Remove the .NET the app downloaded'}
            </button>
          ))}
          {removed === 'done' && <span className="text-emerald-600">{isDe ? 'Entfernt.' : 'Removed.'}</span>}
          {removed === 'error' && <span className="text-red-600">{isDe ? 'Das ging nicht.' : 'That failed.'}</span>}
        </div>
      )}
    </div>
  );
};
