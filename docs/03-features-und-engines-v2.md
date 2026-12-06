# 03 · Features & v2.0 Smart-Engines

## 1. Kernfunktionen (DIN 66261 Editor)
- **7 genormte Blöcke:** Sequenz, Unterprogramm (doppelte Seitenlinien), Zweifachverzweigung (`if`), Fallunterscheidung (`switch` inkl. Sonst-Zweig & dynamischer Kopfhöhe), kopfgesteuerte Schleife (`while`), fußgesteuerte Schleife (`doWhile`), Zählschleife (`for`).
- **Werkzeug- & Einfügemodus:** Element wählen (Tasten `1`–`7` oder Toolbar) → Klick auf blaue Einfügezone; alternativ `+ Einfügen` / `+ Quick Add`.
- **Freie 2D-Arbeitsfläche:** Mehrere Struktogramme pro Projekt-Tab nebeneinander (z. B. `Hauptprogramm` + Unterprogramme), verschiebbar, skalierbar (inkl. Textgröße), Raster-Anordnung (`arrangeDiagramsGrid`), ruhige Kameraposition beim Anlegen neuer Diagramme (`addDiagram` übernimmt aktuellen `panX`/`panY`).
- **iPad & Tablet Support:** Vollständige Pointer-Events (`onPointerDown` + `touch-none`) für Fenster-Drag, Breiten-/Größenskalierung und Canvas-Panning; Browser-Autokorrektur/Großschreibung im Textarea via `spellCheck={false}`, `autoCapitalize="off"`, `autoCorrect="off"` deaktiviert.
- **Direkt-Titel-Edit:** Doppelklick auf den Tabellen-Kopf im Struktogramm (`Hauptprogramm` / `funktion(a, b)`) bearbeitet Name und Parameterliste synchron über `renameDiagram`.
- **Export & Teilen:** SVG, PNG (1x/2x/3x, optional transparent), 1-Klick-Screenshot in die Zwischenablage, PDF/Druck, `.stgp`/`.stgr`/`.nsd`-Support sowie Ende-zu-Ende-verschlüsselte 24h-Share-Links (`#s=<id>.<key>`).

## 2. v2.0 IntelliSense & Autovervollständigung (`autocomplete.ts` + `variableContext.ts`)
- **Nur aktiv, wenn `language === 'de' && enableSuggestions && !examMode`.**
- **Phasen-Analyse (`analyzeCompletionPhase`):**
  1. `operator_prefix`: Am Zeilenanfang → Operatoren (`Deklaration:`, `Deklaration und Initialisierung:`, `Zuweisung:`, `Ausgabe:`, `Einlesen:`, `Rückgabe:`, `Aufruf:`, `Deklaration und Initialisierung und Aufruf:`) sowie passende Variablen; im `subroutine`-Block vor `:` erscheinen Projekt-Funktionen **und** Operatoren gemeinsam.
  2. `decl_name`: Direkt nach `Deklaration...: ` → keine Vorschläge, Nutzer vergibt neuen Namen.
  3. `decl_after_name`: Nach neuem Namen → schlägt `als ` (und bei Initialisierern `= `) vor.
  4. `decl_type`: Nach `als ` → Datentypen (`Ganzzahl`, `Dezimalzahl`, `Zeichenkette`, `Wahrheitswert`, `Zeichen`, `Feld`); fügt bei Initialisierungen direkt ` = ` an.
  5. `assign_target`: Nach `Zuweisung: ` → **ausschließlich** bekannte Variablen (keine Operatoren/Typen).
  6. `call_target`: Nach `Aufruf: ` → aufrufbare Projekt-Struktogramme mit Parameter-Klammern `name(|)`.
  7. `expression`: Nach `=`, `:=`, `←`, in `Ausgabe:`/`Rückgabe:` oder Bedingungen (`if`/`while`/`doWhile`/`for`) → Parameter, Variablen, Projekt-Funktionen und logische Operatoren (`UND`, `ODER`, `NICHT`).
