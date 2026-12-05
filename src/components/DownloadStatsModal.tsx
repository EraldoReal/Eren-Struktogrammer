import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Apple,
  BarChart3,
  Download,
  Loader2,
  Monitor,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore.ts';
import {
  fetchDownloadStats,
  formatDownloadCount,
  getCurrentAppVersion,
  type DownloadStatsResponse,
} from '../utils/downloadStats.ts';

export interface DownloadStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: 'de' | 'en';
}

export const DownloadStatsModal: React.FC<DownloadStatsModalProps> = ({
  isOpen,
  onClose,
  language: languageProp,
}) => {
  const storeLanguage = useEditorStore((s) => s.appSettings.language);
  const lang: 'de' | 'en' = languageProp ?? storeLanguage;
  const isDe = lang === 'de';
  const currentVersion = getCurrentAppVersion();

  const [stats, setStats] = useState<DownloadStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchDownloadStats('strukto', signal);
        if (!signal?.aborted) {
          setStats(data);
        }
      } catch (err) {
        if (signal?.aborted) return;
        const msg = err instanceof Error ? err.message : String(err);
        setError(
          isDe
            ? `Statistiken konnten nicht geladen werden (${msg}).`
            : `Could not load statistics (${msg}).`,
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [isDe],
  );

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    void loadStats(controller.signal);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      controller.abort();
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, loadStats, onClose]);

  if (!isOpen) return null;

  const total = stats?.total ?? 0;
  const macCount = (stats?.byPlatform.mac ?? 0) + (stats?.byPlatform.macExam ?? 0);
  const winCount = (stats?.byPlatform.windows ?? 0) + (stats?.byPlatform.windowsExam ?? 0);
  const examTotal = (stats?.byPlatform.macExam ?? 0) + (stats?.byPlatform.windowsExam ?? 0);
  const maxVersionCount =
    stats && stats.byVersion.length > 0
      ? Math.max(1, ...stats.byVersion.map((v) => v.total))
      : 1;

  const formatShare = (part: number): string => {
    if (total <= 0) return '0 %';
    const pct = Math.round((part / total) * 100);
    return isDe ? `${pct} %` : `${pct}%`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isDe ? 'Download-Statistiken' : 'Download Statistics'}
        className="w-full max-w-lg rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-sm font-semibold leading-tight">
                {isDe ? 'Download-Statistiken' : 'Download Statistics'}
              </h2>
              <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                {isDe
                  ? 'Desktop-Installer über strukto.best-tools.app'
                  : 'Desktop installers via strukto.best-tools.app'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void loadStats()}
              disabled={loading}
              title={isDe ? 'Aktualisieren' : 'Refresh'}
              aria-label={isDe ? 'Aktualisieren' : 'Refresh'}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isDe ? 'Schließen' : 'Close'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {loading && !stats ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
              <span>{isDe ? 'Lade Download-Zahlen…' : 'Loading download stats…'}</span>
            </div>
          ) : error && !stats ? (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 text-xs text-red-700 dark:text-red-300 space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadStats()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium bg-white dark:bg-slate-800 border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {isDe ? 'Erneut versuchen' : 'Retry'}
              </button>
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-3">
                  <div className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-blue-700 dark:text-blue-300">
                    <Download className="w-3.5 h-3.5" />
                    <span>{isDe ? 'Alle Versionen' : 'All Versions'}</span>
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatDownloadCount(total, lang)}
                  </div>
                  <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                    {examTotal > 0
                      ? isDe
                        ? `inkl. ${formatDownloadCount(examTotal, lang)} Prüfungsversion`
                        : `incl. ${formatDownloadCount(examTotal, lang)} Exam Edition`
                      : isDe
                        ? 'Downloads gesamt'
                        : 'Total downloads'}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
                  <div className="flex items-center justify-between text-[0.6875rem] font-medium text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Apple className="w-3.5 h-3.5" />
                      macOS
                    </span>
                    <span className="font-mono text-slate-400 dark:text-slate-500">
                      {formatShare(macCount)}
                    </span>
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatDownloadCount(macCount, lang)}
                  </div>
                  <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">.dmg Universal</div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
                  <div className="flex items-center justify-between text-[0.6875rem] font-medium text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Monitor className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      Windows
                    </span>
                    <span className="font-mono text-slate-400 dark:text-slate-500">
                      {formatShare(winCount)}
                    </span>
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatDownloadCount(winCount, lang)}
                  </div>
                  <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">.exe Setup</div>
                </div>
              </div>

              {/* Per-version breakdown */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span>{isDe ? 'Downloads nach Version' : 'Downloads by Version'}</span>
                  <span className="text-[0.6875rem] font-normal text-slate-500 dark:text-slate-400">
                    {isDe ? `Aktuell: v${currentVersion}` : `Current: v${currentVersion}`}
                  </span>
                </div>

                {!stats || stats.byVersion.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    {isDe
                      ? 'Seit Aktivierung des Zählers wurden noch keine Desktop-Downloads erfasst.'
                      : 'No desktop downloads have been recorded since the counter went live.'}
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                    {stats.byVersion.map((entry) => {
                      const pct = Math.max(4, Math.round((entry.total / maxVersionCount) * 100));
                      const isCurrent = entry.version === currentVersion;
                      return (
                        <div key={entry.version} className="px-3.5 py-2.5 space-y-1.5 bg-white dark:bg-slate-900">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                v{entry.version}
                              </span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 text-[0.625rem] font-semibold">
                                  {isDe ? 'Aktuell' : 'Latest'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 tabular-nums">
                              <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                                Mac {formatDownloadCount(entry.mac + (entry.macExam ?? 0), lang)} · Win{' '}
                                {formatDownloadCount(entry.windows + (entry.windowsExam ?? 0), lang)}
                              </span>
                              <span className="font-semibold text-slate-900 dark:text-slate-100 min-w-[2.5rem] text-right">
                                {formatDownloadCount(entry.total, lang)}
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Privacy note */}
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/20 px-3 py-2 text-[0.6875rem] text-emerald-800 dark:text-emerald-200/90">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  {isDe
                    ? 'Anonymer Zähler auf eigenem Server: Es werden ausschließlich Summen je Version und Betriebssystem gespeichert — keine IP-Adressen, keine Cookies, kein Tracking.'
                    : 'Anonymous self-hosted counter: Only aggregate counts per version and OS are stored — no IP addresses, no cookies, no user tracking.'}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-[0.6875rem] text-slate-500 dark:text-slate-400">
          <span>
            {stats?.updatedAt
              ? isDe
                ? `Letzter Download: ${new Date(stats.updatedAt).toLocaleString('de-DE')}`
                : `Last download: ${new Date(stats.updatedAt).toLocaleString('en-US')}`
              : isDe
                ? 'Live-Daten vom Server'
                : 'Live server stats'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {isDe ? 'Schließen' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
