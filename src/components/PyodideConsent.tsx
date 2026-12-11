import React, { useEffect, useState } from 'react';
import { Play, ShieldCheck } from 'lucide-react';
import {
  PYODIDE_CDN_URL,
  PYODIDE_CONSENT_EVENT,
  hasPyodideConsent,
  setPyodideConsent,
} from '../engine/pythonRun/pyodideSource.ts';

/** Live consent state; updates when the user agrees or withdraws (settings). */
export function usePyodideConsent(): boolean {
  const [granted, setGranted] = useState(hasPyodideConsent);
  useEffect(() => {
    const onChange = () => setGranted(hasPyodideConsent());
    window.addEventListener(PYODIDE_CONSENT_EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(PYODIDE_CONSENT_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);
  return granted;
}

/** Asked once before Python is loaded from jsDelivr on the website. Nothing is loaded without it. */
export const PyodideConsent: React.FC<{ isDe: boolean; isDark: boolean; onAccept?: () => void }> = ({ isDe, isDark, onAccept }) => (
  <div
    data-testid="pyodide-consent"
    className={`w-full max-w-lg rounded-xl border p-4 text-xs leading-relaxed ${
      isDark ? 'border-slate-700 bg-slate-800/60 text-slate-300' : 'border-slate-200 bg-white text-slate-600'
    }`}
  >
    <div className={`flex items-center gap-2 text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
      <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
      {isDe ? 'Python im Browser laden?' : 'Load Python in the browser?'}
    </div>
    <p className="mt-2">
      {isDe
        ? 'Zum Ausführen lädt dein Browser einmalig Python (Pyodide, ca. 10 MB) vom Dienst jsDelivr. Dabei sieht jsDelivr deine IP-Adresse. Dein Programm und deine Eingaben bleiben auf deinem Gerät, sie werden nirgends hingeschickt.'
        : 'To run code, your browser loads Python (Pyodide, about 10 MB) once from the jsDelivr service. jsDelivr sees your IP address. Your program and input stay on your device and are not sent anywhere.'}
    </p>
    <p className="mt-1.5">
      {isDe ? 'Du kannst die Zustimmung jederzeit in den Einstellungen widerrufen. ' : 'You can withdraw consent at any time in the settings. '}
      <a href={isDe ? '/datenschutz' : '/en/privacy'} target="_blank" rel="noreferrer" className="text-blue-600 underline dark:text-blue-400">
        {isDe ? 'Datenschutzerklärung' : 'Privacy policy'}
      </a>
      <span className="sr-only"> ({PYODIDE_CDN_URL})</span>
    </p>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button
        type="button"
        data-testid="pyodide-consent-accept"
        onClick={() => {
          setPyodideConsent(true);
          onAccept?.();
        }}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700"
      >
        <Play className="h-3.5 w-3.5" />
        {isDe ? 'Zustimmen und Python laden' : 'Agree and load Python'}
      </button>
      <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>
        {isDe ? 'Oder offline in der Desktop-App.' : 'Or offline in the desktop app.'}
      </span>
    </div>
  </div>
);
