# 09 · Plan für Version 4.1 (Java, Schreibtischtest-Rest, Unterricht)

Dieses Dokument ist die Arbeitsgrundlage für den Agenten, der 4.1 umsetzt. Es ersetzt keine Regeln aus `CLAUDE.md`, sondern ergänzt sie. Stand: 2026-12-15, nach Release 4.0.0.

## 0. Spielregeln (gelten für alles hier)

- `CLAUDE.md` zuerst lesen, besonders die Architektur-Regeln (kein `transform: scale`, Pointer Events, Prüfungsmodus, Prüfungsversion, Deploy-Schutz für `downloads/`).
- **Nie committen:** `.agents/`, `.claude/`, `marketing/`, `quellcode-struktogramm/`, `scripts/quellcode-struktogramm/`, `skills-lock.json`, `docs/06-cloud-integration.md`. Das Repo ist öffentlich: keine Zugangsdaten.
- **Nichts deployen** ohne ausdrückliche Anweisung von Eren. Web-Deploy nur nach `npm run build:web` (nicht nach `tauri build`, das überschreibt `dist/` ohne Prerender), mit `--exclude 'downloads/'`, mit Backup. `downloads/version.json` muss bei einem Release separat auf den Server kopiert werden.
- Alles, was der Nutzer sieht, gibt es auf **Deutsch und Englisch**, vollständig übersetzt. Danach die UI auf Englisch durchsehen (kein deutscher Rest).
- Jede neue Logik bekommt Tests, auch harte Fälle. `npm run test` muss grün bleiben (Stand: 619 Tests), ebenso `npx tsc -b`, `npm run build:web`, `npm run build:exam` und beide `cargo check` (Standard und `--features exam-edition`).
- Der **deutsche Python-Export darf sich nicht ändern**: `src/engine/germanGolden.test.ts` (Fixture `__golden__/german-v3.2.0.json`) und `pythonExport.*.test.ts` schützen ihn. Neue Sprachen bauen daneben, sie ändern den bestehenden Weg nicht.
- Prüfungsmodus und Prüfungsversion: neue Code-Funktionen (Java-Export, Java-Ausführen) verhalten sich wie die Python-Entsprechungen (siehe `src/engine/pythonRun/availability.ts`: in der Prüfungsversion nicht vorhanden, im Prüfungsmodus gesperrt).
- UI im Browser prüfen (Skripte wie in `scripts/screenshots.mjs`), Mac-App mit `npm run tauri build -- --bundles app` bauen, damit Eren sie testen kann. Commits mit `Co-Authored-By`-Zeile. Erst committen und pushen, wenn alles grün ist.

## 1. Überblick: was in 4.1 kommen soll

| # | Feature | Priorität | Aufwand |
| :-- | :--- | :--- | :--- |
| A | Schreibtischtest fertigstellen (Tabelle, eigenes Fenster testen, Rest-Hinweise) | hoch | klein |
| B | Java-Export + Sprachauswahl (Onboarding und Einstellungen) | hoch | groß |
| C | Java ausführen (Desktop mit installiertem JDK) | mittel | mittel |
| D | Übungsaufgaben mit Testfällen | mittel | mittel–groß |
| E | Aufgaben per Link teilen (Lehrkraft → Klasse) | mittel | klein–mittel |
| F | Kleinkram und Aufräumen | niedrig | klein |

Reihenfolge: **A → B → C**, danach D und E, F nebenbei. C erst starten, wenn B fertig und von Eren getestet ist.

## 2. A · Schreibtischtest fertigstellen

Schon erledigt in 4.0.x (nicht erneut bauen): Prüfen-Bereich ziehbar und vergrößerbar, Schreibtischtest im eigenen Fenster (Desktop), Ergebnis bleibt beim Schließen/Fensterwechsel erhalten, Anzeige „Getestet wird: …“, blauer Hinweis bei anderem ausgewählten Struktogramm. Dateien: `src/components/DeskCheckPanel.tsx`, `deskHandoff.ts`, `DeskWindowApp.tsx`, `DeskWindowBridge.tsx`, `deskWindow.ts`, `src-tauri/capabilities/desk-check.json`.

