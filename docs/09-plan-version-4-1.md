# 09 · Plan für Version 4.1 (Java, Schreibtischtest-Rest, Unterricht)

Dieses Dokument ist die Arbeitsgrundlage für den Agenten, der 4.1 umsetzt. Es ersetzt keine Regeln aus `CLAUDE.md`, sondern ergänzt sie. Stand: 2026-12-15, nach Release 4.0.0.

## Entscheidungen von Eren (2026-12-15, verbindlich)

1. **Alle Operatoren:** Der Java-Export muss **alle Operatoren übersetzen können: deutsche, englische und eigene** (Operatoren mit Bedeutung, `src/engine/customOperators.ts`, Listen in `src/data/operatorLists.ts`, englische Listen: Plain English, Cambridge, AQA, Python-style, AP CSP, IB). Dafür gibt es das System schon, Java hängt sich daran an (siehe 3.4). Struktogramme bleiben sprachunabhängig.
2. **Java muss im Programm ausführbar sein** (Desktop-App). Datei heißt immer **`Main.java`**. Es gibt einen **Java-Editor** (frei bearbeitbar, wie der Python-Editor).
3. **Programmiersprache im Willkommensfenster wählen: Python oder Java.** In den Einstellungen jederzeit wechselbar. Das Menü oben heißt entsprechend „Python“ oder „Java“.
4. **Im Browser ist nur Python möglich**, außer es gibt einen vertretbaren Weg für Java (siehe 4.3, bis dahin nur Python). Python bleibt immer wählbar und Standard.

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
| B | Java-Export (alle Operatoren, auch englische und eigene) + Sprachauswahl (Onboarding und Einstellungen) + Java-Editor | hoch | groß |
| C | Java ausführen (Desktop mit installiertem JDK), Browser nur prüfen | hoch | mittel |
| D | Übungsaufgaben mit Testfällen | mittel | mittel–groß |
| E | Aufgaben per Link teilen (Lehrkraft → Klasse) | mittel | klein–mittel |
| F | Kleinkram und Aufräumen | niedrig | klein |

Reihenfolge: **A → B → C**, danach D und E, F nebenbei. C erst starten, wenn der Export aus B steht (der Editor aus B und die Ausführung aus C wachsen dann zusammen).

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

Die Schreibweise im Struktogramm bleibt die der gewählten Operatorenliste (siehe Entscheidung 1 und 3.4). Java ändert nichts daran, was Nutzer ins Struktogramm schreiben.

### 3.4 Alle Operatoren: deutsch, englisch, eigene (Pflicht)

Der Java-Export muss denselben Eingang akzeptieren wie der Python-Export. Konkret:
- **Deutsch:** BW-Abitur-Operatoren (Ausgabe, Einlesen, `als Ganzzahl`, `Länge`, `div`, `mod` …) wie in `translateExpression` / den Anweisungs-Erkennern von `pythonExport.ts`.
- **Englisch** (`lang: 'en'`): Struktogramme mit englischen Operatoren (`Print`, `Read x as Integer`, `Return`, `length of x`, `x ← v` …) und die sechs englischen Listen aus `operatorLists.ts`. Der Python-Export versteht diese schon (siehe `lang`-Parameter und `englishChecks.test.ts`); Java muss sie gleich verstehen.
- **Eigene Operatoren mit Bedeutung** (`customOperators.ts`, z. B. „Setze {name} auf {value}“): Sie werden vor der Übersetzung in eine Standardanweisung aufgelöst. Java muss **denselben Auflösungsschritt** verwenden, nicht eine zweite Kopie bauen. Platzhalter und Bedeutung sind sprachunabhängig, nur das Ziel (Java statt Python) ist neu. Prüfen, ob die Bedeutung ins Zwischenformat („Ausgabe“, „Zuweisung“ …) übersetzt, das beide Export-Wege nutzen können, und das gemeinsam halten.
- **Neuer Test:** Jeden Operator der deutschen Liste, jeder englischen Liste und mehrere eigene Operatoren (mit mehreren Platzhaltern, Verschachtelung, Leerzeichen, Umlauten) **gegen den Java-Export laufen lassen**. Zielwert ist die gleiche Bedeutung wie im Python-Export (Differenzial-Test mit `javac`, wenn vorhanden). Ein Test soll fehlschlagen, wenn irgendein Operator einer Liste im Java-Export unübersetzt als Rohtext in den Code kommt.
- Wenn ein Operator wirklich kein Java-Gegenstück hat: Warnung am Element wie im Python-Export, kein stiller Fehler.

