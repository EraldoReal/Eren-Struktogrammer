# 02 · Projektaufbau & Architektur

## 1. Technologie-Stack
- **Frontend:** React 18, TypeScript 5, Tailwind CSS v4, Vite 6, Lucide Icons, lokal gebündelte Fonts (`@fontsource/inter`, `@fontsource/jetbrains-mono`)
- **State Management:** Zustand v5 (`src/store/editorStore.ts`) mit Undo/Redo-Snapshot-Stack pro Projekt-Tab
- **Desktop Shell:** Tauri v2 (`src-tauri/`) mit `tauri-plugin-dialog`, `tauri-plugin-fs`, `tauri-plugin-process`, `tauri-plugin-updater` und nativer deutscher macOS-Menüleiste (`src-tauri/src/lib.rs`)
- **Testing:** Vitest (`src/**/*.test.ts`)

## 2. Verzeichnisstruktur

```text
├── src/
│   ├── App.tsx                       # App-Routing (/, /en, /app, /blog, SEO-Seiten), Prüfung-Banner, Modals
│   ├── config/
│   │   └── edition.ts                # IS_EXAM_EDITION + enforceEditionSettings() (Standard vs. Prüfung)
│   ├── model/
│   │   ├── types.ts                  # DiagramNode, StruktogrammDocument, ProjectTabState, AppSettings
│   │   ├── defaults.ts               # createDefaultAppSettings(), createNode(), createDefaultStyle()
│   │   ├── operations.ts             # Reine Baum-Operationen (insert, delete, move, switch cases)
│   │   └── serializer.ts             # .stgp (JSON), .stgr (JSON), Structorizer .nsd (XML) + Normalisierung
│   ├── engine/
│   │   ├── layout.ts                 # DIN-66261 Geometrie- & Textumbruch-Engine + formatDiagramTitle()
│   │   ├── svgExport.ts              # Standalone SVG-Export (ohne UI-Overlays / Warn-Badges)
│   │   ├── variableContext.ts        # Scope-Tracking, Parameter-Parsing, collectProjectFunctions()
│   │   ├── smartLowercase.ts         # Word-Style Auto-Kleinschreibung beim Tippen & Commit
│   │   ├── autocomplete.ts           # Phasen-Analyse & Vorschläge (Op, Typ, Param, Var, Loop, Func)
│   │   ├── variableCheck.ts          # Live-Check für undeklarierte / unbekannte Variablen
│   │   ├── pythonExport.ts           # Struktogramm → Python-3-Umwandler (inkl. Operatoren-Mapping)
│   │   ├── pythonRun/                # Python ausführen: runner.py, Web Worker (Pyodide), Konsolen-Steuerung
│   │   └── pythonSyntax.ts           # Eingebauter Python-Syntax-Validator (gegen CPython geprüft)
│   ├── store/
│   │   ├── editorStore.ts            # Zentraler Zustand-Store, History, Settings-Persistenz
│   │   └── i18n.ts                   # Zweisprachige Oberflächentexte (DE / EN)
│   ├── platform/
│   │   ├── adapter.ts                # Einheitliches PlatformAdapter Interface (Web vs. Desktop)
│   │   ├── webAdapter.ts             # Browser File System Access API / Blob + localStorage
│   │   └── tauriAdapter.ts           # Native Datei-Dialoge, Rust read_file_by_path, AppConfig/settings.json
│   ├── components/
│   │   ├── WorkspaceCanvas.tsx       # 2D-Arbeitsfläche (3600×2400), Wheel-Zoom, Pointer-Panning
│   │   ├── DiagramWindow.tsx         # Verschieb-/skalierbares Diagramm-Fenster mit Pointer-Events
│   │   ├── DiagramRenderer.tsx       # Interaktives SVG, Inline-Textarea, Autocomplete, Live-Check
│   │   ├── MenuBar.tsx               # Web/Win-Menüleiste (Datei, Bearbeiten, Element, Ansicht, Optionen, Hilfe)
│   │   ├── Toolbar.tsx               # Werkzeuge (1-7), + Einfügen, Undo/Redo, Zoom, Export, Operatoren
│   │   ├── OperatorsSidebar.tsx      # Sticky BW-Operatorenliste v2.2 + eigene Operatoren
│   │   ├── SettingsModal.tsx         # Programmeinstellungen (Suggestions, Enter/Tab, Check, Prüfungsmodus, Stil)
│   │   ├── LandingPage.tsx           # Helle DIN-Landingpage + Next-Gen Showcase + Einklapp-Changelog + FAQ + Prüfungsversion
│   │   ├── BlogPages.tsx             # Zweisprachiger Blog mit Live-SVG-Vorschauen & "Im Editor öffnen"
│   │   ├── SeoPages.tsx              # Dedizierte SEO-Routen (/din-66261, /operatorenliste-abitur, ...)
│   │   └── ...Modals.tsx             # PythonEditorSidebar, PythonCodeEditor, PythonConsole, HelpModal, PrintModal, ShareModal, UpdateModal, DownloadNoticeModal, DownloadStatsModal, BugReportModal, PythonExportModal
│   ├── data/
│   │   ├── operators.ts              # BW-Abitur-Operatorenliste v2.2 (DE/EN)
│   │   ├── changelog.ts              # Strukturierte Release-Historie (DE/EN)
│   │   └── blogPosts*.ts             # 55 zweisprachige Artikel (Parts 1–4)
│   ├── export/exporter.ts            # SVG-, PNG- (1x/2x/3x) und Zwischenablage-Screenshot-Export
│   └── utils/
│       ├── confirm.ts                # Native/Fallback Bestätigungsdialoge
│       ├── shareLink.ts              # AES-GCM Client-Verschlüsselung & 24h Share-Links
│       ├── bugReport.ts              # Bug-Report-Client (/api/feedback + E-Mail/GitHub-Fallback)
│       └── downloadStats.ts          # Anonymer Download-Zähler (/api/downloads)
├── scripts/
│   ├── build-exam.mjs                # Cross-Platform-Build-Wrapper für VITE_EXAM_EDITION=true
│   └── prerender*.{mjs,tsx}          # Statisches SEO-/Blog-Prerendering für dist/
├── public/
│   ├── sitemap.xml                   # 119 indexierte URLs (Startseiten, SEO-Seiten, 55×2 Blogposts, /app)
│   └── downloads/version.json        # Aktuelle Desktop-Versionsinfo für die Webseite
└── src-tauri/                        # Rust/Tauri v2 Backend (`tauri.conf.json` + `tauri.exam.conf.json`)
```

