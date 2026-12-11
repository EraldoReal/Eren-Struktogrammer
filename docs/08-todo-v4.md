# 08 · To-do bis Version 4.0

Arbeitsliste. Erledigtes abhaken, am Ende alles gegen diese Liste prüfen. Nichts deployen vor 4.0.

## Startseite
- [ ] Hero auf dem Handy neu aufbauen (kompakt, ordentlich, kein Text-Stapel)
- [ ] 3D-Bild des Struktogrammer-Logos generieren (Nano Banana 3 über die Antigravity-CLI), als `.webp` links neben dem Hero-Text (Desktop), auf dem Handy klein über/unter dem Text
- [ ] Bild prüfen bei 360/390/768/1024/1440/1920 px

## Python im Browser (jsDelivr)
- [ ] Pyodide auf der Website von jsDelivr laden, erst beim ersten Klick
- [ ] Vor dem ersten Laden Einwilligung abfragen (Dialog: was wird geladen, von wem, Link Datenschutz); Zustimmung merken, widerrufbar in den Einstellungen
- [ ] Ohne Zustimmung: nichts laden, Hinweis auf Desktop-App
- [ ] Datenschutzerklärung: Abschnitt jsDelivr (Fastly/Cloudflare, IP-Adresse, Einwilligung Art. 6 Abs. 1 lit. a)
- [ ] Prüfungsmodus/Prüfungsversion: weiterhin kein Python-Ausführen
- [ ] Startseite/FAQ-Texte wieder anpassen („auch im Browser“)

## Schreibtischtest (Tester)
- [ ] Im Bereich „Prüfen“ einbauen (Menü/Werkzeugleiste neben „Prüfen“), gleicher Look
- [ ] Schritt vor/zurück, Start/Ende, automatisch abspielen
- [ ] Aktuelles Element im Diagramm hervorheben, gewählten Zweig markieren
- [ ] Trace-Tabelle (Schritt, Element, Variablen; geänderte Werte hervorgehoben)
- [ ] Eingaben vorab als Liste oder beim Schritt
- [ ] Grenze gegen Endlosschleifen (10 000 Schritte), Fehler sauber anzeigen
- [ ] Unterprogramme / Rekursion, verschachtelte Schleifen, leere Zweige, Fallauswahl, Do-While
- [ ] Prüfungsmodus: aus
- [ ] Viele Tests, auch harte Fälle (Endlosschleife, Fehler zur Laufzeit, Rekursion, leeres Diagramm, Unicode, sehr tiefe Verschachtelung)

## Sitemap-Skript
- [ ] `scripts/sitemap.mjs` erzeugt `public/sitemap.xml` aus Routen + Blog
- [ ] Weiterleitungen alte Blog-Adressen → neue (`src/data/blogRedirects.ts`, nginx-Map)
- [ ] Prüfung: jede Adresse vorgerendert, keine doppelt, alte Adressen haben Ziel
- [ ] in `npm run build:web` eingebunden

## Blog (40 Artikel)
- [ ] Datenmodell erweitern (mehrere Bilder/Diagramme, Schreibtischtest-Tabelle, Python-Code aus Konverter)
- [ ] 40 Artikel nach Plan in docs/07, je 700–1200 Wörter, eigene Texte
- [ ] Bilder: Struktogramme aus echten Daten + Screenshots
- [ ] „Im Editor öffnen“ über `?example=blog:<slug>`
- [ ] Alte 64 Adressen weiterleiten
- [ ] Test: jeder Artikel hat Mindestlänge, Bild, FAQ, gültiges Beispiel

## Abschluss
- [ ] Alle Tests grün, `tsc` sauber, `build:web` läuft
- [ ] Diese Liste durchgehen, alles abgehakt
- [ ] Roadmap (docs/05) aktualisieren