Offen:
- [ ] **Tabelle bei vielen Variablen:** Sie läuft aus dem Bild. Die Tabelle scrollt waagrecht (`overflow-auto` ist gesetzt), aber das ist schwer zu bemerken. Ziel: Spalte „Element“ und „#“ bleiben beim waagrechten Scrollen stehen (`position: sticky`), Spaltenbreiten begrenzen, optional Variablenspalten ein-/ausblendbar. Mit 10+ Variablen im Browser und im eigenen Fenster prüfen.
- [ ] **Eigenes Fenster in der echten App testen** (Windows, Linux, macOS): öffnen, Schritt vor/zurück, Hervorhebung im Hauptfenster, Struktogramm ändern, andocken, App beenden (Fenster schließt mit). Bisher nur gebaut, nicht im echten Tauri-Fenster geprüft.
- [ ] **Blauen Hinweis** „Tabelle zeigt X, du hast Y ausgewählt“ mit zwei echten Struktogrammen ohne Änderung testen (der Browser-Test hat nur den „geändert“-Fall ausgelöst).
- [ ] Tabellen-Spalten und Fenstergröße des eigenen Fensters merken (wie beim Python-Editor, `pythonEditorStore.ts` als Vorbild).

## 3. B · Java-Export und Sprachauswahl

### 3.1 Was der Umwandler heute ist (wichtig zum Planen)

`src/engine/pythonExport.ts` (~2500 Zeilen) übersetzt **zeichenketten- und token-basiert**, Anweisung für Anweisung, nicht über einen Syntaxbaum. Er trägt einen Kontext (`Ctx`) mit bekannten Variablen und Typen, ein Warnsystem (`PythonExportWarning`, TODO-Zeilen) und eine **Typ-Schätzung** (`inferType`), weil Python keine Typen verlangt. Wichtige Bausteine, die sich für Java wiederverwenden lassen: `splitTopLevel`, `findAssignment`, `lexSource`, `parseTypeText`, `translateExpression` (Operatoren und Funktionsnamen), `variableContext.ts` / `variableCheck.ts` (Gültigkeitsbereiche), Erkennung von Ausgabe/Eingabe/Rückgabe (`isOutputKw` …), `parseFor`.

Java ist **strenger**: jede Variable braucht einen Typ am ersten Vorkommen. Das ist ein Vorteil, weil Struktogramme meist schon Typen nennen („Deklaration: summe als Ganzzahl“, „Einlesen: n als Ganzzahl“), aber überall, wo der Typ nicht dasteht, muss geschätzt oder gewarnt werden.

### 3.2 Empfohlene Architektur

- **Neue Datei `src/engine/javaExport.ts`** neben `pythonExport.ts`, nicht in dieser Datei. Der Python-Weg bleibt unangetastet (Golden-Tests).
- Gemeinsame Hilfen nur dann nach `src/engine/codeShared.ts` herausziehen, wenn der Python-Code dadurch **byte-identisch** bleibt (Golden-Test beweist das). Im Zweifel kopieren und später aufräumen.
- Ergebnis wie beim Python-Export: `{ code, warnings }` mit Warnungen pro Element (Klick springt zum Element, `revealNode`), nicht übersetzbare Stellen als `// TODO: …`-Zeile.
- **Zielform:** eine Datei `Main.java`:
  ```java
  import java.util.Scanner;
  public class Main {
      static int summe(int[] werte) { ... }
      public static void main(String[] args) { ... }
  }
  ```
  Unterprogramme werden `static`-Methoden. `Scanner` nur importieren, wenn gelesen wird. Beim Export den aktiven oder alle Struktogramme wie beim Python-Export (`includeMainCall`-Verhalten nachbauen).

### 3.3 Übersetzungstabelle (Start; mit Tests absichern)

| Struktogramm | Java |
| :--- | :--- |
| Ganzzahl / Dezimalzahl / Text / Wahrheitswert / Zeichen | `int` / `double` / `String` / `boolean` / `char` |
| Array/Liste von T | `T[]` (feste Länge, `new T[n]`) bzw. `ArrayList<T>` wenn die Länge wächst (`add`, `remove`) |
| Länge/Anzahl der Elemente | `a.length` (Array), `list.size()`, `s.length()` |
| Ausgabe | `System.out.println(...)`, `print` wenn „ohne Zeilenumbruch“ |
| Einlesen: x als Ganzzahl | `x = Integer.parseInt(sc.nextLine().trim());` (Dezimal: `Double.parseDouble`, Text: `sc.nextLine()`) |
| `div` / `mod` | `/` zwischen `int`s / `%` (Achtung: Java-`%` bei negativen Zahlen ≠ Python) |
| Zahl durch Zahl (Dezimal) | `/` mit `double` (mindestens ein Operand `double`; sonst Ganzzahldivision wie in Java, das ist gewollt und passt zu `truncatesDivision`) |
| Text-Vergleich | `a.equals(b)`, nicht `==` |
| Zählschleife / While / Do-While | `for`, `while`, `do { } while` (Do-While ist in Java nativ, einfacher als in Python) |
| Fallauswahl | `switch` mit `break`, `default` |
| Rückgabe | `return`, Rückgabetyp aus Deklaration oder Schätzung, sonst `void` |
| Mathe (`Wurzel`, `Betrag`, `Potenz`, Zufall) | `Math.sqrt`, `Math.abs`, `Math.pow`, `Math.random` / `new Random()` |

