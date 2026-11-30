import type { BlogPost } from './blogPosts';

export const BLOG_POSTS_PART_4: BlogPost[] = [
  {
    slug: 'struktogrammer-v2-neuheiten-ueberblick',
    date: '2026-11-30',
    readTimeMin: 6,
    category: 'guide',
    categoryDe: 'Release & Neuheiten',
    categoryEn: 'Release & Features',
    keywordsDe: ['Eren Struktogrammer v2.0', 'Struktogramm IntelliSense', 'Prüfungsmodus Struktogramm'],
    keywordsEn: ['Eren Struktogrammer v2.0', 'structogram autocomplete', 'exam mode structogram'],
    titleDe: 'Eren Struktogrammer v2.0: Alle neuen Features im großen Überblick',
    titleEn: 'Eren Struktogrammer v2.0: Complete Overview of New Features',
    metaTitleDe: 'Eren Struktogrammer v2.0 – IntelliSense, Live-Check & Prüfungsmodus',
    metaTitleEn: 'Eren Struktogrammer v2.0 – Smart Completion, Variable Check & Exam Mode',
    metaDescriptionDe:
      'Alle Neuerungen in Version 2.0: VS-Code-Autovervollständigung, Scope-Variablen-Tracking, Word-Style Smart-Lowercase, Struktogramm-Check, Prüfungsmodus und iPad-Touch.',
    metaDescriptionEn:
      'Discover what is new in Eren Struktogrammer v2.0: smart context auto-completion, live variable checks, Exam Mode, inline header editing, and full iPad touch support.',
    excerptDe:
      'Version 2.0 macht den DIN-66261-Editor so intelligent wie eine moderne IDE — und lässt sich für Klausuren mit einem Klick in den Prüfungsmodus schalten.',
    excerptEn:
      'Version 2.0 brings IDE-grade context awareness to DIN 66261 structograms while adding a 1-click Exam Mode for classrooms.',
    exampleDiagram: {
      id: 'blog-v2-abo',
      name: 'Hauptprogramm',
      x: 40,
      y: 40,
      width: 480,
      zIndex: 1,
      nodes: [
        { id: 'v2-1', type: 'sequence', text: 'Deklaration und Initialisierung: monatspreis als Dezimalzahl = 12.50' },
        { id: 'v2-2', type: 'sequence', text: 'Deklaration und Einlesen: laufzeit als Ganzzahl' },
        { id: 'v2-3', type: 'subroutine', text: 'Deklaration und Initialisierung und Aufruf: kosten als Dezimalzahl = abo_berechnen(laufzeit, monatspreis)' },
        { id: 'v2-4', type: 'sequence', text: 'Ausgabe: "Gesamtkosten: " + kosten' },
      ],
    },
    sectionsDe: [
      {
        heading: 'Was ist neu in Struktogrammer v2.0?',
        paragraphs: [
          'Mit Version 2.0 wächst Strukto Online vom reinen Zeichenwerkzeug zum mitdenkenden Algorithmus-Editor. Alle neuen Assistenten laufen zu 100 % lokal im Browser oder in der Desktop-App.',
        ],
        bullets: [
          'VS-Code-Autovervollständigung (DE): Kontextsensitive Vorschläge für Operatoren, Typen, Parameter, Variablen und Projekt-Funktionen.',
          'Scope-genaues Variablen-Tracking: Parameter aus dem Tabellenkopf sowie lokale Variablen aus Sequenzen, Zweigen und Schleifen werden automatisch erkannt.',
          'Word-Style Smart-Lowercase: Versehentlich großgeschriebene Variablennamen werden beim Tippen kleingeschrieben — inklusive 1-Klick-„Groß behalten“.',
          'Struktogramm-Check: Live-Warnung (!), sobald eine undeklarierte oder falsch geschriebene Variable verwendet wird.',
          'Prüfungsmodus: Ein Klick schaltet alle v2-Assistenten ab und blendet oben rechts deutlich „PRÜFUNG“ ein.',
          'iPad-Touch, feste Kamera & Direkt-Titel-Edit: Flüssiges Arbeiten per Touch und direktes Umbenennen der Tabellen-Kopfzeile per Doppelklick.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Highlights of Version 2.0',
        paragraphs: [
          'Version 2.0 brings smart variable tracking, live undeclared-variable checks, full iPad pointer touch support, inline diagram title editing, and a clean Exam Mode — all running 100% locally.',
        ],
      },
    ],
  },
  {
    slug: 'vs-code-autovervollstaendigung-struktogramm',
    date: '2026-11-30',
    readTimeMin: 6,
    category: 'guide',
    categoryDe: 'v2.0 Praxis-Guide',
    categoryEn: 'v2.0 Practical Guide',
    keywordsDe: ['Autovervollständigung Struktogramm', 'Tab Vervollständigung Strukto', 'BW Operatoren Autocomplete'],
    keywordsEn: ['structogram autocomplete', 'Tab vs Enter completion'],
    titleDe: 'VS-Code-Autovervollständigung im Struktogramm: Schneller tippen mit Tab & Enter',
    titleEn: 'VS Code-Style Auto-Completion in Structograms: Fast Authoring with Tab & Enter',
    metaTitleDe: 'Autovervollständigung im Struktogramm – Anleitung für v2.0',
    metaTitleEn: 'Smart Auto-Completion Guide – Eren Struktogrammer v2.0',
    metaDescriptionDe:
      'So nutzt du die neue phasenabhängige Autovervollständigung im Struktogrammer: Operatoren verketten, Datentypen wählen, Variablen per Tab einfügen und Ctrl+Leertaste nutzen.',
    metaDescriptionEn:
      'Learn how phase-aware auto-completion speeds up structogram writing with color-coded badges, Ctrl+Space trigger, and Tab/Enter preferences.',
    excerptDe:
      'Tippe „Dek“, drücke Tab, vergib den Namen, wähle den Datentyp — Version 2.0 führt dich flüssig durch komplette BW-Operatoren.',
    excerptEn:
      'Type an operator prefix, press Tab, enter the variable name, and pick the data type cleanly in sequence.',
    sectionsDe: [
      {
        heading: 'Phasen-genaue Vorschläge mit Farb-Badges',
        paragraphs: [
          'Das Vorschlagsmenü unterscheidet farblich zwischen Operatoren (Indigo), Parametern (Orange), Variablen (Grün), Funktionen (Lila), Datentypen (Cyan), Schleifenzählern (Amber) und Syntax-Schlüsselwörtern (Grau).',
          'Bei einer Deklaration schlägt dir der Editor nach dem Variablennamen gezielt „als“ und die Standard-Datentypen (Ganzzahl, Dezimalzahl, Zeichenkette, Wahrheitswert) vor — ohne jemals unpassende Operatoren wie erneut „Deklaration:“ anzuzeigen.',
        ],
        table: {
          headers: ['Kürzel / Taste', 'Wirkung im Editor'],
          rows: [
            ['Tab', 'Übernimmt immer den ausgewählten Vorschlag'],
            ['Enter', 'Bestätigt das Feld (oder übernimmt optional auch den Vorschlag, siehe Einstellungen)'],
            ['Pfeil ↑ / ↓', 'Wechselt durch die Vorschläge im Menü'],
            ['Ctrl + Leertaste', 'Öffnet das Vorschlagsmenü jederzeit manuell wieder'],
            ['Esc', 'Schließt das Popup ohne Änderung'],
          ],
        },
      },
    ],
    sectionsEn: [
      {
        heading: 'Color-Coded Context Suggestions',
        paragraphs: [
          'Color-coded badges distinguish operators, parameters, local variables, project functions, data types, and loop counters. You can configure in Settings whether Enter finishes editing directly or also accepts the highlighted suggestion.',
        ],
      },
    ],
  },
  {
    slug: 'variablen-tracking-und-gueltigkeitsbereich',
    date: '2026-11-30',
    readTimeMin: 6,
    category: 'guide',
    categoryDe: 'v2.0 Praxis-Guide',
    categoryEn: 'v2.0 Practical Guide',
    keywordsDe: ['Variablen Scope Struktogramm', 'Gültigkeitsbereich Schleife Verzweigung', 'Parameter erkennen'],
    keywordsEn: ['variable scope structogram', 'loop counter scope'],
    titleDe: 'Scope & Variablen-Tracking: Parameter, Zweige und Schleifenzähler richtig verstehen',
    titleEn: 'Scope & Variable Tracking: Understanding Parameters, Branches, and Loops',
    metaTitleDe: 'Variablen-Scope im Struktogramm – Parameter, Schleifen & Zweige',
    metaTitleEn: 'Variable Scope in Structograms – Parameters, Branches & Loops',
    metaDescriptionDe:
      'Welche Variablen sind an welcher Stelle im Struktogramm sichtbar? Alles über Funktionsparameter, Schleifenvariablen und bedingte Zweige.',
    metaDescriptionEn:
      'Learn how Eren Struktogrammer v2.0 tracks parameters, branch assignments, and loop counters accurately by scope.',
    excerptDe:
      'Eine Zählvariable gehört nur in ihre Schleife, ein Parameter gilt in der gesamten Funktion — genau so arbeitet das Scope-Tracking in v2.0.',
    excerptEn:
      'A loop counter only exists inside its loop body while diagram parameters stay visible across the entire function.',
    exampleDiagram: {
      id: 'blog-v2-scope',
      name: 'rabattBerechnen(betrag, istMitglied)',
      x: 40,
      y: 40,
      width: 480,
      zIndex: 1,
      nodes: [
        { id: 'sc-1', type: 'sequence', text: 'Deklaration und Initialisierung: rabatt als Dezimalzahl = 0' },
        {
          id: 'sc-2',
          type: 'if',
          text: 'istMitglied == wahr',
          trueLabel: 'wahr',
          falseLabel: 'falsch',
          thenBranch: [{ id: 'sc-2t', type: 'sequence', text: 'Zuweisung: rabatt = betrag * 0.1' }],
          elseBranch: [{ id: 'sc-2e', type: 'sequence', text: 'Zuweisung: rabatt = 0' }],
        },
        { id: 'sc-3', type: 'sequence', text: 'Rückgabe: betrag - rabatt' },
      ],
    },
    sectionsDe: [
      {
        heading: 'So ermittelt der Struktogrammer den Kontext',
        paragraphs: [
          'Beim Bearbeiten eines Blocks läuft die Scope-Analyse rückwärts bis an den Anfang deines Struktogramms. Parameter aus der Kopfzeile (z. B. abo_berechnen(p_monate, p_preis)) stehen von Zeile 1 an mit orangem Param-Badge bereit.',
          'Zählvariablen einer for-Schleife sind nur innerhalb des Schleifenkörpers sichtbar; bei einer fußgesteuerten do-while-Schleife kennt die Bedingung am Ende automatisch auch Variablen, die im Schleifenkörper eingelesen wurden.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'How Context Scope Works',
        paragraphs: [
          'Scope resolution walks up to the edited node: parameters apply globally inside the function, branch assignments become visible after the branch block, and for-loop counters stay confined to their loop body.',
        ],
      },
    ],
  },
  {
    slug: 'smart-lowercase-variablennamen-formatieren',
    date: '2026-11-30',
    readTimeMin: 4,
    category: 'guide',
    categoryDe: 'v2.0 Praxis-Guide',
    categoryEn: 'v2.0 Practical Guide',
    keywordsDe: ['Variablennamen kleinschreiben', 'Smart Lowercase Struktogramm', 'CamelCase Informatik'],
    keywordsEn: ['smart lowercase variables', 'keep uppercase identifier'],
    titleDe: 'Word-Style Smart-Lowercase: Variablennamen automatisch richtig kleinschreiben',
    titleEn: 'Word-Style Smart Lowercase: Clean Variable Casing While Typing',
    metaTitleDe: 'Smart-Lowercase im Struktogrammer – Variablen automatisch kleinschreiben',
    metaTitleEn: 'Word-Style Smart Lowercase in Eren Struktogrammer',
    metaDescriptionDe:
      'Warum Tablet-Tastaturen und schnelle Eingaben Variablen oft großschreiben und wie Smart-Lowercase mit „Groß behalten“ sauber hilft.',
    metaDescriptionEn:
      'Avoid accidental uppercase variables on tablets and keyboards with Word-style Smart Lowercase and 1-click Keep Uppercase.',
    excerptDe:
      'Auf iPad & Co. macht die Autokorrektur aus „preis“ schnell „Preis“. Smart-Lowercase korrigiert genau dort, wo es Sinn ergibt.',
    excerptEn:
      'Onscreen keyboards often capitalize the first letter of variables. Smart Lowercase cleans up identifiers while sparing strings and constants.',
    sectionsDe: [
      {
        heading: 'Was wird kleingeschrieben — und was bewusst geschützt?',
        paragraphs: [
          'Smart-Lowercase greift bei Deklarationen, Zuweisungen und bekannten Variablen. Gleichzeitig bleiben Operatoren vor dem Doppelpunkt (Deklaration:, Ausgabe:), Datentypen nach „als“, Texte in Anführungszeichen sowie ALL_CAPS-Konstanten wie MWST unangetastet.',
          'Möchtest du einen Bezeichner doch einmal großschreiben (z. B. KundenNr), genügt ein Klick auf „Groß behalten“ direkt unter dem Eingabefeld.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Smart Protection for Constants, Types, and Strings',
        paragraphs: [
          'Smart Lowercase skips operators before colons, data types after "als", quoted strings, and ALL_CAPS constants, and remembers any word where you click "Keep uppercase".',
        ],
      },
    ],
  },
  {
    slug: 'struktogramm-check-unbekannte-variablen-erkennen',
    date: '2026-11-30',
    readTimeMin: 5,
    category: 'exam',
    categoryDe: 'Prüfung & Fehlercheck',
    categoryEn: 'Exam & Validation',
    keywordsDe: ['Struktogramm prüfen', 'unbekannte Variable erkennen', 'Tippfehler Struktogramm finden'],
    keywordsEn: ['structogram variable check', 'undeclared variable warning'],
    titleDe: 'Struktogramm-Check: Undeklarierte Variablen & Tippfehler sofort erkennen',
    titleEn: 'Structogram Check: Catch Undeclared Variables and Typos Early',
    metaTitleDe: 'Struktogramm-Check – Unbekannte Variablen automatisch erkennen',
    metaTitleEn: 'Structogram Variable Check – Spot Typos Live',
    metaDescriptionDe:
      'Mit dem optionalen Struktogramm-Check siehst du sofort über ein kleines !-Symbol, wenn eine Variable vor ihrer Deklaration oder mit Tippfehler genutzt wird.',
    metaDescriptionEn:
      'Enable Structogram Check in Settings to highlight undeclared variables and identifier typos cleanly without interrupting your flow.',
    excerptDe:
      'Aus „monatspreis“ wurde versehentlich „monatspreiss“? Ein dezentes !-Badge warnt dich sofort direkt an der betroffenen Zeile.',
    excerptEn:
      'Accidentally misspelled a variable name? A subtle warning badge flags undeclared identifiers right on the block and while typing.',
    sectionsDe: [
      {
        heading: 'Wie funktioniert der Live-Check?',
        paragraphs: [
          'Sobald der Struktogramm-Check in den Programmeinstellungen aktiv ist (Standard bei deutscher Sprache), prüft die Engine Ausdrücke in Ausgabe:, Rückgabe:, Zuweisung:, Bedingungen und Funktionsaufrufen gegen alle bis dahin bekannten Variablen und Projekt-Funktionen.',
          'Reine Text-Prosa ohne Operatoren („Hallo Welt“) oder Platzhalter („Anweisung“) lösen bewusst keine Fehlalarme aus.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Zero-Noise Validation',
        paragraphs: [
          'Structogram Check ignores quoted strings, placeholders, and free-text prose while flagging genuine undeclared identifiers in assignments, outputs, returns, calls, and conditions.',
        ],
      },
    ],
  },
  {
    slug: 'pruefungsmodus-schule-abitur-klausuren',
    date: '2026-11-30',
    readTimeMin: 5,
    category: 'exam',
    categoryDe: 'Schule & Klausuren',
    categoryEn: 'School & Exams',
    keywordsDe: ['Prüfungsmodus Struktogramm', 'Informatik Klausur Modus', 'Struktogramm ohne Autocomplete'],
    keywordsEn: ['structogram exam mode', 'disable autocomplete for tests'],
    titleDe: 'Prüfungsmodus im Unterricht: Klausuren ohne Hilfen und mit „PRÜFUNG“-Anzeige',
    titleEn: 'Exam Mode for Schools: Clean Tests Without Assistant Hints',
    metaTitleDe: 'Prüfungsmodus im Struktogrammer – Ideal für Schule & Abitur',
    metaTitleEn: 'Exam Mode in Eren Struktogrammer – Proctored Classroom Tests',
    metaDescriptionDe:
      'So aktivierst du den Prüfungsmodus in den Programmeinstellungen: Alle v2-Hilfen werden gesperrt und oben rechts erscheint für Lehrkräfte klar sichtbar „PRÜFUNG“.',
    metaDescriptionEn:
      'Enable Exam Mode to turn off suggestions, smart lowercase, and variable checks while showing a visible EXAM badge in the top-right bar.',
    excerptDe:
      'In Klassenarbeiten sollen Schülerinnen und Schüler selbst wissen, welche Variablen es gibt. Der Prüfungsmodus stellt exakt das sicher.',
    excerptEn:
      'During exams, students should write structograms independently. Exam Mode disables all v2 helpers and clearly signals Exam status top-right.',
    sectionsDe: [
      {
        heading: 'Volle Kontrolle für Lehrkräfte im Computerraum',
        paragraphs: [
          'Unter „Optionen → Programmeinstellungen… → Allgemein“ findet sich die Checkbox „Prüfungsmodus aktivieren“. Ist sie gesetzt, sind Autovervollständigung, Smart-Lowercase und Variablen-Check sofort deaktiviert und die zugehörigen Felder gesperrt.',
          'Gleichzeitig erscheint oben rechts in der Menüleiste ein gut erkennbares „PRÜFUNG“-Badge, sodass Aufsichtspersonen schon beim Vorbeigehen den aktiven Klausurmodus erkennen.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Built for Classroom Supervision',
        paragraphs: [
          'Turning on Exam Mode in Application Settings locks out suggestions and variable checks and places an unmistakable EXAM pill in the top-right corner.',
        ],
      },
    ],
  },
  {
    slug: 'unterprogramme-und-funktionen-mit-parametern',
    date: '2026-11-30',
    readTimeMin: 6,
    category: 'guide',
    categoryDe: 'Anleitung & Beispiele',
    categoryEn: 'Guide & Examples',
    keywordsDe: ['Unterprogramm Struktogramm Parameter', 'Funktion Struktogramm Beispiel', 'Rückgabe Wert'],
    keywordsEn: ['subroutine structogram parameters', 'function return value structogram'],
    titleDe: 'Funktionen & Unterprogramme mit Parametern sauber entwerfen (Abo-Rechner)',
    titleEn: 'Designing Functions and Subroutines with Parameters cleanly (Subscription Example)',
    metaTitleDe: 'Funktionen & Parameter im Struktogramm – Praxisbeispiel Abo-Rechner',
    metaTitleEn: 'Functions & Parameters in Structograms – Practical Example',
    metaDescriptionDe:
      'Wie man ein Hauptprogramm und eine Funktion mit Parameterliste auf derselben Arbeitsfläche verknüpft und als Unterprogramm aufruft.',
    metaDescriptionEn:
      'See how a main structogram calls a parameterized helper structogram cleanly on the same 2D workspace.',
    excerptDe:
      'Mehrere Struktogramme nebeneinander auf einer Arbeitsfläche: So rufst du eine eigene Funktion mit Parametern und Rückgabewert sauber auf.',
    excerptEn:
      'Place a main program and helper functions side by side on the canvas and invoke them with typed parameters and return values.',
    exampleDiagram: {
      id: 'blog-v2-fn-abo',
      name: 'abo_berechnen',
      parameterList: 'p_monate, p_monatspreis, p_aktivierung',
      x: 40,
      y: 40,
      width: 480,
      zIndex: 1,
      nodes: [
        {
          id: 'ab-1',
          type: 'sequence',
          text: 'Deklaration und Initialisierung: kosten als Dezimalzahl = (p_aktivierung + p_monatspreis * p_monate) * 1.10',
        },
        { id: 'ab-2', type: 'sequence', text: 'Rückgabe: kosten' },
      ],
    },
    sectionsDe: [
      {
        heading: 'Schritt-für-Schritt vom Hauptprogramm zur Funktion',
        paragraphs: [
          'Lege auf der freien Arbeitsfläche einfach ein zweites Struktogramm an und trage im Tabellenkopf direkt die Parameter ein, etwa abo_berechnen(p_monate, p_monatspreis, p_aktivierung).',
          'Im Hauptprogramm erkennt die Autovervollständigung sofort deinen Funktionsnamen samt Parameterliste — sowohl beim normalen „Aufruf:“ als auch im Unterprogramm-Kasten.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Modular Structograms Side by Side',
        paragraphs: [
          'Create a second diagram on the 2D canvas and define its parameters in the header. Every structogram in the project automatically appears in subroutine call suggestions.',
        ],
      },
    ],
  },
  {
    slug: 'struktogramm-auf-dem-ipad-und-tablet',
    date: '2026-11-30',
    readTimeMin: 5,
    category: 'guide',
    categoryDe: 'Tablet & Schule',
    categoryEn: 'Tablet & School',
    keywordsDe: ['Struktogramm iPad', 'Struktogrammer Touch', 'Tablet Informatik App'],
    keywordsEn: ['structogram iPad touch', 'tablet Nassi-Shneiderman editor'],
    titleDe: 'Struktogramme auf dem iPad & Tablet: Touch-Steuerung und Tipps für iPadOS',
    titleEn: 'Structograms on iPad & Tablets: Touch Gestures and iPadOS Tips',
    metaTitleDe: 'Struktogramm am iPad zeichnen – Touch & Drag in v2.0',
    metaTitleEn: 'Creating Structograms on iPad – Full Pointer & Touch Support',
    metaDescriptionDe:
      'Ab Version 2.0 lassen sich Struktogramm-Fenster, Größe, Schrift-Skalierung und Arbeitsfläche auch am iPad direkt per Finger oder Apple Pencil verschieben.',
    metaDescriptionEn:
      'Version 2.0 upgrades all drag, resize, scale, and canvas panning controls to Pointer Events so everything works smoothly on iPad and Android tablets.',
    excerptDe:
      'In iPad-Klassen fehlte oft das Verschieben von Diagrammen per Finger. Mit v2.0 reagieren Titelleiste, Ecken und Canvas nativ auf Touch.',
    excerptEn:
      'Drag windows, resize diagram widths, and pan across the workspace seamlessly on iPadOS with native Pointer Events.',
    sectionsDe: [
      {
        heading: 'Volle Pointer-Events statt reiner Maus-Events',
        paragraphs: [
          'Alle Fenster-Titelleisten, Größen-Anfasser (rechts, unten, Ecke) sowie das Pannen der Arbeitsfläche nutzen jetzt einheitliche Pointer Events mit sauberem Pointer-Capture.',
          'Durch Deaktivieren der Browser-Autokorrektur im Inline-Editor bleiben Variablennamen auch auf der Bildschirmtastatur exakt so klein geschrieben, wie du sie eingibst.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Unified Touch & Pencil Workflow',
        paragraphs: [
          'Window dragging, proportional scaling, and workspace panning now capture pointer events directly with touch-action safeguards, making iPadOS and Surface tablets first-class citizens.',
        ],
      },
    ],
  },
  {
    slug: 'tabellenkopf-und-parameter-direkt-bearbeiten',
    date: '2026-11-30',
    readTimeMin: 4,
    category: 'guide',
    categoryDe: 'v2.0 Praxis-Guide',
    categoryEn: 'v2.0 Practical Guide',
    keywordsDe: ['Struktogramm Titel ändern', 'Parameterliste bearbeiten', 'Hauptprogramm umbenennen'],
    keywordsEn: ['edit structogram header', 'diagram parameter list'],
    titleDe: 'Tabellenkopf & Parameter per Doppelklick direkt im Struktogramm bearbeiten',
    titleEn: 'Edit Structogram Header Titles and Parameters Inline via Double-Click',
    metaTitleDe: 'Struktogramm-Kopfzeile per Doppelklick bearbeiten – Anleitung',
    metaTitleEn: 'Inline Header & Parameter Editing in Eren Struktogrammer',
    metaDescriptionDe:
      'Wie du in Version 2.0 direkt auf „Hauptprogramm“ in der Tabelle doppelklickst, um Namen und Parameterliste sofort anzupassen.',
    metaDescriptionEn:
      'Double-click the structogram header cell directly inside the table to edit both the function name and parameter list in place.',
    excerptDe:
      'Kein Umweg mehr über das Kontextmenü: Doppelklicke einfach direkt auf die oberste Zeile im Struktogramm.',
    excerptEn:
      'Skip right-click dialogs: double-click the top header cell of any structogram to rename it or add parameters directly.',
    sectionsDe: [
      {
        heading: 'Name und Parameter in einem Zug ändern',
        paragraphs: [
          'Doppelklickst du direkt auf den Diagrammkopf (z. B. „Hauptprogramm“), öffnet sich an genau dieser Stelle ein Eingabefeld.',
          'Schreibst du dort beispielsweise „summe(a, b)“, trennt der Editor automatisch den Funktionsnamen „summe“ und die Parameterliste „a, b“, sodass sowohl die Tabelle als auch die Fenstertitelleiste und das Variablen-Tracking synchron bleiben.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Sync Between Title Bar and Variable Tracker',
        paragraphs: [
          'Typing name(param1, param2) into the inline header editor automatically splits the diagram name and parameter list so exports and autocomplete stay perfectly aligned.',
        ],
      },
    ],
  },
  {
    slug: 'deklaration-initialisierung-und-aufruf-ketten',
    date: '2026-11-30',
    readTimeMin: 5,
    category: 'guide',
    categoryDe: 'BW-Operatoren v2.2',
    categoryEn: 'Operators Guide',
    keywordsDe: ['Deklaration und Initialisierung und Aufruf', 'Unterprogramm Rückgabewert', 'BW Operatorenliste'],
    keywordsEn: ['declaration initialization call operator', 'subroutine with return value'],
    titleDe: 'Deklaration, Initialisierung & Aufruf in einem Schritt (BW-Operatoren)',
    titleEn: 'Combining Declaration, Initialization & Subroutine Calls cleanly',
    metaTitleDe: 'Deklaration und Initialisierung und Aufruf im Struktogramm',
    metaTitleEn: 'Declaration + Initialization + Subroutine Call in Structograms',
    metaDescriptionDe:
      'Wie man den Rückgabewert eines Unterprogramms direkt einer neuen Variable zuweist und dabei sauber die BW-Abitur-Notation einhält.',
    metaDescriptionEn:
      'How to capture a subroutine return value in a newly declared variable using clean DIN 66261 / BW operator syntax.',
    excerptDe:
      'Im Unterprogramm-Block eine Methode aufrufen und deren Rückgabewert direkt in einer neuen Variable speichern — Schritt für Schritt.',
    excerptEn:
      'Call another structogram inside a subroutine block and immediately assign its return value to a typed variable.',
    exampleDiagram: {
      id: 'blog-v2-calldecl',
      name: 'preisMitSteuer',
      x: 40,
      y: 40,
      width: 480,
      zIndex: 1,
      nodes: [
        { id: 'cd-1', type: 'sequence', text: 'Deklaration und Initialisierung: netto als Dezimalzahl = 100.0' },
        { id: 'cd-2', type: 'subroutine', text: 'Deklaration und Initialisierung und Aufruf: brutto als Dezimalzahl = steuerRechner(netto)' },
        { id: 'cd-3', type: 'sequence', text: 'Ausgabe: "Bruttopreis: " + brutto' },
      ],
    },
    sectionsDe: [
      {
        heading: 'Nahtloses Chaining auch im Unterprogramm-Block',
        paragraphs: [
          'Ab Version 2.0 unterstützt auch der Unterprogramm-Kasten (mit den doppelten Seitenlinien) alle Operatoren wie „Deklaration und Initialisierung und Aufruf:“.',
          'Nach Eingabe des Variablennamens schlägt der Editor automatisch „als“, dann den Datentyp mit „= “ und direkt danach die passenden Funktionen im Projekt vor.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Chained Completion Inside Subroutine Boxes',
        paragraphs: [
          'Starting a subroutine cell with a declaration-and-call operator smoothly steps through variable naming, type selection, and function call insertion.',
        ],
      },
    ],
  },
  {
    slug: 'daten-austausch-24h-share-links-schule',
    date: '2026-11-30',
    readTimeMin: 4,
    category: 'guide',
    categoryDe: 'Datenschutz & Unterricht',
    categoryEn: 'Privacy & Classroom',
    keywordsDe: ['Struktogramm Link teilen', 'Ende-zu-Ende verschlüsselt Struktogramm', '24h Share Link'],
    keywordsEn: ['share structogram link', 'end-to-end encrypted diagram sharing'],
    titleDe: 'Struktogramme sicher per 24h-Link teilen: Ende-zu-Ende-Verschlüsselung erklärt',
    titleEn: 'Sharing Structograms Securely with 24h End-to-End Encrypted Links',
    metaTitleDe: 'Struktogramme per verschlüsseltem 24h-Link teilen',
    metaTitleEn: '24h Encrypted Structogram Share Links Explained',
    metaDescriptionDe:
      'Ohne Login oder Cloud-Konto: Wie die 24h-Share-Links komplette Projekt-Tabs AES-GCM-verschlüsselt im Unterricht weitergeben.',
    metaDescriptionEn:
      'Share complete multi-diagram projects without accounts using AES-GCM client-side encryption and automatic 24-hour expiration.',
    excerptDe:
      'Lösung im Unterricht schnell an die Klasse geben? Ein 24h-Link verschlüsselt lokal im Browser — der Server kennt den Schlüssel nicht.',
    excerptEn:
      'Distribute starter templates or solutions in class without sign-ups: projects are encrypted locally before upload.',
    sectionsDe: [
      {
        heading: 'Null Metadaten, automatisches Ablaufdatum',
        paragraphs: [
          'Über „Datei → Link erstellen (24h)…“ wird dein gesamter Projekt-Tab im Browser mit AES-GCM verschlüsselt; der Entschlüsselungsschlüssel bleibt nach dem „#s=“-Anker im Link und verlässt deinen Browser nie Richtung Server-Log.',
          'Lokale Dateipfade werden vor dem Verpacken entfernt, sodass niemals Benutzernamen aus Verzeichnispfaden mitgeteilt werden.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Zero-Knowledge Classroom Distribution',
        paragraphs: [
          'The encryption key stays inside the URL hash fragment (#s=...) and local file paths are stripped automatically before encrypting.',
        ],
      },
    ],
  },
  {
    slug: 'rekursion-im-struktogramm-beispiel',
    date: '2026-11-30',
    readTimeMin: 6,
    category: 'exam',
    categoryDe: 'Algorithmen & Abitur',
    categoryEn: 'Algorithms & Exams',
    keywordsDe: ['Rekursion Struktogramm', 'Fakultät Struktogramm', 'Basisfall Abbruchbedingung'],
    keywordsEn: ['recursion structogram factorial', 'base case structogram'],
    titleDe: 'Rekursive Funktionen im Struktogramm: Fakultät und Abbruchbedingung sauber zeichnen',
    titleEn: 'Recursive Functions in Structograms: Factorial and Base Cases',
    metaTitleDe: 'Rekursion im Struktogramm – Beispiel Fakultät mit Selbstaufruf',
    metaTitleEn: 'How to Draw Recursion in a Structogram (Factorial Example)',
    metaDescriptionDe:
      'Wie man Selbstaufrufe eines Unterprogramms im Struktogramm korrekt darstellt und warum das eigene Diagramm in v2.0 als Funktion vorgeschlagen wird.',
    metaDescriptionEn:
      'Step-by-step guide to representing base cases and recursive subroutine calls in DIN 66261 diagrams.',
    excerptDe:
      'Basis-Fall zuerst, dann Selbstaufruf mit kleinerem Problem: So bleibt Rekursion auch im Struktogramm glasklar.',
    excerptEn:
      'Check the base case first, then perform the recursive subroutine call with a smaller input value.',
    exampleDiagram: {
      id: 'blog-v2-fak',
      name: 'fakultaet',
      parameterList: 'n',
      x: 40,
      y: 40,
      width: 460,
      zIndex: 1,
      nodes: [
        {
          id: 'fk-1',
          type: 'if',
          text: 'n <= 1',
          trueLabel: 'wahr',
          falseLabel: 'falsch',
          thenBranch: [{ id: 'fk-t', type: 'sequence', text: 'Rückgabe: 1' }],
          elseBranch: [{ id: 'fk-e', type: 'subroutine', text: 'Rückgabe: n * fakultaet(n - 1)' }],
        },
      ],
    },
    sectionsDe: [
      {
        heading: 'Basisfall + Rekursionsschritt',
        paragraphs: [
          'Jede Rekursion braucht eine Verzweigung mit eindeutiger Abbruchbedingung (z. B. n <= 1), sonst endet das Programm in einem Stack-Überlauf.',
          'Da Struktogrammer v2.0 das aktuell bearbeitete Funktions-Diagramm beim Autovervollständigen als letztes Element mit aufführt, gelingt auch der rekursive Aufruf fakultaet(n - 1) sofort per Tab.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Base Case First',
        paragraphs: [
          'Always guard the base case in an If/Else branch before calling the function recursively in the else branch.',
        ],
      },
    ],
  },
  {
    slug: 'arrays-und-listen-im-struktogramm-durchlaufen',
    date: '2026-11-30',
    readTimeMin: 6,
    category: 'guide',
    categoryDe: 'Algorithmen & Datenstrukturen',
    categoryEn: 'Algorithms & Data Structures',
    keywordsDe: ['Array Struktogramm', 'Liste durchlaufen Zählschleife', 'Maximum im Feld finden'],
    keywordsEn: ['array traversal structogram', 'find max in array structogram'],
    titleDe: 'Arrays & Listen im Struktogramm: Elemente durchlaufen, summieren und Maximum finden',
    titleEn: 'Arrays and Lists in Structograms: Traversal, Sum, and Maximum',
    metaTitleDe: 'Arrays im Struktogramm durchlaufen – Beispiele mit Zählschleife',
    metaTitleEn: 'Traversing Arrays in DIN 66261 Structograms',
    metaDescriptionDe:
      'Praxisbeispiele für Felder/Arrays nach DIN 66261: Zählschleifen von 0 bis laenge - 1, Initialisierung des Maximums und For-Each-Notation.',
    metaDescriptionEn:
      'Practical DIN 66261 examples for scanning arrays with counting loops and tracking the running maximum cleanly.',
    excerptDe:
      'Wie man Arrays sauber von Index 0 bis laenge - 1 durchläuft und warum max mit feld[0] statt 0 starten sollte.',
    excerptEn:
      'Why initializing max with array[0] prevents negative-number bugs and how counting loops map cleanly to array bounds.',
    exampleDiagram: {
      id: 'blog-v2-max',
      name: 'findeMax',
      parameterList: 'liste, n',
      x: 40,
      y: 40,
      width: 480,
      zIndex: 1,
      nodes: [
        { id: 'mx-1', type: 'sequence', text: 'Deklaration und Initialisierung: maxWert als Ganzzahl = liste[0]' },
        {
          id: 'mx-2',
          type: 'for',
          text: 'Zähle i von 1 bis n - 1',
          body: [
            {
              id: 'mx-3',
              type: 'if',
              text: 'liste[i] > maxWert',
              trueLabel: 'wahr',
              falseLabel: 'falsch',
              thenBranch: [{ id: 'mx-4', type: 'sequence', text: 'Zuweisung: maxWert = liste[i]' }],
              elseBranch: [],
            },
          ],
        },
        { id: 'mx-5', type: 'sequence', text: 'Rückgabe: maxWert' },
      ],
    },
    sectionsDe: [
      {
        heading: 'Der klassische Fehler mit max = 0',
        paragraphs: [
          'Initialisiert man maxWert mit 0 statt liste[0], liefert der Algorithmus bei rein negativen Zahlen fälschlicherweise 0 zurück. Mit liste[0] und Startindex 1 funktioniert die Logik für jeden Wertebereich.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Initializing From the First Element',
        paragraphs: [
          'Always seed the running maximum with liste[0] and iterate from index 1 to n - 1.',
        ],
      },
    ],
  },
  {
    slug: 'klassenarbeit-vorbereitung-struktogramme-pruefen',
    date: '2026-11-30',
    readTimeMin: 5,
    category: 'exam',
    categoryDe: 'Prüfung & Abitur',
    categoryEn: 'Exams & Preparation',
    keywordsDe: ['Klassenarbeit Struktogramm', 'Checkliste Informatik Klausur', 'Schreibtischtest Struktogramm'],
    keywordsEn: ['structogram exam checklist', 'desk check algorithm'],
    titleDe: 'Checkliste vor der Informatik-Klausur: Struktogramme systematisch überprüfen',
    titleEn: 'Pre-Exam Structogram Checklist: Catching Logic and Syntax Bugs Fast',
    metaTitleDe: 'Checkliste vor der Informatik-Klausur – Struktogramme prüfen',
    metaTitleEn: 'Pre-Exam Structogram Review Checklist',
    metaDescriptionDe:
      '7 Punkte für volle Punktzahl in jeder Informatik-Klassenarbeit: Datentypen, Schleifengrenzen, Initialisierung und Schreibtischtest.',
    metaDescriptionEn:
      'Seven practical checks before submitting a structogram in a computer science exam.',
    excerptDe:
      'Kurz vor der Abgabe noch einmal 60 Sekunden investieren: Mit dieser Checkliste findest du Initialisierungs-, Grenz- und Logikfehler zuverlässig.',
    excerptEn:
      'Spend 60 seconds reviewing initialization, loop bounds, branches, and return paths before handing in your exam.',
    sectionsDe: [
      {
        heading: 'Die 7-Punkte-Checkliste',
        paragraphs: [
          'Beim Üben zu Hause hilft dir der Struktogramm-Check in Version 2.0 dabei, vergessene Deklarationen zu entdecken — in der Klausur im Prüfungsmodus prüfst du genau diese Punkte im Kopf:',
        ],
        bullets: [
          'Sind alle Variablen vor dem ersten Lesen initialisiert (z. B. summe = 0, zaehler = 0)?',
          'Haben alle Verzweigungen und Schleifen eindeutige, vollständige Bedingungen?',
          'Stimmen die Schleifengrenzen bei Arrays (0 bis laenge - 1)?',
          'Wird eine Schleifenvariable bei While / Do-While auch wirklich verändert?',
          'Gibt jede Funktion auf allen Pfaden den passenden Rückgabewert zurück?',
          'Passt der Datentyp (Ganzzahl vs. Dezimalzahl bei Divisionen)?',
          'Einmal mit einem kleinen Testwert (n = 0, n = 1, n = 3) im Schreibtischtest durchspielen!',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Seven Final Checks',
        paragraphs: [
          'Verify initialization of accumulators, exact loop exit conditions, array bounds (0 to n - 1), and a quick trace with edge-case inputs like n = 0 or n = 1.',
        ],
      },
    ],
  },
  {
    slug: 'eigene-operatoren-und-schulstandards-anpassen',
    date: '2026-11-30',
    readTimeMin: 4,
    category: 'guide',
    categoryDe: 'Anpassung & Unterricht',
    categoryEn: 'Customization',
    keywordsDe: ['Eigene Operatoren Struktogramm', 'Operatoren Seitenleiste anpassen', 'Schulstandard DIN 66261'],
    keywordsEn: ['custom operators structogram', 'school notation templates'],
    titleDe: 'Eigene Operatoren anlegen: Strukto Online an jeden Lehrplan anpassen',
    titleEn: 'Custom Operators: Tailoring the Sidebar to Any Curriculum or Language',
    metaTitleDe: 'Eigene Operatoren im Struktogrammer speichern & einfügen',
    metaTitleEn: 'Create and Save Custom Structogram Operators',
    metaDescriptionDe:
      'Neben der BW-Abitur-Operatorenliste v2.2 lassen sich eigene Vorlagen (z. B. IHK-Pseudocode oder SQL-Befehle) dauerhaft in der Seitenleiste hinterlegen.',
    metaDescriptionEn:
      'Add custom syntax snippets alongside the built-in operator catalog and insert them into any structogram block in one click.',
    excerptDe:
      'Berufsschule, Hochschule oder Bundesland mit leicht anderem Syntax-Standard? Lege eigene Bausteine direkt in der Seitenleiste an.',
    excerptEn:
      'Different curriculum or vocational training standard? Save reusable custom syntax snippets right inside the sticky sidebar.',
    sectionsDe: [
      {
        heading: 'Einmal speichern, in jedem Projekt sofort nutzbar',
        paragraphs: [
          'In der rechten Operatoren-Seitenleiste findest du oben „+ Neu“. Dort legst du Titel, exakte Syntax (z. B. „rest = a MOD b“) und Beschreibung fest.',
          'Alle eigenen Einträge werden dauerhaft lokal gespeichert und stehen in der Web- wie in der Desktop-App sofort per Klick oder Einfügen-Button bereit.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Save Once, Reuse Everywhere',
        paragraphs: [
          'Click "+ New" in the Operators sidebar to persist custom snippets locally across projects and sessions.',
        ],
      },
    ],
  },
];
