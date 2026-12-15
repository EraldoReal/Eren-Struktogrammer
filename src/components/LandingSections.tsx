/** Extra sections of the landing page: exam edition, switching over, sharing & cloud, all features. */
import React, { useMemo, useState } from 'react';
import { LanguageLogo } from './LanguageLogo';
import { convertDiagramToPython } from '../engine/pythonExport';
import { convertDiagramToJava } from '../engine/javaExport';
import { convertDiagramToJavaScript } from '../engine/javascriptExport';
import { DEMO_DIAGRAM_DE, DEMO_DIAGRAM_EN } from '../data/examples';
import { Icon3D } from './Icon3D';
import {
  Check,
  Code2,
  Download,
  GraduationCap,
  Lock,
  MonitorSmartphone,
  PenTool,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

const WRAP = 'mx-auto w-full max-w-[88rem] px-4 sm:px-6 lg:px-8';
const CARD = 'min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-xs';
const SECTION_TITLE = 'text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl';
const LEAD = 'mt-1 max-w-3xl text-sm leading-relaxed text-neutral-600 sm:text-base';
const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 rounded-full border border-neutral-200 bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200 cursor-pointer';

type T = (de: string, en: string) => string;

const Row: React.FC<{ ok: boolean; children: React.ReactNode }> = ({ ok, children }) => (
  <li className="flex items-start gap-2">
    {ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />}
    <span>{children}</span>
  </li>
);

/** Exam mode vs. exam edition – the main argument for teachers. */
export const ExamSection: React.FC<{ t: T; onDownload: (p: 'mac-exam' | 'windows-exam') => void }> = ({ t, onDownload }) => (
  <section id="pruefung" className="scroll-mt-14 border-t border-neutral-200/80 py-8 sm:py-10">
    <div className={WRAP}>
      <div className="flex items-center gap-2 text-sm font-medium text-red-700">
        <GraduationCap className="h-4 w-4" /> {t('Für Lehrkräfte und Schulen', 'For teachers and schools')}
      </div>
      <h2 className={`${SECTION_TITLE} mt-1`}>{t('Struktogramme in Klassenarbeiten und im Abitur', 'Structograms in tests and final exams')}</h2>
      <p className={LEAD}>
        {t(
          'Im Unterricht helfen Vorschläge, Fehlerprüfung und Python. In der Prüfung muss das alles aus sein, und zwar so, dass es jeder sieht. Dafür gibt es zwei Wege.',
          'In class, suggestions, checks and Python help. In an exam all of that must be off, visibly. There are two ways to do this.',
        )}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
        <div className={CARD}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-neutral-900">{t('Prüfungsmodus', 'Exam mode')}</h3>
            <span className="rounded-md bg-red-600 px-2 py-0.5 text-[0.6875rem] font-bold text-white">{t('! PRÜFUNG', '! EXAM')}</span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-neutral-600">
            {t(
              'Ein Schalter in den Einstellungen jeder normalen App und im Browser. Gut für Übungsklausuren und Tests im Unterricht. Oben rechts erscheint ein rotes Banner, damit die Aufsicht es sofort sieht.',
              'A switch in the settings of every normal app and in the browser. Good for practice tests in class. A red banner appears top right so supervisors see it at once.',
            )}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">{t('Ausgeschaltet', 'Switched off')}</div>
              <ul className="space-y-1.5 text-neutral-700">
                <Row ok={false}>{t('Vorschläge und Autovervollständigung', 'Suggestions and autocomplete')}</Row>
                <Row ok={false}>{t('Automatische Kleinschreibung', 'Automatic lower-casing')}</Row>
                <Row ok={false}>{t('Fehlerhinweise und „Struktogramm prüfen“', 'Error hints and “Check structogram”')}</Row>
                <Row ok={false}>{t('Umwandeln in Python und Ausführen', 'Converting to Python and running it')}</Row>
                <Row ok={false}>{t('Cloud', 'Cloud')}</Row>
              </ul>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">{t('Bleibt', 'Stays')}</div>
              <ul className="space-y-1.5 text-neutral-700">
                <Row ok>{t('Alle sieben DIN-Elemente', 'All seven DIN elements')}</Row>
                <Row ok>{t('Speichern, Drucken, Export', 'Saving, printing, export')}</Row>
                <Row ok>{t('Freier Python-Editor ohne Hilfen', 'Plain Python editor without help')}</Row>
              </ul>
            </div>
          </div>
        </div>

        <div className={`${CARD} border-red-200`}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-neutral-900">{t('Prüfungsversion für Schul-PCs', 'Exam edition for school PCs')}</h3>
            <Lock className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-1 text-sm leading-relaxed text-neutral-600">
            {t(
              'Eine eigene App „Eren Struktogrammer Prüfung“ für macOS und Windows. Sie lässt sich neben der normalen App installieren, und der Prüfungsmodus ist fest eingeschaltet. Schüler können ihn nicht abschalten.',
              'A separate app “Eren Struktogrammer Prüfung” for macOS and Windows. It installs next to the normal app and exam mode is locked on. Students cannot switch it off.',
            )}
          </p>
          <ul className="mt-4 space-y-1.5 text-sm text-neutral-700">
            <Row ok={false}>{t('Keine Internetverbindung: kein Teilen, keine Cloud, keine Updates, keine Fehlerberichte', 'No internet at all: no sharing, no cloud, no updates, no bug reports')}</Row>
            <Row ok={false}>{t('Kein Python, keine Hilfen, kein Schalter zum Ausschalten', 'No Python, no helpers, no switch to turn it off')}</Row>
            <Row ok>{t('Zeichnen, Speichern, Drucken und Export wie gewohnt', 'Drawing, saving, printing and export as usual')}</Row>
            <Row ok>{t('Gleicher Stand wie die normale App, Updates per neuem Installer', 'Same features as the normal app, updates via a new installer')}</Row>
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => onDownload('mac-exam')} className={BTN_SECONDARY}>
              <Download className="h-4 w-4" /> {t('Prüfungsversion macOS', 'Exam edition macOS')}
            </button>
            <button type="button" onClick={() => onDownload('windows-exam')} className={BTN_SECONDARY}>
              <Download className="h-4 w-4" /> {t('Prüfungsversion Windows', 'Exam edition Windows')}
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
);

