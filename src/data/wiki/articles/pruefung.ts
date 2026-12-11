import type { WikiArticle } from '../types';
import { anw, sg, solange, wenn, zaehle } from '../build';

export const PRUEFUNG: WikiArticle[] = [
  {
    slug: 'informatik-abi-baden-wuerttemberg-operatoren',
    category: 'pruefung',
    date: '2026-12-11',
    example: 'abi',
    related: ['anweisung-deklaration-ein-ausgabe-struktogramm', 'klassenarbeit-vorbereitung-struktogramme-pruefen', 'pruefungsmodus-schule-abitur-klausuren'],
    diagrams: {
      abi: sg('abi', 'zaehleUeber(werte als Array, grenze als Ganzzahl)', [
        anw('Deklaration und Initialisierung: anzahl als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: laenge = Anzahl der Elemente des Arrays werte'),
        zaehle('Zähle i von 0 bis laenge - 1, Schrittweite 1', [
          wenn('werte[i] > grenze', [anw('Zuweisung: anzahl = anzahl + 1')]),
        ]),
        anw('Rückgabe: anzahl'),
      ]),
    },
    de: {
      title: 'Informatik-Abitur Baden-Württemberg: Operatoren und Tipps',
      metaTitle: 'Informatik-Abi BW: Operatorenliste für Struktogramme',
      description:
        'Die Operatorenliste für Struktogramme im Informatik-Abitur Baden-Württemberg: Formulierungen für Deklaration, Ein- und Ausgabe, Schleifen, Arrays und Tipps.',
      excerpt:
        'Im Abitur in Baden-Württemberg zählen feste Formulierungen. Hier stehen die wichtigsten Operatoren mit Beispielen und Tipps für die Prüfung.',
      keywords: ['Informatik Abitur BW', 'Operatorenliste Struktogramm', 'Abitur Struktogramm', 'Baden-Württemberg Informatik'],
      body: `
Im Informatik-Abitur in Baden-Württemberg werden Struktogramme nicht in freiem Pseudocode geschrieben, sondern mit den Formulierungen einer festen **Operatorenliste**. Das hat einen Vorteil: Wer die Liste kennt, muss nie überlegen, wie etwas aufgeschrieben wird, und die Korrektur ist eindeutig. Dieser Artikel fasst die wichtigsten Formulierungen zusammen und gibt Tipps für die Prüfung.

> Maßgeblich ist immer die aktuelle Fassung des Kultusministeriums und was deine Lehrkraft vorgibt. Der Editor enthält die Liste in der Version 2.2 und schlägt die Formulierungen beim Tippen vor.

## Variablen und Zuweisung

| Operator | Formulierung |
| --- | --- |
| Deklaration | \`Deklaration: variable als datentyp\` |
| Initialisierung | \`Initialisierung: variable = wert\` |
| beides | \`Deklaration und Initialisierung: variable als datentyp = wert\` |
| Zuweisung | \`Zuweisung: element = wert\` |

Als Datentypen werden Ganzzahl, Dezimalzahl, Zeichenkette, Zeichen, Wahrheitswert und Array verwendet.

## Ein- und Ausgabe, Unterprogramme

| Operator | Formulierung |
| --- | --- |
| Einlesen | \`Einlesen: variable als datentyp\` |
| Ausgabe | \`Ausgabe: inhalt\` |
| Ausgabe mit Zeilenumbruch | \`Ausgabe: inhalt + Zeilenumbruch\` |
| Rückgabe | \`Rückgabe: wert\` |
| Aufruf | \`Aufruf: methode(parameter)\` |

## Bedingungen und Schleifen

Bedingungen werden mit den Vergleichsoperatoren \`==\`, \`!=\`, \`<\`, \`<=\`, \`>\`, \`>=\` und den logischen Operatoren **AND**, **OR**, **NOT** gebildet. Für Schleifen gibt es drei Formulierungen:

| Schleife | Formulierung |
| --- | --- |
| mit Bedingung | \`Wiederhole solange bedingung\` |
| zählend, Variante 1 | \`Wiederhole von startwert solange bedingung, Schrittweite s\` |
| zählend, Variante 2 | \`Zähle i von startwert bis endwert, Schrittweite s\` |

## Arrays

| Operator | Formulierung |
| --- | --- |
| Array mit Werten | \`Deklaration und Initialisierung: zahlen als Array = [3, 1, 4]\` |
| leeres Array | \`Deklaration und Initialisierung: zahlen als Array = [ ]\` |
| Element setzen | \`Zuweisung: zahlen[i] = wert\` |
| Länge | \`Deklaration und Initialisierung: laenge = Anzahl der Elemente des Arrays zahlen\` |

## Ein typisches Abitur-Struktogramm

Die Aufgabe „Zähle, wie viele Werte eines Arrays größer als eine Grenze sind“ sieht mit den Operatoren so aus:

[[diagram:abi]]

Jede Zeile beginnt mit dem passenden Operator. Das wirkt am Anfang umständlich, macht die Lösung aber unmissverständlich.

## Tipps für die Prüfung

1. **Operatoren auswendig können.** In der Prüfung gibt es keine Vorschläge. Übe deshalb vorher auch einmal im [Prüfungsmodus](/blog/pruefungsmodus-schule-abitur-klausuren), in dem alle Hilfen aus sind.
2. **Datentypen immer angeben.** Bei Deklaration und Einlesen gehört der Typ dazu.
3. **Kleinschreibung bei Variablen.** Variablennamen beginnen klein. Der Editor korrigiert das auf Wunsch automatisch, in der Prüfung musst du selbst darauf achten.
4. **Grenzen prüfen.** Bei Arrays läuft die Zählschleife bis \`laenge - 1\`.
5. **Schreibtischtest machen.** Wenn Zeit bleibt, spiele dein Struktogramm mit einem kleinen Beispiel durch. Fehler in Schleifengrenzen fallen so sofort auf. Wie das geht, steht unter [Schreibtischtest](/blog/tracertabelle-schreibtischtest-struktogramm).

## Mit dem Editor üben

Der Editor ist auf die Liste abgestimmt: Beim Tippen erscheinen die Formulierungen als Vorschlag, die Operatoren-Leiste zeigt alle auf einen Blick, und unbekannte Variablen werden markiert. Das Struktogramm kann außerdem in Python umgewandelt und ausgeführt werden, um zu prüfen, ob es wirklich rechnet, was es soll.

[[shot:editor-de.webp|Die Operatoren-Leiste rechts zeigt alle Formulierungen der Liste]]
`,
      faq: [
        { q: 'Muss ich im Abitur die Operatorenliste verwenden?', a: 'In Baden-Württemberg ja. Die Formulierungen sind vorgegeben, maßgeblich ist die aktuelle Fassung und die Vorgabe deiner Lehrkraft.' },
        { q: 'Wie schreibe ich AND und OR?', a: 'In Großbuchstaben als logische Operatoren: bedingung1 AND bedingung2.' },
        { q: 'Kann ich im Editor ohne Hilfen üben?', a: 'Ja, im Prüfungsmodus sind Vorschläge, Hinweise und Python ausgeschaltet.' },
      ],
    },
  },

  {
    slug: 'klassenarbeit-vorbereitung-struktogramme-pruefen',
    category: 'pruefung',
    date: '2026-12-11',
    example: 'aufgabe',
    related: ['struktogramm-typische-fehler-vermeiden', 'tracertabelle-schreibtischtest-struktogramm', 'informatik-abi-baden-wuerttemberg-operatoren'],
    diagrams: {
      aufgabe: sg('aufgabe', 'raetsel', [
        anw('Deklaration und Initialisierung: x als Ganzzahl = 1'),
        anw('Deklaration und Initialisierung: y als Ganzzahl = 0'),
        solange('Wiederhole solange x < 20', [
          anw('Zuweisung: y = y + x'),
          anw('Zuweisung: x = x * 3'),
        ]),
        anw('Ausgabe: y'),
      ]),
    },
    de: {
      title: 'Klassenarbeit: Struktogramme sicher lösen',
      metaTitle: 'Klassenarbeit Struktogramm: so löst du jede Aufgabe',
      description:
        'Vorbereitung auf die Klassenarbeit: die vier Aufgabentypen zu Struktogrammen, Strategie in der Prüfung, Schreibtischtest unter Zeitdruck und eine Checkliste.',
      excerpt:
        'Lesen, ergänzen, korrigieren, selbst entwerfen: Es gibt nur vier Arten von Struktogramm-Aufgaben. Für jede gibt es eine Strategie.',
      keywords: ['Klassenarbeit Struktogramm', 'Struktogramm Übungsaufgaben', 'Struktogramm Prüfung'],
      body: `
In Klassenarbeiten und Klausuren tauchen Struktogramme fast immer in einer von **vier Aufgabenarten** auf. Wer sie kennt und für jede eine Strategie hat, verliert keine Zeit mit Überlegen und macht weniger Flüchtigkeitsfehler.

## Aufgabentyp 1: Was gibt das Struktogramm aus?

Ein fertiges Struktogramm ist gegeben, du sollst die Ausgabe bestimmen. Die einzige sichere Methode ist ein **Schreibtischtest**: Lege eine Tabelle mit einer Spalte pro Variable an und gehe Zeile für Zeile durch.

[[diagram:aufgabe]]

| x | y | x < 20? |
| --- | --- | --- |
| 1 | 0 | ja |
| 3 | 1 | ja |
| 9 | 4 | ja |
| 27 | 13 | nein |

Ausgabe: **13**. Wer versucht, das im Kopf zu rechnen, verwechselt leicht die Reihenfolge der Zuweisungen.

## Aufgabentyp 2: Lücken ergänzen

Ein Struktogramm hat leere Kästen, die du füllen sollst. Strategie: Lies zuerst, was der Algorithmus insgesamt tun soll. Schau dann, welche Variablen vorkommen und wo sie verändert werden. Häufig fehlen genau die Zeilen, die eine Schleife voranbringen, oder der Startwert einer Summe.

## Aufgabentyp 3: Fehler finden

Hier ist ein fehlerhaftes Struktogramm gegeben. Die Fehler sind fast immer dieselben: falsche Schleifengrenzen, vergessene Startwerte, Vergleich in die falsche Richtung, fehlende Rückgabe, Endlosschleife. Prüfe gezielt diese Punkte und mach mit einem kleinen Beispiel einen Schreibtischtest. Eine vollständige Liste steht unter [Die häufigsten Fehler](/blog/struktogramm-typische-fehler-vermeiden).

## Aufgabentyp 4: Selbst entwerfen

Die anspruchsvollste Aufgabe. Gehe immer gleich vor, wie in der [Schritt-für-Schritt-Anleitung](/blog/struktogramm-erstellen-anleitung):

1. Eingabe, Verarbeitung, Ausgabe notieren
2. Variablen mit Typ und Startwert festlegen
3. Passende Schleifen und Verzweigungen wählen
4. Zeichnen
5. Mit einem Beispiel testen

> Zeichne in der Prüfung zuerst mit Bleistift oder auf einem Schmierzettel. Struktogramme lassen sich auf Papier schlecht korrigieren, weil die Kästen ineinander stecken.

## Zeiteinteilung

Struktogramme kosten auf Papier Zeit, weil die Kästen sauber gezeichnet werden müssen. Plane für das Zeichnen etwa die Hälfte der Zeit ein, für das Überlegen und Testen die andere Hälfte. Lass am Rand Platz, falls doch noch eine Zeile dazukommt.

## So übst du mit dem Editor

- **Aufgaben aus dem Unterricht nachbauen** und mit dem Schreibtischtest prüfen, ob deine Lösung stimmt.
- **Im Prüfungsmodus** üben, damit du dich nicht an Vorschläge gewöhnst.
- **Python ausführen:** Wenn dein Struktogramm als Python-Programm das richtige Ergebnis liefert, stimmt die Logik.
- **Mit Freunden tauschen:** Über einen Teilen-Link kann jemand anderes deine Lösung öffnen und kommentieren.

## Checkliste vor der Abgabe

- Hat jede Variable einen Startwert, bevor sie gelesen wird?
- Enden alle Schleifen? Ändert sich die Variable der Bedingung?
- Stimmen die Grenzen (\`< n\` oder \`<= n - 1\`)?
- Sind alle Zweige der Verzweigungen sinnvoll gefüllt oder bewusst leer?
- Gibt es eine Rückgabe, wenn ein Ergebnis verlangt ist?
- Sind die Formulierungen der Operatorenliste korrekt?
`,
      faq: [
        { q: 'Wie bestimme ich die Ausgabe eines Struktogramms?', a: 'Mit einem Schreibtischtest: eine Spalte pro Variable, Zeile für Zeile durchgehen.' },
        { q: 'Welche Fehler kommen in Fehlersuch-Aufgaben am häufigsten vor?', a: 'Falsche Schleifengrenzen, fehlende Startwerte, falsche Vergleiche, fehlende Rückgaben und Endlosschleifen.' },
        { q: 'Wie übe ich am besten?', a: 'Aufgaben im Editor nachbauen, mit dem Schreibtischtest prüfen und zwischendurch im Prüfungsmodus ohne Hilfen arbeiten.' },
      ],
    },
  },

  {
    slug: 'struktogramm-typische-fehler-vermeiden',
    category: 'pruefung',
    date: '2026-12-11',
    example: 'richtig',
    related: ['klassenarbeit-vorbereitung-struktogramme-pruefen', 'tracertabelle-schreibtischtest-struktogramm', 'variablen-tracking-und-gueltigkeitsbereich'],
    diagrams: {
      falsch: sg('falsch', 'summeFalsch(werte als Array)', [
        anw('Deklaration und Initialisierung: n = Anzahl der Elemente des Arrays werte'),
        zaehle('Zähle i von 1 bis n, Schrittweite 1', [anw('Zuweisung: summe = summe + werte[i]')]),
        anw('Ausgabe: summe'),
      ]),
      richtig: sg('richtig', 'summeRichtig(werte als Array)', [
        anw('Deklaration und Initialisierung: n = Anzahl der Elemente des Arrays werte'),
        anw('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
        zaehle('Zähle i von 0 bis n - 1, Schrittweite 1', [anw('Zuweisung: summe = summe + werte[i]')]),
        anw('Rückgabe: summe'),
      ]),
    },
    de: {
      title: 'Die 12 häufigsten Fehler in Struktogrammen',
      metaTitle: 'Die 12 häufigsten Fehler in Struktogrammen',
      description:
        'Typische Fehler in Struktogrammen und wie du sie vermeidest: Startwerte, Schleifengrenzen, Endlosschleifen, Vergleiche, Rückgaben und Formulierungen.',
      excerpt:
        'Die meisten Punkte gehen durch dieselben zwölf Fehler verloren. Hier sind sie, jeweils mit Beispiel und der richtigen Lösung.',
      keywords: ['Fehler Struktogramm', 'Struktogramm Fehler vermeiden', 'häufige Fehler Struktogramm'],
      body: `
Struktogramme sehen schnell richtig aus, auch wenn sie es nicht sind. Die meisten Punktabzüge in Klassenarbeiten entstehen durch eine Handvoll immer gleicher Fehler. Wer sie kennt, findet sie auch im eigenen Struktogramm. Das folgende Beispiel enthält gleich drei davon:

[[diagram:falsch]]

Siehst du sie? \`summe\` hat keinen Startwert, die Schleife beginnt bei 1 statt 0 und läuft bis n statt n - 1, und eine Summe, die berechnet werden soll, wird ausgegeben statt zurückgegeben. So sieht es richtig aus:

[[diagram:richtig]]

## Fehler bei Variablen

**1. Fehlender Startwert.** Eine Summe oder ein Zähler muss vor der Schleife auf 0 gesetzt werden. Ohne Startwert ist der erste Rechenschritt undefiniert.

**2. Tippfehler im Namen.** \`summe\` und \`Summe\` oder \`sume\` sind verschiedene Variablen. Der Editor markiert unbekannte Namen gelb.

**3. Variable vor der Deklaration benutzt.** Eine Variable gilt erst ab der Zeile, in der sie angelegt wird.

## Fehler bei Schleifen

**4. Falsche Grenzen.** Arrays beginnen bei Index 0, der letzte Index ist n - 1. Schleifen von 1 bis n überspringen das erste Element und greifen hinter das Ende.

**5. Endlosschleife.** Die Variable der Bedingung wird im Körper nicht verändert, oder in die falsche Richtung.

**6. Falsche Schleifenart.** Eine Zählschleife, wenn die Anzahl der Durchläufe unbekannt ist, oder eine kopfgesteuerte Schleife, wo der Körper mindestens einmal laufen muss (Menüs, Eingabeprüfung).

**7. Initialisierung an der falschen Stelle.** Bei verschachtelten Schleifen gehört eine Zeilensumme in die äußere Schleife, nicht davor.

## Fehler bei Verzweigungen

**8. Zuweisung statt Vergleich.** \`wenn x = 5\` statt \`x == 5\`.

**9. Grenzfälle vergessen.** Bei \`< 18\` und \`> 18\` fällt genau 18 durch. Prüfe immer, ob jede mögliche Eingabe einen Weg hat.

**10. Falsche Reihenfolge.** Bei verschachtelten Bedingungen von speziell nach allgemein prüfen, wie beim [Schaltjahr](/blog/schaltjahr-berechnung-struktogramm).

## Fehler bei Unterprogrammen und Form

**11. Rückgabe fehlt oder ist falsch.** Soll ein Unterprogramm ein Ergebnis liefern, braucht jeder Weg durch das Struktogramm eine Rückgabe. Eine Ausgabe ersetzt sie nicht.

**12. Unklare Formulierungen.** „Rechne die Summe aus“ ist kein Schritt, den man ausführen kann. Jede Zeile muss eindeutig sein und, wo verlangt, der [Operatorenliste](/blog/informatik-abi-baden-wuerttemberg-operatoren) folgen.

## Übersicht

| Fehler | Woran erkennt man ihn? | Lösung |
| --- | --- | --- |
| kein Startwert | Variable steht rechts vom =, aber nie links davor | vor der Schleife initialisieren |
| Grenzen | Index n kommt vor | bis n - 1 zählen |
| Endlosschleife | Bedingungsvariable ändert sich nicht | im Körper verändern |
| Vergleich | einfaches = in der Bedingung | == verwenden |
| Rückgabe | ein Weg endet ohne Rückgabe | in jedem Zweig zurückgeben |

## Wie der Editor hilft

> Unter **Prüfen** zeigt der Editor Hinweise zu unbekannten Variablen, Tippfehlern und Datentypen direkt am Kasten und als Liste. Der **Schreibtischtest** daneben deckt Logikfehler auf: Endlosschleifen bricht er nach 10 000 Schritten ab, Zugriffe hinter das Array-Ende meldet er mit der Zeile, in der sie passieren.

Ob die Aufgabe inhaltlich richtig gelöst ist, kann kein Programm beurteilen. Aber die zwölf Fehler oben lassen sich mit Hinweisen und Schreibtischtest fast alle finden.
`,
      faq: [
        { q: 'Was ist der häufigste Fehler in Struktogrammen?', a: 'Falsche Schleifengrenzen bei Arrays und fehlende Startwerte für Summen und Zähler.' },
        { q: 'Wie finde ich Fehler in meinem Struktogramm?', a: 'Mit einem Schreibtischtest und den Hinweisen unter „Prüfen“ im Editor.' },
        { q: 'Ist eine Ausgabe dasselbe wie eine Rückgabe?', a: 'Nein. Eine Ausgabe zeigt etwas an, eine Rückgabe liefert den Wert an das aufrufende Struktogramm.' },
      ],
    },
  },

  {
    slug: 'tracertabelle-schreibtischtest-struktogramm',
    category: 'pruefung',
    date: '2026-12-11',
    example: 'quersumme',
    related: ['klassenarbeit-vorbereitung-struktogramme-pruefen', 'struktogramm-typische-fehler-vermeiden', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      quersumme: sg('quersumme', 'quersumme(zahl als Ganzzahl)', [
        anw('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
        solange('Wiederhole solange zahl > 0', [
          anw('Zuweisung: summe = summe + zahl mod 10'),
          anw('Zuweisung: zahl = zahl div 10'),
        ]),
        anw('Rückgabe: summe'),
      ]),
    },
    de: {
      title: 'Schreibtischtest (Trace-Tabelle) Schritt für Schritt',
      metaTitle: 'Schreibtischtest: Trace-Tabelle zum Struktogramm erstellen',
      description:
        'Den Schreibtischtest Schritt für Schritt erklärt: Trace-Tabelle anlegen, Werte nach jedem Schritt eintragen, Fehler finden. Mit automatischem Test im Editor.',
      excerpt:
        'Mit Stift und Tabelle spielt man ein Struktogramm durch wie ein Computer. So legst du eine Trace-Tabelle an, und so erledigt der Editor das automatisch.',
      keywords: ['Schreibtischtest', 'Trace-Tabelle', 'Tracetabelle Struktogramm', 'Schreibtischtest Struktogramm'],
      body: `
Beim **Schreibtischtest** führst du ein Struktogramm von Hand aus, mit Stift und Papier statt mit einem Computer. Du notierst in einer Tabelle, der **Trace-Tabelle**, nach jedem Schritt die Werte aller Variablen. So siehst du genau, was der Algorithmus tut, und findest Fehler, die beim bloßen Anschauen nicht auffallen.

## Wozu ein Schreibtischtest?

- **Ausgabe bestimmen:** Was liefert ein gegebenes Struktogramm? Eine typische Klausuraufgabe.
- **Fehler finden:** Läuft die Schleife einmal zu oft? Wird ein Wert überschrieben?
- **Verstehen:** Fremde Algorithmen werden durchschaubar, wenn man sie einmal mit konkreten Zahlen durchspielt.

## So legst du die Tabelle an

1. **Eine Spalte pro Variable**, dazu eventuell eine für die geprüfte Bedingung und eine für die Ausgabe.
2. **Eine Zeile pro Schritt** oder pro Schleifendurchlauf.
3. **Nur Änderungen eintragen**, unveränderte Werte darfst du wiederholen oder leer lassen.
4. **Bedingungen ausrechnen** und das Ergebnis (wahr oder falsch) notieren.

## Beispiel: Quersumme

Das folgende Unterprogramm berechnet die Quersumme einer Zahl. \`zahl mod 10\` liefert die letzte Ziffer, \`zahl div 10\` schneidet sie ab.

[[diagram:quersumme]]

Trace-Tabelle für \`zahl = 472\`:

| Schritt | zahl | summe | zahl > 0? |
| --- | --- | --- | --- |
| Start | 472 | 0 | ja |
| Durchlauf 1 | 47 | 2 | ja |
| Durchlauf 2 | 4 | 9 | ja |
| Durchlauf 3 | 0 | 13 | nein |

Rückgabe: **13** (4 + 7 + 2). Beachte die Reihenfolge: In jedem Durchlauf wird erst die Summe erhöht, dann die Zahl gekürzt. Wer die Zeilen vertauscht, addiert die falschen Ziffern.

> Am Ende jedes Durchlaufs prüfst du die Bedingung neu. Genau hier fallen „einmal zu oft“- und „einmal zu wenig“-Fehler auf.

## Automatisch im Editor

Der Editor kann den Schreibtischtest selbst durchführen. Öffne unter **Prüfen** den Reiter **Schreibtischtest** und klicke auf Starten. Das Struktogramm läuft einmal komplett, Eingaben fragt es unterwegs ab. Danach gehst du mit den Pfeiltasten Schritt für Schritt durch:

- Der aktuelle Kasten wird im Struktogramm **farbig markiert**.
- Die Tabelle zeigt nach jedem Element die Werte **aller Variablen**, geänderte Werte fett.
- Bei Verzweigungen steht dabei, welcher Zweig genommen wurde, bei Schleifen der wievielte Durchlauf.
- Die Ausgabe des Programms wächst Schritt für Schritt mit.
- Die Tabelle lässt sich als CSV für Excel speichern.

[[shot:desk-check-de.webp|Der automatische Schreibtischtest mit Trace-Tabelle und markiertem Element]]

Endlosschleifen werden nach 10 000 Schritten angehalten, Laufzeitfehler wie ein Zugriff hinter das Array-Ende mit der passenden Meldung angezeigt. Im Prüfungsmodus ist der Schreibtischtest wie alle Hilfen ausgeschaltet.

## Tipps für die Prüfung

- **Kleine Beispiele wählen.** Drei Array-Elemente reichen, um eine Schleife zu prüfen.
- **Grenzfälle testen:** leeres Array, nur ein Element, Eingabe 0.
- **Ordentlich schreiben.** Eine unübersichtliche Tabelle führt selbst zu Fehlern.
- **Erst selbst, dann vergleichen.** Beim Üben zuerst von Hand, dann mit dem automatischen Test im Editor gegenprüfen.
`,
      faq: [
        { q: 'Was ist ein Schreibtischtest?', a: 'Das Ausführen eines Algorithmus von Hand. Nach jedem Schritt werden die Werte aller Variablen in einer Tabelle notiert.' },
        { q: 'Was gehört in eine Trace-Tabelle?', a: 'Eine Spalte pro Variable, oft eine für Bedingungen und Ausgaben, und eine Zeile pro Schritt oder Durchlauf.' },
        { q: 'Kann der Editor den Schreibtischtest automatisch machen?', a: 'Ja, unter Prüfen → Schreibtischtest. Er markiert jeden Schritt im Struktogramm und füllt die Tabelle.' },
      ],
    },
    en: {
      title: 'Trace Tables (Desk Check) Step by Step',
      metaTitle: 'Trace Table for a Structogram – Desk Check Explained',
      description:
        'Trace tables explained step by step: one column per variable, values after every step, finding mistakes. Plus the automatic desk check in the editor.',
      excerpt: 'Run a structogram by hand, like a computer would, and let the editor do it automatically.',
      keywords: ['trace table', 'desk check', 'dry run algorithm', 'trace table structogram'],
      body: `
A **trace table** (desk check, dry run) means running an algorithm by hand. After every step you note the value of each variable. This shows exactly what the algorithm does and reveals mistakes you would not notice by just looking at it.

## How to set it up

1. **One column per variable**, plus one for the condition and one for the output.
2. **One row per step** or per loop pass.
3. **Evaluate conditions** and write down true or false.

## Example: digit sum

\`number MOD 10\` gives the last digit, \`number DIV 10\` removes it.

[[diagram:quersumme]]

For \`number = 472\`:

| Step | number | total | number > 0? |
| --- | --- | --- | --- |
| start | 472 | 0 | yes |
| pass 1 | 47 | 2 | yes |
| pass 2 | 4 | 9 | yes |
| pass 3 | 0 | 13 | no |

Result: **13**.

## Automatic in the editor

Open **Check → Desk check** and press Start. The program runs once (asking for input when needed), then you step through it: the current box is highlighted, the table shows every variable after each element with changed values in bold, branches show which way was taken, loops show the pass number. The table can be saved as CSV. Endless loops stop after 10,000 steps.

[[shot:desk-check-en.webp|The automatic desk check with trace table]]
`,
      faq: [
        { q: 'What is a trace table?', a: 'A table with one column per variable that records their values after every step of an algorithm.' },
        { q: 'Can the editor create it automatically?', a: 'Yes, under Check → Desk check.' },
      ],
    },
  },

  {
    slug: 'pruefungsmodus-schule-abitur-klausuren',
    category: 'pruefung',
    date: '2026-12-11',
    example: 'ohne',
    related: ['informatik-abi-baden-wuerttemberg-operatoren', 'struktogramm-fuer-lehrkraefte-arbeitsblaetter', 'klassenarbeit-vorbereitung-struktogramme-pruefen'],
    diagrams: {
      ohne: sg('ohne', 'klausuraufgabe', [
        anw('Einlesen: n als Ganzzahl'),
        anw('Deklaration und Initialisierung: produkt als Ganzzahl = 1'),
        zaehle('Zähle i von 1 bis n, Schrittweite 1', [anw('Zuweisung: produkt = produkt * i')]),
        anw('Ausgabe: produkt'),
      ]),
    },
    de: {
      title: 'Prüfungsmodus und Prüfungsversion für Schulen einrichten',
      metaTitle: 'Prüfungsmodus & Prüfungsversion für Schulen einrichten',
      description:
        'Struktogramme in Klassenarbeiten am Computer: Prüfungsmodus in der normalen App, eigene Prüfungsversion für Schul-PCs ohne Internet, was gesperrt ist und was bleibt.',
      excerpt:
        'Im Unterricht helfen Vorschläge und Python, in der Prüfung müssen sie aus sein. Dafür gibt es zwei Wege: den Prüfungsmodus und die Prüfungsversion.',
      keywords: ['Prüfungsmodus Struktogramm', 'Struktogramm Klausur Computer', 'Prüfungsversion Schule'],
      body: `
Im Unterricht sind Vorschläge, Fehlerhinweise, der Schreibtischtest und Python eine große Hilfe. In einer Klassenarbeit oder im Abitur verfälschen sie aber das Ergebnis. Deshalb lassen sich alle Hilfen abschalten, und zwar so, dass jeder im Raum es sieht. Es gibt dafür **zwei Wege**.

## Weg 1: Der Prüfungsmodus

Der **Prüfungsmodus** ist ein Schalter in den Einstellungen jeder normalen App und der Browser-Version. Ist er an:

- erscheint oben rechts ein **rotes Banner „! PRÜFUNG“**, damit die Aufsicht es sofort sieht,
- sind **Vorschläge, automatische Kleinschreibung, Fehlerhinweise und „Prüfen“** aus,
- sind **Schreibtischtest, Python-Umwandlung und Python-Ausführen** gesperrt,
- ist die **Cloud** nicht erreichbar.

Erhalten bleiben alle sieben Elemente, Speichern, Drucken und der Export als Bild oder PDF. Auch der freie Python-Editor bleibt nutzbar, ohne Autovervollständigung und mit einem eigenen, leeren Prüfungs-Puffer.

[[shot:exam-de.webp|Der Prüfungsmodus mit rotem Banner oben rechts]]

Der Prüfungsmodus eignet sich für **Übungsklausuren** und Tests im Unterricht. Weil er sich in den Einstellungen auch wieder ausschalten lässt, setzt er Vertrauen bzw. Aufsicht voraus.

## Weg 2: Die Prüfungsversion

Für echte Prüfungen auf Schul-PCs gibt es eine eigene App: **„Eren Struktogrammer Prüfung“** für macOS und Windows. Sie wird neben der normalen App installiert und hat den Prüfungsmodus **fest eingeschaltet**. Es gibt keinen Schalter, um ihn zu verlassen. Außerdem:

| | Prüfungsmodus | Prüfungsversion |
| --- | --- | --- |
| Hilfen aus | ja | ja |
| abschaltbar | ja, in den Einstellungen | nein |
| Internetverbindung | möglich | keine (kein Teilen, keine Cloud, keine Updates, keine Fehlerberichte) |
| Python-Umwandlung | gesperrt | nicht vorhanden |
| Updates | automatisch | per neuem Installer |

Die Prüfungsversion entspricht im Funktionsumfang sonst der normalen App. Dateien beider Versionen sind kompatibel: Eine in der Prüfung gespeicherte Datei lässt sich zu Hause normal öffnen.

> Für Schulnetzwerke: Die Prüfungsversion baut keinerlei Verbindungen auf. Sie kann deshalb auch auf Rechnern ohne Internetzugang verteilt werden.

## So sieht eine Prüfungsaufgabe aus

Ohne Hilfen muss jede Formulierung sitzen. Ein typisches Ergebnis in der Prüfung:

[[diagram:ohne]]

Kein gelber Hinweis, keine Vorschläge: Ob \`produkt\` mit 1 statt 0 beginnen muss, muss man selbst wissen. Genau das ist der Sinn einer Prüfung.

## Empfehlungen für Lehrkräfte

1. **Im Unterricht** mit allen Hilfen arbeiten, damit die Schülerinnen und Schüler die Formulierungen lernen.
2. **Vor der Prüfung** eine Übungsstunde im Prüfungsmodus einplanen.
3. **In der Prüfung** auf Schul-PCs die Prüfungsversion verwenden, auf eigenen Geräten zumindest den Prüfungsmodus mit sichtbarem Banner.
4. **Abgabe** als \`.stgp\`-Datei und zusätzlich als PDF, damit die Korrektur auch ohne App möglich ist.

Wie sich Arbeitsblätter und Musterlösungen erstellen lassen, zeigt [Struktogramme für Lehrkräfte](/blog/struktogramm-fuer-lehrkraefte-arbeitsblaetter).
`,
      faq: [
        { q: 'Was ist im Prüfungsmodus gesperrt?', a: 'Vorschläge, Kleinschreibung, Fehlerhinweise, Prüfen, Schreibtischtest, Python-Umwandlung, Python-Ausführen und die Cloud.' },
        { q: 'Was unterscheidet die Prüfungsversion vom Prüfungsmodus?', a: 'In der Prüfungsversion ist der Prüfungsmodus fest an, und die App hat keinerlei Internetverbindung.' },
        { q: 'Können Dateien aus der Prüfungsversion zu Hause geöffnet werden?', a: 'Ja, das Dateiformat ist identisch.' },
      ],
    },
  },

  {
    slug: 'struktogramm-fuer-lehrkraefte-arbeitsblaetter',
    category: 'pruefung',
    date: '2026-12-11',
    example: 'luecke',
    related: ['pruefungsmodus-schule-abitur-klausuren', 'struktogramm-exportieren-svg-png-pdf-word', 'daten-austausch-24h-share-links-schule'],
    diagrams: {
      luecke: sg('luecke', 'notenspiegel(noten als Array)', [
        anw('Deklaration und Initialisierung: spiegel als Array = [0, 0, 0, 0, 0, 0]'),
        anw('Deklaration und Initialisierung: n = Anzahl der Elemente des Arrays noten'),
        zaehle('Zähle i von 0 bis n - 1, Schrittweite 1', [
          anw('Zuweisung: spiegel[noten[i] - 1] = spiegel[noten[i] - 1] + 1'),
        ]),
        anw('Rückgabe: spiegel'),
      ]),
    },
    de: {
      title: 'Struktogramme für Arbeitsblätter und Klausuren erstellen',
      metaTitle: 'Struktogramme für Arbeitsblätter: Tipps für Lehrkräfte',
      description:
        'Für Lehrkräfte: Struktogramme für Arbeitsblätter, Lückentexte und Klausuren erstellen, in Word und LaTeX einfügen, Musterlösungen teilen und im Unterricht nutzen.',
      excerpt:
        'Saubere Struktogramme für Arbeitsblätter, Klausuren und Tafelbilder: Export, Lückenaufgaben, Musterlösungen und der Einsatz im Unterricht.',
      keywords: ['Struktogramm Arbeitsblatt', 'Struktogramm Lehrer', 'Struktogramm Klausur erstellen', 'Informatikunterricht'],
      body: `
Für Lehrkräfte ist ein Struktogramm-Editor vor allem ein Werkzeug, um **Material** zu erstellen: Arbeitsblätter, Klausuraufgaben, Musterlösungen und Tafelbilder. Dieser Artikel zeigt, wie das schnell geht und was sich im Unterricht bewährt hat.

## Sauber exportieren

Struktogramme lassen sich als **SVG**, **PNG** (in 1-, 2- oder 3-facher Auflösung) und **PDF** exportieren oder direkt in die Zwischenablage kopieren. Für Arbeitsblätter gilt:

- **Word und PowerPoint:** PNG in 2- oder 3-facher Auflösung oder direkt aus der Zwischenablage einfügen. So bleibt die Schrift auch im Ausdruck scharf.
- **LaTeX:** SVG oder PDF verwenden, beides ist verlustfrei skalierbar.
- **Tafel und Beamer:** im Editor stark hineinzoomen. Die Darstellung bleibt bei jeder Größe scharf.

Details stehen unter [Exportieren für Word, LaTeX und PDF](/blog/struktogramm-exportieren-svg-png-pdf-word).

## Lückenaufgaben

Ein bewährtes Aufgabenformat ist das Struktogramm mit Lücken. Erstelle zuerst die vollständige Lösung, speichere sie als Musterlösung, und leere dann einzelne Kästen für das Arbeitsblatt. Besonders lehrreich sind Lücken an diesen Stellen:

- **Startwerte** von Summen und Zählern
- **Schleifenbedingungen** und Grenzen
- die Zeile, die eine Schleife **voranbringt**
- der Inhalt eines **Verzweigungszweigs**

Ein Beispiel, das sich gut als Lückenaufgabe eignet: der Notenspiegel. Er zählt, wie oft jede Note vorkommt, und nutzt dabei den Notenwert selbst als Index.

[[diagram:luecke]]

Leert man die Zuweisung in der Schleife, müssen die Schülerinnen und Schüler die Idee „Note als Index“ selbst finden. Eine gute Transferaufgabe.

## Farben und Hervorhebungen

Einzelne Kästen lassen sich farbig hinterlegen und mit eigener Schrift versehen. Das ist praktisch, um in Tafelbildern den aktuell besprochenen Teil hervorzuheben oder in Musterlösungen die entscheidende Zeile zu markieren. Für Klausuren empfiehlt sich dagegen die schlichte schwarz-weiße Darstellung.

## Musterlösungen teilen

- **Teilen-Link:** Ein Klick erzeugt einen Link, über den Schülerinnen und Schüler das Struktogramm 24 Stunden lang im Browser öffnen können, ohne Konto. Ideal für Hausaufgabenbesprechungen.
- **Datei:** \`.stgp\`-Projekte enthalten alle Struktogramme einer Aufgabe und lassen sich per Lernplattform verteilen.
- **Cloud:** Mit einem kostenlosen Konto liegen eigene Materialien geräteübergreifend bereit.

Mehr dazu unter [Teilen und Cloud](/blog/daten-austausch-24h-share-links-schule).

## Im Unterricht einsetzen

1. **Vorführen:** Am Beamer ein Struktogramm live entwickeln. Die Klasse schlägt die nächste Zeile vor.
2. **Schreibtischtest gemeinsam:** Mit Prüfen → Schreibtischtest Schritt für Schritt durchgehen und vorher raten lassen, welcher Wert als Nächstes kommt.
3. **Fehler einbauen:** Ein Struktogramm mit absichtlichem Fehler zeigen und mit dem Schreibtischtest finden lassen.
4. **Python als Kontrolle:** Wer das Struktogramm in Python umwandelt und ausführt, sieht sofort, ob die Logik stimmt.

> Der Editor läuft im Browser ohne Installation und ohne Konto, auch auf iPads und Chromebooks. Für Prüfungen gibt es eine eigene [Prüfungsversion](/blog/pruefungsmodus-schule-abitur-klausuren).

## Eigene Schreibweisen

Verwendet Ihre Schule eigene Formulierungen, etwa „Gib aus“ statt „Ausgabe“, können Sie diese als [eigene Operatoren](/blog/eigene-operatoren-mit-platzhaltern-pseudocode) anlegen. Sie erscheinen dann als Vorschläge und werden bei der Python-Umwandlung richtig verstanden.
`,
      faq: [
        { q: 'Wie füge ich ein Struktogramm in Word ein?', a: 'Als PNG in 2- oder 3-facher Auflösung oder direkt über die Zwischenablage.' },
        { q: 'Wie teile ich eine Musterlösung mit der Klasse?', a: 'Per Teilen-Link (24 Stunden, ohne Konto), als .stgp-Datei oder über die Cloud.' },
        { q: 'Läuft der Editor auf iPads?', a: 'Ja, im Browser, mit Stift- und Fingerbedienung.' },
      ],
    },
  },

  {
    slug: 'ihk-fachinformatiker-ap1-ap2-struktogramm',
    category: 'pruefung',
    date: '2026-12-11',
    example: 'lager',
    related: ['struktogramm-vs-pseudocode-vergleich', 'struktogramm-vs-programmablaufplan-pap', 'klassenarbeit-vorbereitung-struktogramme-pruefen'],
    diagrams: {
      lager: sg('lager', 'nachbestellen(bestand als Array, mindest als Ganzzahl)', [
        anw('Deklaration und Initialisierung: n = Anzahl der Elemente des Arrays bestand'),
        anw('Deklaration und Initialisierung: bestellungen als Ganzzahl = 0'),
        zaehle('Zähle i von 0 bis n - 1, Schrittweite 1', [
          wenn('bestand[i] < mindest', [
            anw('Ausgabe: "Artikel " + i + " nachbestellen: " + (mindest * 2 - bestand[i])'),
            anw('Zuweisung: bestellungen = bestellungen + 1'),
          ]),
        ]),
        anw('Rückgabe: bestellungen'),
      ], 620),
    },
    de: {
      title: 'Struktogramme in der IHK-Prüfung (Fachinformatiker AP1 und AP2)',
      metaTitle: 'Struktogramm in der IHK-Prüfung: Fachinformatiker AP1/AP2',
      description:
        'Struktogramme, Pseudocode und Aktivitätsdiagramme in der IHK-Abschlussprüfung für Fachinformatiker: Aufgabenformen, Erwartungen und ein Beispiel.',
      excerpt:
        'In der AP1 und AP2 der Fachinformatiker kommen Algorithmen regelmäßig vor. Was erwartet wird und wie du mit Struktogrammen punktest.',
      keywords: ['IHK Prüfung Struktogramm', 'Fachinformatiker AP1', 'AP2 Struktogramm', 'Fachinformatiker Pseudocode'],
      body: `
In der Ausbildung zum **Fachinformatiker** (Anwendungsentwicklung, Systemintegration, Daten- und Prozessanalyse, Digitale Vernetzung) gehören Algorithmen zur Abschlussprüfung. In der **AP1** (Teil 1) und vor allem in der **AP2** (Teil 2) sollen Abläufe dargestellt, ergänzt oder in Code übertragen werden. Struktogramme sind dabei eine von mehreren zugelassenen Darstellungsformen.

## Welche Darstellungen sind üblich?

Die Aufgaben lassen oft die Wahl zwischen **Struktogramm**, **Pseudocode** und **UML-Aktivitätsdiagramm**. Manchmal ist eine Form vorgegeben. Wer alle drei lesen und mindestens eine sicher schreiben kann, ist gut vorbereitet. Einen Vergleich der Formen gibt es unter [Struktogramm, Pseudocode und Aktivitätsdiagramm](/blog/struktogramm-vs-pseudocode-vergleich).

> Prüfe in der Aufgabenstellung genau, welche Darstellung verlangt ist. Wird „Pseudocode oder Struktogramm“ angeboten, ist das Struktogramm oft schneller lesbar für die Korrektur, Pseudocode dagegen schneller zu schreiben.

## Typische Aufgaben

- **Listen verarbeiten:** Bestände prüfen, Summen bilden, Datensätze filtern
- **Suchen und Sortieren:** einen Datensatz finden, eine Liste ordnen
- **Validieren:** Eingaben, Prüfziffern, Datumsangaben prüfen
- **Berechnen:** Rabatte, Gebühren, Zinsen nach Regeln mit mehreren Fällen
- **Ergänzen:** fehlende Teile in einem vorgegebenen Algorithmus einsetzen

Die Aufgaben sind meist in einen betrieblichen Kontext eingebettet: ein Lager, ein Ticketsystem, eine Kundendatenbank.

## Beispiel: Nachbestellung im Lager

Aufgabe: Für jedes Lagerfach mit zu niedrigem Bestand soll eine Nachbestellung ausgegeben werden, die den Bestand auf das Doppelte des Mindestbestands auffüllt. Zurückgegeben wird die Zahl der Bestellungen.

[[diagram:lager]]

Das Muster ist das aus der Schule bekannte „Array durchlaufen, Bedingung prüfen, zählen“, nur im betrieblichen Gewand. Genau das ist typisch für IHK-Aufgaben: Die Algorithmen sind nicht kompliziert, aber die Aufgabe muss sorgfältig gelesen werden.

## Worauf die Korrektur achtet

1. **Vollständigkeit:** Jeder in der Aufgabe genannte Fall ist abgedeckt.
2. **Korrekte Schleifen:** Alle Elemente werden verarbeitet, keine Endlosschleife.
3. **Sinnvolle Namen:** \`bestand\`, \`mindest\`, \`bestellungen\` statt \`a\`, \`b\`, \`c\`.
4. **Initialisierung:** Zähler und Summen haben Startwerte.
5. **Rückgabe bzw. Ausgabe** wie verlangt.

Anders als im Abitur in Baden-Württemberg gibt es keine verbindliche Operatorenliste. Die Formulierungen dürfen freier sein, müssen aber eindeutig bleiben. Viele Prüflinge orientieren sich an einer Java- oder C#-ähnlichen Schreibweise.

## Vorbereitung

- **Alte Prüfungen** durcharbeiten und die Algorithmen als Struktogramm nachbauen.
- **Schreibtischtest** für jede eigene Lösung machen, im Editor auch automatisch.
- **In Code übertragen:** Der Editor wandelt Struktogramme in Python um. Wer in Java oder C# entwickelt, findet unter [Struktogramm in Java übersetzen](/blog/struktogramm-in-java-uebersetzen) die Entsprechungen.
- **Zeit messen:** Ein Algorithmus mit etwa zehn Zeilen sollte in 15 Minuten stehen.

## In Python

So sieht das Lagerbeispiel als lauffähiges Programm aus:

[[python:lager]]
`,
      faq: [
        { q: 'Kommen Struktogramme in der IHK-Prüfung vor?', a: 'Ja, neben Pseudocode und Aktivitätsdiagrammen. Oft darf man die Darstellung wählen.' },
        { q: 'Gibt es für die IHK eine Operatorenliste?', a: 'Nein, die Formulierungen sind freier als im Abitur, müssen aber eindeutig sein.' },
        { q: 'Wie bereite ich mich am besten vor?', a: 'Alte Prüfungsaufgaben als Struktogramm nachbauen und mit Schreibtischtest prüfen.' },
      ],
    },
  },
];
