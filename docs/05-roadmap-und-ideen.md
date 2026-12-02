# 05 · Roadmap & Ideen für künftige Versionen (v2.3+)

Gesammelte Ideen, die als nächste Ausbaustufen sinnvoll auf dem aktuellen Stand aufbauen können:

## 1. Weitere Code-Generatoren (Pseudocode, Java & C#)
- **Python 3** ist seit v2.1.0 über `pythonExport.ts` umgesetzt; analog ließen sich aus der DIN-66261-Struktur und dem Scope-Wissen (`variableContext.ts`) auch **Java**, **C#** oder klassischer **Pseudocode** generieren.

## 2. Interaktive Schreibtischtest- / Trace-Tabelle
- Step-by-Step-Simulation oder halbautomatische Trace-Tabelle für kleine Struktogramme (Schüler geben Eingabewerte vor und verfolgen jede Variablenänderung je Block).

## 3. 1-Klick-Unterrichtsvorlagen („Beispiele einfügen“)
- Kleines Vorlagen-Menü unter `+ Einfügen` oder `Datei → Vorlagen…` für typische Aufgaben (*Notendurchschnitt*, *Binäre Suche*, *Bubblesort*, *Abo-Rechner mit Unterprogramm*).

## 4. Cache-Buster für Desktop-Download-Links
- In `src/components/DownloadNoticeModal.tsx` `?v=${__APP_VERSION__}` an die `.dmg`- und `.exe`-Download-URLs anhängen, sodass neue Desktop-Releases auch ohne manuelles Cloudflare Cache-Purge sofort geladen werden.

## 5. Automatische Update- & Sitemap-Skripte
- `npm run` Helper-Skript für die automatische Aktualisierung von `public/sitemap.xml` aus `src/data/blogPosts*.ts` sowie ein kleines Release-Skript zum Spiegeln fertiger GitHub-Release-Installer in `/downloads/`.