### 3.5 Java-Editor

- Eigener Editor wie der Python-Editor (`PythonEditorSidebar.tsx`, `PythonCodeEditor.tsx`, `PythonWorkspace.tsx`, `usePythonDocument.ts`, `pythonEditorStore.ts`): Seitenleiste, ziehbar, vergrößerbar, eigenes Fenster (Desktop), Konsole darunter, Datei speichern/öffnen als **`Main.java`**.
- Der Code gehört zum Projekt, wie `setPythonCode` beim Python-Code. Ein Feld `javaCode` im Projekt (`types.ts`), abwärtskompatibel (alte Dateien ohne Feld laden unverändert). Der Export aus dem Struktogramm füllt den Editor, danach darf frei bearbeitet werden. Prüfungsmodus: Der freie Editor bleibt erlaubt wie beim Python-Editor, Export und Ausführen sind gesperrt (leerer Prüfungs-Puffer, keine Autovervollständigung; `CLAUDE.md` Regel 3).
- Syntax-Hervorhebung: `@codemirror/lang-java` (feste Version in `package.json`). Fehlermeldungen von `javac` mit Zeile in der Konsole zeigen.
- Vorarbeit zuerst: Prüfen, wie viel vom Python-Editor schon sprachunabhängig ist, und das **verallgemeinern statt kopieren** (Editor, Konsole, Fenster-Abgleich `windowSync.ts`, Speicher). Der Python-Editor darf sich dabei im Verhalten nicht ändern.

### 3.6 Tests (wichtig, das ist die eigentliche Arbeit)

- Wie bei Python: `src/engine/javaExport.test.ts` mit Einzelfällen, `javaExport.programs.test.ts` mit den Schulprogrammen aus `src/engine/testUtils/schoolPrograms.ts` (11 Programme), Stresstests mit den Zufalls-Struktogrammen aus `testUtils/pythonFuzz.ts` (`randomDoc`, fester Seed, `FUZZ_SCALE`).
- **Orakel:** Wenn `javac` auf dem Rechner vorhanden ist, den erzeugten Code wirklich übersetzen (`javac -d tmp Main.java`) und ausführen, die Ausgabe mit der Ausgabe des **Python-Exports derselben Struktogramme** vergleichen (Differenzial-Test). Ohne JDK überspringen (`describe.skipIf(!hasJava)`, Vorbild `testUtils/python.ts`). Bekannte Abweichungen dokumentieren und aus dem Vergleich ausnehmen: `int`-Überlauf (Python hat unbegrenzte Ganzzahlen), `%` bei Negativen, Ganzzahldivision, Gleitkommaformat der Ausgabe (z. B. `1e-05` in Python, `1.0E-5` in Java).
- Immer prüfen: Der erzeugte Code muss **kompilieren** (nicht nur gut aussehen). Mindestens die Hälfte der Zufallsfälle mit `javac` prüfen, wenn vorhanden.
- Eigenes Test-Setup für Umlaute/Unicode in Texten und Namen, reservierte Java-Wörter als Variablennamen (`class`, `int`, `new` …, wie `sanitizePythonIdentifier`), sehr lange Programme, leere Struktogramme.

### 3.7 Oberfläche und Einstellungen

- Neue Einstellung `appSettings.codeLanguage: 'python' | 'java'` (Typ in `src/model/types.ts`, Standard `'python'`). Alte gespeicherte Einstellungen ohne das Feld müssen weiter laden.
- **Willkommensfenster** (`Onboarding.tsx`): neuer Schritt „Programmiersprache auswählen“: **Python** oder **Java**. In der **Desktop-App** beide wählbar; **im Browser nur Python** (Java dort ausgegraut oder ausgeblendet mit dem Hinweis „Java gibt es in der Desktop-App“, bis ein Browser-Weg entschieden ist). In den **Einstellungen** jederzeit änderbar (Browser: nur Python). Für Nutzer, die das Onboarding schon gesehen haben, nichts erzwingen: Standard bleibt Python. Texte in beiden Sprachen.
- **Werkzeugleiste:** Das Menü heißt je nach Wahl „Python“ oder „Java“ (`Toolbar.tsx`, `pythonEntries` verallgemeinern), mit denselben Einträgen (Export, Editor, Ausführen). Menüpunkt zum Wechseln der Sprache im Menü. Befehlssuche und Menüleiste (`MenuBar.tsx`) nachziehen.
- **Export-Dialog:** `PythonExportModal.tsx` zu einem allgemeinen Code-Dialog verallgemeinern (Sprache als Parameter), Namen/Texte anpassen, Warnungen wie bisher, Kopieren/Speichern als `Main.java`.
- **Code-Editor:** siehe 3.5 (voller Java-Editor, nicht nur Anzeige).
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

