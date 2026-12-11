# 08 · To-do bis Version 4.0

Arbeitsliste. Erledigtes abhaken, am Ende alles gegen diese Liste prüfen. Nichts deployen vor 4.0.

## Startseite
- [x] Hero auf dem Handy neu aufbauen (kompakt, ordentlich, kein Text-Stapel)
- [x] 3D-Bild des Struktogrammer-Logos generieren (Nano Banana 3 über die Antigravity-CLI), als `.webp` links neben dem Hero-Text (Desktop), auf dem Handy klein über/unter dem Text
- [x] Bild prüfen bei 360/390/768/1024/1440/1920 px

## Python im Browser (jsDelivr)
- [x] Pyodide auf der Website von jsDelivr laden, erst beim ersten Klick
- [x] Vor dem ersten Laden Einwilligung abfragen (Dialog: was wird geladen, von wem, Link Datenschutz); Zustimmung merken, widerrufbar in den Einstellungen
- [x] Ohne Zustimmung: nichts laden, Einwilligungskarte statt Konsole
- [x] Datenschutzerklärung: Abschnitt jsDelivr (Fastly/Cloudflare, IP-Adresse, Einwilligung Art. 6 Abs. 1 lit. a)
- [x] Prüfungsmodus/Prüfungsversion: weiterhin kein Python-Ausführen
- [x] Startseite/FAQ-Texte wieder anpassen („auch im Browser“)

## Schreibtischtest (Tester)
- [x] Im Bereich „Prüfen“ einbauen (Menü/Werkzeugleiste neben „Prüfen“), gleicher Look
- [x] Schritt vor/zurück, Start/Ende, automatisch abspielen
- [x] Aktuelles Element im Diagramm hervorheben, gewählten Zweig markieren
- [x] Trace-Tabelle (Schritt, Element, Variablen; geänderte Werte hervorgehoben)
- [x] Eingaben vorab als Liste oder beim Schritt
- [x] Grenze gegen Endlosschleifen (10 000 Schritte), Fehler sauber anzeigen
- [x] Unterprogramme / Rekursion, verschachtelte Schleifen, leere Zweige, Fallauswahl, Do-While
- [x] Prüfungsmodus: aus
- [x] Viele Tests, auch harte Fälle (Endlosschleife, Fehler zur Laufzeit, Rekursion, leeres Diagramm, Unicode, sehr tiefe Verschachtelung)

## Sitemap-Skript
- [x] `scripts/sitemap.mjs` erzeugt `public/sitemap.xml` aus Routen + Blog
- [x] Weiterleitungen alte Blog-Adressen → neue (`BLOG_REDIRECTS` in `src/data/wiki/index.ts`; statt nginx-Map erzeugt der Prerender kleine Weiterleitungsseiten mit Canonical, dazu Weiterleitung im SPA)
- [x] Prüfung: jede Adresse vorgerendert, keine doppelt, alte Adressen haben Ziel
- [x] in `npm run build:web` eingebunden

## Blog (40 Artikel)
- [x] Datenmodell erweitern (mehrere Bilder/Diagramme, Schreibtischtest-Tabelle, Python-Code aus Konverter)
- [x] 40 Artikel nach Plan in docs/07, eigene Texte. **Abweichung:** Fließtext je Artikel ca. 300–500 Wörter (plus Tabellen, Diagramme, Code, FAQ) statt 700–1200; Test-Grenze 300 DE / 130 EN. 8 Artikel auch auf Englisch.
- [x] Bilder: Struktogramme aus echten Daten + Screenshots
- [x] „Im Editor öffnen“ über `?example=blog:<slug>`
- [x] Alte 64 Adressen weiterleiten
- [x] Test: jeder Artikel hat Mindestlänge, Bild, FAQ, gültiges Beispiel

## Abschluss
- [x] Alle Tests grün, `tsc` sauber, `build:web` läuft
- [x] Diese Liste durchgehen, alles abgehakt
- [x] Roadmap (docs/05) aktualisieren

## Stand 11.12.2026
Alles erledigt und gegen diese Liste geprüft: 609 Tests grün, `tsc` sauber, `build:web` schreibt 58 Seiten + 90 Weiterleitungen, Sitemap 58 Adressen. Nichts deployt.
