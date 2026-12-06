# 04 · Deployment, Builds & Server-Setup

## 1. Web-Architektur auf dem Homeserver (`Server 01`)
Die Produktiv-Webseite `https://struktogrammer.dev` läuft über:
- **Routing:** Internet → Cloudflare Edge (SSL / CDN Cache) → Cloudflare Tunnel (`public_cf_tunnel`) → Docker-Netzwerk `public_network` → Nginx (`public_web`)
- **Web-Root auf dem Host (`ssh server`):** `/home/eren/server/public-net/sites/struktogramm/`
- **Nginx-Konfiguration:** `/home/eren/server/public-net/nginx.conf` (inkl. `/stats/` First-Party Umami Proxy sowie `/api/share`, `/api/feedback` und `/api/downloads` Proxys)

## 2. Web-App deployen

```bash
# 1. Tests, TypeScript-Check & Production-Build lokal prüfen
npm run test
npm run build:web   # Build + Prerendering der SEO-/Blog-Seiten (für den Web-Deploy!)
cargo check --manifest-path src-tauri/Cargo.toml

# 2. Auf den Webserver synchronisieren (WICHTIG: downloads/ exkludieren!)
rsync -avz --delete --exclude 'downloads/' dist/ server:/home/eren/server/public-net/sites/struktogramm/
```

> **Achtung:** Niemals `--exclude 'downloads/'` vergessen, da sonst die im Ordner `downloads/` liegenden Desktop-Installer (`Eren-Struktogrammer-macOS.dmg`, `Eren-Struktogrammer-Windows.exe`, `Eren-Struktogrammer-Pruefung-macOS.dmg`, `Eren-Struktogrammer-Pruefung-Windows.exe`) und `version.json` auf dem Server gelöscht werden!

## 3. Desktop-Releases (Standard & Prüfungsversion: macOS Universal, Windows & Linux)
Der Desktop-Build wird vollautomatisch über GitHub Actions ([.github/workflows/build-desktop.yml](../.github/workflows/build-desktop.yml)) ausgeführt, sobald ein Git-Tag `v*` gepusht wird:

1. **Version überall synchron aktualisieren:**
   - `package.json` & `package-lock.json` (`"version"`)
   - `src-tauri/tauri.conf.json` (`"version"`)
   - `src-tauri/Cargo.toml` (`version`) + `cargo check` für `src-tauri/Cargo.lock`
   - `public/downloads/version.json` (`"version"`, `"notes"`)
   - `index.html` (`"softwareVersion"` im JSON-LD)
   - `CLAUDE.md`, `CHANGELOG.md` & `src/data/changelog.ts` (DE + EN)
2. **Commit & Tag pushen:**
   ```bash
   git add -A
   git commit -m "Release vX.Y.Z: ..."
   git push origin main
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```
3. **GitHub Actions Build abwarten:** Das Release bleibt ein **Entwurf**, bis alle Installer dranhängen; der Job `publish` veröffentlicht es dann als „latest“. Schlägt ein Build fehl, bleibt das vorige Release aktiv. Der Job `draft` legt den Entwurf an und reicht seine ID an `tauri-action` weiter (bei v3.0.0 entstanden ohne die ID zwei Entwürfe).
   - Job **`build`** (Standard-Edition `app.best-tools.struktogrammer`): baut `macos-latest` (`--target universal-apple-darwin`), `windows-latest` und `ubuntu-22.04` inkl. Signaturdateien (`.sig`) und `latest.json` für den Tauri In-App-Updater. Bestehende Standard-Desktop-Apps aktualisieren sich anschließend über **Hilfe → Nach Updates suchen…**.
   - Job **`build-exam`** (Prüfungsversion `app.best-tools.struktogrammer.exam`, läuft nach `build`): baut `macos-latest` und `windows-latest` mit `--config src-tauri/tauri.exam.conf.json --features exam-edition` (`npm run build:exam`), ohne `latest.json` zu überschreiben, und lädt `Eren-Struktogrammer-Pruefung-macOS.dmg` sowie `Eren-Struktogrammer-Pruefung-Windows.exe` ans selbe Release hoch.
