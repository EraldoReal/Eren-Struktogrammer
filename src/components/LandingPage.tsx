import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronDown, X } from 'lucide-react';
import { CHANGELOG_RELEASES } from '../data/changelog';
import { SiteHeader } from './SiteHeader';
import { AboutDeveloperSection } from './AboutDeveloperSection';
import { NewInVersion3 } from './NewInVersion3';
import { renderDiagramToSvgString } from '../engine/svgExport';
import { createDefaultStyle } from '../model/defaults';
import { convertDiagramToPython } from '../engine/pythonExport';
import { DEMO_DIAGRAM_DE, DEMO_DIAGRAM_EN } from '../data/examples';
import { useEditorStore } from '../store/editorStore';
import { DownloadNoticeModal, type DownloadPlatform } from './DownloadNoticeModal';
import { Icon3D } from './Icon3D';
import { AllFeaturesSection, CompareSection, DeskCheckSection, ExamSection, HeroShot, LanguagesSection, ShareCloudSection, StepsSection, SwitchSection } from './LandingSections';
import { WIKI_ARTICLES, categoryLabel, getArticle } from '../data/wiki';

const GITHUB_REPO_URL = 'https://github.com/EraldoReal/Eren-Struktogrammer';
const VERSION_BAND_KEY = 'strukto.versionBand.dismissed';
// Auto-expiring 2-day notice for the desktop bundle identifier migration (de.hus.* -> app.best-tools.*).
const IDENTIFIER_NOTICE_EXPIRES_AT = Date.parse('2026-12-03T23:59:59+01:00');

export interface LandingPageProps {
  onLaunchEditor: () => void;
  onNavigate?: (path: string) => void;
  onOpenImprint: () => void;
  onOpenStats?: () => void;
  onReportBug?: () => void;
}

const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 cursor-pointer';
const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 rounded-full border border-neutral-200 bg-neutral-100 px-5 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200 cursor-pointer';
const CARD = 'min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-xs';
const WRAP = 'mx-auto w-full max-w-[88rem] px-4 sm:px-6 lg:px-8';
const SECTION_TITLE = 'text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl';
const CHIP = 'rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-medium text-neutral-700';

