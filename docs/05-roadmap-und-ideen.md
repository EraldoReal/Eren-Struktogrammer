# 05 · Roadmap & Ideen

Stand: 2026-12-11. Alles bis zum nächsten Release kommt gesammelt in **Version 4.0**. Details zu Blog, Simulator und Java: [07-plan-landing-blog-features.md](07-plan-landing-blog-features.md).

## Version 4.0

Wird erst als Ganzes veröffentlicht (Web und Desktop gleichzeitig). Bis dahin wird nichts deployt.

| Bereich | Inhalt | Stand |
| :--- | :--- | :--- |
| **Cloud** | Freiwillige Best-Tools Cloud: Anmelden, Explorer zum Öffnen/Speichern mit Ordnern, Strg+S, automatisches Speichern, Konflikte, Wolke im Tab, „Zuletzt in der Cloud“, Konto im Portal. Schul- und Lehrerfunktionen vorerst aus. | ✅ fertig |
| **Datenschutz** | Neue Datenschutzerklärung auf `/datenschutz` (Cloudflare, Cloud, GitHub, Rechte), Zustimmung bei Registrierung, Server-Protokolle rotieren | ✅ fertig |
| **Startseite** | Prüfungsmodus vs. Prüfungsversion, Umstieg (.nsd, ohne Java), Teilen & Cloud, alle Funktionen, Python-Konsole | ✅ fertig |
| **Startseite, Rest** | Echte Bildschirmfotos (per Skript), Vergleich mit HuS/Structorizer, „In 3 Schritten“, Blog-Vorschau, eigener Aufbau fürs Handy | ✅ fertig |
| **Blog** | 40 vollständige Artikel nach Wiki-Art mit Struktogramm-Bildern und Screenshots statt 64 dünner Seiten; alte Adressen leiten weiter | ✅ fertig |
| **Sitemap-Skript** | Sitemap und Weiterleitungen automatisch beim Web-Build, mit Prüfung | ✅ fertig |
| **Schreibtischtest** | ▶ Schritt für Schritt durchs Struktogramm, Hervorhebung, Trace-Tabelle, Eingaben, zurückspulen | ✅ fertig |
| **Python im Browser** | Pyodide auf der Website von jsDelivr, erst nach Einwilligung (widerrufbar), Datenschutz §8 | ✅ fertig |
| **Java-Export** | Struktogramm → Java (`Main`, `Scanner`, Typen aus Deklarationen) | ⏳ geplant |

Vor dem Release: Desktop-Apps (Mac, Windows, Linux) gegen die echte Cloud testen, Cloudflare-Auftragsverarbeitungsvertrag prüfen, Versionsnummer an allen Stellen auf 4.0.0 (siehe CLAUDE.md, Regel 6), Changelog.

## Version 4.1 (beauftragt)

- Schreibtischtest: Bei vielen Variablen läuft die Tabelle aus dem Bild – waagrecht scrollbar bzw. passend machen.
- (erledigt, Test steht aus) Prüfen-Bereich ziehbar/vergrößerbar, Schreibtischtest in eigenem Fenster (Desktop-App).
- Java-Unterstützung (Export direkt aus dem Struktogramm, Java-Editor, Ausführen mit JDK, Java-Download-Knopf), Übungsaufgaben mit Testfällen, Aufgabentext mit Share-Link: umgesetzt auf `feature/v4.1-java`, Stand und offene Punkte in `docs/10-todo-v4-1.md`.

## Danach (Ideen, nicht beauftragt)

- **Unterrichtsvorlagen:** „Beispiel öffnen“ im Startbildschirm (Bubblesort, Binäre Suche, Notendurchschnitt …), gleiche Beispiele wie im Blog
- **Cloud für Schulen:** Klassen, Aufgaben, Abgaben, Lehrer-Konsole (Server kann es schon, Oberfläche ausgegraut)
- **Versionsverlauf in der Cloud:** ältere Versionen ansehen und wiederherstellen (Server kann es schon)
- **Dauerhafte Cloud-Links** statt 24-Stunden-Links für Angemeldete
- **Explorer-Komfort:** Umbenennen (F2), Verschieben, Suche
- **Übungsklausur / Testfälle** (siehe frühere Ideen)
- **Cache-Buster** `?v=` für Desktop-Downloads
- **Weitere Sprachen der Oberfläche** (Wunsch nach Türkisch liegt vor)
- C#-/JavaScript-Export: nur bei Nachfrage

## Gestrichen

- **Code → Struktogramm:** zu viel Aufwand für zu wenig Nutzen

## Erledigt aus früheren Notizen

- Cloud-Anbindung (Gamechanger fürs Hin- und Herschicken) → in 4.0
- Prüfungsmodus/Prüfungsversion, Python ausführen, .nsd-Import, Teilen-Link auf der Startseite groß zeigen → in 4.0
- Ablauf-Simulator („Trockentest“, Vorsprung des Structorizers) → Schreibtischtest in 4.0