4. **Downloads:** Die Website verlinkt auf `https://github.com/EraldoReal/Eren-Struktogrammer/releases/latest/download/<Name>` ([`src/config/downloads.ts`](../src/config/downloads.ts)). Der Job **`stable-names`** hängt dafür `Eren-Struktogrammer-macOS.dmg` und `Eren-Struktogrammer-Windows.exe` ans Release; die beiden Prüfungs-Installer lädt `build-exam` hoch. Es muss nichts mehr auf den Homeserver gespiegelt werden. Die Website erst deployen, wenn das neueste Release alle vier Namen enthält:
   ```bash
   gh release view --json assets -q '.assets[].name' | grep '^Eren-Struktogrammer-'
   ```

## 4. Alte Download-Kopien auf dem Homeserver
Unter `sites/struktogramm/downloads/` liegen noch ältere Installer, falls externe Links darauf zeigen. Neue Releases werden dort nicht mehr abgelegt; `--exclude 'downloads/'` beim Web-Deploy bleibt trotzdem Pflicht.

## 5. SEO & Sitemap pflegen
Bei neuen Blogposts in `src/data/blogPostsPart*.ts` anschließend `public/sitemap.xml` aktualisieren (aktuell 55 zweisprachige Artikel + 9 Kern-/SEO-Seiten = 119 URLs).

## 6. Bug-Report-API (`/api/feedback`)
„Hilfe → Fehler melden…“ (Editor) bzw. „Fehler melden“ (Footer der Landingpage) schickt Berichte per `POST https://struktogrammer.dev/api/feedback` an einen eigenen kleinen Dienst – kein GitHub-Konto nötig. E-Mail, GitHub-Issue und „Text kopieren“ bleiben als Alternativen im Dialog.

- **Container:** `public_feedback_api` (compose-Service `feedback_api`, `node:22-alpine`), nur Docker-intern auf `public_network:3101`, kein Host-Port. Getrennt von der Share-API.
- **Code:** Quelle liegt in [`server/feedback-api/`](../server/feedback-api/), auf dem Server unter `/home/eren/server/public-net/feedback-api/` (`server.mjs`, `list.mjs`, SQLite in `data/feedback.db`).
- **Nginx:** `location /api/feedback` im `struktogrammer.dev`-Block (`client_max_body_size 256k`).
- **Schutz:** 5 Berichte/Stunde pro IP, 300/Tag global, Honeypot-Feld `website`, Längenlimits, CORS nur für strukto/erm/sql, Tauri und localhost. IPs werden nicht gespeichert; Berichte werden nach 12 Monaten automatisch gelöscht (siehe Datenschutzhinweis in `HelpModal.tsx`).

```bash
# Neue Berichte anzeigen
ssh server "docker exec public_feedback_api node --experimental-sqlite /app/list.mjs"
# Alle Berichte (max. 200) / Bericht #12 als erledigt markieren
ssh server "docker exec public_feedback_api node --experimental-sqlite /app/list.mjs all"
ssh server "docker exec public_feedback_api node --experimental-sqlite /app/list.mjs done 12"

# Übersetzungs-Meldungen („Falsche Übersetzung melden“): Code ansehen / Struktogramme als Datei holen
ssh server "docker exec public_feedback_api node --experimental-sqlite /app/list.mjs code 12"
ssh server "docker exec public_feedback_api node --experimental-sqlite /app/list.mjs project 12" > meldung-12.stgp

# Code-Update ausrollen (nur dieser Container wird neu gestartet)
scp server/feedback-api/server.mjs server/feedback-api/list.mjs server:/home/eren/server/public-net/feedback-api/
ssh server "docker restart public_feedback_api"
```

