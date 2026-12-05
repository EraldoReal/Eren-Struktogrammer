import React, { useEffect, useRef, useState } from 'react';
import { Bug, CheckCircle2, Loader2, Send, X } from 'lucide-react';
import { useEditorStore } from '../store/editorStore.ts';
import { collectDiagnostics } from '../utils/bugReport.ts';
import { submitTranslationReport, type TranslationReport } from '../utils/translationReport.ts';

const inputClass =
  'w-full px-3 py-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500';
const labelClass = 'block text-xs font-medium mb-1';

export const TranslationReportDialog: React.FC<{ report: TranslationReport; onClose(): void }> = ({ report, onClose }) => {
  const language = useEditorStore((s) => s.appSettings.language);
  const isDe = language === 'de';
  const [description, setDescription] = useState('');
  const [expected, setExpected] = useState('');
  const [contact, setContact] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = useRef(onClose);
  close.current = onClose;

  // Escape closes only this dialog, not the Python window underneath.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const ready = description.trim().length >= 3 && consent && !sending;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setSending(true);
    setError(null);
    try {
      await submitTranslationReport(
        report,
        { description, expected, contact, honeypot, lang: isDe ? 'de' : 'en' },
        collectDiagnostics({ language, examMode: false }),
      );
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isDe ? 'Falsche Übersetzung melden' : 'Report a wrong translation'}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xl overflow-hidden select-text"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <span className="flex items-center gap-2 font-semibold text-sm">
            <Bug className="w-4 h-4 text-red-600 dark:text-red-400" />
            {isDe ? 'Falsche Übersetzung melden' : 'Report a wrong translation'}
          </span>
          <button type="button" onClick={onClose} aria-label={isDe ? 'Meldung schließen' : 'Close report'} className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {sent ? (
          <div className="p-6 flex flex-col items-center text-center gap-3 text-sm">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
            <p className="font-semibold">{isDe ? 'Danke! Die Meldung wurde gesendet.' : 'Thanks! Your report has been sent.'}</p>
            <button type="button" onClick={onClose} className="px-4 py-1.5 rounded text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer">
              {isDe ? 'Schließen' : 'Close'}
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="flex flex-col min-h-0">
            <div className="relative p-4 space-y-3 overflow-y-auto">
              <div>
                <label className={labelClass} htmlFor="translation-description">
                  {isDe ? 'Was wurde falsch übersetzt? *' : 'What was translated wrongly? *'}
                </label>
                <textarea id="translation-description" autoFocus rows={3} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputClass} resize-y`} />
              </div>
              <div>
                <label className={labelClass} htmlFor="translation-expected">
                  {isDe ? 'Was hättest du erwartet? (optional)' : 'What did you expect? (optional)'}
                </label>
                <textarea id="translation-expected" rows={2} maxLength={3000} value={expected} onChange={(e) => setExpected(e.target.value)} className={`${inputClass} resize-y`} />
              </div>
              <div>
                <label className={labelClass} htmlFor="translation-contact">
                  {isDe ? 'E-Mail für Rückfragen (optional)' : 'Email for follow-up (optional)'}
                </label>
                <input id="translation-contact" type="email" maxLength={200} value={contact} onChange={(e) => setContact(e.target.value)} className={inputClass} />
              </div>
              {/* Honeypot against spam bots: invisible for humans, never filled by them. */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="absolute -left-[9999px] w-px h-px opacity-0" />

              <details className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                <summary className="cursor-pointer select-none">
                  {isDe
                    ? `Wird mitgeschickt: ${report.diagrams.length} Struktogramm(e) und der Python-Code`
                    : `Attached: ${report.diagrams.length} structogram(s) and the Python code`}
                </summary>
                <p className="mt-1.5">{report.diagrams.map((d) => d.name).join(', ')}</p>
                <pre className="mt-1.5 max-h-32 overflow-auto rounded bg-slate-100 dark:bg-slate-800 p-2 font-mono">{report.python}</pre>
              </details>

              <label className="flex items-start gap-2 p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-[0.6875rem] leading-relaxed text-slate-600 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 w-3.5 h-3.5 shrink-0 accent-blue-600 cursor-pointer" />
                <span>
                  {isDe
                    ? 'Ich bin einverstanden, dass meine Angaben, die oben genannten Struktogramme, der Python-Code und technische Infos (App-Version, Plattform, Sprache, Fenstergröße, Browser) zur Fehlerbehebung auf dem Server in Deutschland gespeichert werden. Es wird keine IP-Adresse gespeichert. Löschung spätestens nach 12 Monaten; Widerruf jederzeit an info@best-tools.app. Bitte keine persönlichen Daten in den Struktogrammen mitschicken.'
                    : 'I agree that my input, the structograms named above, the Python code and technical info (app version, platform, language, window size, browser) are stored on the server in Germany to fix bugs. No IP address is stored. Deleted after at most 12 months; withdraw at any time via info@best-tools.app. Please do not include personal data in the structograms.'}
                </span>
              </label>

              {error && (
                <div role="alert" className="p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
                  {error}
                </div>
              )}
            </div>
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700">
              <button type="submit" disabled={!ready} className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {isDe ? 'Meldung senden' : 'Send report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
