import type { WikiArticle } from '../types';
import { anw, sg, solange, wenn, zaehle } from '../build';

export const UMSTIEG: WikiArticle[] = [
  {
    slug: 'structorizer-nsd-dateien-konvertieren-oeffnen',
    category: 'umstieg',
    date: '2026-12-11',
    example: 'nsd',
    related: ['vergleich-eren-struktogrammer-vs-hus', 'struktogramm-exportieren-svg-png-pdf-word', 'struktogramm-auf-dem-ipad-und-tablet'],
    diagrams: {
      nsd: sg('nsd', 'countdown', [
        anw('Deklaration und Initialisierung: i als Ganzzahl = 10'),
        solange('Wiederhole solange i > 0', [anw('Ausgabe: i'), anw('Zuweisung: i = i - 1')]),
        anw('Ausgabe: "Start!"'),
      ]),
    },
    de: {
      title: 'Structorizer-Dateien (.nsd) öffnen und weiterverwenden',
      metaTitle: 'Structorizer .nsd öffnen – im Browser, ohne Java',
      description:
        'Structorizer-Dateien (.nsd) im Browser oder in der App öffnen, bearbeiten und wieder als .nsd speichern. Ohne Java, mit Python-Export und Schreibtischtest.',
      excerpt:
        'Alte Aufgabenblätter aus dem Structorizer müssen nicht neu gezeichnet werden: .nsd-Dateien öffnen, bearbeiten und auch wieder als .nsd speichern.',
      keywords: ['nsd Datei öffnen', 'Structorizer Alternative', 'Structorizer ohne Java', 'nsd konvertieren'],
      body: `
Der **Structorizer** ist ein bekannter, quelloffener Struktogramm-Editor, der seit vielen Jahren an Schulen eingesetzt wird. Er speichert Struktogramme im Format **.nsd**. Viele Lehrkräfte haben damit über Jahre Aufgabenblätter und Musterlösungen angelegt. Diese Dateien lassen sich im Eren Struktogrammer direkt öffnen, ohne Java und ohne Installation.

## So öffnest du eine .nsd-Datei

1. Öffne den Editor im Browser oder in der App.
2. Wähle **Datei → Struktogramm öffnen** (oder Projekt öffnen).
3. Wähle die \`.nsd\`-Datei aus. Das Struktogramm erscheint als neues Fenster.

Elemente, Texte und Verschachtelung werden übernommen. Danach kannst du das Struktogramm wie jedes andere bearbeiten, exportieren, in Python umwandeln oder mit dem [Schreibtischtest](/blog/tracertabelle-schreibtischtest-struktogramm) prüfen.

[[diagram:nsd]]

## Wieder als .nsd speichern

Wenn Kolleginnen und Kollegen weiterhin den Structorizer nutzen, kannst du jedes Struktogramm auch wieder als **.nsd** speichern: über **Struktogramm speichern unter** und den Dateityp „Structorizer XML (.nsd)“. Ein aus einer .nsd-Datei geöffnetes Struktogramm schlägt beim Speichern automatisch wieder .nsd vor. So ist ein Austausch in beide Richtungen möglich, und niemand muss sofort umsteigen.

> Tipp für Fachschaften: Alte Aufgabensammlungen lassen sich Stück für Stück übernehmen. Wer eine Aufgabe ohnehin überarbeitet, öffnet die .nsd-Datei, speichert sie als Projekt und ergänzt dabei gleich eine Musterlösung im selben Projekt.

## Was wird übernommen?

| Inhalt | übernommen |
| --- | --- |
| Anweisungen, Aufrufe | ja |
| Verzweigungen, Fallauswahl | ja |
| alle Schleifenarten | ja |
| Name und Parameter | ja |
| Texte mit Sonderzeichen und Umlauten | ja |
| Endlosschleife (forever) | ja, als Schleife |
| Sonderelemente (z. B. parallel, try, jump) | als markierte Anweisung |

Parallele Abschnitte, Sprünge und einige weitere Elemente des Structorizers sind nicht Teil von DIN 66261 und kommen im Schulalltag selten vor. Damit beim Öffnen nichts verloren geht, erscheinen sie als Anweisung mit dem Vermerk „[parallel]“ o. Ä., sodass du sie von Hand umbauen kannst.

## Unterschiede in der Schreibweise

Der Structorizer verwendet oft eine eigene Pseudocode-Syntax, etwa Zuweisungen mit Pfeil oder Java-ähnliche Bedingungen. Der Editor versteht viele solcher Schreibweisen, auch bei der Python-Umwandlung, zum Beispiel \`x ← 5\` und Java-Ausdrücke wie \`i++\` oder \`&&\`. Wer die Struktogramme an die [Operatorenliste](/blog/informatik-abi-baden-wuerttemberg-operatoren) anpassen möchte, kann die Texte nach dem Öffnen umformulieren. Die Vorschläge helfen dabei.

## Warum umsteigen?

- **Kein Java:** Der Structorizer braucht eine Java-Laufzeitumgebung. Auf Schulrechnern, iPads und Chromebooks ist das oft ein Problem.
- **Im Browser:** Kein Installieren, kein Administrator nötig.
- **Moderne Bedienung:** Tastenkürzel, Mehrfenster-Arbeitsfläche, Dunkelmodus, scharfes Zoomen.
- **Lernhilfen:** Vorschläge, Fehlerhinweise, Schreibtischtest und Python.
- **Prüfungsversion:** eigene App für Klausuren ohne Hilfen.

Der Structorizer bleibt ein gutes Werkzeug mit eigenen Stärken, etwa beim Import von Quellcode. Für den Unterricht nach DIN 66261 ist der Wechsel aber leicht, und dank .nsd-Unterstützung muss nichts verloren gehen.
`,
      faq: [
        { q: 'Kann ich .nsd-Dateien ohne Java öffnen?', a: 'Ja, im Eren Struktogrammer im Browser oder in der App, ganz ohne Java.' },
        { q: 'Kann ich wieder als .nsd speichern?', a: 'Ja, über Struktogramm speichern unter mit dem Dateityp Structorizer XML (.nsd).' },
        { q: 'Werden alle Elemente übernommen?', a: 'Alle Elemente nach DIN 66261. Sonderelemente wie parallele Abschnitte erscheinen als markierte Anweisung.' },
      ],
    },
  },

  {
    slug: 'vergleich-eren-struktogrammer-vs-hus',
    category: 'umstieg',
    date: '2026-12-11',
    example: 'vergleich',
    related: ['structorizer-nsd-dateien-konvertieren-oeffnen', 'struktogramm-auf-dem-ipad-und-tablet', 'was-ist-ein-struktogramm-din-66261'],
    diagrams: {
      vergleich: sg('vergleich', 'notenstufe(punkte als Ganzzahl)', [
        wenn('punkte >= 13', [anw('Rückgabe: "sehr gut"')], [
          wenn('punkte >= 10', [anw('Rückgabe: "gut"')], [
            wenn('punkte >= 7', [anw('Rückgabe: "befriedigend"')], [anw('Rückgabe: "darunter"')]),
          ]),
        ]),
      ], 620),
    },
    de: {
      title: 'Alternative zum HuS Struktogrammer – ohne Java',
      metaTitle: 'HuS Struktogrammer Alternative ohne Java',
      description:
        'Eine moderne Alternative zum HuS Struktogrammer: läuft im Browser, auf iPad, Mac, Windows und Linux, ohne Java, mit Python, Schreibtischtest und Prüfungsversion.',
      excerpt:
        'Der HuS Struktogrammer ist an vielen Schulen bekannt, braucht aber Java. Was eine moderne Alternative anders macht, sachlich verglichen.',
      keywords: ['HuS Struktogrammer Alternative', 'Struktogrammer ohne Java', 'HuS Struktogrammer online'],
      body: `
Der **HuS Struktogrammer** ist an vielen Schulen in Baden-Württemberg und darüber hinaus seit Jahren im Einsatz. Er ist kostenlos, an die Schulpraxis angepasst und hat vielen Schülergenerationen geholfen. Seine größte Hürde ist heute die Technik: Er ist ein **Java-Programm**, und Java ist auf vielen Geräten nicht mehr selbstverständlich vorhanden.

Der Eren Struktogrammer ist als moderne Alternative entstanden. Dieser Vergleich soll sachlich zeigen, wo die Unterschiede liegen. Beide Programme sind gute Werkzeuge.

## Der wichtigste Unterschied: kein Java

Ein Java-Programm braucht eine installierte Java-Laufzeitumgebung in passender Version. Auf Schulrechnern muss sie oft erst vom Administrator installiert werden, auf **iPads und Chromebooks** gibt es sie gar nicht. Der Eren Struktogrammer läuft dagegen:

- **im Browser**, auf jedem Gerät mit einem aktuellen Browser,
- als **App** für macOS, Windows und Linux, ohne zusätzliche Laufzeitumgebung,
- als eigene **Prüfungsversion** für Schul-PCs.

## Vergleich

| | Eren Struktogrammer | HuS Struktogrammer |
| --- | --- | --- |
| Kosten | kostenlos | kostenlos |
| Java nötig | nein | ja |
| Im Browser | ja | nein |
| iPad, Chromebook | ja | nein |
| Operatorenliste BW | ja, mit Vorschlägen | ja |
| Python-Umwandlung und -Ausführung | ja | nein |
| Schreibtischtest automatisch | ja | nein |
| Eigene Prüfungsversion | ja | nein |
| Dunkelmodus | ja | nein |

Stand Dezember 2026, nach bestem Wissen. Wer Unterschiede anders erlebt, kann sich gern melden.

## Bekanntes bleibt

Wer vom HuS Struktogrammer kommt, findet sich schnell zurecht:

- dieselben **sieben Elemente** nach DIN 66261,
- die Formulierungen der **Operatorenliste** für das Abitur in Baden-Württemberg, hier sogar als Vorschläge beim Tippen,
- Export als **Bild und PDF** für Arbeitsblätter.

[[diagram:vergleich]]

## Was neu hinzukommt

- **Vorschläge beim Tippen** aus der Operatorenliste und aus den bereits angelegten Variablen.
- **Fehlerhinweise** direkt am Kasten, etwa für unbekannte Variablen.
- **Schreibtischtest**, der das Struktogramm Schritt für Schritt ausführt und eine Trace-Tabelle füllt.
- **Python:** Struktogramm per Klick umwandeln und ausführen.
- **Mehrere Struktogramme** auf einer Arbeitsfläche, in Tabs organisiert, mit Rückgängig und Wiederholen.
- **Teilen per Link** und eine freiwillige **Cloud**.

> Im Prüfungsmodus und in der Prüfungsversion sind alle Hilfen aus. Damit lässt sich der Editor im Unterricht mit Hilfen und in Klausuren ohne Hilfen einsetzen.

## Umstieg in der Praxis

Ein Umstieg ist kein großes Projekt: Den Editor im Browser öffnen, ein vertrautes Beispiel nachbauen, fertig. Dateien aus dem **Structorizer** (.nsd) lassen sich direkt öffnen, wie unter [Structorizer-Dateien öffnen](/blog/structorizer-nsd-dateien-konvertieren-oeffnen) beschrieben. Für Prüfungen auf Schul-PCs gibt es die [Prüfungsversion](/blog/pruefungsmodus-schule-abitur-klausuren).
`,
      faq: [
        { q: 'Brauche ich Java für den Eren Struktogrammer?', a: 'Nein. Er läuft im Browser und als App für macOS, Windows und Linux ohne Java.' },
        { q: 'Unterstützt der Editor die Operatorenliste aus Baden-Württemberg?', a: 'Ja, die Formulierungen erscheinen beim Tippen als Vorschläge und in der Operatoren-Leiste.' },
        { q: 'Ist der Eren Struktogrammer kostenlos?', a: 'Ja, im Browser und als App.' },
      ],
    },
  },

  {
    slug: 'struktogramm-vs-programmablaufplan-pap',
    category: 'umstieg',
    date: '2026-12-11',
    example: 'pap',
    related: ['was-ist-ein-struktogramm-din-66261', 'struktogramm-vs-pseudocode-vergleich', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      pap: sg('pap', 'raten', [
        anw('Deklaration und Initialisierung: geheim als Ganzzahl = Zufallszahl zwischen 1 und 100'),
        anw('Deklaration und Initialisierung: tipp als Ganzzahl = 0'),
        solange('Wiederhole solange tipp != geheim', [
          anw('Einlesen: tipp als Ganzzahl'),
          wenn('tipp < geheim', [anw('Ausgabe: "zu klein"')], [wenn('tipp > geheim', [anw('Ausgabe: "zu groß"')])]),
        ]),
        anw('Ausgabe: "Richtig!"'),
      ], 600),
    },
    de: {
      title: 'Struktogramm oder Programmablaufplan (PAP)?',
      metaTitle: 'Struktogramm vs. Programmablaufplan (PAP): Vergleich',
      description:
        'Struktogramm (DIN 66261) und Programmablaufplan (DIN 66001) im Vergleich: Aufbau, Vor- und Nachteile, wann welches Diagramm passt, mit Beispiel.',
      excerpt:
        'Kästen ineinander oder Symbole mit Pfeilen? Struktogramm und Programmablaufplan beschreiben dasselbe auf ganz verschiedene Art.',
      keywords: ['Struktogramm PAP Unterschied', 'Programmablaufplan', 'Flussdiagramm vs Struktogramm', 'DIN 66001'],
      body: `
Für die grafische Darstellung von Algorithmen gibt es in Deutschland zwei genormte Formen: das **Struktogramm** nach DIN 66261 und den **Programmablaufplan** (PAP) nach DIN 66001, international meist **Flussdiagramm** genannt. Beide tauchen im Unterricht und in Prüfungen auf. Sie beschreiben dasselbe, aber mit grundverschiedenen Ideen.

## Der Programmablaufplan

Ein PAP besteht aus **Symbolen, die mit Pfeilen verbunden** werden:

- abgerundetes Rechteck für Start und Ende
- Rechteck für eine Anweisung
- Raute für eine Verzweigung, mit zwei ausgehenden Pfeilen
- Parallelogramm für Ein- und Ausgabe

Schleifen entstehen dadurch, dass ein Pfeil **zurück nach oben** führt. Damit ist der PAP sehr flexibel: Jeder Pfeil darf überall hin zeigen.

## Das Struktogramm

Ein Struktogramm kommt ganz **ohne Pfeile** aus. Die Elemente werden gestapelt und ineinander verschachtelt. Eine Schleife ist ein Kasten, dessen Körper eingerückt ist. Gelesen wird strikt von oben nach unten. Das Zahlenraten-Spiel sieht so aus:

[[diagram:pap]]

Als PAP bräuchte dasselbe Spiel zwei Rauten, mehrere Rechtecke und Parallelogramme und einen Pfeil, der von unten zurück zur Eingabe führt.

## Vergleich

| | Struktogramm | Programmablaufplan |
| --- | --- | --- |
| Norm | DIN 66261 | DIN 66001 |
| Verbindungen | keine, Verschachtelung | Pfeile |
| Schleifen | eigenes Element | Pfeil zurück |
| Sprünge | nicht möglich | beliebig möglich |
| Platzbedarf | kompakt | eher groß |
| Nähe zum Code | sehr hoch | mittel |
| Änderungen auf Papier | mühsam (alles verschiebt sich) | mittel |
| Übersicht bei großen Abläufen | gut | wird schnell unübersichtlich |

## Vorteile des Struktogramms

- **Strukturiert:** Es gibt nur Folge, Auswahl und Wiederholung. Wildes Hin- und Herspringen ist ausgeschlossen. Was als Struktogramm gezeichnet ist, lässt sich direkt in jede moderne Programmiersprache übertragen, im Editor sogar automatisch.
- **Kompakt:** Auf einer Seite passt mehr Logik.
- **Eindeutig lesbar:** Es gibt keinen Zweifel, wohin ein Pfeil führt.

## Vorteile des PAP

- **Intuitiv:** Pfeile verstehen auch Menschen ohne Informatik-Hintergrund sofort.
- **Flexibel:** Abläufe aus Betrieben und Behörden mit vielen Querverbindungen lassen sich darstellen.
- **Leicht zu erweitern:** Ein neues Symbol wird eingefügt, der Rest bleibt stehen.

> Für Algorithmen, die später programmiert werden sollen, ist das Struktogramm meist die bessere Wahl. Für Geschäftsprozesse und grobe Abläufe ist ein Flussdiagramm oder ein UML-Aktivitätsdiagramm oft passender.

## Umrechnen

Jeder Algorithmus, der als Struktogramm vorliegt, lässt sich als PAP zeichnen. Umgekehrt geht das nur, wenn der PAP **strukturiert** ist, also keine Sprünge in die Mitte von Schleifen enthält. Ein Tipp beim Übertragen eines PAP: Suche zuerst die Pfeile, die zurück nach oben führen. Jeder davon wird zu einer Schleife im Struktogramm.

Weitere Darstellungsformen vergleicht [Struktogramm, Pseudocode und Aktivitätsdiagramm](/blog/struktogramm-vs-pseudocode-vergleich).
`,
      faq: [
        { q: 'Was ist der Unterschied zwischen Struktogramm und PAP?', a: 'Das Struktogramm verschachtelt Kästen ohne Pfeile, der PAP verbindet Symbole mit Pfeilen und erlaubt beliebige Sprünge.' },
        { q: 'Welche Norm gilt für den Programmablaufplan?', a: 'DIN 66001. Das Struktogramm ist in DIN 66261 beschrieben.' },
        { q: 'Kann man jeden PAP als Struktogramm zeichnen?', a: 'Nur strukturierte PAPs ohne Sprünge in Schleifen hinein. Dann wird jeder Rückwärtspfeil zu einer Schleife.' },
      ],
    },
  },

  {
    slug: 'struktogramm-vs-pseudocode-vergleich',
    category: 'umstieg',
    date: '2026-12-11',
    example: 'mittel',
    related: ['struktogramm-vs-programmablaufplan-pap', 'pseudocode-styles-ocr-edexcel-ap-csp-ib', 'ihk-fachinformatiker-ap1-ap2-struktogramm'],
    diagrams: {
      mittel: sg('mittel', 'mittelwertUeber(werte als Array, grenze als Ganzzahl)', [
        anw('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: anzahl als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: n = Anzahl der Elemente des Arrays werte'),
        zaehle('Zähle i von 0 bis n - 1, Schrittweite 1', [
          wenn('werte[i] > grenze', [anw('Zuweisung: summe = summe + werte[i]'), anw('Zuweisung: anzahl = anzahl + 1')]),
        ]),
        wenn('anzahl > 0', [anw('Rückgabe: summe / anzahl')], [anw('Rückgabe: 0')]),
      ], 600),
    },
    de: {
      title: 'Struktogramm, Pseudocode und UML-Aktivitätsdiagramm im Vergleich',
      metaTitle: 'Struktogramm vs. Pseudocode vs. Aktivitätsdiagramm',
      description:
        'Drei Arten, Algorithmen darzustellen: Struktogramm, Pseudocode und UML-Aktivitätsdiagramm im Vergleich, mit demselben Beispiel und Tipps zur Wahl.',
      excerpt:
        'Derselbe Algorithmus in drei Darstellungen. Wann ist ein Struktogramm besser, wann Pseudocode, wann ein Aktivitätsdiagramm?',
      keywords: ['Struktogramm vs Pseudocode', 'UML Aktivitätsdiagramm', 'Pseudocode Struktogramm Unterschied'],
      body: `
Algorithmen lassen sich auf verschiedene Weise beschreiben. Neben dem Struktogramm sind vor allem **Pseudocode** und das **UML-Aktivitätsdiagramm** verbreitet. In Schule, Studium und IHK-Prüfung begegnen dir alle drei. Am selben Beispiel wird deutlich, worin sie sich unterscheiden.

**Aufgabe:** Berechne den Mittelwert aller Werte eines Arrays, die größer als eine Grenze sind.

## Als Struktogramm

[[diagram:mittel]]

Die Struktur ist sofort sichtbar: eine Schleife mit einer Verzweigung darin, danach eine zweite Verzweigung für den Sonderfall.

## Als Pseudocode

\`\`\`
FUNKTION mittelwertUeber(werte, grenze)
    summe ← 0
    anzahl ← 0
    FÜR i VON 0 BIS LÄNGE(werte) - 1
        WENN werte[i] > grenze DANN
            summe ← summe + werte[i]
            anzahl ← anzahl + 1
        ENDE WENN
    ENDE FÜR
    WENN anzahl > 0 DANN
        RÜCKGABE summe / anzahl
    SONST
        RÜCKGABE 0
    ENDE WENN
ENDE FUNKTION
\`\`\`

Pseudocode ist Text mit Einrückungen und Schlüsselwörtern. Er ist schnell geschrieben, leicht zu ändern und nah am echten Programmcode. Es gibt aber keine einheitliche Norm: Jede Schule, jedes Lehrbuch und jede Prüfungsbehörde hat ihren eigenen Stil. Für Englisch sprechende Länder gibt es feste Varianten, etwa von Cambridge oder AQA, siehe [Pseudocode-Stile](/blog/pseudocode-styles-ocr-edexcel-ap-csp-ib).

## Als UML-Aktivitätsdiagramm

Ein Aktivitätsdiagramm sieht einem [Programmablaufplan](/blog/struktogramm-vs-programmablaufplan-pap) ähnlich: Aktionen in abgerundeten Rechtecken, verbunden durch Pfeile. Verzweigungen sind Rauten, an deren ausgehenden Pfeilen die Bedingungen in eckigen Klammern stehen, etwa \`[werte[i] > grenze]\`. Ein schwarzer Punkt markiert den Start, ein umrandeter Punkt das Ende. Schleifen entstehen durch Rückwärtspfeile. Zusätzlich kann ein Aktivitätsdiagramm **parallele Abläufe** und **Verantwortlichkeiten** (Swimlanes) darstellen.

## Vergleich

| | Struktogramm | Pseudocode | Aktivitätsdiagramm |
| --- | --- | --- | --- |
| Form | verschachtelte Kästen | Text | Symbole und Pfeile |
| Norm | DIN 66261 | keine einheitliche | UML |
| Schnell zu schreiben | mittel | ja | nein |
| Struktur auf einen Blick | sehr gut | gut | gut |
| Nähe zum Programmcode | hoch | sehr hoch | mittel |
| Parallelität | nein | eingeschränkt | ja |
| Typischer Einsatz | Schule, Abitur | Studium, IHK, englischsprachige Prüfungen | Softwareentwurf, Geschäftsprozesse |

## Wann was?

- **Struktogramm:** wenn die Kontrollstruktur eines Algorithmus im Vordergrund steht und er später programmiert wird. Im deutschen Schulunterricht der Standard.
- **Pseudocode:** wenn es schnell gehen soll oder der Text dem echten Code nah sein soll. In der Praxis am häufigsten.
- **Aktivitätsdiagramm:** wenn Abläufe mit mehreren Beteiligten oder parallelen Schritten beschrieben werden, etwa Bestellprozesse.

> Der Editor kann Struktogramme in Pseudocode-Stilen der englischen Prüfungsbehörden beschriften und als Python ausgeben. So lassen sich Struktogramm und Text-Darstellung direkt vergleichen.
`,
      faq: [
        { q: 'Was ist der Unterschied zwischen Struktogramm und Pseudocode?', a: 'Das Struktogramm ist eine grafische Darstellung mit verschachtelten Kästen, Pseudocode ist Text mit Einrückungen und Schlüsselwörtern.' },
        { q: 'Gibt es eine Norm für Pseudocode?', a: 'Nein, jede Schule und Prüfungsbehörde hat ihren eigenen Stil.' },
        { q: 'Wann nutzt man ein UML-Aktivitätsdiagramm?', a: 'Bei Abläufen mit mehreren Beteiligten oder parallelen Schritten, etwa im Softwareentwurf.' },
      ],
    },
  },

  {
    slug: 'struktogramm-auf-dem-ipad-und-tablet',
    category: 'umstieg',
    date: '2026-12-11',
    example: 'tablet',
    related: ['vergleich-eren-struktogrammer-vs-hus', 'daten-austausch-24h-share-links-schule', 'struktogramm-erstellen-anleitung'],
    diagrams: {
      tablet: sg('tablet', 'wuerfeln', [
        anw('Deklaration und Initialisierung: sechsen als Ganzzahl = 0'),
        zaehle('Zähle wurf von 1 bis 60, Schrittweite 1', [
          anw('Deklaration und Initialisierung: augen als Ganzzahl = Zufallszahl zwischen 1 und 6'),
          wenn('augen == 6', [anw('Zuweisung: sechsen = sechsen + 1')]),
        ]),
        anw('Ausgabe: sechsen + " Sechsen in 60 Würfen"'),
      ]),
    },
    de: {
      title: 'Struktogramme auf iPad, Chromebook und Linux',
      metaTitle: 'Struktogramm auf iPad, Chromebook & Linux erstellen',
      description:
        'Struktogramme auf dem iPad, Tablet, Chromebook und unter Linux erstellen: im Browser ohne Installation, mit Stift und Finger, oder als Linux-App.',
      excerpt:
        'Kein Java, keine Installation: So arbeitest du auf iPads, Chromebooks und Linux-Rechnern mit Struktogrammen, im Browser oder als App.',
      keywords: ['Struktogramm iPad', 'Struktogramm Chromebook', 'Struktogramm Linux', 'Struktogramm Tablet'],
      body: `
Viele Schulen arbeiten inzwischen mit **iPads** oder **Chromebooks**, und an Hochschulen ist **Linux** verbreitet. Klassische Struktogramm-Editoren sind dort oft nicht nutzbar, weil sie Java oder Windows voraussetzen. Der Eren Struktogrammer läuft auf all diesen Geräten.

## iPad und Android-Tablets

Auf Tablets öffnest du den Editor einfach im Browser, Safari oder Chrome. Es muss nichts installiert werden, und ein Konto ist nicht nötig. Die Bedienung ist auf Touch ausgelegt:

- **Finger und Apple Pencil:** Elemente auswählen, verschieben und Fenster in der Größe ändern funktioniert mit Fingern und Stift.
- **Zoomen und Verschieben** mit zwei Fingern oder über die Zoom-Leiste. Die Darstellung bleibt bei jeder Vergrößerung scharf.
- **Tastatur:** Mit einer angeschlossenen Tastatur funktionieren alle Kürzel, etwa die Tasten 1 bis 7 für die Elemente.

> Tipp: In Safari über „Teilen → Zum Home-Bildschirm“ einen Link anlegen. Der Editor startet dann wie eine App im Vollbild.

Gespeichert wird im Browser oder als Datei, etwa in der Dateien-App oder in iCloud Drive. Zum Austausch mit dem Computer eignen sich ein [Teilen-Link oder die Cloud](/blog/daten-austausch-24h-share-links-schule).

## Chromebooks

Chromebooks sind in vielen Schulen Standard und erlauben meist keine Installation von Programmen. Im Chrome-Browser läuft der Editor vollständig, inklusive Export als Bild und PDF, Teilen-Link und Python-Ausführung nach Zustimmung. Dateien werden im Download-Ordner oder in Google Drive gespeichert.

## Linux

Unter Linux gibt es zwei Wege:

1. **Im Browser**, wie auf allen anderen Geräten.
2. **Als App:** Für Linux stehen ein **AppImage**, ein **.deb**-Paket (Debian, Ubuntu, Mint) und ein **.rpm**-Paket (Fedora, openSUSE) bereit. Die App arbeitet komplett offline.

Das AppImage muss nicht installiert werden: herunterladen, ausführbar machen und starten.

\`\`\`
chmod +x <Dateiname>.AppImage
./<Dateiname>.AppImage
\`\`\`

## Was überall gleich ist

Egal auf welchem Gerät: Es sind dieselben sieben Elemente nach DIN 66261, dieselben Vorschläge aus der Operatorenliste, derselbe [Schreibtischtest](/blog/tracertabelle-schreibtischtest-struktogramm) und dasselbe Dateiformat. Eine auf dem iPad begonnene Aufgabe lässt sich am Windows-Rechner zu Hause weiterbearbeiten.

[[diagram:tablet]]

## Python auf dem Tablet

Struktogramme lassen sich auch auf Tablets in Python umwandeln und ausführen. Beim ersten Ausführen im Browser fragt der Editor, ob Python geladen werden darf (etwa 10 MB vom Dienst jsDelivr). Danach läuft es direkt auf dem Gerät, die Programme werden nirgends hingeschickt. In den Desktop-Apps ist Python bereits enthalten und funktioniert offline.

## Unterschiede zwischen Browser und App

| | Browser | App (macOS, Windows, Linux) |
| --- | --- | --- |
| Installation | keine | einmalig |
| Offline | nach dem ersten Laden eingeschränkt | vollständig |
| Python | nach Zustimmung, aus dem Netz geladen | enthalten |
| Dateien öffnen und speichern | über den Browser | wie jedes Programm |
| Updates | automatisch | automatisch |
`,
      faq: [
        { q: 'Kann ich Struktogramme auf dem iPad erstellen?', a: 'Ja, im Browser ohne Installation, mit Finger, Apple Pencil oder Tastatur.' },
        { q: 'Funktioniert der Editor auf Chromebooks?', a: 'Ja, vollständig im Chrome-Browser.' },
        { q: 'Gibt es eine Linux-Version?', a: 'Ja, als AppImage, .deb und .rpm, dazu die Browser-Version.' },
      ],
    },
  },
];
