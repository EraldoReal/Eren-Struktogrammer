# 03 · Features & v2.0 Smart-Engines

## 1. Kernfunktionen (DIN 66261 Editor)
- **7 genormte Blöcke:** Sequenz, Unterprogramm (doppelte Seitenlinien), Zweifachverzweigung (`if`), Fallunterscheidung (`switch` inkl. Sonst-Zweig & dynamischer Kopfhöhe), kopfgesteuerte Schleife (`while`), fußgesteuerte Schleife (`doWhile`), Zählschleife (`for`).
- **Werkzeug- & Einfügemodus:** Element wählen (Tasten `1`–`7` oder Toolbar) → Klick auf blaue Einfügezone; alternativ `+ Einfügen` / `+ Quick Add`.
- **Freie 2D-Arbeitsfläche:** Mehrere Struktogramme pro Projekt-Tab nebeneinander (z. B. `Hauptprogramm` + Unterprogramme), verschiebbar, skalierbar (inkl. Textgröße), Raster-Anordnung (`arrangeDiagramsGrid`), ruhige Kameraposition beim Anlegen neuer Diagramme (`addDiagram` übernimmt aktuellen `panX`/`panY`).
- **iPad & Tablet Support:** Vollständige Pointer-Events (`onPointerDown` + `touch-none`) für Fenster-Drag, Breiten-/Größenskalierung und Canvas-Panning; Browser-Autokorrektur/Großschreibung im Textarea via `spellCheck={false}`, `autoCapitalize="off"`, `autoCorrect="off"` deaktiviert.
- **Direkt-Titel-Edit:** Doppelklick auf den Tabellen-Kopf im Struktogramm (`Hauptprogramm` / `funktion(a, b)`) bearbeitet Name und Parameterliste synchron über `renameDiagram`.
- **Export & Teilen:** SVG, PNG (1x/2x/3x, optional transparent), 1-Klick-Screenshot in die Zwischenablage, PDF/Druck, `.stgp`/`.stgr`/`.nsd`-Support sowie Ende-zu-Ende-verschlüsselte 24h-Share-Links (`#s=<id>.<key>`).

## 2. v2.0 IntelliSense & Autovervollständigung (`autocomplete.ts` + `variableContext.ts`)
- **Nur aktiv, wenn `language === 'de' && enableSuggestions && !examMode`.**
- **Phasen-Analyse (`analyzeCompletionPhase`):**
  1. `operator_prefix`: Am Zeilenanfang → Operatoren (`Deklaration:`, `Deklaration und Initialisierung:`, `Zuweisung:`, `Ausgabe:`, `Einlesen:`, `Rückgabe:`, `Aufruf:`, `Deklaration und Initialisierung und Aufruf:`) sowie passende Variablen; im `subroutine`-Block vor `:` erscheinen Projekt-Funktionen **und** Operatoren gemeinsam.
  2. `decl_name`: Direkt nach `Deklaration...: ` → keine Vorschläge, Nutzer vergibt neuen Namen.
  3. `decl_after_name`: Nach neuem Namen → schlägt `als ` (und bei Initialisierern `= `) vor.
  4. `decl_type`: Nach `als ` → Datentypen (`Ganzzahl`, `Dezimalzahl`, `Zeichenkette`, `Wahrheitswert`, `Zeichen`, `Feld`); fügt bei Initialisierungen direkt ` = ` an.
  5. `assign_target`: Nach `Zuweisung: ` → **ausschließlich** bekannte Variablen (keine Operatoren/Typen).
  6. `call_target`: Nach `Aufruf: ` → aufrufbare Projekt-Struktogramme mit Parameter-Klammern `name(|)`.
  7. `expression`: Nach `=`, `:=`, `←`, in `Ausgabe:`/`Rückgabe:` oder Bedingungen (`if`/`while`/`doWhile`/`for`) → Parameter, Variablen, Projekt-Funktionen und logische Operatoren (`UND`, `ODER`, `NICHT`).