- **Farbliche Unterscheidung im Popup (`DiagramRenderer.tsx`):** `Param` (Orange), `Var` (Grün), `Func` (Fuchsia), `Op` (Indigo), `Typ` (Cyan), `Loop` (Amber), `Syntax` (Slate) — behalten ihre Farbe auch in der aktiv markierten Zeile (`ring-blue-500`).
- **Bedienung:** `Tab` übernimmt immer; `Enter` übernimmt optional ebenfalls (einstellbar über `acceptSuggestionsWithEnter`, Standard: `false`, sodass `Enter` die Zelle sicher beendet); `Ctrl + Leertaste` öffnet geschlossene Suggestions manuell wieder.

## 3. Scope-Tracking (`variableContext.ts`)
- **Funktionsparameter:** Werden sowohl aus `doc.parameterList` als auch aus Klammern im Namen (`abo_berechnen(p_monate, p_preis)`) extrahiert.
- **Lokale Variablen:** Erkennt formale BW-Operatoren (inkl. Tippfehlern wie `Declaration`/`Initialiseurng` oder zweitem `:` als Zuweisungstrenner), Typ-vor-Name-Deklarationen (`int x = 5`), Kurz-Zuweisungen (`summe := 0`, `größe ← 1.8`), `Lies x` / `eingabe(a, b)` sowie `for`-Schleifenzähler.
- **Sichtbarkeitsregeln (`walkNodesUntil`):**
  - `for`-Laufvariablen sind nur innerhalb des Schleifenkörpers sichtbar.
  - Bei `doWhile`-Schleifen kennt die End-Bedingung auch Variablen aus dem Körper.
  - Zuweisungen innerhalb von `if`/`switch`-Zweigen bleiben nach dem Block verfügbar.

## 4. Word-Style Smart-Lowercase (`smartLowercase.ts`)
- Schreibt versehentlich großgeschriebene Variablennamen auf Delimitern (`Space`, `=`, `(`, `+`, `,`, …) und beim Commit (`Enter`/Blur) automatisch klein — **nur außerhalb des Prüfungsmodus** und nur bei vom Nutzer geändertem Text.
- **Geschützt bleiben:** Alles in Anführungszeichen (`"..."`, `„...“`, `‚...‘`, `«...»`), Operatoren vor `:`, Datentypen nach `als`, Funktionsaufrufe vor `(`, `ALL_CAPS`-Konstanten (`MWST`) und alle Wörter, bei denen der Nutzer auf **„Groß behalten“** geklickt hat (gespeichert in `sessionIgnoredUppercase`).

## 5. Struktogramm-Check (`variableCheck.ts`)
- Optional in den Programmeinstellungen (`structogramCheckMode`, Standard „An“, aktiv bei `language === 'de' && !examMode`).
- Prüft `Ausgabe:`, `Rückgabe:`, `Zuweisung:`, `Aufruf:`, rechte Seite von `Deklaration... = ...`, Schleifengrenzen und formale Bedingungen auf unbekannte Bezeichner.
- Ignoriert bewusst Platzhalter (`Anweisung`, `variable als datentyp`), Strings, `Math.*`-Bibliotheksaufrufe sowie reine Prosa ohne Operatoren (`Ausgabe: Hallo Welt`).
- Zeigt oben rechts am Element einen dezenten orangenen `!`-Badge mit Tooltip (nicht im SVG/PNG-Export enthalten) und beim Tippen unten rechts `⚠ <name>`.

## 5b. Fehlerhinweise, „Struktogramm prüfen“ & Sprung vom TODO (ab v3.1)

- `engine/structogramCheck.ts` ergänzt die Variablenprüfung um **ungültige Zahlen** (`12f`, `3x`) und **eindeutige Typkonflikte** (deklarierte Dezimalzahl bekommt Text). Grundregel: nur melden, wenn es sicher ist; nie den Text ändern. `12,5` ist gültig. Ein Name mit zwei verschiedenen Typen wird nicht geprüft.
- Anzeige: Punkt am Element bzw. Plakette im Textfeld, beim Drüberfahren mit Erklärung (`HintViews.tsx`). Nur auf Deutsch, im Prüfungsmodus aus.
- Schalter ohne Prüfungsmodus (`structogramCheckMode`, `store/checkMode.ts`; in den Einstellungen und oben in der Prüfliste): **An**, **Nur beim Prüfen** (nichts am Kasten) oder **Aus** (auch der Knopf verschwindet). Die alte Einstellung `enableVariableCheck: false` gilt als „Nur beim Prüfen“.
- **Prüfen** (Werkzeugleiste, `StructogramCheckSidebar.tsx`): alle Hinweise des Projekts als Liste; im Prüfungsmodus gesperrt, in Prüfungs-Edition und englischer Oberfläche nicht vorhanden. Geprüft wird die Schreibweise, nicht die Lösung der Aufgabe.
- **TODO → Kasten:** der Konverter liefert `todos` (Zeile → Element) und `nodeId` je Warnung. Klick im Python-Dialog schließt ihn und ruft `revealNode` auf (Fenster aufklappen, hinscrollen, markieren, Erklärung aus `engine/todoHelp.ts`). Reine Ansichtsänderung ohne Undo-Schritt.