/** Why switching costs nothing. */
export const SwitchSection: React.FC<{ t: T; isDe: boolean }> = ({ t, isDe }) => (
  <section className={`${WRAP} py-8 sm:py-10`}>
    <h2 className={SECTION_TITLE}>{t('Umsteigen ohne Aufwand', 'Switch without effort')}</h2>
    <p className={LEAD}>
      {t(
        'Alte Aufgabenblätter, gewohnte Begriffe, beide Sprachen: Du musst nichts neu anfangen.',
        'Old worksheets, familiar wording, two languages: you do not have to start over.',
      )}
    </p>
    <div className="mt-6 grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
      <div className={CARD}>
        <Icon3D name="switch" className="-ml-1 h-16 w-16" />
        <h3 className="mt-2 text-base font-semibold text-neutral-900">{t('Structorizer-Dateien öffnen', 'Open Structorizer files')}</h3>
        <p className="mt-1 text-sm leading-relaxed text-neutral-600">
          {t(
            'Öffne deine .nsd-Dateien aus dem Structorizer einfach weiter und speichere sie bei Bedarf wieder als .nsd. Hunderte alte Aufgabenblätter bleiben nutzbar.',
            'Keep opening your Structorizer .nsd files and save back to .nsd when needed. Years of worksheets stay usable.',
          )}
        </p>
      </div>
      <div className={CARD}>
        <Icon3D name="devices" className="-ml-1 h-16 w-16" />
        <h3 className="mt-2 text-base font-semibold text-neutral-900">{t('Ohne Java, auf jedem Gerät', 'No Java, on every device')}</h3>
        <p className="mt-1 text-sm leading-relaxed text-neutral-600">
          {t(
            'Die moderne Alternative zum HuS Struktogrammer: läuft im Browser, auf dem iPad und als App für macOS, Windows und Linux. Keine Java-Installation, kein Konto.',
            'The modern alternative to HuS Struktogrammer: runs in the browser, on the iPad and as an app for macOS, Windows and Linux. No Java, no account.',
          )}
        </p>
      </div>
      <div className={CARD}>
        <Icon3D name="pseudocode" className="-ml-1 h-16 w-16" />
        <h3 className="mt-2 text-base font-semibold text-neutral-900">{t('Deine Schreibweise', 'Your notation')}</h3>
        <p className="mt-1 text-sm leading-relaxed text-neutral-600">
          {isDe
            ? 'Auf Deutsch mit der Operatorenliste für das Abitur in Baden-Württemberg, auf Englisch mit fertigen Pseudocode-Listen (Cambridge, AQA, OCR, AP, IB). Eigene Operatoren kannst du jederzeit ergänzen.'
            : 'In English with ready-made pseudocode lists (Plain English, Cambridge, AQA, OCR/Edexcel, AP CSP, IB), in German with the Baden-Württemberg Abitur operator list. Add your own operators any time.'}
        </p>
      </div>
    </div>
  </section>
);