/** Card heading, optionally with a 3D picture on the right. */
const CardHead: React.FC<{ title: string; text: string; icon?: string }> = ({ title, text, icon }) => (
  <div className="mb-4 flex items-start gap-3">
    <div className="min-w-0 flex-1">
      <h3 className="text-base font-semibold text-neutral-900">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-neutral-500">{text}</p>
    </div>
    {icon && <Icon3D name={icon} className="-mt-2 -mr-1 h-16 w-16 sm:h-20 sm:w-20" />}
  </div>
);

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchEditor,
  onNavigate,
  onOpenImprint,
  onOpenStats,
  onReportBug,
}) => {
  const [downloadModal, setDownloadModal] = useState<DownloadPlatform | null>(null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  // the band for the newest version can be closed; it comes back with the next version
  const [bandDismissed, setBandDismissed] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem(VERSION_BAND_KEY) === CHANGELOG_RELEASES[0].version;
    } catch {
      return false;
    }
  });
  const dismissBand = () => {
    setBandDismissed(true);
    try {
      window.localStorage.setItem(VERSION_BAND_KEY, CHANGELOG_RELEASES[0].version);
    } catch {
      // storage blocked: the band returns on the next visit
    }
  };
  const [showAllChangelog, setShowAllChangelog] = useState(false);
  const showIdentifierNotice = !noticeDismissed && Date.now() < IDENTIFIER_NOTICE_EXPIRES_AT;
  const language = useEditorStore((s) => s.appSettings.language);
  const isDe = language === 'de';
  const t = (de: string, en: string) => (isDe ? de : en);

  const demoSvg = useMemo(() => {
    return renderDiagramToSvgString(
      isDe ? DEMO_DIAGRAM_DE : DEMO_DIAGRAM_EN,
      createDefaultStyle(),
      { transparent: false, padding: 12 }
    );
  }, [isDe]);

  // real output of the converter for the diagram shown next to it (without the console entry point)
  const demoPython = useMemo(
    () => convertDiagramToPython(isDe ? DEMO_DIAGRAM_DE : DEMO_DIAGRAM_EN).split('\n\n\nif __name__')[0].trim(),
    [isDe],
  );

  const go = (path: string) => (e: React.MouseEvent) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const elements = isDe
    ? ['Anweisung', 'Unterprogramm', 'Verzweigung', 'Fallauswahl', 'While', 'Do-While', 'Zählschleife']
    : ['Statement', 'Subroutine', 'Branch', 'Case', 'While', 'Do-While', 'For'];

  const faqs = isDe
    ? [
        {
          q: 'Brauche ich Java für Eren Struktogrammer?',
          a: 'Nein. Im Gegensatz zum klassischen Java-HuS-Struktogrammer läuft Eren Struktogrammer direkt in jedem modernen Browser sowie als eigenständige native App unter Windows, macOS und Linux, komplett ohne JRE.',
        },
        {
          q: 'Welche Dateiformate werden unterstützt?',
          a: 'Einzelne Struktogramme werden als .stgr, ganze Projekt-Tabs als .stgp gespeichert. Zusätzlich gibt es Structorizer-.nsd (XML) Im- und Export sowie SVG-, PNG- (1x/2x/3x) und PDF/Druck-Export.',
        },
        {
          q: 'Werden meine Struktogramme auf einen Server hochgeladen?',
          a: 'Nur wenn du es willst. Standardmäßig bleiben alle Diagramme und Einstellungen lokal im Browser bzw. auf deinem Rechner. Hochgeladen wird nur, wenn du selbst einen Teilen-Link erstellst (verschlüsselt, 24 Stunden) oder die freiwillige Cloud nutzt.',
        },
        {
          q: 'Was ist der Unterschied zwischen Prüfungsmodus und Prüfungsversion?',
          a: 'Den Prüfungsmodus schaltest du in jeder normalen App in den Einstellungen ein, er sperrt alle Hilfen und zeigt ein rotes Banner. Die Prüfungsversion ist eine eigene App für Schul-PCs, in der der Modus fest an ist und die keinerlei Internetverbindung aufbaut.',
        },
        {
          q: 'Kann ich das Struktogramm als Programm laufen lassen?',
          a: 'Ja. Jedes Struktogramm lässt sich per Klick in Python, Java (Desktop-App), JavaScript oder C# (Desktop-App) umwandeln und direkt ausführen, auch mit Eingaben. JavaScript läuft ohne Installation, Python im Browser nach einmaliger Zustimmung zum Laden. Der Code wird mit dem Projekt gespeichert.',
        },
        {
          q: 'Kann ich eigene Operatoren ergänzen?',
          a: 'Ja. Neben der integrierten BW-Abitur-Operatorenliste v2.2 kannst du jederzeit eigene Befehle und Formeln in der Seitenleiste anlegen und dauerhaft speichern.',
        },
      ]
    : [
        {
          q: 'Do I need Java to run Eren Struktogrammer?',
          a: 'No. Unlike the legacy Java HuS Struktogrammer, Eren Struktogrammer runs natively in any modern browser and as a standalone desktop app on Windows, macOS and Linux, zero JRE required.',
        },
        {
          q: 'Which file formats are supported?',
          a: 'Single diagrams save as .stgr and full project tabs as .stgp. Structorizer .nsd (XML) import/export as well as SVG, PNG (1x/2x/3x), and PDF/Print export are built in.',
        },
        {
          q: 'Are my diagrams uploaded to any server?',
          a: 'Only if you want. By default all diagrams and settings stay local in your browser or on your device. Data is uploaded only when you create a share link (encrypted, 24 hours) or use the optional cloud.',
        },
        {
          q: 'What is the difference between exam mode and the exam edition?',
          a: 'Exam mode is a switch in the settings of every normal app; it locks all helpers and shows a red banner. The exam edition is a separate app for school PCs with exam mode locked on and no internet connection at all.',
        },
        {
          q: 'Can I run my structogram as a program?',
          a: 'Yes. Every structogram converts to Python, Java (desktop app), JavaScript or C# (desktop app) in one click and runs directly, including input. JavaScript needs no installation, Python in the browser needs a one-time consent to load. The code is saved with the project.',
        },
        {
          q: 'Can I add my own custom operators?',
          a: 'Yes. Alongside the built-in standard operator list, you can add, search, copy, and 1-click insert your own custom commands directly in the sidebar.',
        },
      ];

  return (
    // flex-1: App stacks the page under the "we moved" notice, so it must not be a full screen tall by itself
    <div className="min-h-0 w-full flex-1 overflow-y-auto bg-white text-neutral-900 select-text">
      <SiteHeader active="home" onNavigate={onNavigate} onLaunchEditor={onLaunchEditor} />

      <main>
        {showIdentifierNotice && (
          <div className={`${WRAP} pt-4`}>
              <div role="status" className="flex items-start justify-between gap-3 rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
                <p className="leading-relaxed">
                  <strong className="font-semibold">{t('Hinweis zur Desktop-App: ', 'Desktop app notice: ')}</strong>
                  {t(
                    'Der App-Identifier wurde auf app.best-tools.struktogrammer umgestellt. Falls du noch eine Desktop-Version vor v2.2.1 installiert hast, bitte einmalig deinstallieren und die aktuelle Version neu installieren.',
                    'The desktop app identifier is now app.best-tools.struktogrammer. If you still have a desktop build older than v2.2.1, please uninstall it once and install the current version.',
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setNoticeDismissed(true)}
                  aria-label={t('Hinweis schließen', 'Dismiss notice')}
                  className="shrink-0 cursor-pointer rounded p-1 text-amber-700 hover:bg-amber-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
                      </div>
        )}

        {/* Hero: text left, 3D logo right (desktop); compact and left-aligned on phones */}
        <section className={`${WRAP} grid items-center gap-6 pt-6 pb-8 sm:pt-10 sm:pb-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[24rem_minmax(0,1fr)]`}>
          <div className="min-w-0">
            {!bandDismissed && (
              <div
                aria-label={t('Neue Version', 'New version')}
                data-testid="version-band"
                className="mb-4 inline-flex max-w-full items-center gap-1 rounded-full border border-blue-200 bg-blue-50 py-1 pr-1 pl-3 text-xs text-blue-900"
              >
                <a href="#changelog" className="min-w-0 truncate font-medium hover:underline">
                  {t(`Version ${CHANGELOG_RELEASES[0].version} ist da: `, `Version ${CHANGELOG_RELEASES[0].version} is out: `)}
                  {isDe ? CHANGELOG_RELEASES[0].titleDe : CHANGELOG_RELEASES[0].titleEn}
                </a>
                <button
                  type="button"
                  onClick={dismissBand}
                  data-testid="version-band-dismiss"
                  aria-label={t('Hinweis schließen', 'Dismiss notice')}
                  className="shrink-0 cursor-pointer rounded-full p-1 text-blue-700/70 transition-colors hover:bg-blue-100 hover:text-blue-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-start gap-4">
              <img
                src="/screenshots/logo-3d.webp"
                width={640}
                height={640}
                alt=""
                aria-hidden="true"
                className="h-20 w-20 shrink-0 mix-blend-multiply sm:hidden"
              />
              <h1 className="text-[1.75rem] font-semibold leading-[1.15] tracking-tight text-balance text-neutral-900 sm:text-5xl lg:text-[3.4rem]">
                {t('Struktogramme nach DIN 66261', 'DIN 66261 structograms')}
                <span className="block text-blue-600">{t('im Browser und als App', 'in the browser and as an app')}</span>
              </h1>
            </div>
            <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed text-neutral-600 sm:text-lg">
              {t(
                'Der Editor für Nassi-Shneiderman-Diagramme, die Alternative zum HuS Struktogrammer. Wandelt Struktogramme in Python, Java, JavaScript und C# um. Für Browser, iPad, Mac, Windows und Linux. Kostenlos, ohne Java und ohne Konto.',
                'The editor for Nassi-Shneiderman diagrams, the alternative to HuS Struktogrammer. Converts structograms into Python, Java, JavaScript and C#. For browser, iPad, Mac, Windows and Linux. Free, no Java, no account.',
              )}
            </p>
            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
              <button type="button" onClick={onLaunchEditor} className={`${BTN_PRIMARY} justify-center`}>
                {t('Editor im Browser öffnen', 'Open editor in browser')}
                <ArrowRight className="h-4 w-4" />
              </button>
              <a href="/download" onClick={go('/download')} className={`${BTN_SECONDARY} justify-center max-sm:hidden`}>
                {t('Herunterladen', 'Download')}
              </a>
            </div>
            <ul className="mt-5 flex flex-wrap gap-1.5 text-xs text-neutral-600 sm:gap-2 sm:text-sm">
              {[
                t('Kostenlos', 'Free'),
                t('4 Programmiersprachen', '4 programming languages'),
                t('Ohne Java', 'No Java'),
                t('Ohne Konto', 'No account'),
                t('Deutsch & Englisch', 'English & German'),
                t('Prüfungsversion', 'Exam edition'),
              ].map((x) => (
                <li key={x} className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-1">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative hidden lg:order-first lg:block" aria-hidden="true">
            <div className="absolute inset-8 rounded-full bg-blue-400/20 blur-3xl" />
            <img
              src="/screenshots/logo-3d.webp"
              width={640}
              height={640}
              alt=""
              className="relative w-full mix-blend-multiply motion-safe:animate-[float_6s_ease-in-out_infinite]"
            />
          </div>
        </section>

        <HeroShot t={t} isDe={isDe} />
        <StepsSection t={t} />

        {/* The product, shown with its own output */}
        <section id="funktionen" aria-label={t('Funktionen', 'Features')} className="scroll-mt-14 border-y border-neutral-200/80 bg-neutral-50/80 py-8 sm:py-10">
          <div className={`${WRAP} grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12`}>
            <div className={`${CARD} lg:col-span-7`}>
              <CardHead
                icon="draw"
                title={t('Zeichnen', 'Draw')}
                text={t('Alle sieben DIN-Elemente, per Klick oder mit den Tasten 1 bis 7.', 'All seven DIN elements, by click or with keys 1 to 7.')}
              />
              <div className="flex w-full justify-center [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: demoSvg }} />
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {elements.map((name, i) => (
                  <li key={name} className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 py-1 pr-2.5 pl-1 text-xs text-neutral-700">
                    <kbd className="flex h-4 w-4 items-center justify-center rounded-full bg-white font-sans text-[0.625rem] font-semibold shadow-xs">{i + 1}</kbd>
                    {name}
                  </li>
                ))}
              </ul>
            </div>

            <div className={`${CARD} flex flex-col lg:col-span-5`}>
              <CardHead
                icon="python"
                title={t('Wird zu Python, Java, JavaScript oder C#', 'Turns into Python, Java, JavaScript or C#')}
                text={t('Dasselbe Struktogramm, per Klick in eine von vier Programmiersprachen umgewandelt und direkt ausgeführt, auch mit Eingaben (hier Python). Python und JavaScript auch im Browser, Java und C# in der Desktop-App.', 'The same diagram, converted in one click into one of four programming languages and run right away, with input (Python shown). Python and JavaScript also in the browser, Java and C# in the desktop app.')}
              />
              <pre className="flex-1 overflow-x-auto rounded-t-xl bg-neutral-900 p-4 font-mono text-[0.8125rem] leading-6 text-neutral-100">
                <code>{demoPython}</code>
              </pre>
              <div className="rounded-b-xl border-t border-neutral-700 bg-neutral-950 px-4 py-3 font-mono text-[0.8125rem] leading-6 text-neutral-300">
                <div className="mb-1 flex items-center gap-2 font-sans text-xs text-neutral-400">
                  <span className="rounded bg-emerald-600 px-1.5 py-0.5 font-semibold text-white">▶ {t('Ausführen', 'Run')}</span>
                  {t('Konsole', 'Console')}
                </div>
                <div>
                  <span className="text-neutral-500">&gt;&gt;&gt; </span>
                  {isDe ? 'notenschnittBerechnen([2, 1, 3])' : 'calculateAverage([2, 1, 3])'}
                </div>
                <div className="text-emerald-400">2.0</div>
              </div>
            </div>

            <div className={`${CARD} hidden sm:block lg:col-span-4`}>
              <NewInVersion3 isDe={isDe} />
            </div>

            <div className={`${CARD} hidden sm:block lg:col-span-4`}>
              <CardHead
                icon="operators"
                title={t('Eigene Operatoren', 'Your own operators')}
                text={t('Lege Befehle mit Platzhaltern an. Das Programm versteht, was sie bedeuten.', 'Create commands with placeholders. The app understands what they mean.')}
              />
              <dl className="space-y-3 text-sm">
                <div className="rounded-xl bg-neutral-100 p-3">
                  <dt className="text-xs text-neutral-500">{t('Dein Befehl', 'Your command')}</dt>
                  <dd className="mt-1 font-mono">{t('Setze {name} auf {value}', 'Set {name} to {value}')}</dd>
                </div>
                <div className="rounded-xl bg-neutral-100 p-3">
                  <dt className="text-xs text-neutral-500">{t('Im Struktogramm', 'In the diagram')}</dt>
                  <dd className="mt-1 border border-neutral-800 bg-white px-2 py-1">{t('Setze x auf 5', 'Set x to 5')}</dd>
                </div>
                <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100">
                  <dt className="text-xs text-neutral-400">Python</dt>
                  <dd className="mt-1 font-mono">x = 5</dd>
                </div>
              </dl>
            </div>

            <div className={`${CARD} hidden sm:block lg:col-span-4`}>
              <CardHead
                icon="check"
                title={t('Prüfung auf Fehler', 'Error checks')}
                text={t('Unbekannte Variablen werden direkt am Element markiert, auf Deutsch und Englisch.', 'Unknown variables are marked right on the element, in German and English.')}
              />
              <div className="text-sm">
                <div className="border border-neutral-800 px-2 py-1.5">{t('Deklaration: summe als Ganzzahl', 'DECLARE total : INTEGER')}</div>
                <div className="border border-t-0 border-neutral-800 border-l-4 border-l-amber-400 px-2 py-1.5">
                  {t('Ausgabe: ', 'OUTPUT ')}
                  <span className="underline decoration-amber-500 decoration-wavy">{t('sume', 'totl')}</span>
                </div>
              </div>
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                {t('„sume“ wurde noch nicht deklariert. Meintest du „summe“?', '“totl” has not been declared yet. Did you mean “total”?')}
              </p>
            </div>

            <div className={`${CARD} hidden flex-col sm:flex lg:col-span-4`}>
              <CardHead
                title={t('Export', 'Export')}
                text={t('Für Word, LaTeX, Arbeitsblätter und Klausuren.', 'For Word, LaTeX, worksheets and exams.')}
              />
              <ul className="mt-auto flex flex-wrap gap-1.5 pt-2">
                {['SVG', 'PNG 1x–3x', 'PDF', t('Drucken', 'Print'), t('Zwischenablage', 'Clipboard'), 'Structorizer .nsd'].map((item) => (
                  <li key={item} className={CHIP}>{item}</li>
                ))}
              </ul>
            </div>

            <div className={`${CARD} flex flex-col lg:col-span-4`}>
              <CardHead
                icon="exam"
                title={t('Prüfungsmodus', 'Exam mode')}
                text={t('Schaltet alle Hilfen ab und zeigt das deutlich an. Für Schulen gibt es eine eigene Prüfungsversion.', 'Switches every helper off and shows it clearly. Schools get a separate exam edition.')}
              />
              <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                <span className="inline-block rounded-md bg-red-600 px-2.5 py-1 text-xs font-bold text-white">{t('! PRÜFUNG', '! EXAM')}</span>
                <a href="#pruefung" className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline">
                  {t('Was genau gesperrt wird', 'What exactly is locked')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className={`${CARD} hidden flex-col sm:flex lg:col-span-4`}>
              <CardHead
                icon="data"
                title={t('Deine Daten bleiben bei dir', 'Your data stays with you')}
                text={t('Kein Konto nötig. Projekte speicherst du als Datei auf deinem Gerät, die Cloud ist freiwillig.', 'No account needed. Projects are saved as files on your device; the cloud is optional.')}
              />
              <ul className="mt-auto flex flex-wrap gap-1.5 pt-2 font-mono">
                {['.stgp', '.stgr', '.nsd'].map((item) => (
                  <li key={item} className={CHIP}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <LanguagesSection t={t} isDe={isDe} />
        <DeskCheckSection t={t} isDe={isDe} onNavigate={(p) => (onNavigate ? onNavigate(p) : window.location.assign(p))} />
        <ExamSection t={t} onDownload={setDownloadModal} />
        <SwitchSection t={t} isDe={isDe} />
        <CompareSection t={t} />
        <ShareCloudSection t={t} />
        <AllFeaturesSection t={t} isDe={isDe} />

        {/* Download */}
        <section id="downloads" className={`${WRAP} scroll-mt-14 py-8 sm:py-10`}>
          <h2 className={SECTION_TITLE}>{t('Als App herunterladen', 'Get the app')}</h2>
          <p className="mt-1 text-sm leading-relaxed text-neutral-500">
            {t('Die Desktop-App arbeitet komplett offline und aktualisiert sich selbst.', 'The desktop app works fully offline and updates itself.')}
          </p>
          <div className="mt-4 rounded-2xl border border-neutral-200 bg-white p-4 text-sm leading-relaxed text-neutral-600 sm:hidden">
            {t(
              'Auf Handy und iPad nutzt du einfach die Browser-Version. Die Apps für macOS, Windows und Linux lädst du am Computer herunter.',
              'On phones and iPads just use the browser version. Get the apps for macOS, Windows and Linux on your computer.',
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={onLaunchEditor} className={BTN_PRIMARY}>{t('Im Browser öffnen', 'Open in browser')}</button>
              <a href="/download" onClick={go('/download')} className={BTN_SECONDARY}>{t('Alle Downloads', 'All downloads')}</a>
            </div>
          </div>
          <div className="mt-5 hidden gap-4 sm:grid sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {[
              { name: 'macOS', info: 'Universal (.dmg)', onClick: () => setDownloadModal('mac') },
              { name: 'Windows', info: 'Installer (.exe)', onClick: () => setDownloadModal('windows') },
              { name: 'Linux', info: 'AppImage, .deb, .rpm', onClick: () => (onNavigate ? onNavigate('/download') : window.location.assign('/download')) },
            ].map((item) => (
              <div key={item.name} className={`${CARD} flex flex-col items-start gap-4`}>
                <div>
                  <h3 className="text-base font-semibold text-neutral-900">{item.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-neutral-500">{item.info}</p>
                </div>
                <button type="button" onClick={item.onClick} className={`${BTN_SECONDARY} mt-auto`}>
                  {t('Herunterladen', 'Download')}
                </button>
              </div>
            ))}
            <div id="exam-edition" className={`${CARD} flex flex-col items-start gap-4`}>
              <div>
                <h3 className="text-base font-semibold text-neutral-900">{t('Prüfungsversion', 'Exam edition')}</h3>
                <p className="mt-1 text-sm leading-relaxed text-neutral-500">{t('Für Schulen, Prüfungsmodus fest an.', 'For schools, exam mode locked on.')}</p>
              </div>
              <div className="mt-auto flex flex-wrap gap-2">
                <button type="button" onClick={() => setDownloadModal('mac-exam')} className={BTN_SECONDARY}>macOS</button>
                <button type="button" onClick={() => setDownloadModal('windows-exam')} className={BTN_SECONDARY}>Windows</button>
              </div>
            </div>
          </div>
        </section>

        {/* From the blog */}
        <section className={`${WRAP} pb-8 sm:pb-10`}>
          <div className="flex items-end justify-between gap-3">
            <h2 className={SECTION_TITLE}>{t('Aus dem Blog', 'From the blog')}</h2>
            <a href={isDe ? '/blog' : '/en/blog'} onClick={go(isDe ? '/blog' : '/en/blog')} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-blue-700 hover:underline">
              {t('Alle Artikel', 'All articles')}
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            {['struktogramm-erstellen-anleitung', 'tracertabelle-schreibtischtest-struktogramm', 'sortieralgorithmen-bubblesort-selectionsort-struktogramm']
              .map((slug) => getArticle(slug) ?? WIKI_ARTICLES[0])
              .map((post) => {
              const en = !isDe && post.en;
              const text = en ? post.en! : post.de;
              const href = `${en ? '/en' : ''}/blog/${post.slug}`;
              return (
                <a key={post.slug} href={href} onClick={go(href)} className={`${CARD} block transition-colors hover:border-blue-300`}>
                  <div className="text-xs text-neutral-500">{categoryLabel(post.category, isDe ? 'de' : 'en')}</div>
                  <h3 className="mt-1 text-sm font-semibold leading-snug text-neutral-900">{text.title}</h3>
                  <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-neutral-600">{text.excerpt}</p>
                </a>
              );
            })}
          </div>
        </section>

        {/* What is a structogram + FAQ */}
        <section id="faq" className="scroll-mt-14 border-t border-neutral-200/80 bg-neutral-50/60 py-8 sm:py-10">
          <div className={`${WRAP} grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12`}>
            <div className={`${CARD} lg:col-span-5`}>
              <h2 className={SECTION_TITLE}>{t('Was ist ein Struktogramm?', 'What is a structogram?')}</h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                {t(
                  'Ein Struktogramm, auch Nassi-Shneiderman-Diagramm, ist eine genormte grafische Darstellung nach DIN 66261. Damit entwirfst du Algorithmen im Informatikunterricht, im Studium und im Abitur ohne unübersichtliche Sprungbefehle.',
                  'A structogram, also called a Nassi-Shneiderman diagram, is a standardised graphical notation (DIN 66261). It is used in computer science classes to design algorithms without unstructured jumps.',
                )}
              </p>
              <a href="/din-66261" onClick={go('/din-66261')} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline">
                {t('Mehr zu DIN 66261', 'More about DIN 66261')}
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className={`${CARD} lg:col-span-7`}>
              <h2 className={SECTION_TITLE}>{t('Häufige Fragen', 'Questions')}</h2>
              <div className="mt-2 divide-y divide-neutral-200">
                {faqs.map((item) => (
                  <details key={item.q} className="group py-3.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-neutral-900">
                      {item.q}
                      <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-180" />
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Changelog + developer */}
        <section className="border-t border-neutral-200/80 py-8 sm:py-10">
          <div className={`${WRAP} grid grid-cols-1 items-start gap-3 sm:gap-4 lg:grid-cols-12`}>
            <div id="changelog" className={`${CARD} scroll-mt-16 lg:col-span-7`}>
              <h2 className={SECTION_TITLE}>{t('Neuigkeiten', 'Changelog')}</h2>
              <div className="mt-3 divide-y divide-neutral-200">
                {(showAllChangelog ? CHANGELOG_RELEASES : CHANGELOG_RELEASES.slice(0, 1)).map((rel) => (
                  <div key={rel.version} className="py-3.5">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-xs font-semibold text-neutral-900">v{rel.version}</span>
                      <span className="text-xs text-neutral-500">{rel.date}</span>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-neutral-900">{isDe ? rel.titleDe : rel.titleEn}</h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-neutral-600">
                      {(isDe ? rel.changesDe : rel.changesEn).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              {CHANGELOG_RELEASES.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowAllChangelog((prev) => !prev)}
                  aria-expanded={showAllChangelog}
                  className="mt-1 cursor-pointer text-sm font-medium text-blue-700 hover:underline"
                >
                  {showAllChangelog
                    ? t('Ältere Versionen ausblenden', 'Hide older releases')
                    : t(`Ältere Versionen anzeigen (${CHANGELOG_RELEASES.length - 1})`, `Show older releases (${CHANGELOG_RELEASES.length - 1})`)}
                </button>
              )}
            </div>
            <div className="min-w-0 lg:col-span-5">
              <AboutDeveloperSection isDe={isDe} />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-white">
        <div className={`${WRAP} space-y-3 py-8 text-sm text-neutral-500`}>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="/din-66261" onClick={go('/din-66261')} className="transition-colors hover:text-neutral-900">DIN 66261</a>
            <a href="/operatorenliste-abitur" onClick={go('/operatorenliste-abitur')} className="transition-colors hover:text-neutral-900">
              {t('Operatorenliste', 'Operators')}
            </a>
            <a href="/hus-struktogrammer-alternative" onClick={go('/hus-struktogrammer-alternative')} className="transition-colors hover:text-neutral-900">
              HuS Alternative
            </a>
            <a href={isDe ? '/blog' : '/en/blog'} onClick={go(isDe ? '/blog' : '/en/blog')} className="transition-colors hover:text-neutral-900">
              Blog
            </a>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-neutral-900">
              GitHub
            </a>
            <a href="https://erm.best-tools.app" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-neutral-900">
              {t('ERM-Editor', 'ERM editor')}
            </a>
            <a href="https://sql.best-tools.app" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-neutral-900">
              {t('SQL-Trainer', 'SQL trainer')}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>Eren Struktogrammer · Eren Kazokoglu</span>
            <button type="button" onClick={onOpenImprint} className="cursor-pointer transition-colors hover:text-neutral-900">
              {t('Impressum & Datenschutz', 'Imprint & Privacy')}
            </button>
            {onOpenStats && (
              <button type="button" onClick={onOpenStats} className="cursor-pointer transition-colors hover:text-neutral-900">
                Stats
              </button>
            )}
            {onReportBug && (
              <button type="button" onClick={onReportBug} className="cursor-pointer transition-colors hover:text-neutral-900">
                {t('Fehler melden', 'Report a bug')}
              </button>
            )}
            <a href="mailto:info@best-tools.app" className="transition-colors hover:text-neutral-900">info@best-tools.app</a>
            <span>{t('Lizenz: PolyForm Noncommercial', 'License: PolyForm Noncommercial')}</span>
          </div>
        </div>
      </footer>

      <DownloadNoticeModal platform={downloadModal} onClose={() => setDownloadModal(null)} language={language} />
    </div>
  );
};
