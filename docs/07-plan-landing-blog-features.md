# 07 · Plan: Landingpage, Blog, Sitemap-Skript, Schreibtischtest, Java-Export

Stand: 2026-12-11. Reihenfolge = Vorschlag für die nächsten Releases.

| Release | Inhalt |
| :--- | :--- |
| **v3.4.0** | Cloud (fertig), neue Landingpage (fertig), Datenschutzerklärung, Sitemap-Skript |
| **v3.4.x** (nur Web) | Blog-Umbau in 4 Wellen à 10 Artikel |
| **v3.5.0** | Schreibtischtest / Ablauf-Simulator |
| **v3.6.0** | Java-Export |

Gestrichen: **Code → Struktogramm** (zu viel Aufwand für zu wenig Nutzen).

---

## 1. Landingpage (Rest)

Erledigt auf `feature/cloud`: Prüfungsmodus vs. Prüfungsversion, Umstieg (.nsd, ohne Java, Schreibweisen), Teilen & Cloud, alle Funktionen, Python-Konsole, FAQ, breiteres Layout, engere Abstände.

Noch offen:
1. **Echte Bildschirmfotos** der App statt nur Nachbauten: ein großes Bild unter dem Hero (Editor mit Struktogramm, Operatoren-Leiste, Python-Editor), hell und dunkel. Automatisch per Skript erzeugt (`scripts/screenshots.mjs`, headless Chrome gegen den Dev-Server), damit sie bei jedem Release aktuell bleiben. Als `.webp` mit Breite/Höhe gegen Layout-Sprünge.
2. **Vergleichstabelle** Eren Struktogrammer vs. HuS Struktogrammer vs. Structorizer (Java nötig, Browser, iPad, Prüfungsversion, Python, .nsd, Dunkelmodus, Sprache). Sachlich, nur überprüfbare Fakten.
3. **„So geht’s in 3 Schritten“** (Element wählen → Text tippen → exportieren/abgeben) mit kleinen Bildern.
4. **Blog-Teaser**: 3 Artikel aus dem neuen Blog am Ende der Seite.
5. Responsiv geprüft bei 360, 390, 768, 1024, 1440, 1920 px (Skript macht Bilder aller Breiten).

## 2. Blog: 40 echte Artikel mit Bildern

**Ziel:** wie ein Wiki zum Nachschlagen. Statt 64 dünner Seiten (62 davon unter 120 Wörtern) 40 vollständige Artikel. Das ist auch der wahrscheinlichste Grund für die nicht indexierten Seiten in der Search Console.

**Aufbau jedes Artikels** (Vorlage, 700–1200 Wörter auf Deutsch):
1. Einleitung: worum geht es, für wen (2–3 Sätze)
2. Erklärung mit **Struktogramm-Bild(ern)**, gerendert aus echten Diagrammdaten (gleiche Engine wie die App, immer scharf, mit Alt-Text)
3. Schritt für Schritt in der App, mit **Bildschirmfoto** (automatisch erzeugt)
4. Bei Algorithmen: **Schreibtischtest-Tabelle** und der passende **Python-Code** (vom Konverter erzeugt, nicht abgetippt)
5. Typische Fehler (aus Klassenarbeiten und Abitur)
6. FAQ (3–5 Fragen, als FAQ-Schema für Google)
7. Verwandte Artikel und „Im Editor öffnen“-Knopf, der das Beispiel direkt lädt

Englisch: volle Fassung für die Pseudocode-Artikel (Cambridge, AQA, OCR, AP, IB) und 8 Grundlagen-Artikel, sonst keine englische Seite (lieber weniger, dafür gut).

**Kategorien und Artikel**

*Grundlagen (8)*
1. Was ist ein Struktogramm? DIN 66261 einfach erklärt
2. Struktogramm erstellen: Schritt-für-Schritt-Anleitung
3. Anweisung, Deklaration, Ein- und Ausgabe richtig schreiben
4. Verzweigung (if/else) im Struktogramm
5. Fallauswahl (switch/case)
6. Schleifen: while, do-while und Zählschleife im Vergleich
7. Unterprogramme, Parameter und Rückgabewerte
8. Variablen, Datentypen und Gültigkeitsbereich

*Algorithmen mit Struktogramm (14)*
9. Summe, Durchschnitt, Minimum und Maximum eines Arrays
10. Lineare Suche
11. Binäre Suche
12. Bubblesort
13. Selectionsort
14. Insertionsort
15. Rekursion: Fakultät und Fibonacci
16. ggT mit dem euklidischen Algorithmus
17. Primzahltest
18. Schaltjahr
19. Zeichenketten: Palindrom, Zeichen zählen
20. Zweidimensionale Arrays und Matrizen
21. Verschachtelte Schleifen (Einmaleins, Muster)
22. Menüsteuerung: Taschenrechner und Geldautomat