## 3. Persistenz & Einstellungen (`AppSettings`)
`updateAppSettings()` ruft immer `getPlatformAdapter().saveSettings(next)` auf:
- **Web:** `localStorage` unter Schlüssel `hus-struktogrammer:settings` (spricht `language`, `theme`, `uiScale`, `defaultStyle`, `showInsertionHints`, `enableSuggestions`, `acceptSuggestionsWithEnter`, `enableVariableCheck`, `examMode`, `recentFiles`, `customOperators` dauerhaft ab).
- **Desktop (Tauri):** `settings.json` im `BaseDirectory.AppConfig` (getrennte App-Ordner durch eigene Bundle-IDs: `app.best-tools.struktogrammer` für die Standard-App, `app.best-tools.struktogrammer.exam` für die Prüfungsversion).

## 4. Vektor-Rendering & Zooming
- `WorkspaceCanvas.tsx` trennt das `3600×2400`-Punktraster von den Diagramm-Fenstern und verwendet **keinerlei CSS `transform: scale(...)`**.
- `DiagramWindow.tsx` und `DiagramRenderer.tsx` skalieren `left/top`, Schriftgrößen, Paddings und das `<svg>` nativ über `width={Math.round(layout.width * zoom)}` auf unveränderter `viewBox`. Dadurch bleibt jede Linie und Schrift auf macOS Retina / Safari / WKWebView bei 50 % – 250 % Zoom gestochen scharf.