**Festgelegt:** Java muss im Programm ausführbar sein. **C1 = Ausführen mit installiertem JDK in der Desktop-App** (Pflicht in 4.1). **C2 = Browser:** nur Python, außer die Prüfung in 4.3 ergibt einen vertretbaren Weg. Der **Schreibtischtest bleibt über Python**, unabhängig von der gewählten Sprache (die Ausführung im Schreibtischtest braucht ein Werkzeug mit Trace; für Java gäbe es das nicht).

### 4.2 C1 im Detail (Desktop)

- **Rust-Befehl** (`src-tauri/src/lib.rs`, neuer `#[tauri::command]`): JDK finden, Programm starten, Ausgabe streamen, Eingabe zuführen, Abbruch. Kein Shell-Plugin nötig, `std::process::Command` genügt (derzeit sind keine Shell-Rechte in `capabilities/default.json`; neue Rechte nur das Nötigste). Kein beliebiger Befehl vom Frontend: nur `java`/`javac` mit festen Argumenten.
- **JDK finden:** `JAVA_HOME`, dann `PATH`; macOS zusätzlich `/usr/libexec/java_home`; Windows `Program Files\Java`, Eclipse Adoptium; Linux übliche Pfade. Version prüfen (`java -version`, mindestens 11). Ergebnis im Frontend zeigen: „Java gefunden: 21“ oder „Kein Java gefunden: Installieren oder nur Export nutzen“ mit Link.
- **Ablauf:** Code in ein neues temporäres Verzeichnis schreiben (`Main.java`), `javac` (oder `java Main.java`), Ausgabe und Fehlermeldungen von `javac` in der Konsole zeigen (Zeilennummern, nach Möglichkeit auf das Struktogramm-Element zurückführen), danach `java Main`. **Zeitlimit** (z. B. 10 s, einstellbar) und **Abbrechen-Knopf** (Prozess beenden, bei Windows den Prozessbaum), Ausgabegröße begrenzen, temporäre Dateien immer löschen, auch bei Absturz.
- Eingabe (`Scanner`) über die vorhandene Konsole (`PythonConsole.tsx` zeigt das Muster: Phase `input`). Die Konsole verallgemeinern statt kopieren.
- **Sicherheit:** Der Code läuft **ungesichert auf dem Rechner des Nutzers**, anders als Pyodide im Browser. Das ist gewollt (eigener Code, eigener Rechner), aber einmal beim ersten Ausführen sagen, und Struktogramme **aus Share-Links/Cloud** nie automatisch ausführen. Nie Dateien außerhalb des Temp-Ordners anlegen.
- Prüfungsmodus: gesperrt wie Python-Ausführen.
- Tests: Rust-Teile mit `cargo test` (JDK-Suche mit Pfad-Attrappen), Frontend mit einer Attrappe des Befehls (`WorkerLike`-Muster aus `runSession.ts`), echte Läufe nur wenn ein JDK da ist (überspringen sonst). Auf macOS, Windows und Linux von Eren testen lassen.

### 4.3 Browser: gibt es einen Weg für Java? (Prüfauftrag, vor Bau entscheiden)

