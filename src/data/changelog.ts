export interface ChangelogRelease {
  version: string;
  date: string;
  titleDe: string;
  titleEn: string;
  changesDe: string[];
  changesEn: string[];
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '3.3.0',
    date: '2026-12-06',
    titleDe: 'Eigene Operatoren, Pseudocode-Listen für Englisch & Linux-Downloads',
    titleEn: 'Own operators, pseudocode lists for English & Linux downloads',
    changesDe: [
      'Eigene Operatoren mit Bedeutung: Befehle mit Platzhaltern wie „Setze {name} auf {value}“ anlegen. Umwandlung nach Python, Variablenverfolgung, Prüfung und Vorschläge verstehen sie.',
      'Fertige Pseudocode-Listen für Englisch: Plain English, Cambridge IGCSE & A Level, AQA GCSE, Python-style (OCR, Edexcel), AP Computer Science Principles und IB. Im Onboarding und im Operatoren-Panel wählbar; jede Sprache hat ihre eigene Liste.',
      'Die Struktogramm-Prüfung („Prüfen“, Hinweise am Kasten) läuft jetzt auch auf Englisch, mit englischen Meldungen.',
      '„Sprache anfragen“: Wünsche für weitere Sprachen gehen direkt an den Entwickler (Optionen, Einstellungen, Onboarding und Befehlssuche).',
      'Neue Download-Seite mit allen Installern, jetzt auch für Linux (AppImage, .deb, .rpm) und die Prüfungsversion.',
      'Englische Standardnamen für neue Projekte und Struktogramme.',
    ],
    changesEn: [
      'Own operators with a meaning: create commands with placeholders such as “Set {name} to {value}”. The Python conversion, variable tracking, checks and suggestions understand them.',
      'Ready-made pseudocode lists for English: Plain English, Cambridge IGCSE & A Level, AQA GCSE, Python-style (OCR, Edexcel), AP Computer Science Principles and IB. Pick them in the onboarding or the Operators panel; every language has its own list.',
      'The structogram checks (“Check”, hints on the element) now work in English, with English messages.',
      '“Request a language”: wishes for more languages go straight to the developer (Options, Settings, onboarding and command search).',
      'A new download page with every installer, now including Linux (AppImage, .deb, .rpm) and the Exam Edition.',
      'English default names for new projects and structograms.',
    ],
  },
  {
    version: '3.2.0',
    date: '2026-12-05',
    titleDe: 'Willkommensfenster, neues Startbild & struktogrammer.dev',
    titleEn: 'Welcome window, new start screen & struktogrammer.dev',
    changesDe: [
      'Beim ersten Start richtest du in einem Fenster Design, Größe, Sprache, Prüfhinweise, Startbild, Animationen und in der Desktop-App den Fensterstart ein.',
      'Neues Startbild: wechselnde Struktogramme mit Witzen und Originalzitaten aus der Entwicklung, die letzten drei Dateien und ein Tipp. In großen Fenstern wächst es mit.',
      'Dezente Animationen, zum Beispiel leuchtet ein neu eingefügter Kasten kurz auf. Animationen und Sprüche sind in den Einstellungen abschaltbar.',
      'Prüfungsversion und Prüfungsmodus: ruhiges Startbild ohne Sprüche und Tipps; die Prüfungsversion startet ohne Willkommensfenster.',
      'Neue Adresse: struktogrammer.dev. Alte Links funktionieren weiter.',
      'Frisch eingefügte Fallunterscheidungen und Zählschleifen melden keine unbekannte Variable mehr.',
    ],
    changesEn: [
      'On first start one window sets up appearance, size, language, hints, start screen, animations and, in the desktop app, how the window opens.',
      'New start screen: changing structograms with jokes and real quotes from the making of the app, your last three files and a tip. It grows in large windows.',
      'Gentle animations, for example a newly inserted box lights up briefly. Animations and quotes can be switched off in the settings.',
      'Exam Edition and Exam Mode: a calm start screen without jokes and tips; the Exam Edition starts without the welcome window.',
      'New address: struktogrammer.dev. Old links keep working.',
      'Freshly inserted switch boxes and counting loops no longer report an unknown variable.',
    ],
  },
  {
    version: '3.1.0',
    date: '2026-12-05',
    titleDe: 'Neue Oberfläche, Fehlerhinweise im Struktogramm & Befehlssuche',
    titleEn: 'New interface, structogram hints & command search',
    changesDe: [
      'Neue, aufgeräumte Oberfläche: eine Werkzeugleiste, Export- und Python-Menü, ruhigere Diagrammfenster und ein Startbild für leere Projekte. Beim ersten Start wählst du Hell oder Dunkel.',
      'Fehlerhinweise im Struktogramm: unbekannte Variablen, ungültige Zahlen wie „12f“ und unpassende Datentypen werden unterstrichen und beim Drüberfahren erklärt.',
      '„Prüfen“ zeigt alle Hinweise als Liste und springt zum Kasten. Ohne Prüfungsmodus schaltbar: An, Nur beim Prüfen oder Aus.',
      'Ein Klick auf eine TODO-Zeile im Python-Code führt zum betroffenen Kasten und erklärt, warum er nicht übersetzt wurde.',
      'Befehlssuche mit ⌘K bzw. Strg+K, bis zu sechs Favoriten für die Werkzeugleiste.',
      'Die Symbolleiste beim Tippen verdeckt das Struktogramm nicht mehr, und beim Vergrößern der Programmoberfläche wächst die Schrift mit.',
    ],
    changesEn: [
      'A new, tidier interface: one toolbar, export and Python menus, calmer diagram windows and a start screen for empty projects. On first start you choose light or dark.',
      'Hints in the structogram (German mode): unknown variables, invalid numbers such as “12f” and conflicting data types are underlined and explained on hover.',
      '“Prüfen” lists all hints and jumps to the element. Switchable without Exam Mode: on, only on request, or off.',
      'Clicking a TODO line in the Python code leads to the element and explains why it was not translated.',
      'Command search with ⌘K or Ctrl+K, and up to six favourites in the toolbar.',
      'The symbol bar no longer covers your structogram while typing, and enlarging the interface now enlarges its text.',
    ],
  },
  {
    version: '3.0.0',
    date: '2026-12-02',
    titleDe: 'Python ausführen, eigener Python-Editor & automatische Update-Hinweise',
    titleEn: 'Run Python, built-in Python Editor & automatic update notices',
    changesDe: [
      'Python direkt in der Desktop-App ausführen: Konsole mit Ausgabe, Eingaben über input(), Stopp-Knopf und markierter Fehlerzeile – komplett offline.',
      'Eigener Python-Editor neben dem Struktogramm: mit Autovervollständigung, vergrößerbar oder im eigenen Fenster, im Projekt mitgespeichert. Im Prüfungsmodus startet er leer und ohne Vorschläge.',
      'Bessere Übersetzung nach Python: Ganzzahl-Division, mehrdimensionale Felder, Java-Schreibweisen und neue Formulierungen. Falsche Übersetzungen lassen sich direkt melden.',
      'Die App startet maximiert (in den Einstellungen änderbar), sucht beim Start nach Updates und zeigt nach jedem Update, was neu ist.',
      'Menüs schließen sich beim Klick ins Freie. Python-Umwandlung und -Editor gibt es nur noch in der Desktop-App; Downloads laufen über GitHub. Die Website trägt jetzt das Logo der App.',
    ],
    changesEn: [
      'Run Python right inside the desktop app: console with output, input(), a stop button and the failing line highlighted – fully offline.',
      'A Python editor next to your structogram: with autocompletion, maximisable or in its own window, saved inside the project. In Exam Mode it starts empty and without suggestions.',
      'Better translation to Python: integer division, multi-dimensional arrays, Java notations and new phrasings. Wrong translations can be reported directly.',
      'The app starts maximised (adjustable in the settings), checks for updates at start-up and shows what is new after each update.',
      'Menus close when you click elsewhere. Python conversion and editor are now desktop-only; downloads are served by GitHub. The website now shows the app logo.',
    ],
  },
  {
    version: '2.2.1',
    date: '2026-12-01',
    titleDe: 'App-Identifier-Migration auf app.best-tools.struktogrammer',
    titleEn: 'App Identifier Migration to app.best-tools.struktogrammer',
    changesDe: [
      'Eigene Bundle-IDs für Standard-App (app.best-tools.struktogrammer) und Prüfungsversion (app.best-tools.struktogrammer.exam) inkl. bereinigter Dateizuordnungen und Autoren-Metadaten.',
      'Hinweis für bestehende Desktop-Installationen: Bitte die alte App einmalig deinstallieren und v2.2.1 neu installieren.',
    ],
    changesEn: [
      'Switched both desktop builds to dedicated bundle IDs (app.best-tools.struktogrammer and app.best-tools.struktogrammer.exam) with updated file associations and author metadata.',
      'Note for existing desktop installs: Please uninstall the previous version once and reinstall v2.2.1.',
    ],
  },
  {
    version: '2.2.0',
    date: '2026-12-01',
    titleDe: 'Native Prüfungsversion für Schulen & Klassenarbeiten (macOS & Windows)',
    titleEn: 'Dedicated Native Exam Edition for Schools & Exams (macOS & Windows)',
    changesDe: [
      'Eigene Desktop-App „Eren Struktogrammer Prüfung“ (macOS & Windows) mit eigener App-ID (parallel zur normalen App installierbar) und neuem Download-Bereich unten auf der Startseite.',
      'Prüfungsmodus („! PRÜFUNG“) ist fest aktiviert und in den Programmeinstellungen gesperrt — v2-Assistenten, Python-Code-Umwandler, 24h-Share-Links („Link erstellen/öffnen“), Fehlerberichte und Online-Updates sind vollständig deaktiviert.',
    ],
    changesEn: [
      'Dedicated desktop app "Eren Struktogrammer Prüfung" (macOS & Windows) with its own App ID for side-by-side installation, downloadable from the new section at the bottom of the landing page.',
      'Exam Mode ("! EXAM") is permanently locked on in Settings — v2 assistants, Python converter, 24h share links, bug reports, and online updates are completely disabled.',
    ],
  },
  {
    version: '2.1.0',
    date: '2026-12-01',
    titleDe: 'Struktogramm → Python-Code-Umwandler, In-App-Fehlerberichte & Download-Stats',
    titleEn: 'Structogram → Python Code Converter, In-App Bug Reports & Download Stats',
    changesDe: [
      'Struktogramm → Python-Code-Umwandler (Datei → In Python-Code umwandeln…): Übersetzt einzelne Diagramme oder ganze Projekte inkl. Unterprogrammen 1:1 zu den Schul-Operatoren in lauffähigen Python-3-Code — mit eigenem Syntax-Validator, Warnungsliste bei unübersetzbaren Passagen, Kopieren, .py-Export sowie „Beispiel & Operatoren“-Ansicht. Im Prüfungsmodus komplett deaktiviert.',
      'In-App-Fehlerberichte („Fehler melden“): Neuer Dialog unter Hilfe → Fehler melden… und in der Fußzeile der Startseite zum direkten Senden ohne GitHub-Konto (inkl. Alternativen via E-Mail, GitHub-Issue und Kopieren).',
      'Anonyme Download-Statistiken („Stats“): Erfasst Desktop-Installer-Downloads anonym nach Version und Betriebssystem und zeigt sie im neuen Stats-Dialog in allen Website-Fußzeilen an.',
      'Interaktive v2.0-Showcase-Stage auf der Startseite und statisches Prerendering für alle öffentlichen SEO- und Blog-Seiten.',
    ],
    changesEn: [
      'Structogram → Python Code Converter (File → Convert to Python Code…): Converts single diagrams or full multi-diagram projects into clean, runnable Python 3 matching all school operators — complete with a built-in syntax validator, untranslated-line warnings, copy button, .py export, and an "Example & Operators" view. Automatically disabled in Exam Mode.',
      'In-App Bug Reports ("Report a Bug"): New dialog in the Help menu and landing page footer for sending reports without a GitHub account, with email, GitHub issue, and clipboard fallbacks.',
      'Anonymous Download Statistics ("Stats"): Tracks desktop installer downloads anonymously by version and OS and displays them in a Stats modal from every website footer.',
      'Interactive v2.0 showcase stage on the landing page and build-time static prerendering for all public SEO and blog pages.',
    ],
  },
  {
    version: '2.0.2',
    date: '2026-11-30',
    titleDe: 'Echtes Vektor-Zooming (gestochen scharf bei jedem Zoomlevel)',
    titleEn: 'Crisp Native Vector Zoom at All Zoom Levels',
    changesDe: [
      'Zoom-Schärfe vollständig behoben: Statt CSS transform: scale() skalieren nun SVG viewBox, Schriftgrößen und Fenster-Layout nativ — Diagramme, Texte und Rahmen bleiben bei jedem Zoom (50 % – 250 %) in Chrome, Safari und Desktop-Apps gestochen scharf.',
    ],
    changesEn: [
      'Fixed zoomed rendering sharpness: replaced CSS transform: scale() with native SVG vector sizing and zoomed layout coordinates so diagrams and text remain razor-sharp from 50% to 250% across Chrome, Safari, and desktop apps.',
    ],
  },
  {
    version: '2.0.1',
    date: '2026-11-30',
    titleDe: 'Retina-Schärfe-Fix & großes Prüfungs-Banner oben rechts',
    titleEn: 'Retina Sharpness Fix & Large Top-Right Exam Badge',
    changesDe: [
      'Retina-Schärfe auf macOS / Safari: Bei 100 % Zoom entfällt das CSS-Transform auf dem 3600×2400-Raster und die Diagramm-Ebene wird separat gerendert — gestochen scharfe Diagramme auch nach dem Verschieben.',
      'Prüfungsmodus-Anzeige: Oben rechts über Menü- & Tab-Leiste erscheint nun ein großes, rotes „! PRÜFUNG“-Feld (bzw. „! EXAM“), sodass Lehrkräfte es auch auf kleinen Kachel-Ansichten sofort erkennen.',
    ],
    changesEn: [
      'Retina sharpness on macOS & Safari: Omitted CSS transform on the 3600×2400 backdrop at 100% zoom and isolated the diagram layer so charts stay razor-sharp after panning.',
      'Exam Mode indicator: Displays a large, high-contrast red "! EXAM" banner at the top right across the menu and tab bars for instant visibility in classroom tile views.',
    ],
  },
  {
    version: '2.0.0',
    date: '2026-11-30',
    titleDe: 'Major Release v2.0: Intelligente Autovervollständigung, Variablen-Check & Prüfungsmodus',
    titleEn: 'Major Release v2.0: Smart Auto-Completion, Variable Check & Exam Mode',
    changesDe: [
      'VS-Code-ähnliche Autovervollständigung (DE): Erkennt scope-genau Parameter, deklarierte Variablen, Schleifenzähler, Datentypen, Operatoren (inkl. Ketten wie „Deklaration und Initialisierung und Aufruf:“) und andere Struktogramm-Funktionen im Projekt — mit farblich getrennten Badges, Ctrl+Leertaste und wahlweise Tab- oder Enter-Übernahme.',
      'Word-Style Smart-Lowercase: Formatiert versehentlich großgeschriebene Variablennamen beim Tippen automatisch klein (schützt Strings, Operatoren, Datentypen & Konstanten) und bietet 1-Klick-„Groß behalten“.',
      'Struktogramm-Check (Live-Warnung): Markiert unbekannte bzw. noch nicht deklarierte Variablen dezent am Element mit „!“ und während des Tippens.',
      'Prüfungsmodus („Prüfung“): Ein Klick in den Programmeinstellungen schaltet alle v2-Assistenten (Suggestions, Smart-Lowercase, Variablen-Check) ab und zeigt für Lehrkräfte klar sichtbar „PRÜFUNG“ oben rechts an.',
      'Tabellen-Kopfzeile (z. B. „Hauptprogramm“) direkt per Doppelklick inklusive Parameterliste editierbar.',
      'Ruhige Kamera beim Anlegen neuer Struktogramme + volle iPad-/Touch-Unterstützung zum Verschieben, Skalieren und Pannen sowie schlaue Popup-Positionierung.',
    ],
    changesEn: [
      'VS Code-style context-aware auto-completion (German mode): Tracks parameters, declared variables, loop counters, data types, operators, and callable project structograms with color-coded badges, Ctrl+Space trigger, and configurable Tab vs. Enter acceptance.',
      'Word-style Smart Lowercase: Automatically lowercases accidentally capitalized variable names while protecting strings, types, operators, and constants, with 1-click "Keep uppercase".',
      'Structogram Check (live warnings): Subtly highlights unknown or undeclared variables directly on nodes and while typing.',
      'Exam Mode ("Exam"): Single checkbox disables all v2 assistant features for classroom exams and displays a clear "EXAM" badge at the top right.',
      'Diagram table header (e.g. "Hauptprogramm" and parameter signature) is now directly editable via double-click.',
      'Fixed camera jump when adding new diagrams, improved popup placement, and added full iPad/tablet pointer-event touch support.',
    ],
  },
  {
    version: '1.2.4',
    date: '2026-11-27',
    titleDe: 'Fallunterscheidungs-Layout, Undo & Datenschutz bei Share-Links',
    titleEn: 'Switch Layout, Undo & Share-Link Privacy Fixes',
    changesDe: [
      'Fallunterscheidung (Switch-Case): Kopfbereich wächst dynamisch mit, damit Fall-Beschriftungen nicht mehr mit der Diagonale überlappen.',
      'Umbenennen von Switch-Case-Zweigen wird nun sauber in der Undo/Redo-Historie erfasst.',
      'Share-Links entfernen beim Erstellen und Öffnen gespeicherte lokale Dateipfade, sodass keine Benutzernamen geleakt oder fremde Pfade überschrieben werden.',
      'Bestätigungsdialoge bei ungespeicherten Änderungen nutzen in der Desktop-App durchgängig native Systemdialoge.',
    ],
    changesEn: [
      'Switch-Case headers dynamically grow so case labels no longer overlap diagonal lines.',
      'Editing Switch-Case branch labels now records clean Undo/Redo history entries.',
      'Share links strip local file paths on creation and import, preventing path leaks and accidental overwrites.',
      'Unsaved-changes prompts now consistently use native desktop confirmation dialogs.',
    ],
  },
  {
    version: '1.2.3',
    date: '2026-11-21',
    titleDe: '24h-Link-Teilen (Ende-zu-Ende-verschlüsselt)',
    titleEn: '24h Encrypted Share Links',
    changesDe: [
      'Unter „Datei“ gibt es nun „Link erstellen (24h)…“ und „Link öffnen…“ zum schnellen Teilen von Struktogrammen im Unterricht.',
      'Projekte werden vor dem Upload Ende-zu-Ende mit AES-GCM verschlüsselt und nach maximal 24 Stunden automatisch vom Server gelöscht.',
      'Geteilte Links (#s=...) öffnen beim Aufruf direkt im Editor — in einem unbenutzten Tab oder als neuer Tab.',
    ],
    changesEn: [
      'Added "Create Share Link (24h)…" and "Open Share Link…" under File for quick classroom sharing.',
      'Projects are end-to-end encrypted with AES-GCM before upload and automatically deleted from the server after 24 hours.',
      'Opening a shared link (#s=...) launches directly into the editor, replacing an unused tab or opening a new tab.',
    ],
  },
  {
    version: '1.2.2',
    date: '2026-11-21',
    titleDe: 'Signierter Tauri-Updater & Universal-Build',
    titleEn: 'Signed Tauri Updater & Universal macOS Build',
    changesDe: [
      'Umstieg auf das offizielle Tauri-Updater-Plugin mit kryptografischer Signaturprüfung und GitHub Releases (latest.json).',
      'Update-Dialog zeigt nun Download-Fortschritt an und warnt vor dem Neustart bei ungespeicherten Änderungen.',
      'macOS-Desktop-App wird als Universal-Binary (Apple Silicon & Intel) gebaut; Windows aktualisiert nahtlos im Hintergrund.',
    ],
    changesEn: [
      'Migrated to the official Tauri Updater plugin with cryptographic signature verification via GitHub Releases (latest.json).',
      'Update modal now displays download progress and warns about unsaved changes before relaunching.',
      'macOS desktop app is now built as a Universal binary (Apple Silicon & Intel); Windows updates seamlessly via the plugin.',
    ],
  },
  {
    version: '1.2.1',
    date: '2026-11-21',
    titleDe: 'macOS-Fenster, Zuletzt verwendet & Tab-Verhalten',
    titleEn: 'macOS Window Close, Recent Files & Tab Replacement',
    changesDe: [
      'macOS-App lässt sich wieder zuverlässig über das rote Schließen-Symbol (×) schließen; Bestätigungsdialog nutzt nun native Desktop-Dialoge.',
      '„Zuletzt verwendet“ wird jetzt direkt beim Öffnen/Speichern gespeichert und über das Rust-Backend zuverlässig von jedem Dateipfad geladen.',
      'Beim Öffnen eines Struktogramms oder Projekts wird ein unbenutzter, unveränderter Standard-Tab direkt ersetzt statt einen leeren Tab offen zu lassen.',
    ],
    changesEn: [
      'Fixed closing the macOS app via the window close button (×) by granting window destroy permissions and using native confirmation dialogs.',
      'Recent Files are now persisted immediately on open/save and loaded reliably from any path via the Rust backend.',
      'Opening a diagram or project now replaces an unused, unmodified initial tab instead of leaving an empty tab behind.',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-11-21',
    titleDe: 'Stabilitäts- & Bugfix-Release',
    titleEn: 'Stability & Bugfix Release',
    changesDe: [
      '1-Klick-Screenshot in die Zwischenablage repariert (XML-Header im SVG-Combine sauber übersprungen).',
      'Browser-Speichern aus „Zuletzt verwendet“ fällt sauber auf den Speichern-Dialog zurück; eindeutige Handle-Keys verhindern Dateinamens-Konflikte.',
      'Robustes Laden & Normalisieren beschädigter Projekt-/Diagramm-Dateien sowie automatische Auflösung doppelter IDs.',
      'Undo/Redo behält den gespeicherten Dateipfad und .xml-Dateien werden korrekt als XML gespeichert.',
      'Open-Source- & Gatekeeper-/SmartScreen-Hinweis-Popup bei Desktop-Downloads ergänzt.',
    ],
    changesEn: [
      'Fixed 1-click clipboard screenshot by properly stripping outer XML declarations before merging SVGs.',
      'Browser saving from Recent Files cleanly falls back to Save As dialog; unique handle keys prevent filename collisions.',
      'Added recursive node normalization for malformed files and automatic deduplication of duplicate diagram/file IDs.',
      'Undo/Redo now preserves saved file paths, and .xml files save as XML instead of JSON.',
      'Added open-source transparency & Gatekeeper/SmartScreen notice modal for desktop downloads.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-11-17',
    titleDe: 'Native Menüs, UI-Zoom & In-App-Updater',
    titleEn: 'Native Menus, UI Zoom & Self-Updater',
    changesDe: [
      'macOS nutzt jetzt eine echte deutsche System-Menüleiste; unter Windows/Linux wird die doppelte Systemleiste ausgeblendet.',
      'UI- / Programmzoom (80 % – 140 %) unter Ansicht sowie direktes In-App-Update unter Hilfe (Desktop).',
      'Schließen-Warnung bei ungespeicherten Änderungen + Sternchen (*) im Tab und „Zuletzt verwendet“-Untermenü.',
      'Eigene Operatoren zusätzlich zur BW-Abitur-Liste v2.2 anlegbar.',
      'Helle DIN-66261-Landingpage mit SEO-Unterseiten (/din-66261, /operatorenliste-abitur, /hus-struktogrammer-alternative, /faq).',
    ],
    changesEn: [
      'Added native German macOS system menu bar and removed duplicate system menu bar on Windows/Linux.',
      'Added global UI zoom (80%–140%) under View and built-in desktop self-updater under Help.',
      'Added unsaved-changes close warnings, tab dirty asterisk (*), and Recent Files submenu.',
      'Added support for saving custom user operators alongside the standard operator list.',
      'Added light DIN 66261 landing page with bilingual DE/EN support and dedicated SEO subpages.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-11-17',
    titleDe: 'Erstveröffentlichung',
    titleEn: 'Initial Release',
    changesDe: [
      'Kompletter Nachbau des HuS Struktogrammers mit allen 7 DIN-66261-Elementen.',
      'Multi-Projekt-Tabs mit freier 2D-Arbeitsfläche, Raster-Anordnung, Dark/Light Mode und lokalen Schriftarten.',
      'Export als SVG, PNG (1x/2x/3x), PDF/Druck sowie .stgp, .stgr und Structorizer .nsd.',
    ],
    changesEn: [
      'Complete modern reimplementation of HuS Struktogrammer with all 7 DIN 66261 elements.',
      'Multi-project tabs with bounded 2D workspace, grid arrangement, Dark/Light Mode, and bundled local fonts.',
      'Export to SVG, PNG (1x/2x/3x), Print/PDF, plus .stgp, .stgr, and Structorizer .nsd.',
    ],
  },
];