## 5c. Neue Desktop-Oberfläche (ab v3.1)

- Eine Zeile für Logo, Menüs, Projekt-Tabs und Befehlssuche; **eine** Werkzeugleiste. Bausteinnamen erst ab 1810 px Leistenbreite (darunter Tooltip), rechte Beschriftungen ab 1060 px (Container-Queries).
- „Exportieren“ (PNG, SVG, Zwischenablage, Drucken, Link) und „Python“ als Aufklappmenüs (`ToolbarMenu.tsx`); Zoom und „Anordnen“ in der Statusleiste. Menüs müssen über den Seitenleisten liegen (z-Index der Leiste 45).
- **Befehlssuche** ⌘K / Strg+K (`CommandPalette.tsx`, `utils/commands.ts`): Befehlsliste in `App.tsx`; gesperrte Funktionen (Prüfungsmodus/-edition) werden gar nicht aufgeführt.
- **Favoriten** (`FavoritesBar.tsx`, `utils/favorites.ts`, `appSettings.favoriteCommands`, höchstens 6): Stern in der Befehlssuche (oder ⌘/Strg+↵), entfernen per Rechtsklick. Sitzt in der freien Lücke der Werkzeugleiste, sonst im Menü „★“, ganz ohne Platz stehen sie oben in der Befehlssuche. Gesperrte Befehle erscheinen nicht, bleiben aber gespeichert. Mit Favoriten kommen die Bausteinnamen erst ab 132 rem.
- Die Symbolleiste beim Tippen steht neben dem Diagrammfenster (`utils/placeSymbolBar.ts`). Schriftgrößen der Oberfläche in `rem` angeben, sonst wachsen sie beim Oberflächenzoom nicht mit.
- Hinweise: Randstreifen und Wellenlinie (`HintMarks.tsx`, misst die SVG-Textpositionen) statt des orangen Punkts.
- Startbild für unberührte Projekte und beim allerersten Start der Desktop-App die Wahl Hell/Dunkel (`StartScreens.tsx`).
- Prüfungs-Banner: ab 1280 px großer Block rechts neben beiden Leisten, darunter roter Streifen über die ganze Breite.

## 5d. Eigene Operatoren mit Bedeutung (`customOperators.ts`)
Eigene Operatoren (Leiste „Operatoren“ → „Neu“) sind Vorlagen mit Platzhaltern (`{name}`, `{type}`, `{value}`, `{function}`, `{arguments}`) und einer **Bedeutung** (Rolle): Variable anlegen, Startwert setzen, anlegen mit Startwert, zuweisen, einlesen, ausgeben (mit/ohne Zeilenumbruch), zurückgeben, Struktogramm aufrufen. Ohne Bedeutung bleiben sie reiner Text zum Kopieren (wie vor v3.3).

