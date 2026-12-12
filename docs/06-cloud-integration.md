# 06 · Umsetzung der Cloud-Integration (`cloud.best-tools.app`)

Dieses Dokument ist das verbindliche Umsetzungs-Briefing für die Integration von **Eren Struktogrammer** in die gemeinsame **Best-Tools Cloud** (`https://cloud.best-tools.app/api/v1`).

> **Grundprinzip:** Cloud ist **100 % optional**. Lokales Öffnen/Speichern und das bestehende `localStorage`-Verhalten bleiben unverändert der Standard. Cloud-Funktionen ergänzen die App unter **Datei → Cloud & Sync** sowie über einen dezenten Cloud-Status-Button in der Topbar.

---

## 1. Zwingende Sicherheits- & Prüfungsmodus-Regel (CRITICAL)

Siehe `CLAUDE.md` und `src/config/edition.ts`:
1. Wenn `IS_EXAM_EDITION === true` (Prüfungsversion `npm run build:exam` / Cargo-Feature `exam-edition`):
   - **Keine** Cloud-Buttons, **kein** Login, **kein** Auto-Sync, **keine** Cloud-Share-Links (`?cloudShare=` / `?submission=` ignorieren!).
   - Gespeicherte Cloud-Tokens dürfen im Exam-Build gar nicht erst gelesen oder im Hintergrund aktualisiert werden.
2. Wenn `appSettings.examMode === true` (Prüfungsmodus in der Standard-App):
   - Alle Cloud-Aktionen (Öffnen, Speichern, Sync, Abgeben, Teilen) müssen in der UI ausgegraut/deaktiviert und im Store blockiert sein – exakt wie `createShareLink` und `bugReport`.

---

## 2. API-Basis & Authentifizierung

- **API Base URL:** `https://cloud.best-tools.app/api/v1` (konfigurierbar über `VITE_CLOUD_API_BASE` für lokale Tests gegen `http://100.95.62.2:3100/api/v1`).
- **Unterstützte Logins:**
  1. **Privat-Account:** `identifier` (E-Mail oder Username) + `password`.
  2. **Schul-Account ohne E-Mail:** `schoolSlug` (Schul-Kürzel, z. B. `gym-muster`) + `identifier` (Benutzername) + `password`.
- **Token-Verwaltung:**
  - `POST /auth/login` und `POST /auth/register` liefern `{ accessToken, refreshToken, expiresInSecs, user }`.
  - Bei `401 Unauthorized` automatisch 1× `POST /auth/refresh` mit `{ refreshToken, deviceLabel }` aufrufen (Token wird serverseitig rotiert → neues `refreshToken` sofort speichern!).
  - **Web & Tauri:** Session (`refreshToken`, letzter `user`) getrennt von Projektdaten speichern (in Web: `localStorage`; in Tauri v2: `appDataDir` JSON oder `localStorage`, niemals im Exam-Build!).

---

## 3. Dateiformat & Mapping auf `cloud_items`

Eren Struktogrammer nutzt `serializeProject(project)` / `parseProject(raw)` (`src/model/serializer.ts`, `ProjectDocument` in `src/model/types.ts`).

- **`kind` in der Cloud:** `'struktogramm'`
- **Upload / Speichern (`POST /items` bzw. `PUT /items/:id`):**
  - `contentJson`: Das geparste JSON-Objekt von `JSON.parse(serializeProject(project))`
  - `name`: Projektname (ohne Slashes, 1–200 Zeichen)
  - `scope`: `'personal'` (Standard für eigene Ordner) oder `'classroom_work'` (bei Kurs-/Schul-Aufgaben) bzw. `'classroom_material'` (nur für Lehrer!)
  - `mimeType`: `'application/json'`
- **Sync-Metadaten pro offenem Tab / Projekt:**
  Im Editor-Store (`src/store/editorStore.ts`) optional pro Projekt/Tab merken (nicht in der `.stgp`-Projektdatei dauerhaft hart verdrahten, sondern als Laufzeit-/Workspace-Metadaten):
  ```ts
  export interface CloudLinkMeta {
    itemId: string;
    version: number;
    scope: 'personal' | 'classroom_work' | 'classroom_material';
    classroomId?: string | null;
    assignmentId?: string | null;
    lastSyncedAt: string;
    dirtySinceSync: boolean;
  }
  ```

---

## 4. Konkrete UI- & Workflow-Anforderungen

### A. Menü & Cloud-Explorer-Modal (`Datei → Cloud & Sync`)
- **Cloud-Konto-Modal:**
  - Tabs: *Anmelden (Privat)* · *Schul-Login (ohne E-Mail)* · *Registrieren*
  - Nach Login: Anzeige von Name, Privat-Speicherbalken (`personalUsedBytes / 20 MB`), beigetretenen Schulen/Klassen + Button *„Mit Klassen-Code beitreten“*.