Offene Entscheidung für Eren (vor dem Bau klären, siehe Abschnitt 8): welche Schreibweise gilt im Struktogramm für Java-Nutzer (gleiche deutsche Operatorenliste oder Java-nah)?

### 3.4 Tests (wichtig, das ist die eigentliche Arbeit)

- Wie bei Python: `src/engine/javaExport.test.ts` mit Einzelfällen, `javaExport.programs.test.ts` mit den Schulprogrammen aus `src/engine/testUtils/schoolPrograms.ts` (11 Programme), Stresstests mit den Zufalls-Struktogrammen aus `testUtils/pythonFuzz.ts` (`randomDoc`, fester Seed, `FUZZ_SCALE`).
- **Orakel:** Wenn `javac` auf dem Rechner vorhanden ist, den erzeugten Code wirklich übersetzen (`javac -d tmp Main.java`) und ausführen, die Ausgabe mit der Ausgabe des **Python-Exports derselben Struktogramme** vergleichen (Differenzial-Test). Ohne JDK überspringen (`describe.skipIf(!hasJava)`, Vorbild `testUtils/python.ts`). Bekannte Abweichungen dokumentieren und aus dem Vergleich ausnehmen: `int`-Überlauf (Python hat unbegrenzte Ganzzahlen), `%` bei Negativen, Ganzzahldivision, Gleitkommaformat der Ausgabe (z. B. `1e-05` in Python, `1.0E-5` in Java).
- Immer prüfen: Der erzeugte Code muss **kompilieren** (nicht nur gut aussehen). Mindestens die Hälfte der Zufallsfälle mit `javac` prüfen, wenn vorhanden.
- Eigenes Test-Setup für Umlaute/Unicode in Texten und Namen, reservierte Java-Wörter als Variablennamen (`class`, `int`, `new` …, wie `sanitizePythonIdentifier`), sehr lange Programme, leere Struktogramme.

### 3.5 Oberfläche und Einstellungen

- Neue Einstellung `appSettings.codeLanguage: 'python' | 'java'` (Typ in `src/model/types.ts`, Standard `'python'`). Alte gespeicherte Einstellungen ohne das Feld müssen weiter laden.
- **Willkommensfenster** (`Onboarding.tsx`): neuer Schritt „Welche Sprache unterrichtest oder lernst du?“ (Python / Java / noch offen). In **Einstellungen** jederzeit änderbar. Für Nutzer, die das Onboarding schon gesehen haben, nichts erzwingen.
- **Werkzeugleiste:** Das Menü heißt je nach Wahl „Python“ oder „Java“ (`Toolbar.tsx`, `pythonEntries` verallgemeinern), mit denselben Einträgen (Export, Editor, Ausführen). Menüpunkt zum Wechseln der Sprache im Menü. Befehlssuche und Menüleiste (`MenuBar.tsx`) nachziehen.
- **Export-Dialog:** `PythonExportModal.tsx` zu einem allgemeinen Code-Dialog verallgemeinern (Sprache als Parameter), Namen/Texte anpassen, Warnungen wie bisher, Kopieren/Speichern (`.java`, Dateiname `Main.java`).
- **Code-Editor:** `@codemirror/lang-java` ergänzen (Abhängigkeit, feste Version wie die anderen). Erste Version darf **nur den Export anzeigen** (nur lesen oder frei bearbeitbar ohne Rückweg ins Struktogramm). Den freien Python-Editor nicht anfassen.
- Prüfungsmodus/-version: wie Python (siehe Regeln).
- Texte: Startseite, FAQ, Download-Seite, Einstellungen, Changelog; Wiki-Artikel „Struktogramm in Java umwandeln“ (DE, EN mit `diagramsEn`), Beispiel-Link `?example=blog:<slug>`, Sitemap neu bauen (`scripts/sitemap.mjs` läuft im `build:web`), SEO-Prüfung wiederholen.

## 4. C · Java ausführen

### 4.1 Optionen und Einschätzung