- **Prinzip:** Eine Zeile, die zu einer Vorlage passt, wird **vor** Umwandlung, Variablenverfolgung und Prüfungen in den passenden deutschen Standard-Operator umgeschrieben (`Declare x as Integer` → `Deklaration: x als Integer`). Die Engines kennen eigene Operatoren dadurch nicht und bleiben unverändert (Einstiegspunkte: `applyCustomOperators` in `convertDiagramToPythonDetailed`, `convertProjectToPythonDetailed`, `collectDiagramHints`, `checkNodeHints`; `normalizeText` in `extractVariablesFromNode`, `findUnknownVariablesInText`). **Ohne Operatoren mit Bedeutung ist alles identisch zu vorher** (der Test `customOperators.test.ts` und die bestehenden Tests sichern das).
- **Registry:** `setCustomOperators()` wird vom Store bei jeder Änderung der Einstellungen aufgerufen; im Prüfungsmodus und in der Prüfungsversion mit leerer Liste (= aus).
- **Listen pro Sprache:** Eigene Operatoren gehören zur Sprache, nicht zum Nutzer. Deutsch behält sein Feld `customOperators` (unverändert), jede weitere Sprache hat ihre Liste in `operatorsByLanguage` (`operatorsOf` / `operatorsPatch` in `engine/operatorLists.ts`). Beim Wechsel der Sprache wechselt damit auch die aktive Liste; die andere bleibt erhalten. Der Store übergibt der Engine immer die Liste der gerade gewählten Sprache.
- **Fertige Listen (`src/data/operatorLists.ts`):** Plain English, Cambridge IGCSE & A Level, AQA GCSE, Python-style (OCR, Edexcel), AP Computer Science Principles, IB Computer Science. Einträge einer Liste tragen `listId`; im Onboarding (nur Englisch) und im Operatoren-Panel lassen sich Listen an- und abwählen (`OperatorListPicker`). Eine neue Mundart ist nur ein weiterer Eintrag in dieser Datei. Beim ersten Wechsel auf Englisch legt `offerDefaultList` einmal „Plain English“ an; wer alles löscht, bekommt sie nicht zurück (`operatorsByLanguage.en` ist dann `[]`, nicht `undefined`).
- **Englisch:** Die BW-Operatorenliste ist nur deutsch; im englischen Modus zeigt die Leiste ausschließlich die Listen und eigenen Operatoren. Vorschläge gibt es dort nur für sie (Schlüsselwort, Variablen, Datentypen, Funktionen).
- **Prüfung auf Englisch:** `collectDiagramHints`, `checkNodeHints`, `collectProjectHints`, `collectDiagramWarnings` und `checkNodeVariables` haben einen Parameter `lang` (Standard `'de'`, dann unverändert). Englisch bringt eigene Meldungstexte und die Wortlisten `ENGLISH_IGNORE_IDENTIFIERS` / `ENGLISH_FILLER_WORDS` (nur im englischen Modus aktiv). Eingefügte Operatoren verwenden Platzhalterwörter, die die Prüfung ignoriert (`placeholderWords`: variable / datentyp / wert / methode / parameter bzw. variable / datatype / expression / function / arguments).
- **Sprache anfragen:** Menü Optionen, Einstellungen, Onboarding und Befehlssuche öffnen `LanguageRequestDialog`; der Wunsch geht als Bericht vom Typ `idea` mit dem Titel `[Language] <Sprache>` an die Feedback-API (`utils/languageRequest.ts`, keine Serveränderung nötig). In der Prüfungsversion nicht vorhanden.
- **Vorschläge:** `scanTemplate` bestimmt, wo der getippte Text in der Vorlage steht; `autocomplete.ts` bietet das erste Wort der Vorlage, danach je Platzhalter Variablen (nicht beim Namen einer neuen Variable), Datentypen, Funktionen und das folgende feste Wort (z. B. „as“). Im Deutschen reihen sich eigene Operatoren in die Liste der Standard-Operatoren ein.
- **Grenzen:** Umgeschrieben werden nur Sequenz- und Unterprogramm-Kästen (wie bei den Engines); in Bedingungen und Schleifenköpfen gelten sie nicht. Eigene Operatoren liegen in den Programm-Einstellungen, nicht im Projekt; wer eine Datei mit eigenen Operatoren öffnet, braucht dieselben Operatoren, damit sie übersetzt wird.
- **Standardnamen:** Neue Projekte heißen im englischen Modus „Untitled Project“ / „Main Program“ (`DEFAULT_NAMES` im Store; ein unberührtes Projekt wird beim Sprachwechsel mit umbenannt).

## 6. Prüfungsmodus (`examMode`)
- Aktivierung in **Optionen → Programmeinstellungen… → Allgemein** (`examMode: true`).
- Deaktiviert und sperrt dort alle v2-Assistenten (`enableSuggestions`, `acceptSuggestionsWithEnter`, `enableVariableCheck`) sowie im Editor auch Smart-Lowercase (`applySmartLowercase*`), ohne die gespeicherten Präferenzen für später zu überschreiben.
- Zeigt in `App.tsx` oben rechts über Menü- und Tab-Leiste unübersehbar ein großes rotes **`! PRÜFUNG`**-Feld (bzw. **`! EXAM`** auf Englisch) für die Aufsicht im Klassenraum.
- Blendet auch **Datei → In Python-Code umwandeln…** aus und schließt den Python-Dialog, falls er beim Aktivieren offen ist (Lösungs-Vorgabe wäre sonst per Knopfdruck möglich).