- **Cloud-Explorer-Modal („Aus Cloud öffnen…“ / „In Cloud speichern…“):**
  - Links/oben die zwei klaren Bereiche:
    1. **`📁 Meine Cloud`** (`scope=personal`, eigene Ordner anlegen/umbenennen/löschen, Filter automatisch auf `kind=struktogramm` + `folder`)
    2. **`🏫 Schule & Kurse`** (für jede Klasse in `user.classrooms` die 3 festen Bereiche):
       - **`📥 Aufgaben & Material`** (`GET /classrooms/:id/assignments` + `GET /items?scope=classroom_material&classroomId=...`) → Button *„Aufgabe starten“* (`POST /assignments/:id/start`)
       - **`✏️ Mein Kurs-Ordner`** (`GET /items?scope=classroom_work&classroomId=...`) → falls `classroom.allowLiveTeacherView === true`, deutlichen Hinweis anzeigen: *„Lehrkraft kann Arbeitsstand in diesem Kurs einsehen“*
       - **`📤 Abgaben`** → Abgabestatus, Frist, Button *„Aktuelles Struktogramm abgeben“* (`POST /assignments/:id/submit`) und Anzeige von `teacherFeedback` / `gradeLabel`!
  - **Papierkorb & Versionshistorie:**
    - `GET /items/:id/versions` + `POST /items/:id/restore-version/:version` (bis zu 15 Versionen wiederherstellbar).

### B. Speichern & Konfliktauflösung (`409 VERSION_CONFLICT`)
- Bei `Strg/Cmd+S` (wenn aktives Projekt ein `cloudLink` hat) → `PUT /items/:id` mit `expectedVersion: cloudLink.version`.
- Optionaler Auto-Save-Toggle (Standard z. B. manuell oder 30 s Debounce, solange online; bei Offline-Fehler bleibt alles lokal im Store erhalten und zeigt Badge *„Offline – nur lokal gesichert“*).
- **Bei `409 VERSION_CONFLICT`:** Konfliktdialog mit 3 Optionen:
  1. *Cloud-Version laden* (`GET /items/:id`)
  2. *Unter neuem Namen als Kopie speichern* (`POST /items`)
  3. *Cloud-Version überschreiben* (`PUT /items/:id` ohne `expectedVersion` bzw. mit `details.serverVersion`)

### C. Dauerhafte Share-Links & Lehrer-Review-Modus
1. **Dauerhafter Cloud-Share (`ShareModal.tsx` erweitern):**
   - Bestehender 24h-Share (`src/utils/shareLink.ts`) bleibt als anonymer Gast-Share erhalten.
   - Wenn eingeloggt und Datei in der Cloud: Option **„Dauerhaften Cloud-Link erstellen“** (`POST /items/:id/share`) → erzeugt Link `https://struktogrammer.dev/app?cloudShare=<slug>`.
   - Beim Start der App mit `?cloudShare=<slug>`: `GET /shares/:slug` laden, Vorschau öffnen + Button **„In meine Cloud kopieren (Fork)“** (`POST /shares/:slug/fork`) oder lokal bearbeiten.
2. **Lehrer-Prüfmodus (`?cloudItem=<id>` / `?submission=<snapshotItemId>`):**
   - Wenn eine Lehrkraft in `cloud.best-tools.app/admin` auf eine Schüler-Abgabe klickt, öffnet sich `https://struktogrammer.dev/app?cloudItem=<snapshotItemId>`.
   - Ist der User eingeloggt, lädt die App `GET /items/:id` im **schreibgeschützten Ansichts-Modus** (inkl. Hinweis-Banner oben: *„Abgabe-Ansicht (schreibgeschützt)“* + optionales direktes Feedback-Feld an `POST /admin/submissions/:id/review`).

---

## 5. Wichtige Fehlercodes sauber abfangen

- **`413 PERSONAL_QUOTA_EXCEEDED`**: Hinweis anzeigen (*„Privater Cloud-Speicher (20 MB) voll – lösche alte Dateien oder leere den Papierkorb“*). Schul-Ordner haben ein gemeinsames Limit pro Schule.
- **`429 RATE_LIMITED`**: Hinweis *„Zu viele Versuche, bitte kurz warten“* (`details.retryAfterSecs`).
- **`413 SCHOOL_QUOTA_EXCEEDED`**: Hinweis *„Speicher der Schule voll – bitte Lehrkraft informieren“*.
- **`507 SERVER_DISK_GUARD_100GB`**: Hinweis anzeigen (*„Server-Speicherschutz aktiv: Neue Uploads sind vorübergehend pausiert. Lokales Speichern funktioniert weiter.“*).

---

## 6. API-Endpunkt-Kurzreferenz

| Aktion | Methode & Pfad |
| :--- | :--- |
| Login / Register / Refresh | `POST /auth/login`, `POST /auth/register`, `POST /auth/refresh` |
| Profil & Klassen | `GET /me`, `POST /schools/join` |
| Ordner & Items listen | `GET /items?scope=...&classroomId=...&parentId=...` |
| Ordner / Datei anlegen | `POST /items/folder`, `POST /items` |
| Lesen / Updaten (mit Version) | `GET /items/:id`, `PUT /items/:id` |
| Versionen & Papierkorb | `GET /items/:id/versions`, `POST /items/:id/restore-version/:version`, `DELETE /items/:id` |
| Aufgaben & Abgeben | `GET /classrooms/:id/assignments`, `POST /assignments/:id/start`, `POST /assignments/:id/submit` |
| Dauerhafte Shares | `POST /items/:id/share`, `GET /shares/:slug`, `POST /shares/:slug/fork` |

*(Vollständiger API-Vertrag in `/Users/eren/Dev/best-tools-cloud/docs/API-CONTRACT.md`)*

> **Hinweis (2026-12-10):** Links zeigen auf `/app`, weil `/` die vorgerenderte Startseite ist. Mehrere offene Tabs dürfen den Refresh-Token nicht gleichzeitig erneuern (der Server rotiert ihn); Erneuerung über `navigator.locks` serialisieren. Neue Konto-Endpunkte (Passwort vergessen, Konto löschen, Export) stehen in `API-CONTRACT.md` §6.