/** Share link and the optional cloud. */
export const ShareCloudSection: React.FC<{ t: T }> = ({ t }) => (
  <section className="border-t border-neutral-200/80 bg-neutral-50/60 py-8 sm:py-10">
    <div className={WRAP}>
      <h2 className={SECTION_TITLE}>{t('Teilen und überall weiterarbeiten', 'Share and keep working anywhere')}</h2>
      <p className={LEAD}>
        {t(
          'Standardmäßig bleibt alles auf deinem Gerät. Wenn du willst, schickst du ein Projekt per Link oder legst es in die kostenlose Cloud.',
          'By default everything stays on your device. If you like, send a project as a link or put it in the free cloud.',
        )}
      </p>
      <div className="mt-6 grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
        <div className={CARD}>
          <Icon3D name="link" className="-ml-1 h-16 w-16" />
          <h3 className="mt-2 text-base font-semibold text-neutral-900">{t('Link zum Teilen, ohne Konto', 'Share link, no account')}</h3>
          <p className="mt-1 text-sm leading-relaxed text-neutral-600">
            {t(
              'Ein Klick, und der Link liegt in der Zwischenablage. Ideal für Hausaufgaben, Gruppenarbeit oder schnelle Hilfe. Das Projekt wird vorher auf deinem Gerät verschlüsselt und nach 24 Stunden gelöscht.',
              'One click and the link is on your clipboard. Ideal for homework, group work or quick help. The project is encrypted on your device first and deleted after 24 hours.',
            )}
          </p>
        </div>
        <div className={CARD}>
          <div className="flex items-center gap-2">
            <Icon3D name="cloud" className="-ml-1 h-16 w-16" />
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">{t('Neu · freiwillig', 'New · optional')}</span>
          </div>
          <h3 className="mt-2 text-base font-semibold text-neutral-900">{t('Best-Tools Cloud', 'Best-Tools Cloud')}</h3>
          <p className="mt-1 text-sm leading-relaxed text-neutral-600">
            {t(
              'Speichere Projekte online und öffne sie in der Schule im Browser und zu Hause in der App. Mit Ordnern, Strg+S und automatischem Speichern. 20 MB kostenlos, Server in Deutschland. Ohne Konto funktioniert alles wie bisher.',
              'Save projects online and open them at school in the browser and at home in the app. With folders, Ctrl+S and autosave. 20 MB free, servers in Germany. Without an account everything works as before.',
            )}
          </p>
        </div>
      </div>
    </div>
  </section>
);