| Weg | Funktioniert wo | Echtes Java? | Bewertung |
| :--- | :--- | :--- | :--- |
| **Installiertes JDK aufrufen** (`javac`/`java` bzw. `java Main.java` ab JDK 11) | Desktop-App | ja | **Empfohlen für 4.1.** Einfach und genau. Nachteil: Java muss installiert sein. |
| **CheerpJ** (Java-VM in WebAssembly) | Browser | ja (VM), Compiler unklar | später prüfen. Offen: Lizenz für nichtkommerziell, Größe, ob `javac` mit läuft, Laden von einem CDN (braucht wie jsDelivr eine Einwilligung und einen Absatz in der Datenschutzerklärung). |
| **Eigener Mini-Java-Interpreter** für die Teilmenge, die der Exporter erzeugt | Browser und Desktop | nein (Nachbau) | nur sinnvoll, wenn der Browser ohne Fremdcode laufen soll. Aufwand hoch, Abweichungen bei Randfällen. |
| **Java → Python übersetzen** (Idee von Eren) | Browser und Desktop | nein | **nicht empfohlen** für freien Java-Code (müsste Klassen, Vererbung, Generics, Strings und Bibliotheken verstehen). Für das **eigene Struktogramm** ist das unnötig: Es gibt schon den Python-Weg. |
| **Struktogramm über den Python-Weg ausführen**, Java nur anzeigen | beide | nein, aber gleiche Logik | als erste Stufe denkbar: „Ausführen“ läuft über die Python-Übersetzung, deutlich beschriftet. Kein Java installiert nötig. Abweichungen bei Überlauf und `%` dokumentieren. |

**Empfehlung:** C1 = Ausführen mit installiertem JDK in der Desktop-App. C2 (später, nur auf Wunsch) = Browser-Variante entscheiden. Der **Schreibtischtest bleibt über Python**, unabhängig von der gewählten Sprache.

### 4.2 C1 im Detail (Desktop)

- **Rust-Befehl** (`src-tauri/src/lib.rs`, neuer `#[tauri::command]`): JDK finden, Programm starten, Ausgabe streamen, Eingabe zuführen, Abbruch. Kein Shell-Plugin nötig, `std::process::Command` genügt (derzeit sind keine Shell-Rechte in `capabilities/default.json`; neue Rechte nur das Nötigste). Kein beliebiger Befehl vom Frontend: nur `java`/`javac` mit festen Argumenten.
- **JDK finden:** `JAVA_HOME`, dann `PATH`; macOS zusätzlich `/usr/libexec/java_home`; Windows `Program Files\Java`, Eclipse Adoptium; Linux übliche Pfade. Version prüfen (`java -version`, mindestens 11). Ergebnis im Frontend zeigen: „Java gefunden: 21“ oder „Kein Java gefunden: Installieren oder nur Export nutzen“ mit Link.
- **Ablauf:** Code in ein neues temporäres Verzeichnis schreiben (`Main.java`), `javac` (oder `java Main.java`), Ausgabe und Fehlermeldungen von `javac` in der Konsole zeigen (Zeilennummern, nach Möglichkeit auf das Struktogramm-Element zurückführen), danach `java Main`. **Zeitlimit** (z. B. 10 s, einstellbar) und **Abbrechen-Knopf** (Prozess beenden, bei Windows den Prozessbaum), Ausgabegröße begrenzen, temporäre Dateien immer löschen, auch bei Absturz.
- Eingabe (`Scanner`) über die vorhandene Konsole (`PythonConsole.tsx` zeigt das Muster: Phase `input`). Die Konsole verallgemeinern statt kopieren.
- **Sicherheit:** Der Code läuft **ungesichert auf dem Rechner des Nutzers**, anders als Pyodide im Browser. Das ist gewollt (eigener Code, eigener Rechner), aber einmal beim ersten Ausführen sagen, und Struktogramme **aus Share-Links/Cloud** nie automatisch ausführen. Nie Dateien außerhalb des Temp-Ordners anlegen.
- Prüfungsmodus: gesperrt wie Python-Ausführen.
- Tests: Rust-Teile mit `cargo test` (JDK-Suche mit Pfad-Attrappen), Frontend mit einer Attrappe des Befehls (`WorkerLike`-Muster aus `runSession.ts`), echte Läufe nur wenn ein JDK da ist (überspringen sonst). Auf macOS, Windows und Linux von Eren testen lassen.

## 5. D · Übungsaufgaben mit Testfällen

Idee aus `docs/05`: Eine Lehrkraft stellt eine Aufgabe, Schüler lösen sie im Struktogramm, das Programm prüft mit vorgegebenen Eingaben, ob die Ausgabe stimmt.

