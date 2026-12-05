import React, { useMemo, useState } from 'react';
import { AppLogo } from './AppLogo';
import {
  AlertTriangle,
  Apple,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bug,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  FileCode2,
  Lock,
  Monitor,
  Printer,
  ShieldCheck,
  Sparkles,
  TabletSmartphone,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { CHANGELOG_RELEASES } from '../data/changelog';
import { renderDiagramToSvgString } from '../engine/svgExport';
import { createDefaultStyle } from '../model/defaults';
import type { StruktogrammDocument } from '../model/types';
import { useEditorStore } from '../store/editorStore';
import { DownloadNoticeModal, type DownloadPlatform } from './DownloadNoticeModal';

const GITHUB_REPO_URL = 'https://github.com/EraldoReal/Eren-Struktogrammer';
// Auto-expiring 2-day notice for the desktop bundle identifier migration (de.hus.* -> app.best-tools.*).
const IDENTIFIER_NOTICE_EXPIRES_AT = Date.parse('2026-12-03T23:59:59+01:00');

export interface LandingPageProps {
  onLaunchEditor: () => void;
  onNavigate?: (path: string) => void;
  onOpenImprint: () => void;
  onOpenStats?: () => void;
  onReportBug?: () => void;
}

const DEMO_DIAGRAM_DE: StruktogrammDocument = {
  id: 'demo-struktogramm-de',
  name: 'notenschnittBerechnen',
  parameterList: 'noten: Array',
  x: 0,
  y: 0,
  width: 560,
  zIndex: 1,
  nodes: [
    {
      id: 'd1',
      type: 'sequence',
      text: 'Deklaration und Initialisierung: summe = 0',
    },
    {
      id: 'd2',
      type: 'sequence',
      text: 'Deklaration und Initialisierung: anzahl = Anzahl der Elemente des Arrays noten',
    },
    {
      id: 'd3',
      type: 'for',
      text: 'Zähle i von 0 bis anzahl - 1, Schrittweite 1',
      body: [
        {
          id: 'd4',
          type: 'sequence',
          text: 'Zuweisung: summe = summe + noten[i]',
        },
      ],
    },
    {
      id: 'd5',
      type: 'if',
      text: 'anzahl > 0',
      trueLabel: 'wahr',
      falseLabel: 'falsch',
      thenBranch: [
        {
          id: 'd6',
          type: 'sequence',
          text: 'Rückgabe: summe / anzahl',
        },
      ],
      elseBranch: [
        {
          id: 'd7',
          type: 'sequence',
          text: 'Rückgabe: 0',
        },
      ],
    },
  ],
};

const DEMO_DIAGRAM_EN: StruktogrammDocument = {
  id: 'demo-struktogramm-en',
  name: 'calculateAverage',
  parameterList: 'grades: Array',
  x: 0,
  y: 0,
  width: 560,
  zIndex: 1,
  nodes: [
    {
      id: 'e1',
      type: 'sequence',
      text: 'sum ← 0',
    },
    {
      id: 'e2',
      type: 'sequence',
      text: 'count ← length(grades)',
    },
    {
      id: 'e3',
      type: 'for',
      text: 'for i ← 0 to count - 1',
      body: [
        {
          id: 'e4',
          type: 'sequence',
          text: 'sum ← sum + grades[i]',
        },
      ],
    },
    {
      id: 'e5',
      type: 'if',
      text: 'count > 0',
      trueLabel: 'true',
      falseLabel: 'false',
      thenBranch: [
        {
          id: 'e6',
          type: 'sequence',
          text: 'return sum / count',
        },
      ],
      elseBranch: [
        {
          id: 'e7',
          type: 'sequence',
          text: 'return 0',
        },
      ],
    },
  ],
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchEditor,
  onNavigate,
  onOpenImprint,
  onOpenStats,
  onReportBug,
}) => {
  const [downloadModal, setDownloadModal] = useState<DownloadPlatform | null>(null);
  const [v2DemoTab, setV2DemoTab] = useState<'intellisense' | 'check' | 'exam'>('intellisense');
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [showAllChangelog, setShowAllChangelog] = useState(false);
  const showIdentifierNotice = !noticeDismissed && Date.now() < IDENTIFIER_NOTICE_EXPIRES_AT;
  const language = useEditorStore((s) => s.appSettings.language);
  const updateAppSettings = useEditorStore((s) => s.updateAppSettings);
  const isDe = language === 'de';

  const demoSvg = useMemo(() => {
    return renderDiagramToSvgString(
      isDe ? DEMO_DIAGRAM_DE : DEMO_DIAGRAM_EN,
      createDefaultStyle(),
      { transparent: false, padding: 12 }
    );
  }, [isDe]);

  const dinElements = isDe
    ? [
        { key: '1', name: 'Sequenz / Anweisung', syntax: 'Deklaration / Zuweisung / Ausgabe' },
        { key: '2', name: 'Unterprogramm', syntax: 'Aufruf: methode(param) · doppelte Seitenlinien' },
        { key: '3', name: 'Zweifachverzweigung', syntax: 'If / Else · schräge Trennlinien (wahr / falsch)' },
        { key: '4', name: 'Fallunterscheidung', syntax: 'Switch / Case · beliebig viele Zweige + Sonst' },
        { key: '5', name: 'Kopfgesteuerte Schleife', syntax: 'While · Prüfung vor jedem Durchlauf' },
        { key: '6', name: 'Fußgesteuerte Schleife', syntax: 'Do-While · mind. 1 Durchlauf' },
        { key: '7', name: 'Zählschleife', syntax: 'For · Zählvariable, Bereich & Schrittweite' },
      ]
    : [
        { key: '1', name: 'Sequence / Statement', syntax: 'Declaration / Assignment / Output' },
        { key: '2', name: 'Subroutine', syntax: 'Call: method(param) · double side lines' },
        { key: '3', name: 'Branch (If-Else)', syntax: 'Diagonal divider lines (true / false)' },
        { key: '4', name: 'Multi-Branch (Switch)', syntax: 'Any number of cases + default branch' },
        { key: '5', name: 'Pre-Test Loop (While)', syntax: 'Condition checked before iteration' },
        { key: '6', name: 'Post-Test Loop (Do-While)', syntax: 'Executed at least once' },
        { key: '7', name: 'Counting Loop (For)', syntax: 'Counter variable, range & step' },
      ];

  const faqs = isDe
    ? [
        {
          q: 'Brauche ich Java für Eren Struktogrammer?',
          a: 'Nein. Im Gegensatz zum klassischen Java-HuS-Struktogrammer läuft Eren Struktogrammer direkt in jedem modernen Browser sowie als eigenständige native App unter Windows und macOS — komplett ohne JRE.',
        },
        {
          q: 'Welche Dateiformate werden unterstützt?',
          a: 'Einzelne Struktogramme werden als .stgr, ganze Projekt-Tabs als .stgp gespeichert. Zusätzlich gibt es Structorizer-.nsd (XML) Im- und Export sowie SVG-, PNG- (1x/2x/3x) und PDF/Druck-Export.',
        },
        {
          q: 'Werden meine Struktogramme auf einen Server hochgeladen?',
          a: 'Nein. Alle Diagramme, Einstellungen und Fonts bleiben zu 100 % lokal im Browser bzw. auf deinem Rechner. Es gibt kein Tracking und keine Cloud-Pflicht.',
        },
        {
          q: 'Kann ich eigene Operatoren ergänzen?',
          a: 'Ja. Neben der integrierten BW-Abitur-Operatorenliste v2.2 kannst du jederzeit eigene Befehle und Formeln in der Seitenleiste anlegen und dauerhaft speichern.',
        },
      ]
    : [
        {
          q: 'Do I need Java to run Eren Struktogrammer?',
          a: 'No. Unlike the legacy Java HuS Struktogrammer, Eren Struktogrammer runs natively in any modern browser and as a standalone desktop app on Windows and macOS — zero JRE required.',
        },
        {
          q: 'Which file formats are supported?',
          a: 'Single diagrams save as .stgr and full project tabs as .stgp. Structorizer .nsd (XML) import/export as well as SVG, PNG (1x/2x/3x), and PDF/Print export are built in.',
        },
        {
          q: 'Are my diagrams uploaded to any server?',
          a: 'No. All diagrams, custom operators, settings, and fonts stay 100% local in your browser or on your device. No tracking, no cloud lock-in.',
        },
        {
          q: 'Can I add my own custom operators?',
          a: 'Yes. Alongside the built-in standard operator list, you can add, search, copy, and 1-click insert your own custom commands directly in the sidebar.',
        },
      ];

  return (
    <div
      className="h-screen w-screen overflow-y-auto bg-slate-50 text-slate-900 select-text"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(148, 163, 184, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.16) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-300 bg-white/95 backdrop-blur-xs">
        <div className="max-w-[1920px] w-full mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AppLogo className="w-6 h-6" />
            <span className="font-semibold text-sm text-slate-900">
              Eren Struktogrammer
            </span>
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[0.6875rem] font-mono bg-slate-100 text-slate-600 border border-slate-300">
              DIN 66261 · v{__APP_VERSION__}
            </span>
          </div>

          <nav aria-label={isDe ? 'Hauptnavigation' : 'Main navigation'} className="flex items-center gap-2 sm:gap-3">
            <a
              href="/din-66261"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/din-66261');
                }
              }}
              className="hidden md:inline-block px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              DIN 66261
            </a>
            <a
              href="/operatorenliste-abitur"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/operatorenliste-abitur');
                }
              }}
              className="hidden lg:inline-block px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              {isDe ? 'Operatorenliste' : 'Operators'}
            </a>
            <a
              href="/hus-struktogrammer-alternative"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/hus-struktogrammer-alternative');
                }
              }}
              className="hidden lg:inline-block px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              HuS Alternative
            </a>
            <a
              href="/faq"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/faq');
                }
              }}
              className="hidden md:inline-block px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              FAQ
            </a>
            <a
              href="#changelog"
              className="hidden xl:inline-block px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Changelog
            </a>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <Code2 className="w-3.5 h-3.5" />
              GitHub
            </a>

            {/* DE | EN Switcher */}
            <div className="inline-flex items-center rounded-md border border-slate-300 bg-slate-100 p-0.5 text-[0.6875rem] font-mono">
              <button
                type="button"
                onClick={() => {
                  updateAppSettings({ language: 'de' });
                  if (typeof window !== 'undefined' && window.location.pathname === '/en') {
                    window.history.pushState({}, '', '/');
                  }
                }}
                className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                  isDe ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                DE
              </button>
              <button
                type="button"
                onClick={() => {
                  updateAppSettings({ language: 'en' });
                  if (typeof window !== 'undefined' && window.location.pathname !== '/en') {
                    window.history.pushState({}, '', '/en');
                  }
                }}
                className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                  !isDe ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onLaunchEditor}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
            >
              {isDe ? 'Editor öffnen' : 'Open Editor'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-[1920px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-10">
        {showIdentifierNotice && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 shadow-2xs"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="font-semibold">
                  {isDe
                    ? 'Hinweis zur Desktop-App (Identifier-Migration): '
                    : 'Desktop App Notice (Identifier Migration): '}
                </strong>
                {isDe
                  ? 'Wir haben den App-Identifier auf app.best-tools.struktogrammer umgestellt. Falls du noch eine Desktop-Version vor v2.2.1 installiert hast, bitte diese einmalig deinstallieren und die aktuelle Version neu installieren.'
                  : 'We migrated the desktop app identifier to app.best-tools.struktogrammer. If you still have a desktop build older than v2.2.1 installed, please uninstall it once and install the current version.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              aria-label={isDe ? 'Hinweis schließen' : 'Dismiss notice'}
              className="p-1 rounded text-amber-700 hover:bg-amber-200/60 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white border border-slate-300 rounded-lg p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] font-mono text-slate-600">
              <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300">
                {isDe ? 'Nassi-Shneiderman-Editor' : 'Nassi-Shneiderman Editor'}
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                {isDe ? 'Ohne Java · 100 % Lokal' : 'Zero Java · 100% Local'}
              </span>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
              >
                PolyForm Noncommercial
              </a>
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
              {isDe
                ? 'Struktogramme nach DIN 66261 erstellen — im Browser, auf Mac & Windows.'
                : 'Create DIN 66261 Structograms — in the browser, on Mac & Windows.'}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {isDe ? (
                <>
                  Die moderne Alternative zum klassischen <strong>HuS Struktogrammer</strong>:
                  identische DIN-66261-Logik, dafür mit gestochen scharfem
                  Vektor-Rendering, integrierter &amp; erweiterbarer{' '}
                  <strong>Operatorenliste</strong>, 1-Klick-Screenshot und nativen Apps.
                </>
              ) : (
                <>
                  A modern replacement for the classic <strong>HuS Struktogrammer</strong>:
                  clean DIN 66261 logic, crisp vector rendering,
                  customizable <strong>operator templates</strong>, 1-click screenshots,
                  and native desktop apps.
                </>
              )}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onLaunchEditor}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
              >
                {isDe ? 'Editor im Browser öffnen' : 'Open Editor in Browser'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setDownloadModal('mac')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors cursor-pointer"
              >
                <Apple className="w-4 h-4" />
                macOS (.dmg)
              </button>

              <button
                type="button"
                onClick={() => setDownloadModal('windows')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors cursor-pointer"
              >
                <Monitor className="w-4 h-4" />
                Windows (.exe)
              </button>
            </div>

            {/* Compact Spec Table */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 text-xs font-mono">
              <div>
                <div className="text-slate-400 text-[0.625rem]">{isDe ? 'FORMATE' : 'FORMATS'}</div>
                <div className="text-slate-800 font-medium">.stgp · .stgr · .nsd</div>
              </div>
              <div>
                <div className="text-slate-400 text-[0.625rem]">EXPORT</div>
                <div className="text-slate-800 font-medium">SVG · PNG · PDF</div>
              </div>
              <div>
                <div className="text-slate-400 text-[0.625rem]">SHORTCUTS</div>
                <div className="text-slate-800 font-medium">{isDe ? 'Tasten 1–7 · ⌘/Ctrl' : 'Keys 1–7 · ⌘/Ctrl'}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[0.625rem]">{isDe ? 'LIZENZ' : 'LICENSE'}</div>
                <div className="text-slate-800 font-medium">{isDe ? 'Kostenlos · Offline' : 'Free · Offline'}</div>
              </div>
            </div>
          </div>

          {/* Right: Live Rendered Struktogramm */}
          <div className="lg:col-span-6 bg-white border border-slate-300 rounded-lg shadow-xs overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-200 bg-slate-100 text-xs font-mono text-slate-600">
              <span>{isDe ? 'beispiel_notenschnitt.stgr' : 'example_average.stgr'}</span>
              <span>DIN 66261 · Live-SVG</span>
            </div>
            <div className="p-4 sm:p-6 bg-white flex items-center justify-center overflow-x-auto">
              <div
                className="w-full flex justify-center [&>svg]:w-full [&>svg]:max-w-[620px] [&>svg]:h-auto"
                dangerouslySetInnerHTML={{ __html: demoSvg }}
              />
            </div>
          </div>
        </section>

        {/* Feature Cards + DIN 66261 Reference */}
        <section id="elemente" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: 7 DIN Elements Table */}
          <article className="lg:col-span-6 bg-white border border-slate-300 rounded-lg p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {isDe
                  ? 'Alle 7 DIN-66261-Strukturelemente (Tasten 1–7)'
                  : 'All 7 DIN 66261 Control Structures (Keys 1–7)'}
              </h2>
              <span className="text-[0.6875rem] font-mono text-slate-500">1:1 HuS-Standard</span>
            </div>
            <div className="border border-slate-200 rounded-md divide-y divide-slate-200 text-xs">
              {dinElements.map((el) => (
                <div
                  key={el.key}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[0.6875rem] font-semibold text-slate-700 shrink-0">
                      {el.key}
                    </kbd>
                    <span className="font-semibold text-slate-800 truncate">{el.name}</span>
                  </div>
                  <span className="font-mono text-[0.6875rem] text-slate-500 truncate">
                    {el.syntax}
                  </span>
                </div>
              ))}
            </div>
          </article>

          {/* Right: Core Capabilities */}
          <article className="lg:col-span-6 bg-white border border-slate-300 rounded-lg p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              {isDe
                ? 'Gebaut für schnelles Arbeiten im Unterricht'
                : 'Built for Fast Classroom & Exam Workflows'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-md border border-slate-200 bg-slate-50/70 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                  {isDe ? 'Standard & Eigene Operatoren' : 'Standard & Custom Operators'}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {isDe
                    ? 'BW-Abitur-Liste v2.2 plus eigene Befehle anlegen, speichern und per 1-Klick einfügen.'
                    : 'Built-in standard operator list plus your own custom commands for 1-click copy & insert.'}
                </p>
              </div>

              <div className="p-3 rounded-md border border-slate-200 bg-slate-50/70 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Camera className="w-3.5 h-3.5 text-blue-600" />
                  {isDe ? '1-Klick-Screenshot' : '1-Click Screenshot'}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {isDe
                    ? 'Alle Struktogramme eines Projekts perfekt skaliert direkt als PNG in die Zwischenablage kopieren.'
                    : 'Copy all diagrams of a project as a cleanly scaled PNG directly to your clipboard.'}
                </p>
              </div>

              <div className="p-3 rounded-md border border-slate-200 bg-slate-50/70 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  {isDe ? 'Tabs + Freies 2D-Board' : 'Tabs + Free 2D Canvas'}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {isDe
                    ? 'Mehrere Struktogramme pro Projekt-Tab verschieben, im Raster anordnen und samt Schriftgröße skalieren.'
                    : 'Arrange multiple diagrams per project tab, snap to grid, and scale diagram + font size.'}
                </p>
              </div>

              <div className="p-3 rounded-md border border-slate-200 bg-slate-50/70 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Printer className="w-3.5 h-3.5 text-blue-600" />
                  {isDe ? 'SVG, PNG & Druck / PDF' : 'SVG, PNG & Print / PDF'}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {isDe
                    ? 'Verlustfreies SVG für Word & LaTeX, PNG bis 3x Auflösung sowie Druckvorschau mit Seitenrändern.'
                    : 'Lossless SVG for Word & LaTeX, up to 3x PNG export, and print preview with margins.'}
                </p>
              </div>
            </div>
          </article>
        </section>

        {/* Downloads */}
        <section
          id="downloads"
          className="bg-white border border-slate-300 rounded-lg p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-blue-700">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isDe
                  ? `v${__APP_VERSION__} · Desktop-Apps mit automatischem In-App-Update`
                  : `v${__APP_VERSION__} · Desktop apps with built-in self-updater`}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {isDe
                ? 'Download für macOS & Windows — oder direkt im Browser starten'
                : 'Download for macOS & Windows — or launch right in your browser'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {isDe
                ? 'Native Datei-Dialoge für .stgp / .stgr, Dark & Light Mode, keine Java-Installation nötig.'
                : 'Native file dialogs for .stgp / .stgr, Dark & Light Mode, zero Java installation required.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDownloadModal('mac')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              macOS (.dmg)
            </button>
            <button
              type="button"
              onClick={() => setDownloadModal('windows')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Windows (.exe)
            </button>
            <button
              type="button"
              onClick={onLaunchEditor}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {isDe ? 'Jetzt im Browser öffnen' : 'Open in Browser Now'}
            </button>
          </div>
        </section>

        {/* Version 2.0 Next-Gen Showcase */}
        <section
          aria-labelledby="v2-heading"
          className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 p-6 sm:p-8 lg:p-10 shadow-2xl space-y-8"
        >
          {/* Ambient radial glow + subtle grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-20 w-[28rem] h-[28rem] rounded-full bg-indigo-500/20 blur-3xl"
          />

          {/* Top Split: Pitch + Interactive Next-Gen Preview */}
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[0.6875rem] font-mono font-semibold tracking-wider uppercase">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <span>
                  {isDe ? 'NEXT-GEN UPDATE · VERSION 2.0 LIVE' : 'NEXT-GEN UPDATE · VERSION 2.0 LIVE'}
                </span>
              </div>

              <h2
                id="v2-heading"
                className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.15] bg-gradient-to-r from-white via-blue-100 to-indigo-300 bg-clip-text text-transparent"
              >
                {isDe
                  ? 'Vom Zeichenbrett zur intelligenten Struktogramm-IDE.'
                  : 'From Drawing Canvas to Smart Structogram IDE.'}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                {isDe
                  ? 'Version 2.0 denkt in Echtzeit mit: phasen- und scope-genaue Autovervollständigung für Operatoren, Parameter & Projektfunktionen, Smart-Lowercase, Live-Variablen-Check, echtes Retina-Vektor-Zooming (50 %–250 %) und der neue Prüfungsmodus für Klassenarbeiten.'
                  : 'Version 2.0 understands your algorithm live: context-aware auto-completion, parameter & scope tracking, Word-style smart lowercase, live undeclared-variable warnings, crisp native vector zoom (50%–250%), and Exam Mode.'}
              </p>

              {/* Key Specs Bar */}
              <div className="grid grid-cols-3 gap-3 pt-1 max-w-md">
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2.5">
                  <div className="text-base sm:text-lg font-extrabold text-white font-mono">6×</div>
                  <div className="text-[0.6875rem] text-slate-400">
                    {isDe ? 'v2 Smart-Engines' : 'v2 Smart Engines'}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2.5">
                  <div className="text-base sm:text-lg font-extrabold text-blue-400 font-mono">250%</div>
                  <div className="text-[0.6875rem] text-slate-400">
                    {isDe ? 'Vektor-Zoom' : 'Vector Zoom'}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2.5">
                  <div className="text-base sm:text-lg font-extrabold text-emerald-400 font-mono">100%</div>
                  <div className="text-[0.6875rem] text-slate-400">
                    {isDe ? 'Lokal & Offline' : 'Local & Offline'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onLaunchEditor}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>{isDe ? 'v2.0 jetzt starten' : 'Launch v2.0 Now'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <a
                  href={isDe ? '/blog/struktogrammer-v2-neuheiten-ueberblick' : '/en/blog/struktogrammer-v2-neuheiten-ueberblick'}
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate(
                        isDe
                          ? '/blog/struktogrammer-v2-neuheiten-ueberblick'
                          : '/en/blog/struktogrammer-v2-neuheiten-ueberblick',
                      );
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-blue-400" />
                  <span>{isDe ? 'Alle v2.0-Guides' : 'Read v2.0 Guides'}</span>
                </a>
              </div>
            </div>

            {/* Right Interactive Preview Stage */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-slate-700/80 bg-slate-900/90 shadow-2xl overflow-hidden">
                {/* Window Chrome + Interactive Mode Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-900 border-b border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 text-[0.6875rem] font-mono text-slate-400">
                      abo_berechnen(p_monate, p_preis)
                    </span>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 text-[0.6875rem]">
                    <button
                      type="button"
                      onClick={() => setV2DemoTab('intellisense')}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                        v2DemoTab === 'intellisense'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      IntelliSense
                    </button>
                    <button
                      type="button"
                      onClick={() => setV2DemoTab('check')}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                        v2DemoTab === 'check'
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {isDe ? 'Live-Check' : 'Live Check'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setV2DemoTab('exam')}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                        v2DemoTab === 'exam'
                          ? 'bg-red-600 text-white font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {isDe ? 'Prüfung' : 'Exam'}
                    </button>
                  </div>
                </div>

                {/* Preview Body */}
                <div className="relative p-4 sm:p-5 min-h-[270px] bg-slate-950/70">
                  {v2DemoTab === 'intellisense' && (
                    <div className="space-y-3">
                      {/* Mock Diagram Box */}
                      <div className="rounded border border-slate-700 bg-white text-slate-900 text-xs font-mono overflow-hidden shadow-md">
                        <div className="px-3 py-1.5 font-bold bg-slate-100 border-b border-slate-300">
                          abo_berechnen(p_monate, p_preis)
                        </div>
                        <div className="px-3 py-2 border-b border-slate-300 flex items-center justify-between gap-2">
                          <span>Deklaration und Initialisierung: kosten als Dezimalzahl = p_monate * p_preis</span>
                        </div>
                        <div className="px-3 py-2 border-2 border-blue-500 bg-blue-50/40 flex items-center justify-between">
                          <span>
                            Rückgabe: <span className="font-semibold text-blue-700">p_</span>
                            <span className="inline-block w-0.5 h-3.5 bg-blue-600 align-middle animate-pulse" />
                          </span>
                          <span className="text-[0.625rem] font-sans text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                            Ctrl+Space
                          </span>
                        </div>
                      </div>

                      {/* VS-Code-style Color-Coded Popup + Smart Lowercase Pill */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="w-full sm:w-auto min-w-[270px] rounded-lg border border-slate-700 bg-slate-900 shadow-2xl py-1 text-xs">
                          <div className="flex items-center justify-between gap-3 px-2.5 py-1.5 bg-blue-500/15 ring-1 ring-inset ring-blue-500 text-white">
                            <span className="flex items-center gap-2 font-mono">
                              <span className="px-1.5 py-0.5 rounded text-[0.625rem] font-semibold bg-orange-500/20 text-orange-300 border border-orange-500/40">
                                Param
                              </span>
                              <span className="font-semibold">p_monate</span>
                            </span>
                            <span className="text-[0.625rem] font-mono text-blue-300 bg-blue-500/20 px-1.5 py-0.5 rounded">
                              Tab ↹
                            </span>
                          </div>
                          <div className="flex items-center gap-2 px-2.5 py-1.5 text-slate-300 font-mono">
                            <span className="px-1.5 py-0.5 rounded text-[0.625rem] font-semibold bg-orange-500/20 text-orange-300 border border-orange-500/40">
                              Param
                            </span>
                            <span>p_preis</span>
                          </div>
                          <div className="flex items-center gap-2 px-2.5 py-1.5 text-slate-300 font-mono">
                            <span className="px-1.5 py-0.5 rounded text-[0.625rem] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              Var
                            </span>
                            <span>kosten</span>
                            <span className="text-[0.625rem] text-slate-500">Dezimalzahl</span>
                          </div>
                          <div className="flex items-center gap-2 px-2.5 py-1.5 text-slate-300 font-mono">
                            <span className="px-1.5 py-0.5 rounded text-[0.625rem] font-semibold bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40">
                              Func
                            </span>
                            <span>abo_berechnen()</span>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-blue-500/40 bg-blue-950/70 text-[0.6875rem] text-slate-200">
                          <span className="font-mono">
                            <span className="underline decoration-blue-400 decoration-dashed font-semibold">
                              kosten
                            </span>{' '}
                            ← <span className="text-slate-400">Kosten</span>
                          </span>
                          <span className="text-blue-400 font-semibold">
                            {isDe ? 'Groß behalten' : 'Keep uppercase'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {v2DemoTab === 'check' && (
                    <div className="space-y-4">
                      <div className="rounded border border-slate-700 bg-white text-slate-900 text-xs font-mono overflow-hidden shadow-md">
                        <div className="px-3 py-1.5 font-bold bg-slate-100 border-b border-slate-300">
                          Hauptprogramm
                        </div>
                        <div className="px-3 py-2 border-b border-slate-300">
                          Deklaration und Initialisierung: monatspreis als Dezimalzahl = 12.50
                        </div>
                        <div className="px-3 py-2 border-b border-slate-300 flex items-center justify-between gap-2 bg-amber-50">
                          <span>
                            Ausgabe: &quot;Preis: &quot; + <span className="underline decoration-amber-500 decoration-wavy font-bold">monatspreiss</span>
                          </span>
                          <span
                            title="Unbekannte Variable: monatspreiss"
                            className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white font-sans font-bold text-[0.6875rem] shrink-0"
                          >
                            !
                          </span>
                        </div>
                        <div className="px-3 py-2 flex items-center justify-between gap-2 border-2 border-blue-500">
                          <span>Rückgabe: koosten</span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 border border-amber-400 text-amber-900 text-[0.625rem] font-semibold">
                            ⚠ koosten
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {isDe
                          ? 'Erkennt Tippfehler und nicht deklarierte Variablen in Echtzeit — ohne falsche Warnungen bei Strings, Platzhaltern oder freiem Text.'
                          : 'Spots typos and undeclared identifiers live in expressions while ignoring quoted strings and plain prose.'}
                      </p>
                    </div>
                  )}

                  {v2DemoTab === 'exam' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5">
                        <div className="text-xs text-slate-300 font-medium">
                          Eren Struktogrammer · {isDe ? 'Klassenarbeit' : 'Exam Workspace'}
                        </div>
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-red-600 text-white border border-red-400/50 shadow-md">
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white text-red-600 font-black text-sm leading-none">
                            !
                          </span>
                          <span className="text-sm font-black tracking-wider uppercase">
                            {isDe ? 'Prüfung' : 'Exam'}
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[0.6875rem]">
                        <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 flex items-center justify-between text-slate-400">
                          <span>Suggestions</span>
                          <Lock className="w-3.5 h-3.5 text-red-400" />
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 flex items-center justify-between text-slate-400">
                          <span>Smart-Lowercase</span>
                          <Lock className="w-3.5 h-3.5 text-red-400" />
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 flex items-center justify-between text-slate-400">
                          <span>{isDe ? 'Live-Check' : 'Live Check'}</span>
                          <Lock className="w-3.5 h-3.5 text-red-400" />
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {isDe
                          ? 'In den Programmeinstellungen per Klick aktivierbar: schaltet alle v2-Hilfen ab und zeigt oben rechts deutlich „PRÜFUNG“ an — sofort erkennbar auch auf kleinen Lehrer-Kacheln.'
                          : 'One click in Settings locks out all v2 helpers and renders a large red EXAM badge top-right for classroom tile monitoring.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 6 Bento Feature Cards */}
          <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {(isDe
              ? [
                  {
                    icon: Sparkles,
                    badge: 'IntelliSense',
                    badgeCls: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
                    title: 'VS-Code-Autovervollständigung (DE)',
                    desc: 'Phasen-genaue Vorschläge für Operatoren, Typen, Parameter, Variablen & Projekt-Funktionen mit Tab oder optional Enter.',
                  },
                  {
                    icon: Code2,
                    badge: 'Variablen-Scope',
                    badgeCls: 'bg-orange-500/15 text-orange-300 border-orange-400/30',
                    title: 'Scope- & Funktions-Erkennung',
                    desc: 'Liest Parameter direkt aus dem Tabellenkopf sowie Variablen aus Zweigen und Schleifen automatisch aus.',
                  },
                  {
                    icon: Wand2,
                    badge: 'Smart-Format',
                    badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
                    title: 'Word-Style Smart-Lowercase',
                    desc: 'Schreibt Variablen automatisch klein, schützt Strings & Konstanten und bietet 1-Klick-„Groß behalten“.',
                  },
                  {
                    icon: AlertTriangle,
                    badge: 'Live-Check',
                    badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
                    title: 'Struktogramm-Check (!)',
                    desc: 'Markiert unbekannte oder falsch getippte Variablen dezent direkt am Element — jederzeit abwählbar.',
                  },
                  {
                    icon: Lock,
                    badge: 'Klausuren',
                    badgeCls: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
                    title: 'Prüfungsmodus („PRÜFUNG“)',
                    desc: 'Deaktiviert alle v2-Hilfen für Klausuren und zeigt oben rechts unübersehbar „PRÜFUNG“ an.',
                  },
                  {
                    icon: TabletSmartphone,
                    badge: 'Retina & iPad',
                    badgeCls: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
                    title: 'Vektor-Zoom, Titel-Edit & Touch',
                    desc: 'Gestochen scharf bis 250 % Zoom, Tabellen-Kopfzeile per Doppelklick änderbar und volle iPad-Touch-Gesten.',
                  },
                ]
              : [
                  {
                    icon: Sparkles,
                    badge: 'IntelliSense',
                    badgeCls: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
                    title: 'VS Code-Style Auto-Completion',
                    desc: 'Context-aware suggestions for operators, data types, parameters, scoped variables, and callable functions.',
                  },
                  {
                    icon: Code2,
                    badge: 'Variable Scope',
                    badgeCls: 'bg-orange-500/15 text-orange-300 border-orange-400/30',
                    title: 'Scope & Parameter Tracking',
                    desc: 'Tracks function parameters from headers alongside variables from declarations, branches, and loops.',
                  },
                  {
                    icon: Wand2,
                    badge: 'Smart Format',
                    badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
                    title: 'Word-Style Smart Lowercase',
                    desc: 'Automatically lowercases variable identifiers while protecting strings and constants, with 1-click override.',
                  },
                  {
                    icon: AlertTriangle,
                    badge: 'Live Check',
                    badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
                    title: 'Structogram Variable Check',
                    desc: 'Flags undeclared variables and typos live directly on nodes without cluttering exports.',
                  },
                  {
                    icon: Lock,
                    badge: 'Exams',
                    badgeCls: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
                    title: 'Exam Mode ("EXAM" Badge)',
                    desc: 'Locks off all v2 helpers for exams and shows a bold red EXAM banner at the top right.',
                  },
                  {
                    icon: TabletSmartphone,
                    badge: 'Retina & iPad',
                    badgeCls: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
                    title: 'Vector Zoom, Title Edit & Touch',
                    desc: 'Razor-sharp native vector zoom up to 250%, inline table header editing, and full iPad touch support.',
                  },
                ]
            ).map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-slate-800 bg-slate-900/75 hover:border-slate-700 hover:bg-slate-900 p-4 space-y-2 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block px-2 py-0.5 rounded border text-[0.625rem] font-mono font-semibold ${feat.badgeCls}`}
                    >
                      {feat.badge}
                    </span>
                    <Icon className="w-4 h-4 text-slate-400" />
                  </div>
                  <h3 className="text-sm font-bold text-white">{feat.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Comparison & DIN 66261 Guide (SEO Content) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <article className="lg:col-span-6 bg-white border border-slate-300 rounded-lg p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              {isDe
                ? 'Vergleich: Klassischer HuS Struktogrammer vs. Strukto Online'
                : 'Comparison: Legacy Java HuS vs. Eren Struktogrammer'}
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">{isDe ? 'Funktion' : 'Feature'}</th>
                    <th className="px-3 py-2">HuS (Java)</th>
                    <th className="px-3 py-2 text-blue-700">Eren Struktogrammer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  <tr>
                    <td className="px-3 py-2 font-medium">{isDe ? 'Direkt im Browser (Strukto Online)' : 'Runs in Browser'}</td>
                    <td className="px-3 py-2 text-slate-400">—</td>
                    <td className="px-3 py-2 font-medium text-emerald-700">✓ {isDe ? 'Sofort ohne Installation' : 'Instant, no install'}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-medium">{isDe ? 'Java-Runtime nötig?' : 'Java required?'}</td>
                    <td className="px-3 py-2 text-slate-500">{isDe ? 'Ja (JRE 8/11+)' : 'Yes (JRE)'}</td>
                    <td className="px-3 py-2 font-medium text-emerald-700">✓ {isDe ? 'Nein (Nativ & Web)' : 'No (Native & Web)'}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-medium">{isDe ? 'BW-Abitur-Operatorenliste + Eigene' : 'Standard & Custom Operators'}</td>
                    <td className="px-3 py-2 text-slate-400">—</td>
                    <td className="px-3 py-2 font-medium text-emerald-700">✓ {isDe ? 'Sticky Seitenleiste' : 'Sticky sidebar'}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-medium">{isDe ? '1-Klick-Screenshot in Zwischenablage' : '1-Click Clipboard Screenshot'}</td>
                    <td className="px-3 py-2 text-slate-400">—</td>
                    <td className="px-3 py-2 font-medium text-emerald-700">✓ {isDe ? 'PNG 2x skaliert' : 'Scaled 2x PNG'}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-medium">{isDe ? 'Dark Mode & UI-Zoom' : 'Dark Mode & UI Zoom'}</td>
                    <td className="px-3 py-2 text-slate-400">—</td>
                    <td className="px-3 py-2 font-medium text-emerald-700">✓ 80 % – 140 %</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>

          <article className="lg:col-span-6 bg-white border border-slate-300 rounded-lg p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              {isDe
                ? 'Was ist ein Struktogramm nach DIN 66261?'
                : 'What is a Nassi-Shneiderman Structogram (DIN 66261)?'}
            </h2>
            <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <p>
                {isDe ? (
                  <>
                    Ein <strong>Struktogramm</strong> (auch <strong>Nassi-Shneiderman-Diagramm</strong>)
                    ist eine genormte grafische Darstellungsform nach <strong>DIN 66261</strong>, um
                    Algorithmen im Informatik-Unterricht, Studium und Abitur sauber und ohne
                    unübersichtliche Sprungbefehle zu entwerfen.
                  </>
                ) : (
                  <>
                    A <strong>Nassi-Shneiderman diagram</strong> (structogram, standardized as{' '}
                    <strong>DIN 66261</strong>) is a structured visual notation used in computer
                    science education to design clean algorithms without unstructured jumps.
                  </>
                )}
              </p>
              <p>
                {isDe ? (
                  <>
                    Mit <strong>Strukto Online / Eren Struktogrammer</strong> fügst du über die
                    Tasten <kbd className="px-1 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[0.6875rem]">1</kbd>–<kbd className="px-1 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[0.6875rem]">7</kbd> Sequenzen,
                    Unterprogramme, Verzweigungen und Schleifen per Einfügebalken ein, kopierst
                    offizielle Abitur-Operatoren aus der Seitenleiste und exportierst dein Ergebnis
                    mit einem Klick als <strong>SVG</strong>, <strong>PNG</strong> oder <strong>PDF</strong>.
                  </>
                ) : (
                  <>
                    With <strong>Eren Struktogrammer</strong>, press keys{' '}
                    <kbd className="px-1 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[0.6875rem]">1</kbd>–<kbd className="px-1 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[0.6875rem]">7</kbd>{' '}
                    to insert sequences, subroutines, branches, and loops via crisp insertion bars,
                    reuse custom operator templates, and export directly to <strong>SVG</strong>,{' '}
                    <strong>PNG</strong>, or <strong>PDF</strong>.
                  </>
                )}
              </p>
            </div>
          </article>
        </section>

        {/* Changelog Section (Bilingual DE/EN) */}
        <section id="changelog" className="bg-white border border-slate-300 rounded-lg p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              {isDe ? 'Changelog & Versionshistorie' : 'Changelog & Release History'}
            </h2>
            <span className="text-[0.6875rem] font-mono text-slate-500">
              {isDe ? `Aktuell: v${__APP_VERSION__}` : `Latest: v${__APP_VERSION__}`}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(showAllChangelog ? CHANGELOG_RELEASES : CHANGELOG_RELEASES.slice(0, 3)).map((rel) => (
              <div
                key={rel.version}
                className="rounded-md border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                    v{rel.version}
                  </span>
                  <span className="text-[0.6875rem] font-mono text-slate-500">{rel.date}</span>
                </div>
                <h3 className="text-xs sm:text-sm font-semibold text-slate-900">
                  {isDe ? rel.titleDe : rel.titleEn}
                </h3>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 leading-relaxed">
                  {(isDe ? rel.changesDe : rel.changesEn).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {CHANGELOG_RELEASES.length > 3 && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllChangelog((prev) => !prev)}
                aria-expanded={showAllChangelog}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors cursor-pointer"
              >
                {showAllChangelog ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    {isDe
                      ? 'Ältere Versionen ausblenden'
                      : 'Hide older releases'}
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    {isDe
                      ? `Ältere Versionen anzeigen (+${CHANGELOG_RELEASES.length - 3})`
                      : `Show older releases (+${CHANGELOG_RELEASES.length - 3})`}
                  </>
                )}
              </button>
            </div>
          )}
        </section>

        {/* FAQ (SEO) */}
        <section id="faq" className="bg-white border border-slate-300 rounded-lg p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            {isDe ? 'Häufige Fragen (FAQ)' : 'Frequently Asked Questions'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
            {faqs.map((item) => (
              <div key={item.q} className="space-y-1">
                <h3 className="font-semibold text-slate-900">{item.q}</h3>
                <p className="text-slate-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Best-Tools Suite */}
        <section id="suite" className="bg-white border border-slate-300 rounded-lg p-5 sm:p-6 shadow-xs space-y-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {isDe
                ? 'Weitere Informatik-Tools aus der Best-Tools Suite'
                : 'More Computer Science Tools from the Best-Tools Suite'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {isDe
                ? 'Kostenlose, datenschutzfreundliche Werkzeuge für Informatik-Unterricht, Abitur und Studium — direkt im Browser oder als Desktop-App.'
                : 'Free, privacy-friendly tools for computer science classes, exams, and university — directly in your browser or as a desktop app.'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <a
              href="https://strukto.best-tools.app"
              className="group flex flex-col justify-between gap-4 p-4 sm:p-5 rounded-lg border border-blue-500 bg-white hover:shadow-sm transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-blue-600">
                    Eren Struktogrammer
                  </h3>
                  <span className="shrink-0 px-2 py-0.5 text-[0.6875rem] font-mono font-medium rounded bg-slate-100 text-slate-600 border border-slate-200">
                    DIN 66261
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isDe
                    ? 'Moderner Struktogramm-Editor nach DIN 66261 (Nassi-Shneiderman) als Alternative zum klassischen HuS Struktogrammer — mit Verzweigungen, Schleifen, SVG/PNG-Export, 1-Klick-Screenshot sowie macOS- und Windows-App.'
                    : 'Modern DIN 66261 (Nassi-Shneiderman) structogram editor as an alternative to classic HuS Struktogrammer — with branches, loops, SVG/PNG export, 1-click screenshot, and macOS/Windows desktop apps.'}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-mono text-blue-600 pt-1">
                <span>strukto.best-tools.app</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </a>

            <a
              href="https://erm.best-tools.app"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between gap-4 p-4 sm:p-5 rounded-lg border border-slate-200 hover:border-blue-400 bg-white hover:shadow-sm transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {isDe ? 'ERM-Editor' : 'ERM Editor'}
                  </h3>
                  <span className="shrink-0 px-2 py-0.5 text-[0.6875rem] font-mono font-medium rounded bg-blue-50 text-blue-700 border border-blue-200">
                    Chen &amp; Min-Max
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isDe
                    ? 'Spezialisierter Editor für Entity-Relationship-Modelle in Chen- und Min-Max-Notation (Alternative zu yEd) — mit schwachen Entitäten, Auto-Layout, Live-Ableitung des Relationenmodells und SQL CREATE TABLE-Vorschau.'
                    : 'Specialized editor for Entity-Relationship models in Chen and Min-Max notation (yEd alternative) — featuring weak entities, auto-layout, live relational schema derivation, and SQL CREATE TABLE preview.'}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-mono text-blue-600 pt-1">
                <span>erm.best-tools.app</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </a>

            <a
              href="https://sql.best-tools.app"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between gap-4 p-4 sm:p-5 rounded-lg border border-slate-200 hover:border-blue-400 bg-white hover:shadow-sm transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    SQL-Trainer
                  </h3>
                  <span className="shrink-0 px-2 py-0.5 text-[0.6875rem] font-mono font-medium rounded bg-slate-100 text-slate-600 border border-slate-200">
                    SQLite Sandbox
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isDe
                    ? 'Interaktiver SQL-Trainer & SQLite-Sandbox direkt im Browser — ideal, um die aus dem ERM-Editor abgeleiteten CREATE TABLE-Statements und Abfragen sofort auszuführen und zu üben.'
                    : 'Interactive SQL trainer & SQLite sandbox right in your browser — ideal for running and practicing CREATE TABLE statements and queries derived from the ERM Editor.'}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-mono text-blue-600 pt-1">
                <span>sql.best-tools.app</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </a>
          </div>
        </section>

        {/* Exam Edition Desktop Downloads */}
        <section
          id="exam-edition"
          className="bg-white border border-amber-300 rounded-lg p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-[0.6875rem] font-mono font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>
                {isDe
                  ? 'Prüfungsversion · Native Desktop-App für Klassenarbeiten'
                  : 'Exam Edition · Native Desktop App for Supervised Exams'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {isDe
                ? 'Eren Struktogrammer Prüfung (macOS & Windows)'
                : 'Eren Struktogrammer Exam Edition (macOS & Windows)'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
              {isDe
                ? 'Speziell für Schulen und Klassenarbeiten: Der Prüfungsmodus („! PRÜFUNG“) ist fest aktiviert und in den Einstellungen gesperrt. Auto-Vervollständigung, Smart-Lowercase, Variablen-Check, Python-Umwandler, 24h-Share-Links und Online-Updates sind vollständig deaktiviert. Dank eigener App-ID parallel zur normalen Version installierbar.'
                : 'Built for schools and supervised exams: Exam Mode ("! EXAM") is permanently locked on in Settings. Auto-completion, smart lowercase, variable checks, Python export, 24h share links, and online updates are completely disabled. Installs side-by-side with the regular app.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDownloadModal('mac-exam')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isDe ? 'macOS Prüfung (.dmg)' : 'macOS Exam (.dmg)'}
            </button>
            <button
              type="button"
              onClick={() => setDownloadModal('windows-exam')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isDe ? 'Windows Prüfung (.exe)' : 'Windows Exam (.exe)'}
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-300 bg-white mt-4">
        <div className="max-w-[1920px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Eren Struktogrammer · DIN 66261 Editor · Eren Kazokoglu
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={isDe ? '/blog' : '/en/blog'}
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.(isDe ? '/blog' : '/en/blog');
              }}
              className="hover:text-slate-900 underline underline-offset-4 font-medium"
            >
              {isDe ? 'Blog & Ratgeber' : 'Blog & Guides'}
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 underline underline-offset-4"
            >
              {isDe ? 'Quellcode (GitHub)' : 'Source Code (GitHub)'}
            </a>
            <button
              type="button"
              onClick={onOpenImprint}
              className="hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              {isDe ? 'Impressum & Datenschutz' : 'Imprint & Privacy'}
            </button>
            {onOpenStats && (
              <button
                type="button"
                onClick={onOpenStats}
                className="inline-flex items-center gap-1 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Stats
              </button>
            )}
            {onReportBug && (
              <button
                type="button"
                onClick={onReportBug}
                className="inline-flex items-center gap-1 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
              >
                <Bug className="w-3.5 h-3.5" />
                {isDe ? 'Fehler melden' : 'Report a Bug'}
              </button>
            )}
            <a
              href="mailto:info@best-tools.app"
              className="hover:text-slate-900 transition-colors"
            >
              info@best-tools.app
            </a>
          </div>
        </div>
      </footer>

      <DownloadNoticeModal
        platform={downloadModal}
        onClose={() => setDownloadModal(null)}
        language={language}
      />
    </div>
  );
};
