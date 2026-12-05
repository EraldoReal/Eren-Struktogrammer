import React, { useEffect, useMemo, useState } from 'react';
import { Bug, Check, CheckCircle2, Copy, Github, Loader2, Mail, Send, X } from 'lucide-react';
import { useEditorStore } from '../store/editorStore.ts';
import {
  buildBugReportBody,
  buildBugReportTitle,
  buildGithubIssueUrl,
  buildMailtoUrl,
  collectDiagnostics,
  openExternalUrl,
  submitBugReport,
  type BugReportInput,
} from '../utils/bugReport.ts';

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Opens the full privacy notice (Impressum & Datenschutz). */
  onOpenPrivacy?: () => void;
}

const inputClass =
  'w-full px-3 py-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500';
const labelClass = 'block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1';

export const BugReportModal: React.FC<BugReportModalProps> = ({ isOpen, onClose, onOpenPrivacy }) => {
  const language = useEditorStore((s) => s.appSettings.language);
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const isDe = language === 'de';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState('');
  const [expected, setExpected] = useState('');
  const [contact, setContact] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // After a successful report, start with an empty form the next time it opens.
  useEffect(() => {
    if (isOpen) return;
    setError(null);
    if (!sent) return;
    setTitle('');
    setDescription('');
    setSteps('');
    setExpected('');
    setContact('');
    setConsent(false);
    setSent(false);
  }, [isOpen, sent]);

  const input: BugReportInput = useMemo(
    () => ({ title, description, steps, expected, lang: isDe ? 'de' : 'en' }),
    [title, description, steps, expected, isDe],
  );
  // Recomputed on every open so window size etc. are current.
  const diagnostics = useMemo(
    () => collectDiagnostics({ language, examMode }),
    [language, examMode, isOpen],
  );

  if (!isOpen) return null;

  const canSubmit = description.trim().length >= 3;

  const handleClose = () => onClose();

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !consent || sending) return;
    setSending(true);
    setError(null);
    try {
      await submitBugReport(input, diagnostics, { contact, honeypot });
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const open = async (url: string) => {
    setError(null);
    try {
      await openExternalUrl(url);
    } catch (err) {
      setError(
        (isDe ? 'Link konnte nicht geöffnet werden: ' : 'Could not open link: ') +
          (err as Error).message,
      );
    }
  };

  const handleCopy = async () => {
    const text = `${buildBugReportTitle(input)}\n\n${buildBugReportBody(input, diagnostics)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(isDe ? 'Kopieren nicht möglich.' : 'Copy failed.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bug-report-title"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden select-text"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <div
            id="bug-report-title"
            className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-slate-100"
          >
            <Bug className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span>{isDe ? 'Fehler melden' : 'Report a Bug'}</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={isDe ? 'Schließen' : 'Close'}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {sent ? (
          <div className="p-6 flex flex-col items-center text-center gap-3 text-sm">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              {isDe ? 'Danke! Dein Bericht wurde gesendet.' : 'Thanks! Your report has been sent.'}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm">
              {isDe
                ? 'Ich schaue mir das so schnell wie möglich an.'
                : "I'll look into it as soon as possible."}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-1 px-4 py-1.5 rounded text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              {isDe ? 'Schließen' : 'Close'}
            </button>
          </div>
        ) : (
        <form onSubmit={handleSend} className="flex flex-col min-h-0">
        <div className="relative p-4 space-y-3 text-sm overflow-y-auto">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isDe
              ? 'Danke, dass du hilfst, den Struktogrammer besser zu machen! Beschreibe kurz, was nicht funktioniert. Version, Plattform und Browser werden automatisch ergänzt – deine Struktogramme werden nicht mitgeschickt.'
              : 'Thanks for helping improve the Struktogrammer! Briefly describe what went wrong. Version, platform and browser are added automatically – your diagrams are not included.'}
          </p>

          <div>
            <label className={labelClass} htmlFor="bug-title">
              {isDe ? 'Kurzer Titel' : 'Short title'}
            </label>
            <input
              id="bug-title"
              type="text"
              autoFocus
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isDe ? 'z. B. PNG-Export schneidet Text ab' : 'e.g. PNG export cuts off text'
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="bug-description">
              {isDe ? 'Was ist passiert? *' : 'What happened? *'}
            </label>
            <textarea
              id="bug-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="bug-steps">
              {isDe ? 'Schritte zum Reproduzieren' : 'Steps to reproduce'}
            </label>
            <textarea
              id="bug-steps"
              rows={3}
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder={
                isDe
                  ? '1. Neues Struktogramm anlegen\n2. Verzweigung einfügen\n3. …'
                  : '1. Create a new diagram\n2. Insert a branch\n3. …'
              }
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="bug-expected">
              {isDe ? 'Was hättest du erwartet?' : 'What did you expect?'}
            </label>
            <textarea
              id="bug-expected"
              rows={2}
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="bug-contact">
              {isDe ? 'E-Mail für Rückfragen (optional)' : 'Email for follow-up (optional)'}
            </label>
            <input
              id="bug-contact"
              type="email"
              value={contact}
              maxLength={200}
              onChange={(e) => setContact(e.target.value)}
              placeholder={isDe ? 'Nur falls ich nachfragen darf' : 'Only if I may ask you questions'}
              className={inputClass}
            />
          </div>

          {/* Honeypot against spam bots: invisible for humans, never filled by them. */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="absolute -left-[9999px] w-px h-px opacity-0"
          />

          <details className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
            <summary className="cursor-pointer select-none">
              {isDe ? 'Automatisch angehängte Infos' : 'Automatically attached info'}
            </summary>
            <ul className="mt-1.5 space-y-0.5 font-mono break-all">
              <li>Version: {diagnostics.version}</li>
              <li>
                {isDe ? 'Plattform' : 'Platform'}: {diagnostics.platform}
              </li>
              <li>
                {isDe ? 'Prüfungsmodus' : 'Exam mode'}: {diagnostics.examMode ? 'on' : 'off'}
              </li>
              <li>
                {isDe ? 'Fenster' : 'Window'}: {diagnostics.screen}
              </li>
              <li>User-Agent: {diagnostics.userAgent}</li>
            </ul>
          </details>

          <label className="flex items-start gap-2 p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-[0.6875rem] leading-relaxed text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 w-3.5 h-3.5 shrink-0 accent-blue-600 cursor-pointer"
            />
            <span>
              {isDe ? (
                <>
                  Ich bin einverstanden, dass meine Angaben (Beschreibung und – falls angegeben – E-Mail-Adresse) sowie
                  technische Infos (App-Version, Plattform, Sprache, Fenstergröße, Browser) zur Fehlerbehebung auf dem
                  Server in Deutschland gespeichert werden. Es werden <strong>keine IP-Adresse</strong> und{' '}
                  <strong>keine Struktogramme</strong> gespeichert. Die Daten werden spätestens nach 12 Monaten gelöscht;
                  die Einwilligung kann ich jederzeit per E-Mail an info@best-tools.app widerrufen.
                </>
              ) : (
                <>
                  I agree that my input (description and – if provided – email address) and technical info (app
                  version, platform, language, window size, browser) are stored on the server in Germany to fix bugs.{' '}
                  <strong>No IP address</strong> and <strong>no diagrams</strong> are stored. Data is deleted after at
                  most 12 months; I can withdraw my consent at any time by emailing info@best-tools.app.
                </>
              )}
              {onOpenPrivacy && (
                <>
                  {' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenPrivacy();
                    }}
                    className="underline underline-offset-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 cursor-pointer"
                  >
                    {isDe ? 'Datenschutzhinweise' : 'Privacy notice'}
                  </button>
                </>
              )}
            </span>
          </label>

          {error && (
            <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
              {error}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
          <button
            type="submit"
            disabled={!canSubmit || !consent || sending}
            title={
              !consent
                ? isDe
                  ? 'Bitte zuerst der Datenschutz-Einwilligung zustimmen'
                  : 'Please accept the privacy consent first'
                : undefined
            }
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{isDe ? 'Bericht senden' : 'Send report'}</span>
          </button>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.6875rem] text-slate-500 dark:text-slate-400">
            <span>{isDe ? 'Alternativ:' : 'Alternatively:'}</span>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => void open(buildMailtoUrl(input, diagnostics))}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-50 cursor-pointer"
            >
              <Mail className="w-3 h-3" />
              <span>{isDe ? 'E-Mail' : 'Email'}</span>
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => void open(buildGithubIssueUrl(input, diagnostics))}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-50 cursor-pointer"
            >
              <Github className="w-3 h-3" />
              <span>GitHub</span>
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-50 cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? (isDe ? 'Kopiert' : 'Copied') : isDe ? 'Text kopieren' : 'Copy text'}</span>
            </button>
          </div>
        </div>
        </form>
        )}
      </div>
    </div>
  );
};