Eren hat gesagt: im Browser nur Python, **außer es geht irgendwie**. Der Agent soll das **zuerst als kurze Untersuchung** klären und das Ergebnis in dieses Dokument schreiben, ohne Code für die Oberfläche zu bauen:
- **CheerpJ** (Java-VM in WebAssembly, laut Anbieter läuft sie auch `javac`-ähnliche Werkzeuge): Lizenz für ein nichtkommerzielles, quelloffenes Projekt prüfen (Quelle: Webseite und Lizenztext des Anbieters, nicht aus dem Gedächtnis), Größe, Ladezeit, ob Kompilieren im Browser wirklich geht, Stdin/Stdout. Es müsste wie Pyodide von einem CDN geladen werden: Einwilligung wie bei jsDelivr (`pyodideSource.ts`, `PyodideConsent.tsx`) plus Absatz in `PrivacyPolicy.tsx` (DE und EN).
- **Eigener Nachbau** der Java-Teilmenge, die der Exporter erzeugt (nicht jedes Java): nur wenn CheerpJ nicht geht. Ehrlich bewerten, wie oft Randfälle abweichen (int-Überlauf, `%`, Formatierung).
- Entscheidung als Tabelle mit Aufwand, Risiko, Download-Größe, Datenschutz. Eren entscheidet. **Standard bis dahin: im Browser kein Java-Ausführen.**
- **Recherche CheerpJ (2026-12-15, Websuche, vor Entscheidung auf der Anbieterseite gegenlesen):** Laut der aktuellen Lizenzseite (cheerpj.com/licensing) dürfen nichtkommerzielle Open-Source-Projekte die Community-Lizenz nutzen, wenn CheerpJ **vom CDN des Anbieters** geladen wird und „Built with CheerpJ“ angezeigt wird; Selbst-Hosten fällt unter bezahlte Stufen. Ohne Lizenzschlüssel erscheint ein Hinweis zur nichtkommerziellen Nutzung. Ältere Seiten (und die PlantUML-FAQ) nennen strengere Bedingungen. Dieses Projekt ist PolyForm Noncommercial, also Source-Available und nicht „Open Source“ im Sinn der OSI: **ob die Community-Lizenz greift, ist offen** (Anfrage beim Anbieter nötig). Laufzeit etwa 10 bis 20 MB, `javac` läuft laut Anbieter selbst in CheerpJ (Beispiel JavaFiddle), eine Größe für `javac` allein steht nicht fest. Datenschutz: Laden vom Anbieter-CDN, also Einwilligung wie bei jsDelivr.
- **Stand der Untersuchung (2026-12-15):** Nicht aus dem Netz geprüft, deshalb **keine belastbare Aussage zu Lizenz und Größe von CheerpJ**; diese Angaben müssen vor einer Entscheidung von der Webseite des Anbieters gelesen werden. Fest steht aus dem eigenen Code: Ein Browser-Weg würde wie Pyodide eine Einwilligung, einen Absatz in `PrivacyPolicy.tsx` und eine eigene Konsole brauchen, und `javac` müsste im Browser laufen (nicht nur die VM). Ein eigener Nachbau der Exporter-Teilmenge wäre ein eigenes Projekt (int-Überlauf, `%`, `String.format`, Arrays, Scanner), die Stresstests gegen echtes `javac` zeigen, wie viele Randfälle es gibt.

  | Weg | Aufwand | Risiko | Download | Datenschutz |
  | --- | --- | --- | --- | --- |
  | Kein Java im Browser (**umgesetzt**) | keiner | keins | 0 | nichts |
  | CheerpJ | mittel bis hoch | Lizenz und `javac` im Browser offen | unbekannt, groß | CDN, Einwilligung nötig |
  | Eigener Nachbau | sehr hoch | Abweichungen zu echtem Java | klein | nichts |

  Entscheidung für 4.1: im Browser nur Python (Standard). Eren entscheidet, ob CheerpJ später geprüft wird.
- Der **Java-Export** als Text (ohne Ausführen) braucht keinen Browser-Weg und kann im Browser angeboten werden, wenn Eren das möchte (offene kleine Frage, siehe 8).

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

## 8. Noch offene Fragen an Eren