- Datenmodell: im Projekt (`.stgp`) eine optionale Liste `testCases: { name, input: string[], expectedOutput: string }[]`. Abwärtskompatibel (alte Dateien ohne Feld laden unverändert; Dateiformat-Version beachten, siehe Cloud-/Share-Code, damit alte App-Versionen nichts kaputt machen).
- Ausführung läuft über den **Python-Weg** (Pyodide / Desktop, bestehende `runSession.ts`): jeden Testfall nacheinander laufen lassen, Ausgabe vergleichen (Leerzeichen am Zeilenende tolerant, einstellbar), Ergebnis pro Fall „bestanden / nicht bestanden“ mit Soll/Ist.
- Oberfläche: im Bereich „Prüfen“ ein dritter Reiter „Testfälle“ (neben Hinweise, Schreibtischtest), `StructogramCheckSidebar.tsx`. Aufgabentext und Testfälle bearbeiten, Lösung der Lehrkraft optional.
- Prüfungsmodus: aus (Ausführen ist dort gesperrt).
- Tests: Vergleichslogik, Endlosschleife (Schrittgrenze), Laufzeitfehler, fehlende Eingaben, Unicode.

## 6. E · Aufgaben per Link teilen

Share-Links gibt es (`ShareModal`, `/api/share`, 24 Stunden gültig). Ziel: Eine Lehrkraft verschickt eine Aufgabe (Struktogramm + Aufgabentext + optional Testfälle aus D) an eine Klasse. Zuerst prüfen, was dafür **nicht** neu gebaut werden muss: ein Share-Link mit Projekt reicht vermutlich. Dann nur ergänzen: Aufgabentext-Feld im Projekt, Anzeige beim Öffnen, Hinweis „Aufgabe von …“. Datenschutz: keine neuen Daten auf dem Server; falls doch, Datenschutzerklärung (`PrivacyPolicy.tsx`) ergänzen.

## 7. F · Kleinkram

- [ ] Bild „Deine Schreibweise“ (`notation-3d.webp`) generieren, sobald das Kontingent der Bildgenerierung frei ist (Antigravity-CLI, siehe `docs/08-todo-v4.md`); bis dahin steht dort der Pseudocode-Globus doppelt. Die Karte steht in `LandingSections.tsx` / `LandingPage.tsx`.
- [ ] Windows und Linux der 4.0-Version von Eren testen lassen (Python, Schreibtischtest, eigenes Fenster).
- [ ] Kleiner Hinweis im Editor, wo man Rückmeldung geben kann (Bug-Report-Dialog gibt es; bisher wenig genutzt: 7 Meldungen insgesamt, davon eine echte).
- [ ] Search Console beobachten (Seiten indexiert? 404 `/cdn-cgi/…` sollte verschwinden, `robots.txt` ist gesetzt).
- [ ] Optional: Links in Videos/X mit `?utm_source=…` markieren, damit Umami zeigt, woher Besucher kommen (keine Code-Änderung nötig).

## 8. Offene Fragen an Eren (vor dem Bau von B klären)

1. **Schreibweise im Struktogramm für Java:** Dieselbe deutsche Operatorenliste wie bei Python (Ausgabe, Einlesen, `als Ganzzahl` …) oder Java-nahe Schreibweise? Empfehlung: dieselbe Liste, damit die Struktogramme sprachunabhängig bleiben, der Export macht daraus Java.
2. **Muss Java ausführbar sein, oder reicht der Export?** Empfehlung: Export zuerst, dann C1 (Desktop mit JDK), Browser erst auf Nachfrage.
3. **Wunsch-Ziel für B:** auch `.java` speichern und Dateiname `Main.java` (Empfehlung) oder frei?
4. **Soll Python-Nutzern nichts wegfallen?** (Empfehlung: Python bleibt Standard und immer wählbar.)

## 9. Definition of Done (4.1)

- Alle Tests grün (neue Tests für jedes Feature), `tsc`, `build:web`, `build:exam`, beide `cargo check`.
- Mac-App gebaut und von Eren abgenommen; Windows/Linux von Eren getestet oder ausdrücklich als „ungetestet“ im Changelog nicht erwähnt.
- DE und EN vollständig, UI auf Englisch durchgesehen.
- Changelog (`CHANGELOG.md`, `src/data/changelog.ts`), Version an allen Stellen (`CLAUDE.md` Regel 6), Roadmap (`docs/05`) und dieses Dokument aktualisiert, `docs/08`-Stil als Abhakliste für die Umsetzung anlegen (`docs/10-todo-v4-1.md`).
- SEO-Audit (Skript im Scratchpad der letzten Sitzung: alle Seiten auf Titel, Beschreibung, canonical, hreflang, Sitemap prüfen) ohne Fehler und Warnungen, neue Seiten in der Sitemap.
- Erst nach Erens Freigabe: Release-Tag, GitHub-Build, Web-Deploy (siehe `docs/04`).
