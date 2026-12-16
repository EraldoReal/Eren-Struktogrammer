# 10 · To-do Version 4.1

Abhakliste zu `docs/09-plan-version-4-1.md`. Nichts deployen oder veröffentlichen ohne Erens Anweisung.

## A · Schreibtischtest
- [x] Tabelle mit festen Spalten, Spaltenmenü, gemerkte Fenstergröße
- [ ] Sichtprüfung mit 10 und mehr Variablen (Eren, im echten Fenster)

## B · Java-Export, Sprachwahl, Java-Editor
- [x] `javaExport.ts` / `javaExpr.ts` direkt aus dem Struktogramm, `pythonExport.ts` unverändert
- [x] Deutsche, englische und eigene Operatoren; Programm- und Stresstests gegen echtes `javac` (JDK 21)
- [x] Sprachwahl Python/Java im Willkommensfenster und in den Einstellungen (`appSettings.codeLanguage`), im Browser nur Python
- [x] Java-Editor (`Main.java`) wie der Python-Editor, eigenes Fenster, Prüfungspuffer
- [x] Wiki-Artikel „Struktogramm in Java übersetzen“ (DE und EN, `[[java:…]]`-Einbettung)
- [x] Datenschutzerklärung, Abschnitt 8a (DE und EN)
- [ ] Bekannt: seltene Fehlschläge der Zufallstests bei einzelnen Seeds (15, 19, 20: Namenskollisionen, `ArrayList<>`-Typableitung); Eingaben, die der Exporter nicht versteht, werden als `// TODO` mit Hinweis ausgegeben
- [ ] Englische Oberfläche der neuen Dialoge im Browser/in der App ansehen (Eren)

## B2 · JavaScript (neu, 2026-12-15)
- [x] `javascriptExport.ts` (über den Python-Text), Tests mit Node (Schul- und Uni-Programme), Stresstests
- [x] `jsRun/jsWorker.ts` + `transform.ts` (async/await für `prompt`), Worker-Tests
- [x] Editor, Konsole, Export-Fenster, Speichern als `.js`, Prüfungsmodus wie Python
- [x] Sprachwahl mit Logos (Willkommen und Einstellungen, in den Einstellungen direkt unter Sprache/Design)
- [x] Browser-Test (`e2e/smoke.mjs`): JavaScript mit Eingabe läuft im Browser
- [ ] Wiki-Artikel zu JavaScript (optional)
- [ ] Mac-App: JavaScript-Editor ansehen (WebKit: Zeilennummer bei Fehlern kann fehlen)
- [x] PHP: Konzept in `docs/09` §10
- [x] C# (in 4.1 vorgezogen): `csharpExport.ts` mit Tests gegen echtes .NET, `dotnet.rs` (Suche, Build, Lauf, Download), Editor, Konsole, Sprachwahl, Landingpage, Datenschutz
- [ ] C#: Mac-App mit echtem .NET-Download testen (Eren), Windows und Linux ungetestet

## C · Java ausführen (Desktop)
- [x] JDK-Suche (≥ 11), `javac` + `java`, Konsole mit Eingaben, Stopp, Zeit- und Ausgabegrenze
- [x] „Java herunterladen“ (nur Standard-Edition, mit Zustimmung, SHA-256, Abbrechen, Entfernen in den Einstellungen)
- [x] Prüfungsversion: kein Download (`cfg(not(feature = "exam-edition"))`), Prüfungsmodus: Java gesperrt wie Python
- [x] Rust-Tests (8), `cargo check` Standard und `exam-edition`
- [x] Browser: Untersuchung in `docs/09` §4.3, Standard bleibt „kein Java im Browser“
- [ ] Mac: Java-Download und Gatekeeper auf Apple-Silicon und Intel testen (Eren)
- [ ] Windows und Linux: Java suchen, ausführen, herunterladen testen (Eren)

## D · Übungsaufgaben mit Testfällen
- [x] Datenmodell (`taskText`, `taskAuthor`, `testCases`, `testCasesStrict`), Speichern und Laden, alte Dateien ohne Felder
- [x] `testCases.ts`: Vergleich (Zeilenenden, Leerzeichen am Ende, streng), Ausführen über den Python-Läufer, fehlende Eingaben, Endlosschleife, Laufzeitfehler
- [x] Reiter „Aufgabe“ im Prüfen-Bereich: Text, Testfälle, „Ausgabe meiner Lösung übernehmen“, Ergebnis mit erwartet/bekommen
- [x] Aus im Prüfungsmodus und in der Prüfungsversion
- [ ] Testfälle gegen das Java-Programm laufen lassen (nur Python, bewusst; Java wäre ein späterer Schritt)

## E · Aufgabe per Link
- [x] Share-Link transportiert Aufgabentext und Testfälle ohne Serveränderung (Projekt-JSON), `parseProject` liest die Felder
- [x] Hinweis „Aufgabe von …“ beim Öffnen (`TaskBanner`)

## F · Kleinkram
- [ ] Bild `notation-3d.webp` (Eren/Bildgenerierung)
- [ ] Windows und Linux von 4.0 testen (Eren)
- [ ] Hinweis im Editor, wo man Rückmeldung gibt
- [ ] Search Console beobachten

## Prüfläufe (2026-12-15, alle grün)
- [x] `npm run test` mit JDK: 57 Dateien, 769 Tests (ohne JDK werden die `javac`-Tests übersprungen)
- [x] `npx tsc -b`, `npm run build:web`, `npm run build:exam`
- [x] `cargo check`, `cargo check --features exam-edition`, `cargo test --lib`
- [x] Version 4.1.0 an den neun Stellen, Changelog DE/EN
- [ ] Mac-App bauen (`npm run tauri build -- --bundles app`) und von Eren abnehmen