Entschieden sind: alle Operatoren (deutsch, englisch, eigene), Ausführen im Programm, `Main.java`, Java-Editor, Sprachwahl im Willkommensfenster und in den Einstellungen, im Browser nur Python (siehe oben). Noch offen, kleiner:
1. (**Umgesetzt wie bisher: im Browser ist Java ganz versteckt, `effectiveCodeLanguage` liefert dort Python; Eren kann das ändern.**) **Java-Export als Text im Browser** (nur Anzeigen/Kopieren, ohne Ausführen) anbieten, oder im Browser Java ganz verstecken? Empfehlung: anbieten, weil es keinen Fremdcode braucht und Lehrkräften nützt.
2. ~~Java-Version~~ **Entschieden (2026-12-15): mindestens JDK 11** (`java Main.java` als Einzeldatei, JDK 11 oder neuer erlaubt, ältere Version melden: „Java 11 oder neuer nötig“).
3. **Wenn kein JDK gefunden wird (Vorschlag von Eren, 2026-12-15, Empfehlung angenommen, Umsetzung nach Absprache):** Knopf **„Java herunterladen“** in der Desktop-App (Standard-Edition). Die App lädt ein abgespecktes JDK (≥ 11, inkl. Compiler) in ihren eigenen Datenordner (`$APPDATA`/`$APPCONFIG`, **keine Administratorrechte**), z. B. ein Eclipse-Temurin-Paket, das als Datei am GitHub-Release liegt (fester Name pro Plattform, Prüfsumme SHA-256 prüfen, nur HTTPS). Vorteile: App und Updates bleiben klein, die Java-Version lässt sich ohne App-Release austauschen. Pflichten dabei: **vorher Zustimmung** zum Download (Hinweis in `PrivacyPolicy.tsx`, DE und EN, wie bei jsDelivr), Fortschrittsanzeige und Abbrechen, Reparatur/Löschen in den Einstellungen, Lizenztext des JDK mitliefern, Mac-Signierung/Gatekeeper des entpackten Pakets auf Apple-Silicon und Intel **testen**. Die **Prüfungsversion** bleibt komplett offline (`CLAUDE.md` Regel 7): dort ist ein Download nicht erlaubt, ein mitgeliefertes Java (`jlink`, grob 40 bis 60 MB mehr) oder ein von der Schule installiertes Java nur auf Nachfrage von Schulen. Reihenfolge: erst Suche nach vorhandenem Java, dann Download-Knopf, ganz am Schluss Mitliefern.

## 9. Definition of Done (4.1)

- Alle Tests grün (neue Tests für jedes Feature), `tsc`, `build:web`, `build:exam`, beide `cargo check`.
- Mac-App gebaut und von Eren abgenommen; Windows/Linux von Eren getestet oder ausdrücklich als „ungetestet“ im Changelog nicht erwähnt.
- DE und EN vollständig, UI auf Englisch durchgesehen.
- Changelog (`CHANGELOG.md`, `src/data/changelog.ts`), Version an allen Stellen (`CLAUDE.md` Regel 6), Roadmap (`docs/05`) und dieses Dokument aktualisiert, `docs/08`-Stil als Abhakliste für die Umsetzung anlegen (`docs/10-todo-v4-1.md`).
- SEO-Audit (Skript im Scratchpad der letzten Sitzung: alle Seiten auf Titel, Beschreibung, canonical, hreflang, Sitemap prüfen) ohne Fehler und Warnungen, neue Seiten in der Sitemap.
- Erst nach Erens Freigabe: Release-Tag, GitHub-Build, Web-Deploy (siehe `docs/04`).

## 10. Weitere Sprachen: JavaScript und C# (gebaut), Konzept für PHP