## 7. Prerendering (SEO) & robots.txt
`npm run build:web` führt nach dem normalen Build `scripts/prerender.mjs` aus. Für jede URL aus `public/sitemap.xml` (außer `/` und `/app`) entsteht `dist/<route>/index.html` mit dem echten React-Markup der Seite sowie eigenem `<title>`, Description, Canonical, hreflang, Open Graph und (bei Blogposts) `BlogPosting`-JSON-LD. So sehen auch Crawler ohne JavaScript (GPTBot, ClaudeBot, PerplexityBot, Bing) den Inhalt.

- **Keine Logik-Änderung:** `dist/index.html` bleibt byte-identisch (Editor `/app` und Desktop-App laden weiterhin genau diese Datei; das Skript bricht ab, falls sie sich ändert). Im Browser ersetzt `createRoot()` das vorgerenderte Markup wie bisher.
- **Desktop-Builds** (`beforeBuildCommand: npm run build`) enthalten kein Prerendering.
- **Neue Seiten:** URL in `public/sitemap.xml` eintragen – das Skript bricht ab, wenn es für eine Sitemap-URL keine Seite rendern kann. Neue SEO-Unterseiten zusätzlich in `scripts/prerender-entry.tsx` (`SEO_META`, Kopie von `PAGE_META` aus `SeoPages.tsx`) ergänzen.
- **robots.txt:** `/stats/` (Umami-Proxy) und `/api/` sind für Crawler gesperrt, damit sie ihr Crawl-Budget für echte Inhalte nutzen.

## 8. Anonyme Download-Statistiken (`/api/downloads`)
Klicks auf die Download-Buttons im `DownloadNoticeModal` zählen über `POST https://struktogrammer.dev/api/downloads` anonym nach App, Plattform (`mac`, `windows`, `mac-exam`, `windows-exam`) und `__APP_VERSION__`; der Link **Stats** in allen Website-Fußzeilen öffnet `DownloadStatsModal` (`GET /api/downloads?app=strukto`).

- **Container:** `public_downloads_api` (compose-Service `downloads_api`, `node:22-alpine` mit `--experimental-sqlite`), nur Docker-intern auf `public_network:3102`, kein Host-Port.
- **Server-Pfad:** `/home/eren/server/public-net/downloads-api/` (`server.mjs`, SQLite in `data/downloads.db`).
- **Datenschutz:** Speichert ausschließlich aggregierte Zähler — keine IP-Adressen, keine Cookies, kein User-Agent (nur In-Memory-Rate-Limit).


## Download-Seite und Linux-Installer (ab v3.3)

- Die Website hat eine Seite `/download` (`DownloadPageContent.tsx`, als Route in `SeoPages.tsx`, vorgerendert, in der Sitemap): oben Mac und Windows, darunter Linux (AppImage, .deb, .rpm), die Prüfungsversion und die letzten fünf Versionen mit Änderungsliste (aus `src/data/changelog.ts`).
- Der Job `stable-names` in `.github/workflows/build-desktop.yml` legt zusätzlich zu den Mac-/Windows-Namen versionsfreie Linux-Namen an: `Eren-Struktogrammer-Linux.AppImage`, `.deb`, `.rpm` (`src/config/downloads.ts`, `LINUX_FILES`). Der Veröffentlichen-Job prüft, dass sie vorhanden sind; fehlt eine, bleibt das Release ein Entwurf. Ein Test (`downloads.test.ts`) hält Workflow, Konfiguration und `version.json` zusammen.
- Linux-Downloads zählt der Download-Zähler nicht (der Dienst auf dem Server kennt nur mac, windows, mac-exam, windows-exam).
- Neue Blog-Artikel: `src/data/blogPostsPart5.ts` plus je zwei Einträge (de/en) in `public/sitemap.xml`; der Test `blogPosts.test.ts` prüft Vollständigkeit und Sitemap.
- „Über den Entwickler“ steht in `src/data/aboutDeveloper.ts`; solange dort `null` steht, erscheint der Abschnitt nicht.