## 7. Python-Export (`pythonExport.ts` + `pythonSyntax.ts` + `PythonExportModal.tsx`)
Wandelt ein Struktogramm (oder das ganze Projekt) in lauffähigen **Python-3-Code** um. Menü: **Datei → In Python-Code umwandeln…**.

- **Verstandene Schreibweisen:** BW-Abitur-Operatoren (`Deklaration und Initialisierung:`, `Einlesen:`, `Ausgabe: … + Zeilenumbruch`, `Rückgabe:`, `Aufruf:`, `Anzahl der Elemente des Arrays x`), reine Zuweisungen (`x = …`, `x ← …`, `x := …`, `i++`), HuS-/Java-Varianten (`int x = 5`, `arr.length`, `&&`, `!`), Zählschleifen in allen Varianten (`Zähle i von … bis …, Schrittweite …`, `Für i = … bis …`, `i = 0 bis n`, `for i ← 0 to n`, `Wiederhole von i = 0 solange …`, `for (i = 0; i < n; i++)`, `Für jedes x in liste`, `Wiederhole 5 mal`), kopf-/fußgesteuerte Schleifen (`solange` / `bis`), Endlosschleifen, Fallunterscheidungen (`if/elif` oder `match/case`, mit Listen, Bereichen `4..9` und Vergleichen `< 0`), `tausche a und b`, Kommentare (`// …`, `# …`).
- **Weitere Schreibweisen:** `x ist (nicht) durch 3 teilbar`, `x ist gerade/ungerade`, `Setze x auf 5`, `Füge 4 zu liste hinzu`, `Zufallszahl zwischen 1 und 6`, `Einlesen: "Text", x`, `m[0, 1]`, mehrdimensionale Felder (`Ganzzahl[3][4]`, `new int[5]`) sowie Java (`System.out.println`, `Math.sqrt`, `charAt`, `equals`, `list.add`). Eine Division in eine als `Ganzzahl` deklarierte Variable schneidet ab (`int(a / 2)`). Eigene Struktogramme haben Vorrang vor gleichnamigen Befehlen (`lies()`, `ausgabe()`).
- **Immer gültiger Code:** Jeder übersetzte Ausdruck wird vom eigenen Python-Validator (`pythonSyntax.ts`) geprüft. Was nicht übersetzbar ist, wird zu `# TODO (nicht übersetzt): …` + Eintrag in der gelb hinterlegten Warnliste des Dialogs — es entsteht nie kaputter Code. Zeichenketten-Inhalte bleiben unangetastet.
- **Java-/Schul-Semantik:** `"a" + n + 1` → `"a" + str(n) + str(1)`; Zahlen vor dem ersten Text werden numerisch addiert; `Einlesen:` ohne Typ erkennt den Typ aus der Verwendung (`punkte >= 50` ⇒ `int(input(…))`); Arrays, die leer deklariert werden, wachsen per Index-Zuweisung (`zahlen[i] = …` hängt an); Python-Schlüsselwörter/-Builtins als Variablennamen (`class`, `len`, `input`) werden konsistent umbenannt.
- **Funktionen:** Struktogramme mit Parametern oder `Rückgabe` werden zwingend `def` (ein `return` außerhalb einer Funktion wäre ein Syntaxfehler). Beim Export bekommt die Datei einen lauffähigen `if __name__ == "__main__":`-Block, der die Parameter einliest. Mehrere Struktogramme eines Projekts → Hilfsfunktionen + Hauptprogramm.
- **Tests (`npm test`):** `pythonExport.test.ts` (Basis), `pythonExport.programs.test.ts` (Schulaufgaben werden ausgeführt und ihre Ausgaben verglichen), `pythonSyntax.test.ts` (Validator **differentiell gegen echtes Python** geprüft), `pythonExport.stress.test.ts` (Blog-/Demo-Korpus, echte Programmläufe, Fuzzing mit tausenden Zufallsdiagrammen, Performance). Die Python-Tests laufen mit `python3 ≥ 3.10` und werden ohne Python automatisch übersprungen. Längerer Dauerlauf: `PY_FUZZ_SCALE=20 PY_FUZZ_SEED=3 npx vitest run src/engine/pythonExport.stress.test.ts`.