const groups = (t: T, isDe: boolean) => [
  {
    icon: PenTool,
    title: t('Zeichnen', 'Drawing'),
    items: [
      t('Alle sieben Elemente nach DIN 66261, Tasten 1–7', 'All seven DIN 66261 elements, keys 1–7'),
      t('Mehrere Struktogramme und Unterprogramme auf einer Fläche', 'Several diagrams and subroutines on one canvas'),
      t('Projekte in Tabs, Rückgängig und Wiederholen', 'Projects in tabs, undo and redo'),
      t('Farben und Schrift pro Element, Dunkelmodus', 'Colours and font per element, dark mode'),
      t('Scharfes Zoomen, Bedienung mit Maus, Stift und Finger', 'Sharp zoom, works with mouse, pen and touch'),
    ],
  },
  {
    icon: Sparkles,
    title: t('Lernen und prüfen', 'Learning and checks'),
    items: [
      t('Vorschläge beim Tippen aus der Operatorenliste', 'Suggestions from the operator list while typing'),
      t('Fehlerhinweise am Element, z. B. nicht deklarierte Variablen', 'Hints on the element, e.g. undeclared variables'),
      t('„Struktogramm prüfen“ für die ganze Arbeit', '“Check structogram” for the whole work'),
      t('Eigene Operatoren mit Bedeutung', 'Your own operators with meaning'),
      isDe ? 'Pseudocode-Listen für den Englischunterricht' : 'German Abitur operator list',
    ],
  },
  {
    icon: Code2,
    title: t('Programmiersprachen', 'Programming languages'),
    items: [
      t('Python, Java und JavaScript per Klick, Java in der Desktop-App', 'Python, Java and JavaScript in one click, Java in the desktop app'),
      t('Direkt ausführen, auch mit Eingaben', 'Run it right away, with input'),
      t('Code-Editor neben dem Struktogramm, im Projekt gespeichert', 'Code editor next to the diagram, saved in the project'),
      t('C# kommt in Version 4.2', 'C# is coming in version 4.2'),
    ],
  },
  {
    icon: Download,
    title: t('Export und Dateien', 'Export and files'),
    items: [
      t('SVG, PNG in 1x–3x, PDF und Drucken', 'SVG, PNG at 1x–3x, PDF and print'),
      t('In die Zwischenablage für Word und Präsentationen', 'Copy to clipboard for Word and slides'),
      t('Eigene Formate .stgp (Projekt) und .stgr (Struktogramm)', 'Own formats .stgp (project) and .stgr (diagram)'),
      t('Structorizer .nsd öffnen und speichern', 'Open and save Structorizer .nsd'),
    ],
  },
  {
    icon: ShieldCheck,
    title: t('Schule und Prüfung', 'School and exams'),
    items: [
      t('Prüfungsmodus mit rotem Banner', 'Exam mode with a red banner'),
      t('Eigene Prüfungsversion ohne Internet', 'Separate exam edition without internet'),
      t('Keine Werbung, kein Tracking', 'No ads, no tracking'),
    ],
  },
  {
    icon: MonitorSmartphone,
    title: t('Überall', 'Everywhere'),
    items: [
      t('Browser, iPad, macOS, Windows und Linux', 'Browser, iPad, macOS, Windows and Linux'),
      t('Desktop-App offline und mit automatischen Updates', 'Desktop app offline with automatic updates'),
      t('Oberfläche auf Deutsch und Englisch', 'Interface in German and English'),
      t('Befehlssuche mit Strg+K und eigene Favoriten', 'Command search with Ctrl+K and your own favourites'),
      t('Teilen-Link und freiwillige Cloud', 'Share link and optional cloud'),
    ],
  },
];