*Prüfung und Unterricht (7)*
23. Informatik-Abitur Baden-Württemberg: Operatoren und Tipps
24. Klassenarbeit: Struktogramme sicher lösen
25. Die 12 häufigsten Fehler in Struktogrammen
26. Schreibtischtest (Trace-Tabelle) Schritt für Schritt
27. Prüfungsmodus und Prüfungsversion für Schulen einrichten
28. Struktogramme für Arbeitsblätter (Lehrkräfte)
29. IHK Fachinformatiker AP1/AP2: Struktogramme

*Umstieg und Vergleich (5)*
30. Structorizer-Dateien (.nsd) öffnen und umwandeln
31. Alternative zum HuS Struktogrammer ohne Java
32. Struktogramm vs. Programmablaufplan (PAP)
33. Struktogramm vs. Pseudocode vs. UML-Aktivitätsdiagramm
34. Struktogramme auf iPad, Chromebook und Linux

*Programmieren (6)*
35. Struktogramm in Python umwandeln und ausführen
36. Struktogramm in Java übersetzen (passend zu v3.6)
37. Exportieren für Word, PowerPoint, LaTeX und PDF
38. Eigene Operatoren mit Platzhaltern
39. Pseudocode-Stile: Cambridge, AQA, OCR, AP CSP, IB (EN)
40. Teilen und Cloud: Struktogramme zwischen Schule und Zuhause

**Alte Adressen:** jede der 64 alten Adressen zeigt per 301-Weiterleitung auf den passenden neuen Artikel (Tabelle `src/data/blogRedirects.ts`, daraus erzeugt das Sitemap-Skript die nginx-`map`). Kein Link geht verloren.

**Wellen:** je 10 Artikel, du liest die erste Welle gegen, danach gleicher Stil für den Rest. Reihenfolge: Grundlagen → Prüfung → Algorithmen → Rest.

## 3. Sitemap-Skript

`scripts/sitemap.mjs`, läuft automatisch in `npm run build:web`:
- erzeugt `public/sitemap.xml` aus Startseite, Unterseiten und allen Blog-Artikeln (mit `lastmod` aus dem Artikeldatum)
- erzeugt die nginx-Weiterleitungen aus `blogRedirects.ts`
- Test: jede Sitemap-Adresse hat eine vorgerenderte Seite, keine Adresse doppelt, keine alte Adresse ohne Ziel
- `/app` bleibt draußen

## 4. Schreibtischtest / Ablauf-Simulator (v3.5)

**Was der Nutzer sieht:** Knopf „▶ Schritt für Schritt“ in der Werkzeugleiste. Unten öffnet sich eine Leiste mit ⏮ ◀ ▶ ⏭ und Geschwindigkeit. Das aktuelle Element ist im Struktogramm farbig hervorgehoben, bei Verzweigungen leuchtet der gewählte Zweig. Daneben eine **Trace-Tabelle**: eine Zeile pro Schritt, eine Spalte pro Variable, geänderte Werte fett. Eingaben (`input`) fragt ein kleines Feld ab, oder man trägt sie vorher als Liste ein.

**Technik:** Der Python-Konverter erzeugt bereits ausführbaren Code. Er bekommt einen Modus, der vor jedem Element `__trace(node_id, locals())` einfügt. Der Code läuft im bestehenden Pyodide-Worker, der jeden Schritt meldet. Schritte werden gespeichert, damit man auch zurückspulen kann. Endlosschleifen stoppen nach 10 000 Schritten mit Hinweis.

**Im Browser:** Pyodide ist auf der Website bisher nicht aktiv (nur Download-Hinweis). Für den Simulator lohnt es sich, Pyodide auch im Web zu laden (ca. 10 MB, erst beim ersten Klick). Dann läuft auch „Python ausführen“ im Browser.

**Prüfungsmodus:** Simulator aus, wie alle Hilfen.

**Lernwert:** Export der Trace-Tabelle als Bild/CSV für Hausaufgaben. Modus „Selbst ausfüllen“: Schüler füllen die Tabelle, das Programm vergleicht.

## 5. Java-Export (v3.6)

- Neuer Konverter `javaExport.ts` mit derselben Struktur wie `pythonExport.ts` (teilt sich die Erkennung von Operatoren, Variablen und Typen aus `variableContext.ts`)
- Typen aus Deklarationen (`Ganzzahl` → `int`, `Kommazahl` → `double`, `Text` → `String`, `Wahrheitswert` → `boolean`, Arrays → `int[]` …); ohne Typ: Hinweis wie beim Python-Export
- Ausgabe als `public class Main` mit `main`, Unterprogramme als `static`-Methoden, Eingabe über `Scanner`
- Im Export-Dialog Umschalter Python / Java; Stresstests wie beim Python-Export (kompilieren mit `javac`, falls vorhanden, sonst überspringen)
- Ausführen nur Python; Java nur Code

## 6. Nicht geplant
- Code → Struktogramm (gestrichen)
- C#-/JavaScript-Export: erst bei Nachfrage