## 7b. Python ausführen (nur Standard-Desktop-App)
Im Python-Dialog liegt unter dem Code eine Konsole wie in Thonny (**Ausführen**, **Stopp**, **Leeren**, `input()` wird direkt in der Konsole beantwortet, Fehlerzeile wird im Code markiert). Einstieg: **Datei → In Python-Code umwandeln…** oder der Toolbar-Button **In Python umwandeln** neben „Operatoren“; im Prüfungsmodus sind beide ausgegraut.

- **Interpreter:** Pyodide (fest gepinnt in `package.json`) läuft in einem Web Worker. `scripts/pyodide-assets.mjs` liefert die Dateien im Dev-Server aus und kopiert sie nur beim `tauri build` der Standard-Edition nach `dist/pyodide/` – nie in den Website- oder Prüfungs-Build. Kein CDN, offline.
- **`input()`:** `src/engine/pythonRun/runner.py` macht nur die Funktionen, die (indirekt) `input` aufrufen, zu Coroutinen; Programme ohne Eingabe laufen unverändert. Keine COOP/COEP-Header nötig. Wo der Umbau nicht greift (`input` in Klassen oder `lambda`, als Wert weitergereicht, in Generatoren), wird das Programm nach jeder Eingabe mit gleichem Zufalls-Startwert neu abgespielt, ohne Ausgaben zu wiederholen. (`SharedArrayBuffer` gibt es in der macOS-Webview nicht.)
- **Schutz:** Stopp beendet den Worker hart; Abbruch nach 30 s Rechenzeit (Wartezeit auf Eingaben zählt nicht) und nach 5.000 Zeilen / 200.000 Zeichen Ausgabe zwischen zwei Eingaben.
- **Website:** „In Python umwandeln“ und „Python-Editor“ sind sichtbar, aber ausgegraut; Überfahren zeigt den Hinweis, ein Klick das Download-Pop-up (`DesktopOnly.tsx`). Auch die Umwandlung gibt es damit nur in der Desktop-App.
- **Tests:** `pythonRun/runner.test.ts` führt `runner.py` mit echtem `python3` aus und vergleicht mit der normalen Konsole; `runSession.test.ts` prüft Stopp, Zeitlimit und Eingabe-Ablauf.

## 7c. Python-Editor (Seitenleiste, nur Standard-Edition)
Eigener Editor mit Konsole neben dem Struktogramm: Toolbar-Button **Python-Editor** oder **Ansicht → Python-Editor**. Kann gleichzeitig mit den Operatoren offen sein; Seiten tauschbar, Breite und Konsolenhöhe ziehbar. CodeMirror 6 (nur bei Bedarf geladen) mit Autovervollständigung, `⌘/Strg+Enter` oder `F5` führt aus.

- **Größe & eigenes Fenster:** ⤢ vergrößert den Editor über die Arbeitsfläche, ↗ öffnet ihn als zweites Desktop-Fenster (`python-editor`, eigene Capability). Das Hauptfenster bleibt alleiniger Besitzer des Projekts (`PythonWindowBridge` ↔ `PythonWindowApp`, Protokoll in `pythonRun/windowSync.ts`); Schließen des Hauptfensters schließt beide.
- **Speichern:** `pythonCode` im Projekt (`.stgp`), außerhalb der Struktogramm-Undo-Historie; `.py` öffnen/speichern.
- **Prüfungsmodus:** Editor bleibt nutzbar, ohne Autovervollständigung und ohne „.py öffnen“. Er arbeitet auf einem eigenen Prüfungs-Puffer (`pythonEditorStore.ts`, in `localStorage`), der bei jedem **Einschalten** geleert wird und einen Neustart übersteht; der Startzeitpunkt steht in der Kopfzeile. Code aus Dateien oder Links wird nie in den Puffer übernommen. Alles Getippte landet sofort (und spätestens beim Ausschalten des Modus) als `examPythonCode` in den bearbeiteten Projekten; Projekte mit eigenem Prüfungs-Code, in denen nicht getippt wurde, bleiben unangetastet. Der Code ist außerhalb der Prüfung schreibgeschützt über den Reiter **Prüfungs-Code** lesbar.
- **Grenzen:** Einfügen aus der Zwischenablage wird nicht verhindert; in der Standard-App kann man den Prüfungsmodus selbst ausschalten.
- **Web:** ausgegraut mit Download-Pop-up. **Prüfungs-Edition:** nicht vorhanden.