### JavaScript (in 4.1 gebaut, 2026-12-15)
- **Export:** `src/engine/javascriptExport.ts` liest den Python-Text des Python-Exports (kleine, regelmäßige Teilmenge) und schreibt ihn als JavaScript. Das ist hier sinnvoll, weil JavaScript keine Typen braucht und der Python-Export schon alle Operatorenlisten, Phrasen und eigenen Operatoren versteht. Ganzzahldivision schneidet ab (`Math.trunc`, wie Java, C# und PHP), `%` ist der JavaScript-Rest, `/` ist wie in Python eine echte Division (`7 / 2` = 3,5; in Java wäre es 3, wenn die Variable als Ganzzahl deklariert ist). Zahlen sind Fließkommazahlen, es gibt keinen int-Überlauf.
- **Ausführen:** `src/engine/jsRun/jsWorker.ts` (Web Worker, gleiches Nachrichtenprotokoll wie Python, daher läuft die vorhandene Konsole). Eingabe über `prompt("Frage: ")`: Das Programm läuft als `async`-Funktion, jede eigene Funktion und jedes `prompt` bekommt ein `await` (`transform.ts`, Zeilennummern bleiben gleich). Ausgabe über `console.log` (Format wie Node), `process.stdout.write` für „ohne Zeilenumbruch“. Läuft im Browser und in der App, ohne Download und ohne Einwilligung.
- **Grenzen:** Eine eigene Funktion, die in einem Rückruf (`.map(...)`) aufgerufen wird, kann nicht warten; der Exporter erzeugt das nicht. Endlosschleifen beendet das Zeitlimit der Sitzung (30 s) oder Stopp. Zeilennummern bei Fehlern kommen aus V8 (Chrome, Edge, Linux und Windows); auf dem Mac (WebKit) kann die Zeile fehlen.
- **Tests:** Schulprogramme und 31 Uni-Programme laufen unter Node und werden mit den Python-Ergebnissen verglichen; Stresstests (4000 Zufallsdiagramme, 400 Projekte, Müll-Texte) prüfen, dass immer gültiges JavaScript entsteht, wenn der Python-Text gültig ist.

### C# (gebaut, seit 4.1)
- **Export:** `src/engine/csharpExport.ts` nimmt den Java-Export (`convertDiagramToJavaDetailed`, also Typen, Operatorenlisten, eigene Operatoren) und schreibt ihn zeilenweise in C# um (Maskierung von Strings und Kommentaren, Parser für verschachtelte Aufrufe). Java bleibt unverändert; Warnungen und TODO-Zeilen werden über die Zeilenabbildung übernommen. Beispiele: `Scanner` → `Console.ReadLine()`, `ArrayList` → `List<T>`, `.get(i)` → `[i]`, `.size()` → `.Count`, `Math.round` → `Math.Round(x, MidpointRounding.AwayFromZero)`, `new int[3][4]` → `Helpers.Jag<int>(3, 4)`. Hilfsklasse `Helpers` (Listen ausgeben, Vergleich wie `compareTo`) nur bei Bedarf. Schlüsselwörter, die nur C# kennt (`string`, `object` …), und Bibliotheksnamen als Variablen bekommen `@` bzw. ein `_`.
- **Tests:** mit dem echten .NET SDK (`src/engine/testUtils/csharp.ts`): Schul- und Uni-Programme werden übersetzt, gebaut und gegen die Java-Ausgabe verglichen; 1000 Zufallsdiagramme und 300 Zufallsprojekte müssen kompilieren; Differenztests gegen Python für alle deutschen und englischen Operatoren. Ohne SDK (`DOTNET_ROOT`/`PATH`) werden die Tests übersprungen.
- **Ausführen:** `src-tauri/src/dotnet.rs`: Suche nach `dotnet` (Datenordner der App, `DOTNET_ROOT`, PATH, Standardorte; mindestens 6), dann `dotnet build` (180 s Grenze, Fehlerzeilen als `Program.cs:12: error CS…`) und `dotnet out/app.dll`; Konsole, Stopp, Zeit- und Ausgabegrenze wie bei Java (gemeinsame Hilfsfunktionen in `java_run.rs`). Der Build dauert etwa 2 bis 5 s.
- **Download:** wie bei Java mit Zustimmung, nur Standard-Edition, Quelle `builds.dotnet.microsoft.com` (Release-Metadaten für .NET 10, LTS), SHA-512-Prüfsumme, Entfernen in den Einstellungen. Im Browser nicht ausführbar. Prüfungsmodus und Prüfungsversion wie bei Java.
- **Bekannte Grenzen:** Windows hat 1 MB Stack für das Hauptprogramm (Java startet mit `-Xss16m`), sehr tiefe Rekursion bricht dort früher ab. Der Schreibtischtest bleibt bei Python.

### PHP (Konzept, nicht gebaut)
- **Export:** PHP ist dynamisch wie JavaScript, braucht aber `$`-Variablen, `echo`, `.` statt `+` für Text und `intdiv`. Der Weg über den Python-Text ist möglich, aber `+` bei Text braucht Typwissen (Typ-Ableitung aus `javaExpr.ts` wiederverwenden). Aufwand: mittel.
- **Ausführen:** PHP-CLI fehlt auf macOS und Windows. Zwei Wege: ein Download eines statischen PHP-Programms (Quelle und Lizenz erst prüfen, es gibt keine offiziellen Mac-Pakete) oder **PHP als WebAssembly** (läuft dann auch im Browser wie Pyodide, mit Einwilligung für das Laden; Größe und Lizenz vor einer Entscheidung beim Anbieter nachlesen, nicht geprüft).
- **Empfehlung:** zuerst nur den Export als Text anbieten (ohne Ausführen), Ausführen erst nach Prüfung von WebAssembly-PHP.