/** Compact list of everything, grouped. Phones get collapsible groups instead of one long list. */
export const AllFeaturesSection: React.FC<{ t: T; isDe: boolean }> = ({ t, isDe }) => {
  const list = groups(t, isDe);
  const items = (g: (typeof list)[number]) => (
    <ul className="mt-2.5 space-y-1.5 text-sm text-neutral-600">
      {g.items.map((item) => (
        <li key={item} className="flex items-start gap-2">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400" />
          {item}
        </li>
      ))}
    </ul>
  );
  return (
    <section id="alle-funktionen" className={`${WRAP} scroll-mt-14 py-8 sm:py-10`}>
      <h2 className={SECTION_TITLE}>{t('Alle Funktionen auf einen Blick', 'Every feature at a glance')}</h2>
      <div className="mt-4 divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white sm:hidden">
        {list.map((g) => (
          <details key={g.title} className="group px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-neutral-900">
              <span className="flex items-center gap-2">
                <g.icon className="h-4 w-4 text-blue-600" /> {g.title}
              </span>
              <span className="text-xs font-normal text-neutral-400 group-open:hidden">{g.items.length}</span>
            </summary>
            {items(g)}
          </details>
        ))}
      </div>
      <div className="mt-6 hidden grid-cols-2 gap-x-8 gap-y-6 sm:grid lg:grid-cols-3 2xl:grid-cols-6">
        {list.map((g) => (
          <div key={g.title}>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
              <g.icon className="h-4 w-4 text-blue-600" /> {g.title}
            </h3>
            {items(g)}
          </div>
        ))}
      </div>
    </section>
  );
};

/** Real screenshot of the app under the hero (phones get the phone picture). */
export const HeroShot: React.FC<{ t: T; isDe: boolean }> = ({ t, isDe }) => (
  <div className={`${WRAP} -mt-2 hidden pb-8 sm:block sm:pb-10`}>
    <picture>
      <source media="(max-width: 639px)" srcSet="/screenshots/mobile-de.webp" width={780} height={1560} />
      <img
        src={isDe ? '/screenshots/editor-de.webp' : '/screenshots/editor-en.webp'}
        width={2880}
        height={1720}
        alt={t(
          'Eren Struktogrammer mit einem Bubblesort-Struktogramm und der Operatoren-Leiste',
          'Eren Struktogrammer with a structogram and the operator panel',
        )}
        className="mx-auto h-auto w-full max-w-sm rounded-2xl border border-neutral-200 shadow-xl sm:max-w-none"
        decoding="async"
      />
    </picture>
  </div>
);

