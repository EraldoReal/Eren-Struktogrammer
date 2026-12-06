import React, { useEffect, useState } from 'react';
import { CheckCircle2, Globe, Loader2, Send, X } from 'lucide-react';
import { useEditorStore } from '../store/editorStore.ts';
import { LANGUAGE_SUGGESTIONS, canSendLanguageRequest, submitLanguageRequest } from '../utils/languageRequest.ts';

const INPUT =
  'w-full px-3 py-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500';
const LABEL = 'block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1';

/** "Your language is missing?": a short wish that reaches the same server as the bug reports. */
export const LanguageRequestDialog: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const appLanguage = useEditorStore((s) => s.appSettings.language);
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const isDe = appLanguage === 'de';
  const text = (de: string, en: string) => (isDe ? de : en);

  const [language, setLanguage] = useState('');
  const [note, setNote] = useState('');
  const [contact, setContact] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (sent) {
        setLanguage('');
        setNote('');
        setContact('');
        setConsent(false);
        setSent(false);
      }
      setError(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, sent]);

  if (!isOpen) return null;

  const canSend = canSendLanguageRequest(language) && consent && !sending;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    setSending(true);
    setError(null);
    try {
      await submitLanguageRequest({ language, note, contact, honeypot }, appLanguage, examMode);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 no-print" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-request-title"
        data-testid="language-request"
        onClick={(e) => e.stopPropagation()}
        className="anim-pop w-full max-w-md max-h-[90vh] overflow-y-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl select-text"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <h2 id="language-request-title" className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            {text('Sprache anfragen', 'Request a language')}
          </h2>
          <button type="button" onClick={onClose} aria-label={text('Schließen', 'Close')} className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {sent ? (
          <div className="p-6 text-center space-y-3 text-sm text-slate-700 dark:text-slate-200">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
            <p className="font-semibold">{text('Danke für deinen Wunsch!', 'Thank you for your request!')}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {text('Je mehr Leute eine Sprache wünschen, desto eher kommt sie.', 'The more people ask for a language, the sooner it comes.')}
            </p>
            <button type="button" onClick={onClose} className="mt-2 rounded bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer">
              {text('Schließen', 'Close')}
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="p-4 space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {text(
                'Der Struktogrammer gibt es auf Deutsch und Englisch. Welche Sprache fehlt dir?',
                'The Struktogrammer comes in German and English. Which language is missing for you?',
              )}
            </p>
            <div>
              <label htmlFor="language-request-input" className={LABEL}>{text('Sprache', 'Language')}</label>
              <input
                id="language-request-input"
                list="language-request-suggestions"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                maxLength={60}
                required
                autoFocus
                data-field="language"
                placeholder="Español, Français, Nederlands …"
                className={INPUT}
              />
              <datalist id="language-request-suggestions">
                {LANGUAGE_SUGGESTIONS.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="language-request-note" className={LABEL}>{text('Anmerkung (optional)', 'Note (optional)')}</label>
              <textarea
                id="language-request-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                maxLength={600}
                data-field="note"
                placeholder={text('z. B. in welchem Land und Fach du Struktogramme nutzt', 'e.g. in which country and subject you use structograms')}
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor="language-request-contact" className={LABEL}>{text('E-Mail für Rückfragen (optional)', 'Email for questions (optional)')}</label>
              <input id="language-request-contact" type="email" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} className={INPUT} />
            </div>
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="absolute -left-[9999px] w-px h-px opacity-0" />
            <label className="flex items-start gap-2 text-[0.6875rem] leading-snug text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-field="consent" className="mt-0.5 w-3.5 h-3.5 shrink-0 accent-blue-600 cursor-pointer" />
              <span>
                {text(
                  'Ich bin einverstanden, dass meine Angaben (Sprache, Anmerkung und – falls angegeben – E-Mail-Adresse) sowie technische Infos (App-Version, Plattform, Sprache, Fenstergröße, Browser) auf dem Server in Deutschland gespeichert werden. Es werden keine IP-Adresse und keine Struktogramme gespeichert. Die Daten werden spätestens nach 12 Monaten gelöscht; die Einwilligung kann ich jederzeit per E-Mail an info@best-tools.app widerrufen.',
                  'I agree that my input (language, note and, if provided, email address) and technical info (app version, platform, language, window size, browser) are stored on the server in Germany. No IP address and no diagrams are stored. Data is deleted after 12 months at most; I can withdraw my consent at any time by emailing info@best-tools.app.',
                )}
              </span>
            </label>
            {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                {text('Abbrechen', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={!canSend}
                data-field="send"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                {text('Senden', 'Send')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