## 7d. Fenster beim Start (Desktop)
Die Desktop-Apps starten standardmäßig **maximiert**; unter **Einstellungen → Fenster beim Start** wählbar: Maximiert, Vollbild, Normales Fenster (`platform/windowMode.ts`, wirkt auch sofort beim Speichern).

## 7e. „Falsche Übersetzung melden“
Knopf unten links im Python-Fenster. Schickt mit Einwilligung Beschreibung, die umgewandelten Struktogramme (als öffnbares `.stgp`, ohne Dateipfade), Python-Code, Warnungen und Optionen als `type: "translation"` an die Bug-Report-API (`utils/translationReport.ts`, Anhang max. 200.000 Zeichen).

## 7f. Hinweise beim Start (Desktop, nicht Prüfungs-Edition)
Nach einem Update erscheint einmalig **„Willkommen in Version X“** mit den Einträgen aus `src/data/changelog.ts` seit der zuletzt gesehenen Version. Danach prüft die App auf ein neueres GitHub-Release und bietet **Jetzt aktualisieren** oder **Überspringen** (diese Version nicht mehr anbieten) an; abschaltbar unter Einstellungen → „Beim Start nach Updates suchen“.

## 8. Native Prüfungsversion (`Eren Struktogrammer Prüfung`)
Eigenständiger nativer Desktop-Build für macOS Universal (`.dmg`) und Windows (`.exe`) auf **derselben Codebasis ohne Duplikation** — gedacht für Klassenarbeiten und Schulrechner:

- **Build-Steuerung:**
  - Frontend: `npm run build:exam` (`scripts/build-exam.mjs`) setzt `VITE_EXAM_EDITION=true`, `vite.config.ts` injiziert `__IS_EXAM_EDITION__ = true` ([`src/config/edition.ts`](../src/config/edition.ts)).
  - Tauri / Rust: `src-tauri/tauri.exam.conf.json` überschreibt per `--config` den `productName` (`"Eren Struktogrammer Prüfung"`), die Bundle-ID (`"app.best-tools.struktogrammer.exam"` → parallel zur Standard-App installierbar) sowie `createUpdaterArtifacts: false`. Das Cargo-Feature `exam-edition` ([`src-tauri/Cargo.toml`](../src-tauri/Cargo.toml), [`src-tauri/src/lib.rs`](../src-tauri/src/lib.rs)) passt zusätzlich das native macOS-Menü an.
- **Erzwungener Prüfungsmodus & Offline-only-Verhalten:**
  - `examMode` ist standardmäßig `true` und wird in `loadAppSettings` / `updateAppSettings` per `enforceEditionSettings()` erzwungen; in `SettingsModal.tsx` ist der Schalter ausgegraut und gesperrt.
  - Das rote `! PRÜFUNG` / `! EXAM`-Banner oben rechts ist dauerhaft sichtbar.
  - v2-Assistenten (Suggestions, Smart-Lowercase, Variablen-Check), Python-Code-Umwandler, 24h-Share-Links (`Link erstellen` / `Link öffnen` + `#s=`-Hash), Fehlerberichte (`BugReportModal`), der Download-Tab in `HelpModal` und das `tauri-plugin-updater`-Plugin sind deaktiviert bzw. nicht eingebunden.
  - Die App baut dadurch **keinerlei Netzwerkanfragen** auf; Fehler- oder Feature-Updates erfolgen über neue Installer aus dem CI-Release (`Eren-Struktogrammer-Pruefung-macOS.dmg` / `.exe`), nicht über In-App-Updates.
- **Website-Anbindung:** Auf der Landingpage ganz unten unter `#exam-edition` (keine separate Browser-Prüfungsversion nötig).