- **Farbliche Unterscheidung im Popup (`DiagramRenderer.tsx`):** `Param` (Orange), `Var` (Grün), `Func` (Fuchsia), `Op` (Indigo), `Typ` (Cyan), `Loop` (Amber), `Syntax` (Slate) — behalten ihre Farbe auch in der aktiv markierten Zeile (`ring-blue-500`).
- **Bedienung:** `Tab` übernimmt immer; `Enter` übernimmt optional ebenfalls (einstellbar über `acceptSuggestionsWithEnter`, Standard: `false`, sodass `Enter` die Zelle sicher beendet); `Ctrl + Leertaste` öffnet geschlossene Suggestions manuell wieder.

## 3. Scope-Tracking (`variableContext.ts`)
- **Funktionsparameter:** Werden sowohl aus `doc.parameterList` als auch aus Klammern im Namen (`abo_berechnen(p_monate, p_preis)`) extrahiert.
- **Lokale Variablen:** Erkennt formale BW-Operatoren (inkl. Tippfehlern wie `Declaration`/`Initialiseurng` oder zweitem `:` als Zuweisungstrenner), Typ-vor-Name-Deklarationen (`int x = 5`), Kurz-Zuweisungen (`summe := 0`, `größe ← 1.8`), `Lies x` / `eingabe(a, b)` sowie `for`-Schleifenzähler.
- **Sichtbarkeitsregeln (`walkNodesUntil`):**
  - `for`-Laufvariablen sind nur innerhalb des Schleifenkörpers sichtbar.
  - Bei `doWhile`-Schleifen kennt die End-Bedingung auch Variablen aus dem Körper.
  - Zuweisungen innerhalb von `if`/`switch`-Zweigen bleiben nach dem Block verfügbar.

## 4. Word-Style Smart-Lowercase (`smartLowercase.ts`)
- Schreibt versehentlich großgeschriebene Variablennamen auf Delimitern (`Space`, `=`, `(`, `+`, `,`, …) und beim Commit (`Enter`/Blur) automatisch klein — **nur außerhalb des Prüfungsmodus** und nur bei vom Nutzer geändertem Text.
- **Geschützt bleiben:** Alles in Anführungszeichen (`"..."`, `„...“`, `‚...‘`, `«...»`), Operatoren vor `:`, Datentypen nach `als`, Funktionsaufrufe vor `(`, `ALL_CAPS`-Konstanten (`MWST`) und alle Wörter, bei denen der Nutzer auf **„Groß behalten“** geklickt hat (gespeichert in `sessionIgnoredUppercase`).

## 5. Struktogramm-Check (`variableCheck.ts`)
- Optional in den Programmeinstellungen (`enableVariableCheck`, Standard `true`, aktiv bei `language === 'de' && !examMode`).
- Prüft `Ausgabe:`, `Rückgabe:`, `Zuweisung:`, `Aufruf:`, rechte Seite von `Deklaration... = ...`, Schleifengrenzen und formale Bedingungen auf unbekannte Bezeichner.
- Ignoriert bewusst Platzhalter (`Anweisung`, `variable als datentyp`), Strings, `Math.*`-Bibliotheksaufrufe sowie reine Prosa ohne Operatoren (`Ausgabe: Hallo Welt`).
- Zeigt oben rechts am Element einen dezenten orangenen `!`-Badge mit Tooltip (nicht im SVG/PNG-Export enthalten) und beim Tippen unten rechts `⚠ <name>`.

## 6. Prüfungsmodus (`examMode`)
- Aktivierung in **Optionen → Programmeinstellungen… → Allgemein** (`examMode: true`).
- Deaktiviert und sperrt dort alle v2-Assistenten (`enableSuggestions`, `acceptSuggestionsWithEnter`, `enableVariableCheck`) sowie im Editor auch Smart-Lowercase (`applySmartLowercase*`), ohne die gespeicherten Präferenzen für später zu überschreiben.
- Zeigt in `App.tsx` oben rechts über Menü- und Tab-Leiste unübersehbar ein großes rotes **`! PRÜFUNG`**-Feld (bzw. **`! EXAM`** auf Englisch) für die Aufsicht im Klassenraum.
