import type { WikiArticle } from '../types';
import { anw, fall, sg, solange, wenn, wiederhole, zaehle } from '../build';

const LEN = (arr: string, v = 'n') => anw(`Deklaration und Initialisierung: ${v} = Anzahl der Elemente des Arrays ${arr}`);

export const ALGORITHMEN: WikiArticle[] = [
  {
    slug: 'durchschnitt-summe-minmax-array-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'minmax',
    related: ['lineare-suche-struktogramm', 'zweidimensionale-arrays-matrizen-struktogramm', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      summe: sg('summe', 'durchschnitt(werte als Array)', [
        LEN('werte'),
        anw('Deklaration und Initialisierung: summe als Dezimalzahl = 0'),
        zaehle('Zähle i von 0 bis n - 1, Schrittweite 1', [anw('Zuweisung: summe = summe + werte[i]')]),
        wenn('n > 0', [anw('Rückgabe: summe / n')], [anw('Rückgabe: 0')]),
      ]),
      minmax: sg('minmax', 'minimumMaximum', [
        anw('Deklaration und Initialisierung: werte als Array = [7, 3, 9, 1, 5]'),
        LEN('werte'),
        anw('Deklaration und Initialisierung: kleinster als Ganzzahl = werte[0]'),
        anw('Deklaration und Initialisierung: groesster als Ganzzahl = werte[0]'),
        zaehle('Zähle i von 1 bis n - 1, Schrittweite 1', [
          wenn('werte[i] < kleinster', [anw('Zuweisung: kleinster = werte[i]')]),
          wenn('werte[i] > groesster', [anw('Zuweisung: groesster = werte[i]')]),
        ]),
        anw('Ausgabe: "Minimum: " + kleinster'),
        anw('Ausgabe: "Maximum: " + groesster'),
      ]),
    },
    de: {
      title: 'Summe, Durchschnitt, Minimum und Maximum eines Arrays',
      metaTitle: 'Summe, Durchschnitt, Minimum, Maximum im Struktogramm',
      description:
        'Arrays im Struktogramm durchlaufen: Summe, Durchschnitt, kleinsten und größten Wert berechnen. Mit Struktogrammen, Schreibtischtest und Python-Code.',
      excerpt:
        'Die vier Grundaufgaben mit Arrays: aufsummieren, Mittelwert bilden, Minimum und Maximum suchen. Das Muster dahinter brauchst du in fast jeder Klausur.',
      keywords: ['Array Struktogramm', 'Durchschnitt Struktogramm', 'Maximum Struktogramm', 'Minimum Array'],
      body: `
Arrays speichern viele Werte unter einem Namen. Fast jede Aufgabe mit Arrays beginnt mit demselben Muster: **alle Elemente nacheinander durchlaufen** und dabei etwas berechnen. Wer die vier Grundaufgaben Summe, Durchschnitt, Minimum und Maximum sicher beherrscht, kann daraus fast alles andere ableiten.

## Arrays und Indizes

Die Elemente eines Arrays sind durchnummeriert, beginnend bei **0**. Bei fünf Elementen sind die Indizes also 0 bis 4. Auf ein Element greifst du mit eckigen Klammern zu: \`werte[2]\` ist das dritte Element. Die Anzahl der Elemente liefert die Formulierung \`Anzahl der Elemente des Arrays werte\`. Die Zählschleife läuft deshalb von 0 bis **n - 1**.

> Der häufigste Fehler bei Arrays ist eine Schleife bis n statt bis n - 1. Dann wird auf ein Element zugegriffen, das es nicht gibt, und das Programm bricht ab.

## Summe und Durchschnitt

Für die Summe brauchst du eine Variable, die bei 0 beginnt und in jedem Durchlauf um das aktuelle Element wächst. Das nennt man **Akkumulator**. Der Durchschnitt ist dann die Summe geteilt durch die Anzahl. Weil ein leeres Array zu einer Division durch 0 führen würde, prüft das Unterprogramm das vorher.

[[diagram:summe]]

## Minimum und Maximum

Beim Suchen des kleinsten oder größten Werts wäre ein Startwert von 0 falsch: Sind alle Zahlen negativ, bliebe das Maximum fälschlich bei 0. Richtig ist, mit dem **ersten Element** zu beginnen und dann ab Index 1 zu vergleichen.

[[diagram:minmax]]

Die beiden Verzweigungen haben jeweils einen leeren Sonst-Zweig: Nur wenn ein kleinerer oder größerer Wert gefunden wird, ändert sich etwas.

## Schreibtischtest

So entwickeln sich die Werte für das Array \`[7, 3, 9, 1, 5]\`:

| i | werte[i] | kleinster | groesster |
| --- | --- | --- | --- |
| Start | | 7 | 7 |
| 1 | 3 | 3 | 7 |
| 2 | 9 | 3 | 9 |
| 3 | 1 | 1 | 9 |
| 4 | 5 | 1 | 9 |

Im Editor erzeugt **Prüfen → Schreibtischtest** genau diese Tabelle automatisch, wenn du das Beispiel öffnest.

## Varianten

Mit kleinen Änderungen entstehen weitere typische Aufgaben:

- **Position des Maximums:** Statt des Werts merkst du dir den Index \`posMax = i\`.
- **Anzahl bestimmter Werte:** Ein Zähler, der nur erhöht wird, wenn eine Bedingung gilt, etwa \`werte[i] > 4\`.
- **Werte über dem Durchschnitt:** Erst den Durchschnitt berechnen, dann in einer zweiten Schleife zählen.
- **Gerade und ungerade trennen:** Mit \`werte[i] mod 2 == 0\` prüfen.

## In Python

[[python:minmax]]

Python hat dafür auch fertige Funktionen wie \`min\`, \`max\` und \`sum\`. In Klausuren ist aber meist gefragt, den Algorithmus selbst zu formulieren.
`,
      faq: [
        { q: 'Warum läuft die Schleife bis n - 1?', a: 'Weil die Indizes bei 0 beginnen. Bei n Elementen ist n - 1 der letzte gültige Index.' },
        { q: 'Warum startet das Maximum nicht bei 0?', a: 'Bei lauter negativen Zahlen wäre 0 sonst fälschlich das Maximum. Man startet mit dem ersten Element.' },
        { q: 'Was passiert beim Durchschnitt eines leeren Arrays?', a: 'Eine Division durch 0. Deshalb wird vorher geprüft, ob das Array Elemente hat.' },
      ],
    },
  },

  {
    slug: 'lineare-suche-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'suche',
    related: ['binaere-suche-struktogramm-erklaert', 'durchschnitt-summe-minmax-array-struktogramm', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      suche: sg('suche', 'lineareSuche(werte als Array, gesucht als Ganzzahl)', [
        LEN('werte'),
        anw('Deklaration und Initialisierung: i als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: position als Ganzzahl = -1'),
        solange('Wiederhole solange i < n AND position == -1', [
          wenn('werte[i] == gesucht', [anw('Zuweisung: position = i')]),
          anw('Zuweisung: i = i + 1'),
        ]),
        anw('Rückgabe: position'),
      ]),
    },
    de: {
      title: 'Lineare Suche als Struktogramm',
      metaTitle: 'Lineare Suche als Struktogramm – Algorithmus erklärt',
      description:
        'Die lineare (sequenzielle) Suche als Struktogramm: Element für Element vergleichen, Abbruch beim Fund, Rückgabe -1, Laufzeit und Vergleich mit der binären Suche.',
      excerpt:
        'Der einfachste Suchalgorithmus: Element für Element vergleichen, bis der Wert gefunden ist. So wird er sauber mit Abbruchbedingung als Struktogramm dargestellt.',
      keywords: ['lineare Suche Struktogramm', 'sequenzielle Suche', 'Suchalgorithmus Struktogramm'],
      body: `
Die **lineare Suche** (auch sequenzielle Suche) ist der einfachste Suchalgorithmus: Man schaut sich ein Element nach dem anderen an, bis man den gesuchten Wert gefunden hat oder das Array zu Ende ist. Sie funktioniert immer, auch bei unsortierten Daten, ist aber bei großen Datenmengen langsam.

## Die Idee

Stell dir einen Stapel Karteikarten vor, die nicht sortiert sind. Um eine bestimmte Karte zu finden, bleibt dir nichts anderes übrig, als vorne anzufangen und jede Karte anzusehen. Genau das macht die lineare Suche mit einem Array.

## Ergebnis: Position oder -1

Das Unterprogramm soll die **Position** des gesuchten Werts zurückgeben. Was aber, wenn der Wert gar nicht vorkommt? Dafür hat sich eine Konvention durchgesetzt: Es wird **-1** zurückgegeben, ein Index, den es nicht geben kann. Der Aufrufer prüft dann einfach, ob das Ergebnis -1 ist.

## Das Struktogramm

[[diagram:suche]]

Die Schleife hat **zwei Abbruchbedingungen**, verbunden mit AND: Sie läuft nur weiter, solange das Array noch nicht zu Ende ist *und* noch nichts gefunden wurde. Sobald \`position\` nicht mehr -1 ist, endet sie. Das spart unnötige Vergleiche.

> Man könnte auch eine Zählschleife über alle Elemente nehmen. Sie läuft dann aber immer bis zum Ende, selbst wenn der Wert schon an erster Stelle steht. Mit der Bedingung am Anfang hört die Suche sofort auf.

## Schreibtischtest

Gesucht wird 9 in \`[4, 8, 9, 2]\`:

| i | werte[i] | gleich 9? | position |
| --- | --- | --- | --- |
| 0 | 4 | nein | -1 |
| 1 | 8 | nein | -1 |
| 2 | 9 | ja | 2 |

Nach dem dritten Durchlauf ist \`position\` gleich 2, die Bedingung ist falsch, die Schleife endet. Zurückgegeben wird 2.

## Wie schnell ist das?

Im besten Fall steht der Wert ganz vorne: **ein** Vergleich. Im schlechtesten Fall steht er ganz hinten oder fehlt: **n** Vergleiche. Im Durchschnitt sind es etwa n / 2. Man sagt, die lineare Suche hat eine **lineare Laufzeit**: Doppelt so viele Daten bedeuten doppelt so viele Vergleiche.

| Elemente | Vergleiche im schlechtesten Fall |
| --- | --- |
| 10 | 10 |
| 1 000 | 1 000 |
| 1 000 000 | 1 000 000 |

Bei sortierten Daten geht es deutlich schneller: Die [binäre Suche](/blog/binaere-suche-struktogramm-erklaert) braucht für eine Million Elemente nur rund 20 Vergleiche.

## Varianten

- **Alle Vorkommen zählen:** Statt abzubrechen, einen Zähler erhöhen und bis zum Ende laufen.
- **Vorhanden ja oder nein:** Einen Wahrheitswert \`gefunden\` statt der Position zurückgeben.
- **Suche in Zeichenketten:** Dasselbe Muster mit einzelnen Zeichen eines Textes.

## In Python

[[python:suche]]
`,
      faq: [
        { q: 'Warum gibt die lineare Suche -1 zurück?', a: '-1 ist kein gültiger Index. So erkennt der Aufrufer eindeutig, dass der Wert nicht gefunden wurde.' },
        { q: 'Muss das Array für die lineare Suche sortiert sein?', a: 'Nein. Die lineare Suche funktioniert mit beliebigen Daten, im Gegensatz zur binären Suche.' },
        { q: 'Wie viele Vergleiche braucht die lineare Suche?', a: 'Im schlechtesten Fall so viele, wie das Array Elemente hat.' },
      ],
    },
  },

  {
    slug: 'binaere-suche-struktogramm-erklaert',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'binaer',
    related: ['lineare-suche-struktogramm', 'rekursion-im-struktogramm-erklaert', 'sortieralgorithmen-bubblesort-selectionsort-struktogramm'],
    diagrams: {
      binaer: sg('binaer', 'binaereSuche(werte als Array, gesucht als Ganzzahl)', [
        anw('Deklaration und Initialisierung: links als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: rechts als Ganzzahl = Anzahl der Elemente des Arrays werte - 1'),
        solange('Wiederhole solange links <= rechts', [
          anw('Deklaration und Initialisierung: mitte als Ganzzahl = (links + rechts) / 2'),
          wenn('werte[mitte] == gesucht', [anw('Rückgabe: mitte')], [
            wenn('werte[mitte] < gesucht', [anw('Zuweisung: links = mitte + 1')], [anw('Zuweisung: rechts = mitte - 1')]),
          ]),
        ]),
        anw('Rückgabe: -1'),
      ], 620),
    },
    de: {
      title: 'Binäre Suche als Struktogramm erklärt',
      metaTitle: 'Binäre Suche als Struktogramm – einfach erklärt',
      description:
        'Die binäre Suche als Struktogramm: Prinzip des Halbierens, linke und rechte Grenze, Schreibtischtest, Laufzeit log n und typische Fehler bei den Grenzen.',
      excerpt:
        'In einem sortierten Array findet die binäre Suche jeden Wert mit wenigen Vergleichen, indem sie den Suchbereich immer wieder halbiert.',
      keywords: ['binäre Suche Struktogramm', 'Binärsuche', 'binary search Struktogramm'],
      body: `
Die **binäre Suche** findet einen Wert in einem **sortierten** Array extrem schnell. Statt jedes Element anzuschauen, halbiert sie den Suchbereich in jedem Schritt. Für eine Million Elemente braucht sie höchstens 20 Vergleiche, die lineare Suche bis zu einer Million.

## Die Idee: Zahlenraten

Du kennst das Spiel: „Ich denke mir eine Zahl zwischen 1 und 100.“ Die beste Strategie ist, immer die Mitte zu raten. Bei „zu klein“ weißt du, dass die Zahl in der oberen Hälfte liegt, bei „zu groß“ in der unteren. Mit jedem Tipp fällt die Hälfte der Möglichkeiten weg. Genau so arbeitet die binäre Suche.

## Voraussetzung: sortiert

Die binäre Suche funktioniert **nur**, wenn das Array sortiert ist. Nur dann kann man aus „der mittlere Wert ist kleiner“ schließen, dass alles links davon ebenfalls kleiner ist. Unsortierte Daten musst du zuerst [sortieren](/blog/sortieralgorithmen-bubblesort-selectionsort-struktogramm) oder [linear durchsuchen](/blog/lineare-suche-struktogramm).

## Das Struktogramm

Zwei Variablen begrenzen den Bereich, in dem der Wert noch liegen kann: \`links\` und \`rechts\`. In jedem Durchlauf wird die Mitte berechnet und verglichen.

[[diagram:binaer]]

Drei Fälle sind möglich:

1. **Treffer:** Die Mitte ist der gesuchte Wert. Sofort zurückgeben.
2. **Mitte zu klein:** Der Wert liegt rechts. Die linke Grenze rückt hinter die Mitte.
3. **Mitte zu groß:** Der Wert liegt links. Die rechte Grenze rückt vor die Mitte.

Wird \`links\` größer als \`rechts\`, ist der Bereich leer: Der Wert kommt nicht vor, die Rückgabe ist -1. Die Mitte wird als Ganzzahl berechnet, der Nachkommateil fällt weg.

## Schreibtischtest

Gesucht wird 23 in \`[2, 5, 8, 12, 16, 23, 38, 56, 72, 91]\`:

| Durchlauf | links | rechts | mitte | werte[mitte] | Entscheidung |
| --- | --- | --- | --- | --- | --- |
| 1 | 0 | 9 | 4 | 16 | zu klein, links = 5 |
| 2 | 5 | 9 | 7 | 56 | zu groß, rechts = 6 |
| 3 | 5 | 6 | 5 | 23 | gefunden |

Drei Vergleiche statt sechs bei der linearen Suche. Je größer das Array, desto größer der Vorsprung.

## Laufzeit

Weil sich der Bereich jedes Mal halbiert, braucht die binäre Suche bei n Elementen höchstens etwa **log₂(n)** Schritte:

| Elemente | linear (max.) | binär (max.) |
| --- | --- | --- |
| 100 | 100 | 7 |
| 10 000 | 10 000 | 14 |
| 1 000 000 | 1 000 000 | 20 |

## Typische Fehler

- **\`links < rechts\` statt \`<=\`:** Dann wird das letzte verbleibende Element nie geprüft.
- **\`links = mitte\` statt \`mitte + 1\`:** Der Bereich wird nicht kleiner, es entsteht eine Endlosschleife.
- **Unsortiertes Array:** Das Ergebnis ist zufällig falsch, ohne Fehlermeldung.

Gerade die Endlosschleife zeigt der Schreibtischtest im Editor sofort: Die Grenzen ändern sich nicht mehr.

## In Python

[[python:binaer]]

Die binäre Suche lässt sich auch rekursiv formulieren, also als Unterprogramm, das sich selbst mit dem halbierten Bereich aufruft. Wie das geht, zeigt [Rekursion im Struktogramm](/blog/rekursion-im-struktogramm-erklaert).
`,
      faq: [
        { q: 'Warum muss das Array sortiert sein?', a: 'Nur dann lässt sich aus einem Vergleich mit der Mitte schließen, in welcher Hälfte der Wert liegt.' },
        { q: 'Wie viele Vergleiche braucht die binäre Suche?', a: 'Höchstens etwa log₂(n), bei einer Million Elementen also rund 20.' },
        { q: 'Warum links <= rechts und nicht links < rechts?', a: 'Sonst wird das letzte verbleibende Element nicht mehr geprüft.' },
      ],
    },
    en: {
      title: 'Binary Search as a Structogram',
      metaTitle: 'Binary Search as a Structogram – Explained',
      description:
        'Binary search as a structogram (Nassi-Shneiderman diagram): halving the range, left and right bounds, trace table, log n run time and common mistakes.',
      excerpt: 'Binary search finds any value in a sorted array with very few comparisons by halving the range again and again.',
      keywords: ['binary search structogram', 'binary search Nassi-Shneiderman', 'binary search pseudocode'],
      body: `
**Binary search** finds a value in a **sorted** array very quickly. Instead of looking at every element, it halves the search range in each step: at most 20 comparisons for a million elements.

## The idea

Think of "guess my number between 1 and 100". The best strategy is always to guess the middle; each answer removes half of the possibilities.

## The structogram

Two variables, \`links\` (left) and \`rechts\` (right), bound the range where the value may still be. Each pass computes the middle and compares.

[[diagram:binaer]]

Three cases: a hit returns the middle; if the middle is too small, the left bound moves past it; if it is too big, the right bound moves before it. When left passes right, the range is empty and -1 is returned.

## Trace table

Searching 23 in \`[2, 5, 8, 12, 16, 23, 38, 56, 72, 91]\`:

| Pass | left | right | middle | value | decision |
| --- | --- | --- | --- | --- | --- |
| 1 | 0 | 9 | 4 | 16 | too small |
| 2 | 5 | 9 | 7 | 56 | too big |
| 3 | 5 | 6 | 5 | 23 | found |

## Common mistakes

- \`left < right\` instead of \`<=\` skips the last element.
- \`left = middle\` instead of \`middle + 1\` causes an endless loop.
- An unsorted array gives wrong results without any error.

[[python:binaer]]
`,
      faq: [
        { q: 'Why must the array be sorted?', a: 'Only then does comparing with the middle tell you which half contains the value.' },
        { q: 'How many comparisons are needed?', a: 'At most about log2(n), around 20 for a million elements.' },
      ],
    },
  },

  {
    slug: 'sortieralgorithmen-bubblesort-selectionsort-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'bubble',
    related: ['selectionsort-als-struktogramm', 'insertionsort-als-struktogramm', 'verschachtelte-schleifen-verstehen-struktogramm'],
    diagrams: {
      bubble: sg('bubble', 'bubblesort(zahlen als Array)', [
        LEN('zahlen'),
        zaehle('Zähle i von 0 bis n - 2, Schrittweite 1', [
          zaehle('Zähle j von 0 bis n - 2 - i, Schrittweite 1', [
            wenn('zahlen[j] > zahlen[j + 1]', [
              anw('Deklaration und Initialisierung: tmp = zahlen[j]'),
              anw('Zuweisung: zahlen[j] = zahlen[j + 1]'),
              anw('Zuweisung: zahlen[j + 1] = tmp'),
            ]),
          ]),
        ]),
        anw('Rückgabe: zahlen'),
      ], 600),
    },
    de: {
      title: 'Bubblesort als Struktogramm',
      metaTitle: 'Bubblesort als Struktogramm – Schritt für Schritt',
      description:
        'Bubblesort als Struktogramm erklärt: benachbarte Elemente tauschen, warum die innere Schleife kürzer wird, Schreibtischtest, Laufzeit und Optimierung.',
      excerpt:
        'Der bekannteste Sortieralgorithmus der Schule: Große Werte steigen wie Blasen nach oben. So sieht Bubblesort als Struktogramm aus.',
      keywords: ['Bubblesort Struktogramm', 'Sortieralgorithmus Struktogramm', 'Bubble Sort'],
      body: `
**Bubblesort** ist der Sortieralgorithmus, den fast jeder zuerst lernt. Er ist nicht besonders schnell, aber leicht zu verstehen und deshalb ein Klassiker in Klausuren. Der Name kommt von der Beobachtung, dass große Werte bei jedem Durchgang wie Blasen im Wasser nach oben (ans Ende) steigen.

## Die Idee

Bubblesort vergleicht immer **zwei benachbarte Elemente**. Steht das größere links, werden sie getauscht. So läuft er einmal von vorne nach hinten durch das Array. Nach diesem ersten Durchgang steht der größte Wert garantiert ganz hinten. Im zweiten Durchgang landet der zweitgrößte an der vorletzten Stelle, und so weiter.

## Das Struktogramm

[[diagram:bubble]]

Die **äußere Schleife** zählt die Durchgänge. Die **innere Schleife** vergleicht die Nachbarn. Weil nach jedem Durchgang ein weiteres Element am Ende fertig ist, wird die innere Schleife jedes Mal um eins kürzer: Sie läuft nur bis \`n - 2 - i\`.

Das Tauschen braucht eine **Hilfsvariable** \`tmp\`, genau wie beim Tauschen zweier Variablen (siehe [Anweisungen](/blog/anweisung-deklaration-ein-ausgabe-struktogramm)).

## Schreibtischtest

Sortiert wird \`[5, 2, 9, 1]\`. Jede Zeile zeigt das Array nach einem Vergleich:

| i | j | Vergleich | getauscht? | Array danach |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 > 2 | ja | 2, 5, 9, 1 |
| 0 | 1 | 5 > 9 | nein | 2, 5, 9, 1 |
| 0 | 2 | 9 > 1 | ja | 2, 5, 1, **9** |
| 1 | 0 | 2 > 5 | nein | 2, 5, 1, 9 |
| 1 | 1 | 5 > 1 | ja | 2, 1, **5, 9** |
| 2 | 0 | 2 > 1 | ja | **1, 2, 5, 9** |

Nach jedem Durchgang der äußeren Schleife ist ein Element mehr am Ende fertig (fett).

> Im Editor kannst du das Beispiel öffnen und mit **Prüfen → Schreibtischtest** Schritt für Schritt verfolgen, wie die Werte wandern. Bei jedem Schritt wird der aktuelle Kasten im Struktogramm markiert.

## Laufzeit

Bei n Elementen macht Bubblesort etwa **n² / 2** Vergleiche. Bei 10 Elementen sind das 45, bei 1 000 schon fast 500 000. Für große Datenmengen ist er deshalb ungeeignet, für Übungszwecke aber ideal.

## Optimierung: früher aufhören

Ist das Array schon nach wenigen Durchgängen sortiert, läuft Bubblesort trotzdem weiter. Eine beliebte Erweiterung merkt sich in einem Wahrheitswert \`getauscht\`, ob im letzten Durchgang überhaupt getauscht wurde. Wenn nicht, ist das Array fertig und die äußere Schleife kann aufhören. Dafür ersetzt man die äußere Zählschleife durch eine Schleife mit Bedingung.

## Typische Fehler

- **Innere Schleife bis n - 1:** Dann wird \`zahlen[j + 1]\` außerhalb des Arrays gelesen.
- **Tauschen ohne Hilfsvariable:** Ein Wert geht verloren.
- **Vergleich falsch herum:** Mit \`<\` statt \`>\` wird absteigend sortiert.

## In Python

[[python:bubble]]

Weitere einfache Verfahren sind [Selectionsort](/blog/selectionsort-als-struktogramm) und [Insertionsort](/blog/insertionsort-als-struktogramm).
`,
      faq: [
        { q: 'Warum wird die innere Schleife kürzer?', a: 'Nach jedem Durchgang steht ein weiteres großes Element am Ende fest und muss nicht mehr verglichen werden.' },
        { q: 'Wie schnell ist Bubblesort?', a: 'Etwa n²/2 Vergleiche. Für große Datenmengen ist das zu langsam.' },
        { q: 'Warum braucht man beim Tauschen eine Hilfsvariable?', a: 'Sonst wird ein Wert überschrieben, bevor er gesichert ist.' },
      ],
    },
    en: {
      title: 'Bubble Sort as a Structogram',
      metaTitle: 'Bubble Sort as a Structogram – Step by Step',
      description:
        'Bubble sort as a structogram (Nassi-Shneiderman diagram): swapping neighbours, why the inner loop gets shorter, a trace table, run time and an early exit.',
      excerpt: 'The best-known school sorting algorithm: large values rise like bubbles.',
      keywords: ['bubble sort structogram', 'bubble sort Nassi-Shneiderman', 'sorting algorithm structogram'],
      body: `
**Bubble sort** is the sorting algorithm most people learn first. It is slow but easy to understand, which makes it a classic exam topic.

## The idea

Compare **two neighbours**; if the left one is larger, swap them. After one pass from front to back, the largest value is at the end. The next pass places the second largest, and so on.

## The structogram

[[diagram:bubble]]

The **outer loop** counts the passes, the **inner loop** compares neighbours. After each pass one more element is final, so the inner loop stops at \`n - 2 - i\`. Swapping needs a helper variable \`tmp\`.

## Trace table

Sorting \`[5, 2, 9, 1]\`:

| i | j | compare | swap? | array |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 > 2 | yes | 2, 5, 9, 1 |
| 0 | 1 | 5 > 9 | no | 2, 5, 9, 1 |
| 0 | 2 | 9 > 1 | yes | 2, 5, 1, 9 |
| 1 | 0 | 2 > 5 | no | 2, 5, 1, 9 |
| 1 | 1 | 5 > 1 | yes | 2, 1, 5, 9 |
| 2 | 0 | 2 > 1 | yes | 1, 2, 5, 9 |

## Run time

About **n²/2** comparisons: 45 for 10 elements, almost 500,000 for 1,000. Fine for practice, too slow for large data. A common improvement stops as soon as a pass makes no swap.

[[python:bubble]]
`,
      faq: [
        { q: 'Why does the inner loop get shorter?', a: 'Each pass fixes one more large element at the end.' },
        { q: 'How fast is bubble sort?', a: 'About n²/2 comparisons, too slow for large data.' },
      ],
    },
  },

  {
    slug: 'selectionsort-als-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'selection',
    related: ['sortieralgorithmen-bubblesort-selectionsort-struktogramm', 'insertionsort-als-struktogramm', 'durchschnitt-summe-minmax-array-struktogramm'],
    diagrams: {
      selection: sg('selection', 'selectionsort(zahlen als Array)', [
        LEN('zahlen'),
        zaehle('Zähle i von 0 bis n - 2, Schrittweite 1', [
          anw('Deklaration und Initialisierung: posMin als Ganzzahl = i'),
          zaehle('Zähle j von i + 1 bis n - 1, Schrittweite 1', [
            wenn('zahlen[j] < zahlen[posMin]', [anw('Zuweisung: posMin = j')]),
          ]),
          anw('Deklaration und Initialisierung: tmp = zahlen[i]'),
          anw('Zuweisung: zahlen[i] = zahlen[posMin]'),
          anw('Zuweisung: zahlen[posMin] = tmp'),
        ]),
        anw('Rückgabe: zahlen'),
      ], 600),
    },
    de: {
      title: 'Selectionsort als Struktogramm',
      metaTitle: 'Selectionsort als Struktogramm (Sortieren durch Auswahl)',
      description:
        'Selectionsort als Struktogramm: in jedem Durchgang das Minimum suchen und nach vorne tauschen. Schreibtischtest, Laufzeit und Vergleich mit Bubblesort.',
      excerpt:
        'Sortieren durch Auswahl: Das kleinste Element wird gesucht und an die richtige Stelle getauscht. Weniger Tauschvorgänge als bei Bubblesort.',
      keywords: ['Selectionsort Struktogramm', 'Sortieren durch Auswahl', 'Selection Sort'],
      body: `
**Selectionsort**, auf Deutsch „Sortieren durch Auswahl“, baut das sortierte Ergebnis von vorne auf. In jedem Durchgang wird aus dem noch unsortierten Rest das **kleinste Element ausgewählt** und an die nächste freie Stelle vorne getauscht.

## Die Idee

Stell dir vor, du sortierst Spielkarten auf dem Tisch: Du suchst die kleinste Karte und legst sie ganz links hin. Dann suchst du unter den übrigen wieder die kleinste und legst sie daneben. So geht es weiter, bis alle Karten liegen. Selectionsort macht genau das, nur innerhalb desselben Arrays.

Der Algorithmus besteht aus zwei bekannten Bausteinen:

1. **Minimum suchen** im Bereich ab Position i (wie in [Minimum und Maximum](/blog/durchschnitt-summe-minmax-array-struktogramm)), allerdings merkt man sich die **Position**, nicht den Wert.
2. **Tauschen** des gefundenen Minimums mit dem Element an Position i.

## Das Struktogramm

[[diagram:selection]]

Die äußere Schleife läuft über alle Positionen außer der letzten: Wenn alle anderen richtig stehen, steht die letzte automatisch richtig. Die innere Schleife beginnt bei \`i + 1\`, denn alles links von i ist schon fertig sortiert.

## Schreibtischtest

Sortiert wird \`[29, 10, 14, 37, 13]\`:

| i | Minimum im Rest | posMin | Array nach dem Tausch |
| --- | --- | --- | --- |
| 0 | 10 | 1 | **10**, 29, 14, 37, 13 |
| 1 | 13 | 4 | 10, **13**, 14, 37, 29 |
| 2 | 14 | 2 | 10, 13, **14**, 37, 29 |
| 3 | 29 | 4 | 10, 13, 14, **29**, 37 |

Im Durchgang i = 2 steht das Minimum schon an der richtigen Stelle. Getauscht wird trotzdem, aber mit sich selbst. Das schadet nicht.

## Vergleich mit Bubblesort

| | Bubblesort | Selectionsort |
| --- | --- | --- |
| Vergleiche | etwa n²/2 | etwa n²/2 |
| Tauschvorgänge | bis zu n²/2 | höchstens n - 1 |
| Früher Abbruch möglich | ja, mit Optimierung | nein |
| Fertiger Teil | hinten | vorne |

Selectionsort tauscht also viel seltener. Wenn Tauschen teuer ist, etwa weil große Datensätze bewegt werden müssen, ist das ein Vorteil.

> Ein häufiger Fehler ist, den Minimumwert statt seiner Position zu speichern. Dann weiß man am Ende nicht mehr, mit welchem Element getauscht werden muss.

## Typische Fehler

- **Innere Schleife ab 0:** Dann werden schon sortierte Elemente wieder durcheinander gebracht.
- **Tausch in der inneren Schleife:** Getauscht wird erst, wenn das Minimum feststeht, also nach der inneren Schleife.
- **posMin nicht zurückgesetzt:** Zu Beginn jedes Durchgangs muss \`posMin = i\` gelten.

## In Python

[[python:selection]]
`,
      faq: [
        { q: 'Wie funktioniert Selectionsort?', a: 'In jedem Durchgang wird das kleinste Element im unsortierten Rest gesucht und nach vorne getauscht.' },
        { q: 'Was ist der Vorteil gegenüber Bubblesort?', a: 'Selectionsort tauscht höchstens n - 1 Mal, Bubblesort viel häufiger.' },
        { q: 'Warum speichert man die Position des Minimums?', a: 'Weil man sie für den Tausch braucht. Der Wert allein reicht nicht.' },
      ],
    },
  },

  {
    slug: 'insertionsort-als-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'insertion',
    related: ['selectionsort-als-struktogramm', 'sortieralgorithmen-bubblesort-selectionsort-struktogramm', 'binaere-suche-struktogramm-erklaert'],
    diagrams: {
      insertion: sg('insertion', 'insertionsort(zahlen als Array)', [
        LEN('zahlen'),
        zaehle('Zähle i von 1 bis n - 1, Schrittweite 1', [
          anw('Deklaration und Initialisierung: aktuell = zahlen[i]'),
          anw('Deklaration und Initialisierung: j als Ganzzahl = i - 1'),
          solange('Wiederhole solange j >= 0 AND zahlen[j] > aktuell', [
            anw('Zuweisung: zahlen[j + 1] = zahlen[j]'),
            anw('Zuweisung: j = j - 1'),
          ]),
          anw('Zuweisung: zahlen[j + 1] = aktuell'),
        ]),
        anw('Rückgabe: zahlen'),
      ], 600),
    },
    de: {
      title: 'Insertionsort als Struktogramm',
      metaTitle: 'Insertionsort als Struktogramm (Sortieren durch Einfügen)',
      description:
        'Insertionsort als Struktogramm: Elemente in den sortierten Teil einfügen, verschieben statt tauschen, Schreibtischtest, Laufzeit und wann er schnell ist.',
      excerpt:
        'Sortieren wie mit Spielkarten in der Hand: Jedes neue Element wird an der richtigen Stelle eingefügt. Bei fast sortierten Daten sehr schnell.',
      keywords: ['Insertionsort Struktogramm', 'Sortieren durch Einfügen', 'Insertion Sort'],
      body: `
**Insertionsort**, „Sortieren durch Einfügen“, funktioniert so, wie viele Menschen Spielkarten auf der Hand sortieren: Man nimmt eine Karte nach der anderen auf und steckt sie an die passende Stelle zwischen die bereits sortierten Karten.

## Die Idee

Das Array wird gedanklich in zwei Teile geteilt: links der **sortierte** Teil, rechts der Rest. Am Anfang besteht der sortierte Teil nur aus dem ersten Element, denn ein einzelnes Element ist immer sortiert. Dann wird das nächste Element genommen, \`aktuell\`, und so weit nach links geschoben, bis davor ein kleinerer Wert steht.

Dabei wird nicht getauscht, sondern **verschoben**: Alle größeren Elemente rücken eine Stelle nach rechts, dann wird \`aktuell\` in die entstandene Lücke gesetzt.

## Das Struktogramm

[[diagram:insertion]]

Die äußere Zählschleife beginnt bei 1, weil das Element an Position 0 schon den sortierten Teil bildet. Die innere Schleife ist eine **Schleife mit Bedingung**, weil vorher niemand weiß, wie weit ein Element wandern muss. Sie hat zwei Bedingungen: Der Anfang des Arrays ist noch nicht erreicht, und das Element links ist größer.

> Die Reihenfolge der Bedingungen ist wichtig: Erst wird \`j >= 0\` geprüft, dann \`zahlen[j]\`. Umgekehrt würde bei j = -1 auf ein Element zugegriffen, das es nicht gibt.

## Schreibtischtest

Sortiert wird \`[7, 3, 5, 1]\`:

| i | aktuell | verschoben | Array danach |
| --- | --- | --- | --- |
| 1 | 3 | 7 | **3, 7**, 5, 1 |
| 2 | 5 | 7 | **3, 5, 7**, 1 |
| 3 | 1 | 7, 5, 3 | **1, 3, 5, 7** |

Fett ist jeweils der sortierte Teil. Er wächst in jedem Durchgang um ein Element.

## Laufzeit: schnell, wenn fast sortiert

Im schlechtesten Fall, bei einem absteigend sortierten Array, muss jedes Element ganz nach vorne wandern: etwa **n² / 2** Verschiebungen, wie bei Bubblesort. Ist das Array aber **schon fast sortiert**, wandert kaum ein Element, und Insertionsort braucht nur etwa n Schritte. Deshalb wird er in der Praxis oft für kleine oder fast sortierte Datenmengen verwendet, auch als Teil schnellerer Verfahren.

| Ausgangslage | Insertionsort | Selectionsort |
| --- | --- | --- |
| zufällig | etwa n²/4 Verschiebungen | etwa n²/2 Vergleiche |
| fast sortiert | etwa n Schritte | etwa n²/2 Vergleiche |
| absteigend | etwa n²/2 | etwa n²/2 |

## Typische Fehler

- **\`aktuell\` nicht gesichert:** Beim Verschieben wird \`zahlen[i]\` überschrieben. Deshalb wird der Wert vorher gemerkt.
- **Einfügen an \`zahlen[j]\`:** Nach der Schleife zeigt j auf das Element *vor* der Lücke. Eingefügt wird bei \`j + 1\`.
- **Zählschleife innen:** Die innere Schleife muss vorzeitig enden können, eine Zählschleife passt nicht.

## In Python

[[python:insertion]]
`,
      faq: [
        { q: 'Wann ist Insertionsort schnell?', a: 'Wenn das Array schon fast sortiert ist. Dann braucht er nur etwa n Schritte.' },
        { q: 'Warum beginnt die äußere Schleife bei 1?', a: 'Das erste Element allein ist bereits ein sortierter Teil.' },
        { q: 'Warum wird bei j + 1 eingefügt?', a: 'Nach der Schleife zeigt j auf das Element vor der Lücke.' },
      ],
    },
  },

  {
    slug: 'rekursion-im-struktogramm-erklaert',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'fakultaet',
    related: ['unterprogramme-und-funktionen-mit-parametern', 'ggt-euklidischer-algorithmus-struktogramm', 'binaere-suche-struktogramm-erklaert'],
    diagrams: {
      fakultaet: sg('fakultaet', 'fakultaet(n als Ganzzahl)', [
        wenn('n <= 1', [anw('Rückgabe: 1')], [anw('Rückgabe: n * fakultaet(n - 1)')]),
      ]),
      fib: sg('fib', 'fibonacci(n als Ganzzahl)', [
        wenn('n <= 1', [anw('Rückgabe: n')], [anw('Rückgabe: fibonacci(n - 1) + fibonacci(n - 2)')]),
      ]),
      fibIter: sg('fibIter', 'fibonacciIterativ(n als Ganzzahl)', [
        anw('Deklaration und Initialisierung: a als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: b als Ganzzahl = 1'),
        zaehle('Zähle i von 1 bis n, Schrittweite 1', [
          anw('Deklaration und Initialisierung: neu als Ganzzahl = a + b'),
          anw('Zuweisung: a = b'),
          anw('Zuweisung: b = neu'),
        ]),
        anw('Rückgabe: a'),
      ]),
    },
    de: {
      title: 'Rekursion im Struktogramm: Fakultät und Fibonacci',
      metaTitle: 'Rekursion im Struktogramm: Fakultät und Fibonacci',
      description:
        'Rekursion im Struktogramm verstehen: Abbruchbedingung, rekursiver Aufruf, Aufrufstapel. Fakultät und Fibonacci rekursiv und iterativ, mit Schreibtischtest.',
      excerpt:
        'Ein Unterprogramm, das sich selbst aufruft: Rekursion wirkt erst wie Zauberei. Mit Fakultät und Fibonacci wird klar, wie sie funktioniert.',
      keywords: ['Rekursion Struktogramm', 'Fakultät rekursiv', 'Fibonacci Struktogramm', 'rekursives Unterprogramm'],
      body: `
Ein Unterprogramm ist **rekursiv**, wenn es sich selbst aufruft. Das klingt nach einer Endlosschleife, funktioniert aber, solange jeder Aufruf ein etwas **kleineres** Problem löst und es einen Fall gibt, in dem keine weitere Rekursion nötig ist.

## Die zwei Zutaten

Jede Rekursion braucht:

1. Eine **Abbruchbedingung** (Basisfall): ein so einfacher Fall, dass die Antwort direkt feststeht.
2. Einen **rekursiven Aufruf** mit einem kleineren Problem, der sich dem Basisfall nähert.

Fehlt die Abbruchbedingung oder wird das Problem nicht kleiner, ruft sich das Unterprogramm endlos auf, bis der Speicher voll ist.

## Beispiel 1: Fakultät

Die Fakultät \`n!\` ist das Produkt aller Zahlen von 1 bis n: 4! = 4 · 3 · 2 · 1 = 24. Rekursiv betrachtet gilt: **n! = n · (n - 1)!**, und 1! = 1.

[[diagram:fakultaet]]

Das Struktogramm ist eine einzige Verzweigung: links der Basisfall, rechts der rekursive Aufruf.

## Was beim Aufruf passiert

Der Aufruf \`fakultaet(4)\` kann nicht sofort antworten. Er ruft \`fakultaet(3)\` auf und wartet. Der wiederum ruft \`fakultaet(2)\` auf, und so weiter. Erst \`fakultaet(1)\` gibt direkt 1 zurück. Dann lösen sich die wartenden Aufrufe von innen nach außen auf:

| Aufruf | wartet auf | gibt zurück |
| --- | --- | --- |
| fakultaet(4) | 4 · fakultaet(3) | 4 · 6 = **24** |
| fakultaet(3) | 3 · fakultaet(2) | 3 · 2 = 6 |
| fakultaet(2) | 2 · fakultaet(1) | 2 · 1 = 2 |
| fakultaet(1) | nichts, Basisfall | 1 |

Die wartenden Aufrufe liegen übereinander wie ein Stapel Teller, deshalb spricht man vom **Aufrufstapel**. Der Schreibtischtest im Editor zeigt die Aufruftiefe durch Einrückung in der Tabelle an.

## Beispiel 2: Fibonacci

Die Fibonacci-Folge beginnt mit 0 und 1, jede weitere Zahl ist die Summe der beiden vorherigen: 0, 1, 1, 2, 3, 5, 8, 13, … Rekursiv aufgeschrieben ist das sehr kurz:

[[diagram:fib]]

Hier ruft sich das Unterprogramm **zweimal** auf. Das ist elegant, aber teuer: \`fibonacci(5)\` berechnet \`fibonacci(3)\` zweimal, \`fibonacci(2)\` dreimal. Bei \`fibonacci(40)\` sind es schon über 300 Millionen Aufrufe.

## Iterativ ist oft besser

Dieselbe Folge lässt sich mit einer Schleife und zwei Variablen berechnen. Das ist weniger elegant, aber bei großen n viel schneller:

[[diagram:fibIter]]

> Faustregel: Rekursion ist ideal, wenn sich ein Problem natürlich in kleinere gleichartige Teile zerlegen lässt, etwa bei der [binären Suche](/blog/binaere-suche-struktogramm-erklaert) oder beim [ggT](/blog/ggt-euklidischer-algorithmus-struktogramm). Wenn dieselben Teilprobleme immer wieder berechnet werden, ist eine Schleife meist besser.

## Typische Fehler

- **Basisfall fehlt oder ist falsch:** \`n == 1\` statt \`n <= 1\` führt bei \`fakultaet(0)\` zu endloser Rekursion.
- **Problem wird nicht kleiner:** \`fakultaet(n)\` statt \`fakultaet(n - 1)\` ruft sich ewig mit demselben Wert auf.
- **Rückgabe vergessen:** Der rekursive Aufruf rechnet, aber das Ergebnis kommt nicht zurück.

## In Python

[[python:fakultaet]]
`,
      faq: [
        { q: 'Was ist eine Abbruchbedingung bei der Rekursion?', a: 'Ein einfacher Fall, dessen Ergebnis direkt feststeht, zum Beispiel 1! = 1. Dort endet die Kette der Aufrufe.' },
        { q: 'Warum ist rekursives Fibonacci langsam?', a: 'Weil dieselben Werte immer wieder neu berechnet werden. Die Zahl der Aufrufe wächst exponentiell.' },
        { q: 'Was ist der Aufrufstapel?', a: 'Die Reihe der Aufrufe, die auf ein Ergebnis warten. Sie werden von innen nach außen aufgelöst.' },
      ],
    },
  },

  {
    slug: 'ggt-euklidischer-algorithmus-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'ggt',
    related: ['rekursion-im-struktogramm-erklaert', 'primzahl-pruefung-struktogramm', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      ggt: sg('ggt', 'ggt(a als Ganzzahl, b als Ganzzahl)', [
        solange('Wiederhole solange b != 0', [
          anw('Deklaration und Initialisierung: rest als Ganzzahl = a mod b'),
          anw('Zuweisung: a = b'),
          anw('Zuweisung: b = rest'),
        ]),
        anw('Rückgabe: a'),
      ]),
      ggtRek: sg('ggtRek', 'ggtRekursiv(a als Ganzzahl, b als Ganzzahl)', [
        wenn('b == 0', [anw('Rückgabe: a')], [anw('Rückgabe: ggtRekursiv(b, a mod b)')]),
      ]),
    },
    de: {
      title: 'ggT mit dem euklidischen Algorithmus als Struktogramm',
      metaTitle: 'ggT: Euklidischer Algorithmus als Struktogramm',
      description:
        'Den größten gemeinsamen Teiler mit dem euklidischen Algorithmus berechnen: Struktogramm mit Schleife und rekursiv, Schreibtischtest, kgV und typische Fehler.',
      excerpt:
        'Einer der ältesten Algorithmen der Welt, in wenigen Zeilen: der größte gemeinsame Teiler zweier Zahlen nach Euklid, iterativ und rekursiv.',
      keywords: ['ggT Struktogramm', 'euklidischer Algorithmus', 'größter gemeinsamer Teiler'],
      body: `
Der **größte gemeinsame Teiler** (ggT) zweier Zahlen ist die größte Zahl, die beide ohne Rest teilt. Der ggT von 48 und 18 ist 6. Man braucht ihn zum Beispiel, um Brüche zu kürzen. Der **euklidische Algorithmus**, rund 2 300 Jahre alt, berechnet ihn mit erstaunlich wenigen Schritten.

## Die Idee

Euklids Beobachtung: Der ggT von a und b ist derselbe wie der ggT von b und dem **Rest** der Division a durch b. Weil der Rest immer kleiner wird, schrumpfen die Zahlen schnell. Ist der Rest 0, ist die andere Zahl der ggT.

Der Rest wird mit dem Operator **mod** berechnet: \`48 mod 18\` ist 12, denn 48 = 2 · 18 + 12.

## Das Struktogramm mit Schleife

[[diagram:ggt]]

In jedem Durchlauf wird der Rest berechnet, dann rücken die Zahlen nach: \`b\` wird zum neuen \`a\`, der Rest zum neuen \`b\`. Weil \`a\` dabei überschrieben wird, muss der Rest vorher in einer eigenen Variable gesichert werden.

## Schreibtischtest

Für a = 48 und b = 18:

| Durchlauf | a | b | rest = a mod b |
| --- | --- | --- | --- |
| 1 | 48 | 18 | 12 |
| 2 | 18 | 12 | 6 |
| 3 | 12 | 6 | 0 |
| Ende | 6 | 0 | |

Nach drei Durchläufen ist \`b\` gleich 0. Zurückgegeben wird \`a\`, also **6**.

> Probiere es im Editor: Beispiel öffnen, Prüfen → Schreibtischtest, als Eingaben 48 und 18. Die Tabelle entspricht genau der obigen.

## Rekursiv

Weil die Idee selbst schon rekursiv formuliert ist („der ggT von a und b ist der ggT von b und a mod b“), lässt sich der Algorithmus besonders kurz als [rekursives Unterprogramm](/blog/rekursion-im-struktogramm-erklaert) schreiben:

[[diagram:ggtRek]]

Basisfall ist \`b == 0\`. In jedem Aufruf wird der Rest kleiner, also ist das Ende garantiert.

## Kleinstes gemeinsames Vielfaches

Mit dem ggT bekommt man auch das **kgV** fast geschenkt: \`kgV(a, b) = a * b / ggT(a, b)\`. Für 48 und 18 ergibt das 864 / 6 = 144. Das ist ein schönes Beispiel dafür, wie ein [Unterprogramm](/blog/unterprogramme-und-funktionen-mit-parametern) in einem anderen wiederverwendet wird.

## Warum ist der Algorithmus so schnell?

Die Zahlen schrumpfen sehr schnell: Spätestens nach zwei Durchläufen hat sich die größere Zahl mindestens halbiert. Selbst für Zahlen mit hundert Stellen braucht der Algorithmus nur einige hundert Schritte. Ein naiver Ansatz, der alle möglichen Teiler ausprobiert, wäre dagegen hoffnungslos langsam.

## Typische Fehler

- **Rest nicht gesichert:** Wird zuerst \`a = b\` gesetzt, ist der alte Wert von a für die Restberechnung verloren.
- **Falsche Rückgabe:** Am Ende ist \`b\` gleich 0, der ggT steht in \`a\`.
- **Division statt mod:** \`a / b\` liefert den Quotienten, gebraucht wird der Rest.

## In Python

[[python:ggt]]
`,
      faq: [
        { q: 'Was macht der Operator mod?', a: 'Er liefert den Rest einer ganzzahligen Division, zum Beispiel 48 mod 18 = 12.' },
        { q: 'Wann endet der euklidische Algorithmus?', a: 'Wenn der Rest 0 ist. Dann steht der ggT in der anderen Variable.' },
        { q: 'Wie berechne ich das kgV?', a: 'kgV(a, b) = a · b / ggT(a, b).' },
      ],
    },
  },

  {
    slug: 'primzahl-pruefung-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'prim',
    related: ['ggt-euklidischer-algorithmus-struktogramm', 'verschachtelte-schleifen-verstehen-struktogramm', 'lineare-suche-struktogramm'],
    diagrams: {
      prim: sg('prim', 'istPrimzahl(n als Ganzzahl)', [
        wenn('n < 2', [anw('Rückgabe: falsch')]),
        anw('Deklaration und Initialisierung: teiler als Ganzzahl = 2'),
        solange('Wiederhole solange teiler * teiler <= n', [
          wenn('n mod teiler == 0', [anw('Rückgabe: falsch')]),
          anw('Zuweisung: teiler = teiler + 1'),
        ]),
        anw('Rückgabe: wahr'),
      ]),
      liste: sg('liste', 'primzahlenBis100', [
        zaehle('Zähle zahl von 2 bis 100, Schrittweite 1', [
          anw('Deklaration und Initialisierung: prim als Wahrheitswert = wahr'),
          zaehle('Zähle t von 2 bis zahl - 1, Schrittweite 1', [
            wenn('zahl mod t == 0', [anw('Zuweisung: prim = falsch')]),
          ]),
          wenn('prim', [anw('Ausgabe: zahl')]),
        ]),
      ]),
    },
    de: {
      title: 'Primzahltest als Struktogramm',
      metaTitle: 'Primzahltest als Struktogramm – mit Optimierung',
      description:
        'Primzahlen im Struktogramm prüfen: Teiler mit mod testen, früh abbrechen, nur bis zur Wurzel prüfen. Alle Primzahlen bis 100 ausgeben, mit Python-Code.',
      excerpt:
        'Ist eine Zahl prim? Der Test mit mod ist einfach. Mit zwei kleinen Ideen wird er hundertmal schneller.',
      keywords: ['Primzahl Struktogramm', 'Primzahltest', 'Primzahlen Struktogramm'],
      body: `
Eine **Primzahl** ist eine natürliche Zahl größer als 1, die nur durch 1 und sich selbst teilbar ist: 2, 3, 5, 7, 11, 13, … Der Primzahltest ist eine beliebte Klausuraufgabe, weil er Schleife, Verzweigung, den Operator **mod** und eine sinnvolle Optimierung vereint.

## Teilbarkeit mit mod

Eine Zahl n ist durch t teilbar, wenn bei der Division kein Rest bleibt: \`n mod t == 0\`. Der naive Test probiert alle möglichen Teiler von 2 bis n - 1 durch. Findet er einen, ist n keine Primzahl.

## Das naive Verfahren

Das folgende Struktogramm gibt alle Primzahlen bis 100 aus. Für jede Zahl wird ein Wahrheitswert \`prim\` zunächst auf wahr gesetzt und auf falsch geändert, sobald ein Teiler gefunden wird.

[[diagram:liste]]

Das funktioniert, ist aber verschwenderisch: Auch wenn 2 schon ein Teiler ist, werden alle weiteren Zahlen noch geprüft. Bei 97 sind es 95 Divisionen.

## Zwei Optimierungen

**1. Früh abbrechen.** Sobald ein Teiler gefunden ist, steht das Ergebnis fest. In einem Unterprogramm geht das elegant mit einer sofortigen \`Rückgabe: falsch\`.

**2. Nur bis zur Wurzel prüfen.** Hat n einen Teiler t, der größer als die Wurzel von n ist, dann gibt es auch einen passenden Teiler, der kleiner ist (denn n = t · s). Es reicht also, Teiler zu prüfen, solange \`teiler * teiler <= n\` gilt. Das vermeidet sogar die Wurzelberechnung.

## Das optimierte Struktogramm

[[diagram:prim]]

Für 97 prüft dieses Unterprogramm nur die Teiler 2 bis 9, also 8 statt 95 Divisionen. Für eine Zahl um eine Million sind es etwa 1 000 statt einer Million.

| n | naiv | bis zur Wurzel |
| --- | --- | --- |
| 97 | 95 | 8 |
| 10 007 | 10 005 | 99 |
| 1 000 003 | 1 000 001 | 999 |

> Die erste Verzweigung fängt 0, 1 und negative Zahlen ab: Sie sind per Definition keine Primzahlen. Ohne diese Zeile würde das Unterprogramm für n = 1 fälschlich wahr liefern.

## Schreibtischtest für n = 21

| teiler | teiler · teiler <= 21? | 21 mod teiler | Ergebnis |
| --- | --- | --- | --- |
| 2 | 4, ja | 1 | weiter |
| 3 | 9, ja | 0 | **falsch** |

Schon beim zweiten Teiler steht fest: 21 = 3 · 7 ist keine Primzahl.

## Typische Fehler

- **Schleife ab 1:** Jede Zahl ist durch 1 teilbar, alles wäre „nicht prim“.
- **Rückgabe wahr in der Schleife:** Nur weil ein Teiler nicht passt, ist n noch lange nicht prim. Wahr steht erst nach der Schleife.
- **Sonderfälle vergessen:** 0 und 1 sind keine Primzahlen, 2 schon.

## In Python

[[python:prim]]
`,
      faq: [
        { q: 'Warum reicht es, bis zur Wurzel zu prüfen?', a: 'Jeder Teiler über der Wurzel hat einen passenden Partner unter der Wurzel. Den hätte man schon gefunden.' },
        { q: 'Ist 1 eine Primzahl?', a: 'Nein. Primzahlen sind per Definition größer als 1.' },
        { q: 'Wie prüfe ich Teilbarkeit im Struktogramm?', a: 'Mit dem Operator mod: n mod t == 0 bedeutet, n ist durch t teilbar.' },
      ],
    },
  },

  {
    slug: 'schaltjahr-berechnung-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'schaltjahr',
    related: ['struktogramm-verzweigung-if-else', 'struktogramm-verzweigung-switch-case', 'primzahl-pruefung-struktogramm'],
    diagrams: {
      schaltjahr: sg('schaltjahr', 'istSchaltjahr(jahr als Ganzzahl)', [
        wenn('jahr mod 400 == 0', [anw('Rückgabe: wahr')], [
          wenn('jahr mod 100 == 0', [anw('Rückgabe: falsch')], [
            wenn('jahr mod 4 == 0', [anw('Rückgabe: wahr')], [anw('Rückgabe: falsch')]),
          ]),
        ]),
      ], 600),
      kurz: sg('kurz', 'schaltjahrKurz(jahr als Ganzzahl)', [
        anw('Rückgabe: (jahr mod 4 == 0 AND jahr mod 100 != 0) OR jahr mod 400 == 0'),
      ]),
    },
    de: {
      title: 'Schaltjahr berechnen als Struktogramm',
      metaTitle: 'Schaltjahr als Struktogramm – verschachtelt und kurz',
      description:
        'Ist ein Jahr ein Schaltjahr? Die Regel mit 4, 100 und 400 als Struktogramm: verschachtelte Verzweigung, kurze Variante mit AND und OR und Testfälle.',
      excerpt:
        'Alle vier Jahre, außer alle hundert, außer alle vierhundert: die Schaltjahrregel als Struktogramm, verschachtelt und als eine einzige Bedingung.',
      keywords: ['Schaltjahr Struktogramm', 'Schaltjahr Algorithmus', 'verschachtelte Verzweigung'],
      body: `
Die Schaltjahrberechnung ist das Paradebeispiel für **verschachtelte Verzweigungen**. Die Regel klingt einfach, hat aber zwei Ausnahmen, und genau an denen scheitern viele Lösungen.

## Die Regel

Ein Jahr ist ein Schaltjahr, wenn:

1. es durch **4** teilbar ist,
2. **außer** es ist durch **100** teilbar,
3. **außer** es ist auch durch **400** teilbar.

Beispiele: 2024 ist ein Schaltjahr (durch 4 teilbar). 1900 ist keines (durch 100 teilbar). 2000 ist eines (durch 400 teilbar). 2023 ist keines.

## Die Reihenfolge entscheidet

Wer die Regel in der Reihenfolge prüft, in der man sie ausspricht, bekommt ein Problem: Ist ein Jahr durch 4 teilbar, muss man trotzdem noch die Ausnahmen prüfen. Einfacher ist es, **mit der speziellsten Regel zu beginnen**: Erst 400, dann 100, dann 4. Jede Prüfung kann dann sofort eine endgültige Antwort geben.

## Das Struktogramm

[[diagram:schaltjahr]]

Jede Verzweigung steckt im Sonst-Zweig der vorherigen. Das Struktogramm wird nach rechts unten schmaler, bleibt aber gut lesbar, weil jeder Zweig mit einer klaren Rückgabe endet.

## Testfälle

Ein guter Satz Testfälle deckt jeden Weg durch das Struktogramm ab:

| Jahr | mod 400 | mod 100 | mod 4 | Ergebnis |
| --- | --- | --- | --- | --- |
| 2000 | 0 | | | Schaltjahr |
| 1900 | 300 | 0 | | kein Schaltjahr |
| 2024 | 24 | 24 | 0 | Schaltjahr |
| 2023 | 23 | 23 | 3 | kein Schaltjahr |

> Teste immer jeden Zweig mindestens einmal. Bei der Schaltjahrregel sind das genau vier Fälle. Wer nur 2024 und 2023 testet, übersieht Fehler bei den Ausnahmen.

## Die kurze Variante

Mit **AND** und **OR** passt die ganze Regel in eine einzige Bedingung: Durch 4 teilbar und nicht durch 100, oder durch 400.

[[diagram:kurz]]

Das ist kürzer, aber schwerer zu lesen und zu prüfen. In Klausuren ist meist die verschachtelte Form gefragt, weil sie zeigt, dass man Verzweigungen sicher einsetzen kann. Beide Varianten liefern dieselben Ergebnisse.

## Erweiterung: Tage im Monat

Kombiniert man das Unterprogramm mit der [Fallauswahl für die Tage im Monat](/blog/struktogramm-verzweigung-switch-case), lässt sich die Anzahl der Tage für jeden Monat korrekt berechnen: Im Fall Februar ruft man \`istSchaltjahr(jahr)\` auf und setzt die Tage auf 29 oder 28.

## Typische Fehler

- **Falsche Reihenfolge:** Wer zuerst „durch 4 teilbar“ prüft und sofort wahr zurückgibt, hält 1900 für ein Schaltjahr.
- **Nur eine Ausnahme:** Die 400er-Regel wird oft vergessen. Dann wäre 2000 kein Schaltjahr.
- **Teilbarkeit falsch geprüft:** \`jahr / 4 == 0\` ist nur für Jahre unter 4 wahr. Richtig ist \`jahr mod 4 == 0\`.

## In Python

[[python:schaltjahr]]
`,
      faq: [
        { q: 'Warum war 2000 ein Schaltjahr, 1900 aber nicht?', a: '2000 ist durch 400 teilbar und deshalb ein Schaltjahr. 1900 ist durch 100, aber nicht durch 400 teilbar.' },
        { q: 'In welcher Reihenfolge prüft man die Regeln?', a: 'Von speziell nach allgemein: erst 400, dann 100, dann 4.' },
        { q: 'Welche Testfälle braucht man?', a: 'Je einen für jeden Weg: zum Beispiel 2000, 1900, 2024 und 2023.' },
      ],
    },
  },

  {
    slug: 'zeichenketten-strings-palindrome-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'palindrom',
    related: ['lineare-suche-struktogramm', 'durchschnitt-summe-minmax-array-struktogramm', 'variablen-tracking-und-gueltigkeitsbereich'],
    diagrams: {
      palindrom: sg('palindrom', 'istPalindrom(wort als Zeichenkette)', [
        anw('Deklaration und Initialisierung: links als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: rechts als Ganzzahl = Länge(wort) - 1'),
        solange('Wiederhole solange links < rechts', [
          wenn('wort[links] != wort[rechts]', [anw('Rückgabe: falsch')]),
          anw('Zuweisung: links = links + 1'),
          anw('Zuweisung: rechts = rechts - 1'),
        ]),
        anw('Rückgabe: wahr'),
      ]),
      zaehlen: sg('zaehlen', 'vokaleZaehlen(text als Zeichenkette)', [
        anw('Deklaration und Initialisierung: anzahl als Ganzzahl = 0'),
        zaehle('Zähle i von 0 bis Länge(text) - 1, Schrittweite 1', [
          wenn('text[i] in "aeiouAEIOU"', [anw('Zuweisung: anzahl = anzahl + 1')]),
        ]),
        anw('Rückgabe: anzahl'),
      ]),
      umdrehen: sg('umdrehen', 'umdrehen(wort als Zeichenkette)', [
        anw('Deklaration und Initialisierung: ergebnis als Zeichenkette = ""'),
        zaehle('Zähle i von Länge(wort) - 1 bis 0, Schrittweite -1', [anw('Zuweisung: ergebnis = ergebnis + wort[i]')]),
        anw('Rückgabe: ergebnis'),
      ]),
    },
    de: {
      title: 'Zeichenketten im Struktogramm: Palindrom und Zeichen zählen',
      metaTitle: 'Zeichenketten im Struktogramm: Palindrom, Zeichen zählen',
      description:
        'Mit Zeichenketten im Struktogramm arbeiten: einzelne Zeichen per Index, Länge, Text umdrehen, Vokale zählen und Palindrome erkennen. Mit Python-Code.',
      excerpt:
        'Texte sind Arrays aus Zeichen. Mit diesem Wissen lassen sich Wörter umdrehen, Zeichen zählen und Palindrome wie „Anna“ erkennen.',
      keywords: ['Zeichenkette Struktogramm', 'Palindrom Struktogramm', 'String Struktogramm'],
      body: `
Eine **Zeichenkette** (englisch *String*) ist ein Text wie \`"Informatik"\`. Für Algorithmen ist der wichtigste Gedanke: Eine Zeichenkette verhält sich wie ein **Array aus einzelnen Zeichen**. Jedes Zeichen hat einen Index, beginnend bei 0, und die Länge liefert \`Länge(wort)\`.

| Index | 0 | 1 | 2 | 3 |
| --- | --- | --- | --- | --- |
| Zeichen | A | n | n | a |

\`wort[0]\` ist hier \`A\`, \`wort[3]\` ist \`a\`, \`Länge(wort)\` ist 4.

## Text umdrehen

Ein einfacher Einstieg: Die Zeichen werden von hinten nach vorne durchlaufen und an einen neuen, anfangs leeren Text angehängt. Die Zählschleife zählt dafür mit Schrittweite -1 abwärts.

[[diagram:umdrehen]]

Aus „Regal“ wird so „lageR“. Mit \`+\` werden Zeichenketten aneinandergehängt.

## Zeichen zählen

Wie viele Vokale enthält ein Text? Das Muster kennst du vom [Zählen in Arrays](/blog/durchschnitt-summe-minmax-array-struktogramm): Ein Zähler startet bei 0 und wird erhöht, wenn das aktuelle Zeichen eine Bedingung erfüllt.

[[diagram:zaehlen]]

Die Bedingung \`text[i] in "aeiouAEIOU"\` prüft, ob das Zeichen in der Liste der Vokale vorkommt. Wenn deine Schule diese Schreibweise nicht kennt, kannst du stattdessen mehrere Vergleiche mit OR verbinden.

## Palindrome erkennen

Ein **Palindrom** liest sich vorwärts und rückwärts gleich: „Anna“, „Rentner“, „Lagerregal“. Eine Möglichkeit wäre, das Wort umzudrehen und zu vergleichen. Eleganter ist es, **von beiden Enden gleichzeitig** nach innen zu laufen:

[[diagram:palindrom]]

Zwei Indizes, \`links\` und \`rechts\`, starten am Anfang und am Ende. Solange sie sich nicht treffen, werden die Zeichen verglichen. Bei der ersten Abweichung steht fest: kein Palindrom. Treffen sie sich ohne Abweichung, ist es eines.

## Schreibtischtest mit „Rentner“

| links | rechts | wort[links] | wort[rechts] | gleich? |
| --- | --- | --- | --- | --- |
| 0 | 6 | R | r | **nein** |

Überraschung: Wegen der Großschreibung ist „Rentner“ hier kein Palindrom. Für \`"rentner"\` läuft der Test bis zur Mitte durch und liefert wahr.

> Für Palindrome in Sätzen wandelt man den Text vorher in Kleinbuchstaben um und entfernt Leerzeichen. Das ist eine gute Erweiterungsaufgabe.

## Typische Fehler

- **Index bis Länge statt Länge - 1:** Das letzte Zeichen hat den Index \`Länge(wort) - 1\`.
- **Zeichen und Text verwechselt:** \`"a"\` ist eine Zeichenkette mit einem Zeichen. Vergleiche funktionieren trotzdem, solange beide Seiten Text sind.
- **Ergebnis nicht initialisiert:** Beim Umdrehen muss \`ergebnis\` mit dem leeren Text \`""\` starten.

## In Python

[[python:palindrom]]
`,
      faq: [
        { q: 'Wie greife ich auf ein einzelnes Zeichen zu?', a: 'Mit dem Index in eckigen Klammern, zum Beispiel wort[0] für das erste Zeichen.' },
        { q: 'Wie prüfe ich, ob ein Wort ein Palindrom ist?', a: 'Von beiden Enden nach innen laufen und die Zeichen vergleichen. Bei der ersten Abweichung ist es keins.' },
        { q: 'Wie drehe ich einen Text um?', a: 'Mit einer Zählschleife rückwärts die Zeichen an einen leeren Text anhängen.' },
      ],
    },
  },

  {
    slug: 'zweidimensionale-arrays-matrizen-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'matrix',
    related: ['verschachtelte-schleifen-verstehen-struktogramm', 'durchschnitt-summe-minmax-array-struktogramm', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      matrix: sg('matrix', 'zeilensummen', [
        anw('Deklaration und Initialisierung: noten = [[2, 3, 1], [4, 2, 2], [1, 1, 3]]'),
        zaehle('Zähle zeile von 0 bis 2, Schrittweite 1', [
          anw('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
          zaehle('Zähle spalte von 0 bis 2, Schrittweite 1', [anw('Zuweisung: summe = summe + noten[zeile][spalte]')]),
          anw('Ausgabe: "Schüler " + zeile + ": " + summe'),
        ]),
      ]),
      einmaleins: sg('einmaleins', 'einmaleinsTabelle', [
        anw('Deklaration: tabelle als Ganzzahl[10][10]'),
        zaehle('Zähle i von 0 bis 9, Schrittweite 1', [
          zaehle('Zähle j von 0 bis 9, Schrittweite 1', [anw('Zuweisung: tabelle[i][j] = (i + 1) * (j + 1)')]),
        ]),
        anw('Ausgabe: tabelle[6][7]'),
      ]),
    },
    de: {
      title: 'Zweidimensionale Arrays und Matrizen im Struktogramm',
      metaTitle: 'Zweidimensionale Arrays im Struktogramm (Matrix)',
      description:
        '2D-Arrays im Struktogramm: Zeilen und Spalten, Zugriff mit zwei Indizes, durchlaufen mit verschachtelten Schleifen, Zeilensummen und Einmaleins-Tabelle.',
      excerpt:
        'Tabellen, Spielfelder, Notenlisten: Ein zweidimensionales Array speichert Daten in Zeilen und Spalten. So werden sie angelegt und durchlaufen.',
      keywords: ['zweidimensionales Array Struktogramm', 'Matrix Struktogramm', '2D Array'],
      body: `
Ein normales Array ist eine Liste: eine Reihe von Werten nebeneinander. Viele Daten haben aber zwei Dimensionen, zum Beispiel eine Notentabelle mit Schülern in den Zeilen und Fächern in den Spalten, ein Schachbrett oder ein Kinosaal. Dafür gibt es **zweidimensionale Arrays**, auch **Matrizen** genannt.

## Aufbau und Zugriff

Ein 2D-Array ist ein Array, dessen Elemente selbst Arrays sind. Jede Zeile ist ein eigenes Array:

| | Spalte 0 | Spalte 1 | Spalte 2 |
| --- | --- | --- | --- |
| **Zeile 0** | 2 | 3 | 1 |
| **Zeile 1** | 4 | 2 | 2 |
| **Zeile 2** | 1 | 1 | 3 |

Auf ein Element greifst du mit **zwei Indizes** zu, zuerst die Zeile, dann die Spalte: \`noten[1][0]\` ist 4. Beide Indizes beginnen bei 0.

> Merkhilfe: **Zeile zuerst, Spalte später**, wie beim Lesen eines Textes erst die Zeile suchen, dann darin die Stelle.

## Anlegen

Mit festen Werten wird das Array wie eine Liste von Listen geschrieben: \`[[2, 3, 1], [4, 2, 2], [1, 1, 3]]\`. Soll ein leeres Array einer bestimmten Größe entstehen, gibt man beide Größen bei der Deklaration an: \`Deklaration: tabelle als Ganzzahl[10][10]\`.

## Durchlaufen mit zwei Schleifen

Um alle Elemente zu besuchen, braucht man **zwei ineinander geschachtelte Zählschleifen**: die äußere für die Zeilen, die innere für die Spalten. Das folgende Struktogramm berechnet für jeden Schüler die Summe seiner Noten:

[[diagram:matrix]]

Wichtig ist, wo die Summe auf 0 gesetzt wird: **innerhalb** der äußeren Schleife, vor der inneren. So beginnt jede Zeile mit einer frischen Summe. Stünde die Zeile vor der äußeren Schleife, würden alle Noten aller Schüler zusammengezählt.

## Füllen: die Einmaleins-Tabelle

Mit demselben Muster lässt sich eine Matrix auch füllen. Hier entsteht das große Einmaleins:

[[diagram:einmaleins]]

\`tabelle[6][7]\` enthält am Ende 7 · 8 = 56. Weil die Indizes bei 0 beginnen, wird für die Rechnung jeweils 1 addiert.

## Wie oft läuft die innere Schleife?

Bei einer Matrix mit z Zeilen und s Spalten wird der innere Körper **z · s** Mal ausgeführt. Für die Einmaleins-Tabelle sind das 100 Durchläufe. Mehr dazu in [Verschachtelte Schleifen verstehen](/blog/verschachtelte-schleifen-verstehen-struktogramm).

## Typische Aufgaben

- **Spaltensummen:** Schleifen vertauschen, außen die Spalten, innen die Zeilen.
- **Diagonale:** Nur eine Schleife, Zugriff auf \`matrix[i][i]\`.
- **Größtes Element:** Wie beim [Maximum](/blog/durchschnitt-summe-minmax-array-struktogramm), aber mit zwei Schleifen.
- **Spielfeld prüfen:** Bei Tic-Tac-Toe jede Zeile, Spalte und Diagonale auf drei gleiche Zeichen untersuchen.

## Typische Fehler

- **Indizes vertauscht:** \`noten[spalte][zeile]\` liest bei nicht quadratischen Matrizen außerhalb des Arrays.
- **Summe an der falschen Stelle zurückgesetzt:** siehe oben.
- **Gleiche Zählvariable in beiden Schleifen:** Dann stört die innere Schleife die äußere.

## In Python

[[python:matrix]]
`,
      faq: [
        { q: 'In welcher Reihenfolge stehen die Indizes?', a: 'Zuerst die Zeile, dann die Spalte: matrix[zeile][spalte].' },
        { q: 'Wie durchlaufe ich alle Elemente?', a: 'Mit zwei verschachtelten Zählschleifen, außen über die Zeilen, innen über die Spalten.' },
        { q: 'Wie lege ich ein leeres 2D-Array an?', a: 'Mit beiden Größen bei der Deklaration, zum Beispiel tabelle als Ganzzahl[10][10].' },
      ],
    },
  },

  {
    slug: 'verschachtelte-schleifen-verstehen-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'dreieck',
    related: ['zweidimensionale-arrays-matrizen-struktogramm', 'struktogramm-schleifen-erklaert', 'sortieralgorithmen-bubblesort-selectionsort-struktogramm'],
    diagrams: {
      dreieck: sg('dreieck', 'sternchenDreieck', [
        anw('Einlesen: hoehe als Ganzzahl'),
        zaehle('Zähle zeile von 1 bis hoehe, Schrittweite 1', [
          anw('Deklaration und Initialisierung: linie als Zeichenkette = ""'),
          zaehle('Zähle stern von 1 bis zeile, Schrittweite 1', [anw('Zuweisung: linie = linie + "*"')]),
          anw('Ausgabe: linie'),
        ]),
      ]),
      paare: sg('paare', 'allePaare', [
        anw('Deklaration und Initialisierung: anzahl als Ganzzahl = 0'),
        zaehle('Zähle a von 1 bis 4, Schrittweite 1', [
          zaehle('Zähle b von a + 1 bis 4, Schrittweite 1', [
            anw('Ausgabe: a + " spielt gegen " + b'),
            anw('Zuweisung: anzahl = anzahl + 1'),
          ]),
        ]),
        anw('Ausgabe: anzahl + " Spiele"'),
      ]),
    },
    de: {
      title: 'Verschachtelte Schleifen im Struktogramm verstehen',
      metaTitle: 'Verschachtelte Schleifen im Struktogramm verstehen',
      description:
        'Schleifen in Schleifen: wie oft der innere Teil läuft, Muster wie Sternchen-Dreiecke und Turnierpläne, Laufzeit n² und typische Fehler, mit Beispielen.',
      excerpt:
        'Eine Schleife in einer Schleife: Für jeden Durchlauf außen läuft die innere komplett. Mit Sternchen-Mustern und Turnierplänen wird das greifbar.',
      keywords: ['verschachtelte Schleifen', 'Schleife in Schleife Struktogramm', 'Laufzeit n²'],
      body: `
Steht eine Schleife im Körper einer anderen Schleife, spricht man von **verschachtelten Schleifen**. Sie stecken in vielen Algorithmen: beim [Sortieren](/blog/sortieralgorithmen-bubblesort-selectionsort-struktogramm), bei [Matrizen](/blog/zweidimensionale-arrays-matrizen-struktogramm) und überall, wo alle Kombinationen von etwas betrachtet werden.

## Das Prinzip: wie eine Uhr

Denk an eine Uhr: Der Minutenzeiger läuft einmal ganz herum, bevor der Stundenzeiger einen Schritt weitergeht. Genauso läuft bei verschachtelten Schleifen die **innere Schleife bei jedem Durchlauf der äußeren komplett** durch. Läuft die äußere 3-mal und die innere 4-mal, wird der innere Körper 3 · 4 = **12-mal** ausgeführt.

## Beispiel: Sternchen-Dreieck

Ein klassisches Übungsbeispiel gibt ein Dreieck aus Sternchen aus. Bei Höhe 4 sieht das Ergebnis so aus:

\`\`\`
*
**
***
****
\`\`\`

[[diagram:dreieck]]

Die äußere Schleife zählt die Zeilen. Die innere hängt so viele Sternchen an, wie die aktuelle Zeilennummer angibt. Die innere Schleife hängt also von der äußeren ab: Ihr Endwert ist \`zeile\`. Dadurch ist sie in jeder Zeile unterschiedlich lang.

## Beispiel: alle Paare

Vier Mannschaften spielen jede gegen jede. Welche Spiele gibt es? Die äußere Schleife wählt die erste Mannschaft, die innere die zweite. Damit kein Spiel doppelt vorkommt und niemand gegen sich selbst spielt, beginnt die innere Schleife bei \`a + 1\`.

[[diagram:paare]]

Ergebnis: 6 Spiele (1–2, 1–3, 1–4, 2–3, 2–4, 3–4). Allgemein sind es bei n Teams n · (n - 1) / 2 Spiele.

## Wie oft läuft der innere Teil?

| Innere Schleife | Durchläufe insgesamt bei n = 10 |
| --- | --- |
| immer 1 bis n | n · n = 100 |
| 1 bis zeile (Dreieck) | 1 + 2 + … + n = 55 |
| a + 1 bis n (Paare) | n · (n - 1) / 2 = 45 |

In allen Fällen wächst der Aufwand ungefähr mit **n²**: Doppelt so viele Daten bedeuten etwa viermal so viel Arbeit. Man spricht von **quadratischer Laufzeit**. Darum sind einfache Sortierverfahren für große Datenmengen langsam.

> Wer wissen will, wie oft eine Zeile ausgeführt wird, schaut auf die Schleifen um sie herum: Die Anzahl der Durchläufe aller umgebenden Schleifen wird multipliziert.

## Die Kunst des Schreibtischtests

Verschachtelte Schleifen sind schwer im Kopf zu verfolgen. Eine Tabelle hilft:

| zeile | stern | linie |
| --- | --- | --- |
| 1 | 1 | * |
| 2 | 1 | * |
| 2 | 2 | ** |
| 3 | 1 | * |

Im Editor erstellt der Schreibtischtest diese Tabelle automatisch. Die Durchläufe der inneren Schleife werden bei jedem neuen Durchlauf der äußeren wieder bei 1 gezählt.

## Typische Fehler

- **Gleicher Name für beide Zählvariablen:** Die innere Schleife verändert dann die äußere.
- **Initialisierung an der falschen Stelle:** \`linie = ""\` gehört in die äußere Schleife, sonst wächst eine einzige Zeile immer weiter.
- **Ausgabe in der inneren Schleife:** Dann wird nach jedem Sternchen ausgegeben statt nach jeder Zeile.

## In Python

[[python:dreieck]]
`,
      faq: [
        { q: 'Wie oft läuft eine innere Schleife?', a: 'Bei jedem Durchlauf der äußeren Schleife komplett. Die Gesamtzahl ist das Produkt der Durchläufe.' },
        { q: 'Warum beginnt die innere Schleife manchmal bei a + 1?', a: 'Damit jedes Paar nur einmal vorkommt und kein Element mit sich selbst kombiniert wird.' },
        { q: 'Was bedeutet quadratische Laufzeit?', a: 'Der Aufwand wächst etwa mit n². Doppelt so viele Daten bedeuten etwa viermal so viel Arbeit.' },
      ],
    },
  },

  {
    slug: 'taschenrechner-menue-struktogramm',
    category: 'algorithmen',
    date: '2026-12-11',
    example: 'rechner',
    related: ['struktogramm-verzweigung-switch-case', 'struktogramm-schleifen-erklaert', 'unterprogramme-und-funktionen-mit-parametern'],
    diagrams: {
      rechner: sg('rechner', 'taschenrechner', [
        anw('Deklaration und Initialisierung: wahl als Ganzzahl = 0'),
        wiederhole('Wiederhole solange wahl != 5', [
          anw('Ausgabe: "1 Plus  2 Minus  3 Mal  4 Geteilt  5 Ende"'),
          anw('Einlesen: wahl als Ganzzahl'),
          wenn('wahl >= 1 AND wahl <= 4', [
            anw('Einlesen: a als Dezimalzahl'),
            anw('Einlesen: b als Dezimalzahl'),
            fall('wahl', [
              ['1', [anw('Ausgabe: a + b')]],
              ['2', [anw('Ausgabe: a - b')]],
              ['3', [anw('Ausgabe: a * b')]],
              ['4', [wenn('b != 0', [anw('Ausgabe: a / b')], [anw('Ausgabe: "Division durch 0"')])]],
            ]),
          ], [wenn('wahl != 5', [anw('Ausgabe: "Ungültige Auswahl"')])]),
        ]),
        anw('Ausgabe: "Tschüss"'),
      ], 720),
      pin: sg('pin', 'pinPruefen', [
        anw('Deklaration und Initialisierung: richtig als Ganzzahl = 4711'),
        anw('Deklaration und Initialisierung: versuche als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: eingabe als Ganzzahl = 0'),
        wiederhole('Wiederhole solange eingabe != richtig AND versuche < 3', [
          anw('Einlesen: eingabe als Ganzzahl'),
          anw('Zuweisung: versuche = versuche + 1'),
        ]),
        wenn('eingabe == richtig', [anw('Ausgabe: "Willkommen"')], [anw('Ausgabe: "Karte gesperrt"')]),
      ]),
    },
    de: {
      title: 'Menüsteuerung im Struktogramm: Taschenrechner und Geldautomat',
      metaTitle: 'Menü im Struktogramm: Taschenrechner und Geldautomat',
      description:
        'Menügesteuerte Programme als Struktogramm: fußgesteuerte Schleife mit Fallauswahl, ungültige Eingaben, Division durch 0 und PIN-Prüfung mit drei Versuchen.',
      excerpt:
        'Ein Menü, das so lange wiederkommt, bis „Ende“ gewählt wird: So kombinierst du Schleife, Fallauswahl und Eingabeprüfung zu einem vollständigen Programm.',
      keywords: ['Menü Struktogramm', 'Taschenrechner Struktogramm', 'Geldautomat Struktogramm', 'PIN Struktogramm'],
      body: `
Viele Programme laufen nicht einmal durch, sondern bieten ein **Menü** an: Der Benutzer wählt eine Aktion, das Programm führt sie aus und zeigt das Menü erneut, bis „Beenden“ gewählt wird. Dieses Muster kombiniert drei Bausteine, die in Prüfungen oft gemeinsam abgefragt werden: [Schleife](/blog/struktogramm-schleifen-erklaert), [Fallauswahl](/blog/struktogramm-verzweigung-switch-case) und Eingabeprüfung.

## Das Grundmuster

1. Menü anzeigen
2. Auswahl einlesen
3. Je nach Auswahl die passende Aktion ausführen
4. Wiederholen, solange nicht „Ende“ gewählt wurde

Weil das Menü **mindestens einmal** erscheinen muss, passt die **fußgesteuerte Schleife**. Die Auswahl der Aktion übernimmt eine Fallauswahl.

## Beispiel: Taschenrechner

[[diagram:rechner]]

Einige Details machen den Unterschied zwischen einer guten und einer sehr guten Lösung:

- **Zahlen nur bei gültiger Wahl einlesen:** Die äußere Verzweigung prüft zuerst, ob eine Rechenart gewählt wurde. Wer „5“ für Ende wählt, soll nicht noch zwei Zahlen eingeben müssen.
- **Ungültige Eingaben melden:** Bei 7 oder 0 erscheint ein Hinweis, statt dass einfach nichts passiert.
- **Division durch 0 abfangen:** Im Fall 4 schützt eine eigene Verzweigung vor dem Absturz.

> Die Startbelegung \`wahl = 0\` ist nötig, weil manche Schulen auch in der fußgesteuerten Schleife erwarten, dass jede Variable vor der ersten Verwendung einen Wert hat. Im Editor verhindert sie außerdem einen Hinweis auf eine unbekannte Variable.

## Beispiel: PIN-Eingabe am Geldautomaten

Ein Geldautomat erlaubt drei Versuche für die PIN. Die Schleife hat deshalb zwei Abbruchgründe: richtige PIN oder drei Fehlversuche. Nach der Schleife wird geprüft, *warum* sie geendet hat.

[[diagram:pin]]

Das Muster „Schleife mit zwei Abbruchbedingungen, danach prüfen, welche zutraf“ kommt sehr häufig vor, auch bei der [linearen Suche](/blog/lineare-suche-struktogramm).

## Schreibtischtest der PIN-Prüfung

Eingaben: 1234, 4711.

| Durchlauf | eingabe | versuche | weiter? |
| --- | --- | --- | --- |
| 1 | 1234 | 1 | ja, falsche PIN |
| 2 | 4711 | 2 | nein, richtige PIN |

Ausgabe: „Willkommen“. Bei drei falschen Eingaben endet die Schleife wegen \`versuche < 3\`, und es erscheint „Karte gesperrt“.

## Größere Menüs mit Unterprogrammen

Wird ein Menü umfangreicher, etwa beim Geldautomaten mit Kontostand, Einzahlen und Abheben, wird die Fallauswahl schnell unübersichtlich. Dann lagert man jede Aktion in ein eigenes [Unterprogramm](/blog/unterprogramme-und-funktionen-mit-parametern) aus. In der Fallauswahl steht pro Fall nur noch ein Aufruf, etwa \`Aufruf: abheben(kontostand)\`.

## Typische Fehler

- **Kopfgesteuerte Schleife ohne Startwert:** Das Menü erscheint nie, weil die Bedingung vorher nicht geprüft werden kann.
- **Ende-Wahl löst Aktion aus:** Ohne vorherige Prüfung landet „5“ im Sonst-Fall und meldet „ungültig“.
- **Endlosschleife:** Wird \`wahl\` im Körper nicht neu eingelesen, kommt man nie heraus.

## In Python

[[python:pin]]
`,
      faq: [
        { q: 'Welche Schleife passt für ein Menü?', a: 'Die fußgesteuerte, weil das Menü mindestens einmal angezeigt werden muss.' },
        { q: 'Wie fange ich ungültige Eingaben ab?', a: 'Mit einem Sonst-Fall in der Fallauswahl oder einer Verzweigung vor der Auswahl.' },
        { q: 'Wie begrenze ich die Anzahl der Versuche?', a: 'Mit einem Zähler und einer zweiten Bedingung in der Schleife, verbunden mit AND.' },
      ],
    },
  },
];
