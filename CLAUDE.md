# Eren Struktogrammer (Strukto Online) — Projekt-Kontext

Plattformübergreifender Editor für **Nassi-Shneiderman-Struktogramme nach DIN 66261** (Web-App unter `https://struktogrammer.dev` sowie native Desktop-Apps für macOS Universal, Windows & Linux via Tauri v2).
Aktueller Stand: **v4.1.0** (Branch `feature/v4.1-java`, noch nicht veröffentlicht) · Lizenz: **PolyForm Noncommercial License 1.0.0** (Source-Available, keine kommerzielle Nutzung durch Dritte).

## Wichtigste Befehle

```bash
npm run dev          # Lokaler Vite Dev-Server (Port 1420)
npm run test         # Vitest Unit-Tests (aktuell 70 Testdateien, 1013 Tests – inkl. Python- und Java-Stresstests, brauchen python3 ≥ 3.10 bzw. ein JDK ≥ 11 (`JAVA_HOME`) bzw. das .NET SDK (`DOTNET_ROOT`), sonst übersprungen)
npm run build        # TypeScript Check (tsc -b) + Production Web-Build (dist/)
npm run build:exam   # Build der Prüfungs-Edition (VITE_EXAM_EDITION=true)
npm run build:web    # Build + Prerendering der SEO-/Blog-Seiten (für den Web-Deploy verwenden!)
cargo check --manifest-path src-tauri/Cargo.toml                         # Rust/Tauri Check (Standard)
cargo check --manifest-path src-tauri/Cargo.toml --features exam-edition # Rust/Tauri Check (Prüfungsversion)
npm run tauri dev    # Desktop-App lokal starten
```

## Zentrale Architektur-Regeln (bitte immer beachten!)

1. **Kein CSS `transform: scale(...)` auf Diagrammen:** In `WorkspaceCanvas.tsx`, `DiagramWindow.tsx` und `DiagramRenderer.tsx` wird natives Vektor-Zooming (`svg width={width * zoom}` auf `viewBox` + skalierte Koordinaten/Schriftgrößen) genutzt. Niemals `transform: scale(...)` wieder einführen, sonst rasterisiert macOS WebKit/WKWebView bei >100 % Zoom oder beim Pannen unscharfe Texturen.
2. **Pointer Events für iPad & Touch:** Alle Drag-, Resize-, Scale- und Pan-Interaktionen nutzen `onPointerDown` + `pointermove`/`pointerup`/`pointercancel` mit `touch-none`.
3. **Prüfungsmodus (`examMode`):** Ist `appSettings.examMode === true`, müssen sämtliche v2-Assistenten (Suggestions, Smart-Lowercase, Struktogramm-Check) sowie „Struktogramm prüfen“, der Python-Export und das Python-Ausführen (Menüpunkt + Toolbar-Button ausgegraut, Dialog geschlossen) strikt deaktiviert und in `SettingsModal.tsx` gesperrt sein, der freie Python-Editor bleibt dagegen erlaubt (eigener, leer startender Prüfungs-Puffer, keine Autovervollständigung), während `App.tsx` oben rechts das rote `! PRÜFUNG` / `! EXAM`-Banner einblendet.
4. **Eingebaute Operatoren, Datentyp-Vorschläge und Smart-Lowercase nur auf Deutsch (`language === 'de'`):** Sie basieren auf deutscher / BW-Abitur-Syntax und werden bei `language === 'en'` unterdrückt. **Ausnahmen (ab v3.3):** Eigene Operatoren mit Bedeutung (`src/engine/customOperators.ts`) funktionieren in beiden Sprachen, ihre Vorschläge erscheinen daher auch auf Englisch; die Struktogramm-Prüfung (Hinweise, „Prüfen“) läuft auf Deutsch und Englisch, die Meldungen kommen in der Sprache der Oberfläche (`lang`-Parameter der Prüf-Funktionen). Im Prüfungsmodus ist alles davon aus.
5. **Deploy-Schutz für `/downloads/`:** Beim Web-Deploy nach `dist/` muss `downloads/` auf dem Server zwingend exkludiert bleiben (`--exclude 'downloads/'`), damit `version.json` und die alten Installer-Kopien nicht gelöscht werden. Neue Downloads laufen über GitHub Releases (`src/config/downloads.ts`).
6. **Versionierung:** Bei jedem Release müssen `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `public/downloads/version.json`, `index.html`, `CHANGELOG.md` und `src/data/changelog.ts` synchron gehalten werden.
7. **Native Prüfungsversion (`IS_EXAM_EDITION` / `exam-edition`):** Beide Desktop-Apps teilen sich exakt dieselbe Codebasis ohne Duplikation. Die Prüfungsversion (`Eren Struktogrammer Prüfung`, Bundle-ID `app.best-tools.struktogrammer.exam` vs. Standard `app.best-tools.struktogrammer`) wird über `npm run build:exam` (`src/config/edition.ts`) + `src-tauri/tauri.exam.conf.json` + Cargo-Feature `exam-edition` (`src-tauri/src/lib.rs`) gebaut. Sie erzwingt `examMode: true` (in `SettingsModal.tsx` gesperrt), deaktiviert Share-Links (`#s=` und Menü), Python-Export, v2-Assistenten, Bug-Reports, Download-Tab und den Tauri-Updater (komplett offline-only; Updates erfolgen über neue Installer).

## Weitere Kontext-Dokumente

- [docs/01-projektueberblick-und-ziele.md](docs/01-projektueberblick-und-ziele.md) — Vision, Zielgruppe, Lizenz & Meilensteine
- [docs/02-architektur-und-aufbau.md](docs/02-architektur-und-aufbau.md) — Dateistruktur, Datenmodell, Store, Renderer & Adapter
- [docs/03-features-und-engines-v2.md](docs/03-features-und-engines-v2.md) — IntelliSense, Scope-Tracking, Smart-Lowercase, Live-Check & Prüfungsmodus
- [docs/04-deployment-und-release-workflow.md](docs/04-deployment-und-release-workflow.md) — Web-Deploy, Cloudflare-Cache, GitHub Actions Desktop-Builds & Updater
- [docs/05-roadmap-und-ideen.md](docs/05-roadmap-und-ideen.md) — Geplante Weiterentwicklungen & Ideen ab v2.1