/** How it works in three steps. */
export const StepsSection: React.FC<{ t: T }> = ({ t }) => {
  const steps = [
    {
      title: t('Element wählen', 'Pick an element'),
      text: t('Klicke oben auf einen der sieben Bausteine oder drücke 1 bis 7. Er landet an der markierten Stelle.', 'Click one of the seven elements or press 1 to 7. It lands at the marked spot.'),
    },
    {
      title: t('Text eintippen', 'Type the text'),
      text: t('Schreib einfach los. Vorschläge aus der Operatorenliste und Fehlerhinweise helfen dir dabei.', 'Just type. Suggestions from the operator list and hints help you along.'),
    },
    {
      title: t('Abgeben oder ausführen', 'Hand in or run'),
      text: t('Als Bild, PDF oder Datei speichern, per Link teilen oder als Python laufen lassen.', 'Save as image, PDF or file, share as a link, or run it as Python.'),
    },
  ];
  return (
    <section className={`${WRAP} pb-8 sm:pb-10`}>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-2xl border border-neutral-200 bg-white p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">{i + 1}</span>
            <div>
              <h3 className="text-sm font-semibold text-neutral-900">{s.title}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-neutral-600">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};

const Mark: React.FC<{ ok: boolean; label: string }> = ({ ok, label }) =>
  ok ? <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label={label} /> : <X className="mx-auto h-4 w-4 text-neutral-300" aria-label={label} />;

/** Factual comparison with the two classic tools. */
export const CompareSection: React.FC<{ t: T }> = ({ t }) => {
  const yes = t('ja', 'yes');
  const no = t('nein', 'no');
  const rows: [string, boolean, boolean, boolean][] = [
    [t('Kostenlos', 'Free'), true, true, true],
    [t('Läuft im Browser, ohne Installation', 'Runs in the browser, no install'), true, false, false],
    [t('Ohne Java', 'No Java needed'), true, false, false],
    [t('Auf iPad und Tablet', 'On iPad and tablets'), true, false, false],
    [t('Eigene Prüfungsversion für Schulen', 'Separate exam edition for schools'), true, false, false],
  ];
  return (
    <section className={`${WRAP} py-8 sm:py-10`}>
      <h2 className={SECTION_TITLE}>{t('Im Vergleich', 'Compared')}</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
        <table className="w-full min-w-[32rem] text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-xs text-neutral-500">
              <th className="px-4 py-3 font-medium" />
              <th className="px-3 py-3 text-center font-semibold text-blue-700">Eren Struktogrammer</th>
              <th className="px-3 py-3 text-center font-medium">HuS Struktogrammer</th>
              <th className="px-3 py-3 text-center font-medium">Structorizer</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map(([label, a, b, c]) => (
              <tr key={label}>
                <td className="px-4 py-2.5 text-neutral-700">{label}</td>
                <td className="bg-blue-50/50 px-3 py-2.5"><Mark ok={a} label={a ? yes : no} /></td>
                <td className="px-3 py-2.5"><Mark ok={b} label={b ? yes : no} /></td>
                <td className="px-3 py-2.5"><Mark ok={c} label={c ? yes : no} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-neutral-400">{t('Stand Dezember 2026, nach bestem Wissen. Beide Programme sind gute Werkzeuge mit langer Geschichte.', 'As of December 2026, to the best of our knowledge. Both are good tools with a long history.')}</p>
    </section>
  );
};

/** The desk check: a small animated trace table next to the 3D picture. */
export const DeskCheckSection: React.FC<{ t: T; isDe: boolean; onNavigate: (path: string) => void }> = ({ t, isDe, onNavigate }) => {
  const rows: [string, string, string, string][] = [
    [t('Start', 'start'), '472', '0', t('ja', 'yes')],
    [t('Durchlauf 1', 'pass 1'), '47', '2', t('ja', 'yes')],
    [t('Durchlauf 2', 'pass 2'), '4', '9', t('ja', 'yes')],
    [t('Durchlauf 3', 'pass 3'), '0', '13', t('nein', 'no')],
  ];
  const article = '/blog/tracertabelle-schreibtischtest-struktogramm';
  const articleHref = isDe ? article : `/en${article}`;
  return (
    <section id="schreibtischtest" className="relative scroll-mt-14 overflow-hidden border-b border-neutral-200/80 bg-gradient-to-b from-blue-50/70 via-white to-white py-10 sm:py-14">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-200/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-blue-200/40 blur-3xl" />
      <div className={`${WRAP} relative grid items-center gap-8 lg:grid-cols-2 lg:gap-14`}>
        <div>
          <div className="flex items-center gap-4">
            <img src="/screenshots/desk-3d.webp" width={480} height={480} alt="" className="h-20 w-20 shrink-0 mix-blend-multiply sm:h-24 sm:w-24 lg:hidden" decoding="async" loading="lazy" />
            <div>
              <div className="text-sm font-medium text-blue-700">{t('Neu in 4.0', 'New in 4.0')}</div>
              <h2 className={`${SECTION_TITLE} mt-1`}>{t('Schreibtischtest, Schritt für Schritt', 'Desk check, step by step')}</h2>
            </div>
          </div>
          <p className={`${LEAD} mt-3`}>
            {t(
              'Was macht mein Struktogramm eigentlich? Der Schreibtischtest führt es aus und zeigt nach jedem Kasten die Werte aller Variablen. Mit den Pfeiltasten gehst du vor und zurück, der aktuelle Kasten leuchtet im Struktogramm auf.',
              'What does my structogram actually do? The desk check runs it and shows every variable after each box. Step back and forth with the arrow keys while the current box lights up in the diagram.',
            )}
          </p>
          <ul className="mt-5 grid grid-cols-1 gap-2 text-sm text-neutral-700 sm:grid-cols-2">
            <Row ok>{t('Trace-Tabelle, geänderte Werte fett', 'Trace table, changed values in bold')}</Row>
            <Row ok>{t('Zweige und Schleifendurchläufe benannt', 'Branches and loop passes named')}</Row>
            <Row ok>{t('Eingaben, Ausgabe, Rekursion', 'Input, output, recursion')}</Row>
            <Row ok>{t('Als CSV für Excel speichern', 'Save as CSV for Excel')}</Row>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href="/app?example=notenschnitt" className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
              {t('Ausprobieren', 'Try it')}
            </a>
            <a
              href={articleHref}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(articleHref);
              }}
              className={BTN_SECONDARY}
            >
              {t('So funktioniert ein Schreibtischtest', 'How a desk check works')}
            </a>
          </div>
        </div>

        <div className="relative">
          <img
            src="/screenshots/desk-3d.webp"
            width={480}
            height={480}
            alt=""
            className="pointer-events-none relative z-10 -mb-12 ml-auto mr-6 hidden w-36 animate-[float_7s_ease-in-out_infinite] mix-blend-multiply lg:block xl:w-40"
            decoding="async"
            loading="lazy"
          />
          <div className={`${CARD} relative overflow-hidden p-0 sm:p-0 shadow-lg`}>
            <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs">
              <span className="font-mono font-semibold text-neutral-800">quersumme(472)</span>
              <span className="flex items-center gap-1 font-mono text-neutral-500">
                <kbd className="rounded border border-neutral-300 bg-white px-1.5 font-sans shadow-xs">←</kbd>
                <kbd className="rounded border border-neutral-300 bg-white px-1.5 font-sans shadow-xs">→</kbd>
              </span>
            </div>
            <table className="w-full border-collapse font-mono text-sm">
              <thead>
                <tr className="text-left text-xs text-neutral-500">
                  <th className="whitespace-nowrap px-3 py-2 font-medium sm:px-4">{t('Schritt', 'Step')}</th>
                  <th className="whitespace-nowrap px-3 py-2 font-medium sm:px-4">zahl</th>
                  <th className="whitespace-nowrap px-3 py-2 font-medium sm:px-4">summe</th>
                  <th className="whitespace-nowrap px-3 py-2 font-medium sm:px-4">zahl &gt; 0?</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={r[0]}
                    className="border-t border-neutral-100 motion-safe:animate-[trace-row_8s_infinite]"
                    style={{ animationDelay: `${i * 2}s` }}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 font-sans text-neutral-600 sm:px-4">{r[0]}</td>
                    <td className="px-3 py-2.5 sm:px-4 font-semibold text-neutral-900">{r[1]}</td>
                    <td className="px-3 py-2.5 sm:px-4 font-semibold text-blue-700">{r[2]}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-neutral-600 sm:px-4">{r[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-neutral-200 bg-neutral-950 px-4 py-2.5 font-mono text-xs text-neutral-300">
              <span className="text-neutral-500">{t('Rückgabe', 'Returns')}: </span>13
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};


type LangKey = 'python' | 'java' | 'javascript';

/** The languages a structogram turns into, with the converters' real output for the demo diagram. */
export const LanguagesSection: React.FC<{ t: T; isDe: boolean }> = ({ t, isDe }) => {
  const [lang, setLang] = useState<LangKey>('python');
  const doc = isDe ? DEMO_DIAGRAM_DE : DEMO_DIAGRAM_EN;
  const code = useMemo<Record<LangKey, string>>(
    () => ({
      python: convertDiagramToPython(doc).split('\n\n\nif __name__')[0].trim(),
      java: convertDiagramToJava(doc).trim(),
      javascript: convertDiagramToJavaScript(doc).replace(/\n{3,}/g, '\n\n').trim(),
    }),
    [doc],
  );
  const langs: { key: LangKey; name: string; where: string; file: string }[] = [
    { key: 'python', name: 'Python', where: t('Browser und App', 'Browser and app'), file: 'main.py' },
    { key: 'java', name: 'Java', where: t('Desktop-App', 'Desktop app'), file: 'Main.java' },
    { key: 'javascript', name: 'JavaScript', where: t('Browser und App', 'Browser and app'), file: 'main.js' },
  ];
  const current = langs.find((l) => l.key === lang)!;
  return (
    <section id="programmiersprachen" aria-label={t('Programmiersprachen', 'Programming languages')} className={`${WRAP} scroll-mt-14 py-8 sm:py-10`}>
      <h2 className={SECTION_TITLE}>{t('Ein Struktogramm, drei Programmiersprachen', 'One structogram, three programming languages')}</h2>
      <p className={LEAD}>
        {t(
          'Ein Klick wandelt das Struktogramm in Python, Java oder JavaScript um. Der Code läuft direkt im Programm, auch mit Eingaben.',
          'One click turns the structogram into Python, Java or JavaScript. The code runs right in the app, including input.',
        )}
      </p>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        <div className={`${CARD} lg:col-span-7`}>
          <div role="tablist" aria-label={t('Programmiersprache', 'Programming language')} className="grid grid-cols-3 gap-2">
            {langs.map((l) => (
              <button
                key={l.key}
                type="button"
                role="tab"
                aria-selected={lang === l.key}
                onClick={() => setLang(l.key)}
                className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-sm transition-colors ${
                  lang === l.key ? 'border-blue-500 bg-blue-50 font-semibold ring-1 ring-blue-500' : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                }`}
              >
                <LanguageLogo language={l.key} size={36} />
                {l.name}
                <span className="text-[0.6875rem] font-normal text-neutral-500">{l.where}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 overflow-hidden rounded-xl bg-neutral-900">
            <div className="flex items-center justify-between border-b border-neutral-700 px-4 py-2 font-sans text-xs text-neutral-400">
              <span>{current.file}</span>
              <span className="rounded bg-emerald-600 px-1.5 py-0.5 font-semibold text-white">▶ {t('Ausführen', 'Run')}</span>
            </div>
            <pre className="max-h-80 overflow-auto p-4 font-mono text-[0.8125rem] leading-6 text-neutral-100" data-testid="landing-code">
              <code>{code[lang]}</code>
            </pre>
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            {t('Echte Ausgabe des Umwandlers für das Beispiel-Struktogramm.', 'Real output of the converter for the example structogram.')}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:gap-4 lg:col-span-5">
          <div className={`${CARD} border-blue-200 bg-blue-50/60`}>
            <h3 className="flex items-center gap-2 text-base font-semibold text-neutral-900">
              <Code2 className="h-4 w-4 text-blue-600" />
              {t('Der Code bleibt bei deiner Projektmappe', 'The code stays with your project')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-neutral-700">
              {[
                t('Der Code wird automatisch mit dem Projekt gespeichert: ein Projekt, eine Datei, alles beisammen.', 'The code is saved with the project automatically: one project, one file, everything together.'),
                t('Struktogramm und Code liegen nebeneinander, du wechselst nie zwischen Programmen.', 'Diagram and code sit side by side, you never switch between programs.'),
                t('Jede Sprache hat ihren eigenen Code im Projekt, die Auswahl ändert nichts am Struktogramm.', 'Each language keeps its own code in the project, switching changes nothing in the diagram.'),
                t('Auch der Teilen-Link nimmt den Code mit.', 'The share link carries the code too.'),
              ].map((text) => (
                <li key={text} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <div className={`${CARD} border-dashed`}>
            <div className="flex items-center gap-3">
              <div className="opacity-60 grayscale">
                <LanguageLogo language="csharp" size={40} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-neutral-900">
                  C#{' '}
                  <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-[0.6875rem] font-semibold text-amber-800">{t('Kommt in 4.2', 'Coming in 4.2')}</span>
                </h3>
                <p className="mt-0.5 text-sm text-neutral-600">
                  {t('Der Export nach C# ist für Version 4.2 geplant.', 'Export to C# is planned for version 4.2.')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
