import type { WikiArticle } from '../types';
import { anw, auf, fall, sg, solange, wenn, wiederhole, zaehle } from '../build';

export const GRUNDLAGEN: WikiArticle[] = [
  {
    slug: 'was-ist-ein-struktogramm-din-66261',
    category: 'grundlagen',
    date: '2026-12-11',
    example: 'eva',
    related: ['struktogramm-erstellen-anleitung', 'struktogramm-vs-programmablaufplan-pap', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      eva: sg('eva', 'rechteckFlaeche', [
        anw('Einlesen: breite als Dezimalzahl'),
        anw('Einlesen: hoehe als Dezimalzahl'),
        anw('Deklaration und Initialisierung: flaeche als Dezimalzahl = breite * hoehe'),
        anw('Ausgabe: flaeche'),
      ]),
      elemente: sg('elemente', 'ueberblick', [
        anw('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
        zaehle('Zähle i von 1 bis 5, Schrittweite 1', [anw('Zuweisung: summe = summe + i')]),
        wenn('summe > 10', [anw('Ausgabe: "groß"')], [anw('Ausgabe: "klein"')]),
      ]),
    },
    de: {
      title: 'Was ist ein Struktogramm? DIN 66261 einfach erklärt',
      metaTitle: 'Was ist ein Struktogramm? DIN 66261 einfach erklärt',
      description:
        'Struktogramm (Nassi-Shneiderman-Diagramm) einfach erklärt: Herkunft, Norm DIN 66261, die sieben Elemente, Regeln und ein erstes Beispiel zum Nachbauen.',
      excerpt:
        'Struktogramme beschreiben Algorithmen als ineinander geschachtelte Kästen. Hier lernst du, woher sie kommen, was die Norm DIN 66261 festlegt und wie du sie liest.',
      keywords: ['Struktogramm', 'Was ist ein Struktogramm', 'DIN 66261', 'Nassi-Shneiderman-Diagramm'],
      body: `
Ein **Struktogramm** ist eine Zeichnung eines Algorithmus. Statt Programmcode zu schreiben, stellst du jeden Schritt als Kasten dar. Die Kästen stehen untereinander oder ineinander, je nachdem, ob ein Schritt einfach nach dem anderen kommt oder ob er zu einer Verzweigung oder Schleife gehört. Weil ein Struktogramm keine Programmiersprache voraussetzt, eignet es sich hervorragend, um einen Lösungsweg zu planen, bevor man ihn programmiert, und um ihn anderen zu erklären.

Der Fachbegriff lautet **Nassi-Shneiderman-Diagramm**, nach Isaac Nassi und Ben Shneiderman, die die Darstellung 1973 veröffentlicht haben. In Deutschland ist sie seit den 1980er-Jahren in der Norm **DIN 66261** beschrieben. Deshalb heißt es im Unterricht, in Klausuren und im Abitur oft einfach: „Stelle den Algorithmus als Struktogramm nach DIN 66261 dar.“

## Ein erstes Beispiel

Das folgende Struktogramm liest Breite und Höhe eines Rechtecks ein, berechnet die Fläche und gibt sie aus. Es besteht nur aus Anweisungen, die von oben nach unten abgearbeitet werden. Das ist das klassische **EVA-Prinzip**: Eingabe, Verarbeitung, Ausgabe.

[[diagram:eva]]

Ganz oben steht der **Kopf** mit dem Namen des Algorithmus. Darunter folgt in jeder Zeile genau ein Schritt. Gelesen wird immer von oben nach unten. Es gibt keine Pfeile und keine Sprünge: Was weiter unten steht, passiert später.

## Die sieben Elemente

DIN 66261 kennt nur wenige Bausteine. Wer sie beherrscht, kann jeden Algorithmus darstellen, der in der Schule vorkommt.

| Element | Wofür | Beispiel |
| --- | --- | --- |
| Anweisung | ein einzelner Schritt | \`Zuweisung: summe = summe + i\` |
| Unterprogramm-Aufruf | ruft ein anderes Struktogramm auf | \`Aufruf: sortiere(zahlen)\` |
| Verzweigung | zwei Wege, je nach Bedingung | \`wenn alter >= 18\` |
| Fallauswahl | viele Wege, je nach Wert | \`note\` mit Fällen 1 bis 6 |
| Schleife mit Bedingung am Anfang | wiederholen, solange etwas gilt | \`Wiederhole solange x > 0\` |
| Schleife mit Bedingung am Ende | mindestens einmal ausführen | Menü bis „Beenden“ |
| Zählschleife | feste Anzahl Durchläufe | \`Zähle i von 1 bis 10\` |

Im Editor erreichst du alle sieben über die Werkzeugleiste oder die Tasten **1 bis 7**. Mehr dazu in [Struktogramm erstellen: Schritt für Schritt](/blog/struktogramm-erstellen-anleitung).

## Wie man ein Struktogramm liest

Das zweite Beispiel enthält eine Zählschleife und eine Verzweigung. Die Schleife ist an dem Kasten zu erkennen, dessen Körper eingerückt ist: Alles, was im eingerückten Bereich steht, wird bei jedem Durchlauf ausgeführt. Die Verzweigung erkennst du am Dreieck: Links steht der Weg für „wahr“, rechts der für „falsch“.

[[diagram:elemente]]

Beim Lesen hilft eine einfache Regel: **Jeder Kasten hat genau einen Eingang oben und einen Ausgang unten.** Eine Schleife oder Verzweigung ist von außen betrachtet nur ein einziger, etwas größerer Kasten. Das macht Struktogramme so übersichtlich: Man kann sie wie Bauklötze stapeln und ineinander stecken, aber nie quer verbinden.

## Warum keine Sprünge?

Struktogramme sind in den 1970er-Jahren als Gegenentwurf zu Flussdiagrammen entstanden, in denen man mit Pfeilen beliebig hin- und herspringen konnte. Das führte zu schwer verständlichem „Spaghetti-Code“. Ein Struktogramm erzwingt dagegen **strukturierte Programmierung**: Es gibt nur Folge, Auswahl und Wiederholung. Jeder Algorithmus, der so aufgebaut ist, lässt sich direkt in Python, Java oder jede andere moderne Sprache übertragen. Den Vergleich mit dem Flussdiagramm findest du unter [Struktogramm oder Programmablaufplan?](/blog/struktogramm-vs-programmablaufplan-pap).

## Was gehört in die Kästen?

In die Kästen schreibst du **Pseudocode**: kurze, eindeutige Anweisungen in normaler Sprache, ergänzt um Variablennamen und Rechenzeichen. In Baden-Württemberg gibt es für das Abitur eine feste **Operatorenliste**, die vorgibt, wie zum Beispiel eine Deklaration oder eine Ausgabe formuliert wird. Der Editor schlägt dir diese Formulierungen beim Tippen vor. Andere Bundesländer und Schulen sind freier, achten aber ebenfalls darauf, dass jede Zeile genau einen klaren Schritt beschreibt.

> Ein guter Test: Könnte jemand, der deine Aufgabe nicht kennt, dein Struktogramm Schritt für Schritt mit Stift und Papier durchspielen? Wenn ja, ist es eindeutig genug. Genau das macht der [Schreibtischtest](/blog/tracertabelle-schreibtischtest-struktogramm).

## Typische Einsatzgebiete

- **Unterricht und Klausuren:** Algorithmen planen, ohne sich um Syntax kümmern zu müssen.
- **Abitur und IHK-Prüfungen:** Struktogramme lesen, ergänzen, korrigieren oder selbst entwerfen.
- **Dokumentation:** Abläufe in Projekten so beschreiben, dass auch Nicht-Programmierer sie verstehen.
- **Vorbereitung aufs Programmieren:** Ein fertiges Struktogramm lässt sich fast Zeile für Zeile in Code übersetzen, im Editor sogar automatisch in Python.

## So geht es weiter

Wenn du die Grundidee verstanden hast, lohnt sich als Nächstes ein Blick auf die einzelnen Elemente: [Verzweigungen](/blog/struktogramm-verzweigung-if-else), [Schleifen](/blog/struktogramm-schleifen-erklaert) und [Unterprogramme](/blog/unterprogramme-und-funktionen-mit-parametern). Das Beispiel oben kannst du direkt im Editor öffnen, verändern und ausführen lassen.
`,
      faq: [
        { q: 'Ist Struktogramm dasselbe wie Nassi-Shneiderman-Diagramm?', a: 'Ja. „Nassi-Shneiderman-Diagramm“ ist der Fachbegriff nach den Erfindern, „Struktogramm“ die übliche deutsche Bezeichnung. Beide meinen die Darstellung nach DIN 66261.' },
        { q: 'Welche Elemente gibt es in einem Struktogramm?', a: 'Anweisung, Unterprogramm-Aufruf, Verzweigung, Fallauswahl, Schleife mit Bedingung am Anfang, Schleife mit Bedingung am Ende und Zählschleife.' },
        { q: 'Gibt es in Struktogrammen Pfeile?', a: 'Nein. Gelesen wird immer von oben nach unten. Sprünge wie in Flussdiagrammen sind bewusst nicht vorgesehen.' },
        { q: 'Muss ich eine bestimmte Sprache in die Kästen schreiben?', a: 'Nein, meist Pseudocode. In Baden-Württemberg gibt es für das Abitur eine Operatorenliste mit festen Formulierungen, die der Editor vorschlägt.' },
      ],
    },
    en: {
      title: 'What Is a Structogram? DIN 66261 Explained Simply',
      metaTitle: 'What Is a Structogram (Nassi-Shneiderman Diagram)?',
      description:
        'Structograms (Nassi-Shneiderman diagrams) explained: origin, the DIN 66261 standard, the seven elements, how to read them and a first example to try.',
      excerpt:
        'Structograms describe algorithms as nested boxes. Learn where they come from, what DIN 66261 defines and how to read one.',
      keywords: ['structogram', 'Nassi-Shneiderman diagram', 'DIN 66261', 'NSD'],
      body: `
A **structogram** is a drawing of an algorithm. Instead of writing code, every step becomes a box. Boxes are stacked below each other or nested inside each other, depending on whether a step simply follows the previous one or belongs to a branch or a loop. Because no programming language is needed, structograms are ideal for planning a solution before coding it and for explaining it to others.

The technical name is **Nassi-Shneiderman diagram** (NSD), after Isaac Nassi and Ben Shneiderman, who published the notation in 1973. In Germany it is standardised as **DIN 66261**, which is why German exams simply say "draw a structogram according to DIN 66261".

## A first example

The structogram below reads the width and height of a rectangle, computes the area and prints it. It only contains statements that run from top to bottom: the classic **input, process, output** pattern.

[[diagram:eva]]

At the top is the **header** with the algorithm's name. Below it, each row holds exactly one step. You always read from top to bottom. There are no arrows and no jumps: whatever is further down happens later.

## The seven elements

| Element | Purpose |
| --- | --- |
| Statement | a single step |
| Subroutine call | runs another structogram |
| If / else | two ways, depending on a condition |
| Case selection | many ways, depending on a value |
| Pre-test loop | repeat while something holds |
| Post-test loop | run at least once |
| Counting loop | a fixed number of passes |

In the editor all seven are on the toolbar and on the keys **1 to 7**.

## Reading a structogram

The second example contains a counting loop and a branch. A loop is the box whose body is indented: everything inside runs on every pass. A branch is recognised by the triangle: the left side is the "true" path, the right side the "false" path.

[[diagram:elemente]]

One rule makes structograms easy: **every box has exactly one entry at the top and one exit at the bottom.** Seen from outside, a loop or a branch is just one bigger box. You can stack and nest boxes like building blocks, but never connect them sideways.

## Why no jumps?

Structograms were invented as an alternative to flowcharts, where arrows allowed jumping anywhere and produced "spaghetti code". A structogram enforces **structured programming**: sequence, selection and iteration only. Anything drawn this way translates directly into Python, Java or any modern language. The editor even converts it to Python automatically.

## What goes into the boxes?

Short, unambiguous **pseudocode**: plain language plus variable names and operators. Exam boards such as Cambridge, AQA or OCR define their own pseudocode style; the editor ships ready-made lists for them (see [pseudocode styles](/en/blog/pseudocode-styles-ocr-edexcel-ap-csp-ib)).

> A good test: could someone who does not know your task trace your structogram step by step with pen and paper? If so, it is clear enough. That is exactly what a [trace table](/en/blog/tracertabelle-schreibtischtest-struktogramm) does.
`,
      faq: [
        { q: 'Is a structogram the same as a Nassi-Shneiderman diagram?', a: 'Yes. Both names describe the notation standardised in DIN 66261.' },
        { q: 'Do structograms use arrows?', a: 'No. You always read from top to bottom; jumps are deliberately not possible.' },
        { q: 'Which language goes into the boxes?', a: 'Usually pseudocode. Many exam boards define their own style, and the editor has lists for them.' },
      ],
    },
  },

  {
    slug: 'struktogramm-erstellen-anleitung',
    category: 'grundlagen',
    date: '2026-12-11',
    example: 'notenschnitt',
    related: ['was-ist-ein-struktogramm-din-66261', 'anweisung-deklaration-ein-ausgabe-struktogramm', 'struktogramm-typische-fehler-vermeiden'],
    diagrams: {
      notenschnitt: sg('notenschnitt', 'notenschnitt', [
        anw('Deklaration und Initialisierung: summe als Dezimalzahl = 0'),
        anw('Deklaration und Initialisierung: anzahl als Ganzzahl = 0'),
        anw('Einlesen: note als Ganzzahl'),
        solange('Wiederhole solange note != 0', [
          anw('Zuweisung: summe = summe + note'),
          anw('Zuweisung: anzahl = anzahl + 1'),
          anw('Einlesen: note als Ganzzahl'),
        ]),
        wenn('anzahl > 0', [anw('Ausgabe: summe / anzahl')], [anw('Ausgabe: "Keine Noten eingegeben"')]),
      ]),
    },
    de: {
      title: 'Struktogramm erstellen: Schritt-für-Schritt-Anleitung mit Beispiel',
      metaTitle: 'Struktogramm erstellen – Anleitung mit Beispiel (DIN 66261)',
      description:
        'So erstellst du ein Struktogramm nach DIN 66261: von der Aufgabe über Variablen, Schleife und Verzweigung bis zum fertigen Diagramm, mit Beispiel zum Nachbauen.',
      excerpt:
        'Vom Aufgabentext zum fertigen Struktogramm in sechs Schritten, am Beispiel eines Notendurchschnitts. Mit Tipps, wie du im Editor schnell vorankommst.',
      keywords: ['Struktogramm erstellen', 'Struktogramm Anleitung', 'Struktogramm Beispiel', 'DIN 66261'],
      body: `
Ein Struktogramm entsteht nicht im Editor, sondern im Kopf. Wer sofort Kästen zieht, verliert sich schnell. Besser ist ein fester Ablauf, der bei jeder Aufgabe funktioniert. Diese Anleitung zeigt ihn an einem typischen Beispiel: **Ein Programm soll Noten einlesen, bis 0 eingegeben wird, und dann den Durchschnitt ausgeben.**

## Schritt 1: Aufgabe in Eingabe, Verarbeitung und Ausgabe zerlegen

Lies die Aufgabe und notiere drei Dinge:

- **Eingabe:** mehrere Noten, nacheinander, Ende bei 0
- **Verarbeitung:** Noten aufsummieren und zählen
- **Ausgabe:** Summe geteilt durch Anzahl, oder ein Hinweis, wenn keine Note kam

Diese Zerlegung ist schon die halbe Lösung. Sie zeigt auch, dass wir eine **Wiederholung** brauchen (mehrere Noten) und eine **Verzweigung** (Sonderfall „keine Noten“).

## Schritt 2: Variablen festlegen

Jede Information, die sich das Programm merken muss, wird eine Variable. Hier sind es drei: \`note\` für die aktuelle Eingabe, \`summe\` und \`anzahl\`. Überlege für jede den **Datentyp** und den **Startwert**. Summe und Anzahl beginnen bei 0. Die Summe ist eine Dezimalzahl, damit der Durchschnitt später nicht abgeschnitten wird.

> Lege Variablen immer ganz oben an. Dann sieht jeder Leser sofort, womit der Algorithmus arbeitet, und du vergisst keinen Startwert.

## Schritt 3: Die passende Schleife wählen

Wir wissen nicht, wie viele Noten kommen. Eine Zählschleife scheidet also aus. Weil die erste Note schon vor der Schleife eingelesen werden kann, passt eine **Schleife mit Bedingung am Anfang**: Wiederhole, solange die Note nicht 0 ist. Am Ende des Schleifenkörpers wird die nächste Note gelesen. Dieses Muster heißt **Vorab-Lesen** und kommt in Prüfungen sehr häufig vor.

## Schritt 4: Den Sonderfall abfangen

Wenn sofort 0 eingegeben wird, ist \`anzahl\` gleich 0, und eine Division durch 0 würde das Programm abstürzen lassen. Deshalb prüft eine Verzweigung vor der Ausgabe, ob überhaupt Noten da sind.

## Schritt 5: Zeichnen

Jetzt erst wird gezeichnet. Das Ergebnis sieht so aus:

[[diagram:notenschnitt]]

Im Editor geht das schnell:

1. Klicke auf **Neues Struktogramm** und gib ihm einen Namen.
2. Wähle oben ein Element oder drücke die Zahl **1 bis 7**. Es wird an der markierten Stelle eingefügt.
3. Tippe den Text. Die Vorschläge zeigen dir passende Formulierungen der Operatorenliste und bereits angelegte Variablen.
4. Für Schleifen und Verzweigungen klickst du in den Körper und fügst dort weitere Elemente ein.

[[shot:editor-de.webp|Der Editor mit Werkzeugleiste und Operatoren-Leiste]]

## Schritt 6: Prüfen

Ein fertiges Struktogramm ist erst gut, wenn es auch funktioniert. Drei Prüfungen helfen:

1. **Hinweise:** Unter „Prüfen“ zeigt der Editor unbekannte Variablen, Tippfehler in Namen und fehlende Startwerte.
2. **Schreibtischtest:** Spiele das Struktogramm mit Beispielwerten durch, zum Beispiel 2, 3, 0. Im Editor geht das automatisch unter Prüfen → Schreibtischtest.
3. **Grenzfälle:** Was passiert bei sofortiger 0? Was bei nur einer Note?

Zum Vergleich hier derselbe Algorithmus als Python-Programm, automatisch aus dem Struktogramm erzeugt:

[[python:notenschnitt]]

## Häufige Stolpersteine

- **Startwert vergessen:** \`summe\` ohne 0 am Anfang ergibt beim ersten Addieren einen Fehler.
- **Letzte Eingabe nicht gelesen:** Fehlt das Einlesen am Ende der Schleife, läuft sie endlos.
- **Falsche Schleife:** Eine Zählschleife „von 1 bis 10“ passt nicht, wenn die Anzahl der Eingaben unbekannt ist.

Eine ausführliche Liste findest du unter [Die häufigsten Fehler in Struktogrammen](/blog/struktogramm-typische-fehler-vermeiden).
`,
      faq: [
        { q: 'Womit fange ich beim Struktogramm an?', a: 'Mit der Zerlegung der Aufgabe in Eingabe, Verarbeitung und Ausgabe. Danach legst du die Variablen fest und wählst die passenden Schleifen und Verzweigungen.' },
        { q: 'Wie füge ich im Editor ein Element ein?', a: 'Markiere die Stelle und klicke oben auf das Element oder drücke die Tasten 1 bis 7.' },
        { q: 'Wie prüfe ich, ob mein Struktogramm richtig ist?', a: 'Mit einem Schreibtischtest: Du spielst es mit Beispielwerten durch. Im Editor macht das „Prüfen → Schreibtischtest“ automatisch.' },
      ],
    },
    en: {
      title: 'How to Create a Structogram: Step-by-Step Guide',
      metaTitle: 'How to Create a Structogram – Step-by-Step Guide',
      description:
        'Create a structogram (Nassi-Shneiderman diagram) step by step: break down the task, choose variables, loops and branches, draw and check it. With example.',
      excerpt: 'From task to finished structogram in six steps, using a grade-average example.',
      keywords: ['create structogram', 'Nassi-Shneiderman diagram tutorial', 'structogram example'],
      body: `
A structogram is designed in your head before it is drawn. This guide shows a routine that works for every task, using a classic example: **read grades until 0 is entered, then print the average.**

## Step 1: input, process, output

- **Input:** several grades, one after another, ending with 0
- **Process:** add them up and count them
- **Output:** sum divided by count, or a message if there were none

This already shows that we need a **loop** (several grades) and a **branch** (no grades at all).

## Step 2: variables

Everything the program has to remember becomes a variable: \`note\` (current grade), \`summe\` (sum) and \`anzahl\` (count). Decide the type and the start value of each. Sum and count start at 0.

## Step 3: choose the loop

The number of grades is unknown, so a counting loop is out. Because the first grade can be read before the loop, a **pre-test loop** fits: repeat while the grade is not 0, and read the next grade at the end of the body. This "read ahead" pattern is very common in exams.

## Step 4: handle the special case

If 0 is entered straight away, the count is 0 and dividing by it would crash. A branch before the output catches that.

## Step 5: draw it

[[diagram:notenschnitt]]

In the editor: create a new structogram, pick elements from the toolbar or with the keys **1 to 7**, type the text, and click into loop and branch bodies to fill them.

## Step 6: check it

Trace it with sample values such as 2, 3, 0 (the editor does this under Check → Desk check), and think about edge cases. Here is the same algorithm as Python, generated automatically:

[[python:notenschnitt]]
`,
      faq: [
        { q: 'Where do I start?', a: 'Split the task into input, process and output, then choose variables, loops and branches.' },
        { q: 'How do I check my structogram?', a: 'Trace it with sample values. The editor can do this automatically with the desk check.' },
      ],
    },
  },

  {
    slug: 'anweisung-deklaration-ein-ausgabe-struktogramm',
    category: 'grundlagen',
    date: '2026-12-11',
    example: 'kreis',
    related: ['variablen-tracking-und-gueltigkeitsbereich', 'informatik-abi-baden-wuerttemberg-operatoren', 'struktogramm-erstellen-anleitung'],
    diagrams: {
      kreis: sg('kreis', 'kreisberechnung', [
        anw('Deklaration und Initialisierung: pi als Dezimalzahl = 3.14159'),
        anw('Einlesen: radius als Dezimalzahl'),
        anw('Deklaration und Initialisierung: umfang als Dezimalzahl = 2 * pi * radius'),
        anw('Deklaration und Initialisierung: flaeche als Dezimalzahl = pi * radius * radius'),
        anw('Ausgabe: "Umfang: " + umfang'),
        anw('Ausgabe: "Fläche: " + flaeche'),
      ]),
      tausch: sg('tausch', 'tauschen', [
        anw('Deklaration und Initialisierung: a als Ganzzahl = 3'),
        anw('Deklaration und Initialisierung: b als Ganzzahl = 8'),
        anw('Deklaration und Initialisierung: hilf als Ganzzahl = a'),
        anw('Zuweisung: a = b'),
        anw('Zuweisung: b = hilf'),
        anw('Ausgabe: a'),
        anw('Ausgabe: b'),
      ]),
    },
    de: {
      title: 'Anweisung, Deklaration, Ein- und Ausgabe im Struktogramm',
      metaTitle: 'Deklaration, Zuweisung, Ein- und Ausgabe im Struktogramm',
      description:
        'Wie schreibt man Deklaration, Initialisierung, Zuweisung, Einlesen und Ausgabe im Struktogramm? Formulierungen nach Operatorenliste, Beispiele und Fehler.',
      excerpt:
        'Die einfachste Zeile im Struktogramm ist die Anweisung. Hier steht, wie du Variablen anlegst, Werte zuweist, einliest und ausgibst, mit den Formulierungen fürs Abitur.',
      keywords: ['Struktogramm Anweisung', 'Deklaration Struktogramm', 'Zuweisung Struktogramm', 'Einlesen Ausgabe Struktogramm'],
      body: `
Die **Anweisung** ist das einfachste Element eines Struktogramms: ein rechteckiger Kasten mit genau einem Schritt. Trotzdem passieren gerade hier die meisten Punktabzüge, weil Formulierungen ungenau sind oder etwas fehlt. Dieser Artikel zeigt die fünf wichtigsten Arten von Anweisungen und wie man sie sauber schreibt.

## Deklaration: eine Variable anlegen

Eine **Deklaration** sagt: Es gibt eine Variable mit diesem Namen und diesem Datentyp. Sie hat noch keinen Wert.

\`\`\`
Deklaration: alter als Ganzzahl
\`\`\`

Die üblichen Datentypen sind **Ganzzahl**, **Dezimalzahl**, **Zeichenkette**, **Zeichen**, **Wahrheitswert** und **Array**. Der Editor schlägt sie nach dem Wort „als“ automatisch vor.

## Initialisierung und beides zusammen

Die **Initialisierung** gibt einer schon deklarierten Variable ihren ersten Wert. Meist schreibt man beides in eine Zeile:

\`\`\`
Deklaration und Initialisierung: summe als Ganzzahl = 0
\`\`\`

Das ist die häufigste Zeile überhaupt. Sie gehört an den Anfang des Struktogramms oder direkt vor die Stelle, an der die Variable gebraucht wird.

## Zuweisung: einen Wert ändern

Mit der **Zuweisung** bekommt eine bestehende Variable einen neuen Wert. Rechts vom Gleichheitszeichen darf ein beliebiger Ausdruck stehen, auch die Variable selbst:

\`\`\`
Zuweisung: summe = summe + note
\`\`\`

Wichtig: Das „=“ ist **kein mathematisches Gleichheitszeichen**, sondern bedeutet „wird zu“. \`summe = summe + note\` ist mathematisch falsch, als Anweisung aber völlig richtig: Erst wird rechts gerechnet, dann links gespeichert. Manche Schulen schreiben deshalb \`summe ← summe + note\`. Der Editor versteht beides.

## Einlesen und Ausgabe

Mit **Einlesen** kommt ein Wert von außen ins Programm, meist von der Tastatur. Dabei steht der Datentyp gleich mit dabei:

\`\`\`
Einlesen: radius als Dezimalzahl
\`\`\`

Mit **Ausgabe** wird etwas angezeigt. Text steht in Anführungszeichen, Variablen ohne. Mit \`+\` werden Teile verbunden:

\`\`\`
Ausgabe: "Fläche: " + flaeche
\`\`\`

## Ein vollständiges Beispiel

Das folgende Struktogramm berechnet Umfang und Fläche eines Kreises. Es besteht ausschließlich aus Anweisungen und zeigt alle Formen auf einmal.

[[diagram:kreis]]

## Klassiker: zwei Werte tauschen

Eine beliebte Prüfungsaufgabe: Tausche die Werte von \`a\` und \`b\`. Wer einfach \`a = b\` und dann \`b = a\` schreibt, hat am Ende zweimal denselben Wert, weil der alte Wert von \`a\` verloren ist. Die Lösung ist eine **Hilfsvariable**:

[[diagram:tausch]]

Spiele es im Kopf durch: Nach Zeile 3 ist \`hilf\` gleich 3. Dann wird \`a\` zu 8 und \`b\` zu 3. Im Editor kannst du das mit dem Schreibtischtest Schritt für Schritt verfolgen.

## Eine Zeile, ein Schritt

Eine Anweisung sollte genau **einen** Schritt enthalten. Mehrere Schritte in einem Kasten sind zwar erlaubt, machen aber den Schreibtischtest und die Korrektur schwerer. Ausnahme: sehr eng zusammengehörende Ausgaben. Im Zweifel lieber zwei Kästen.

## Typische Fehler

| Fehler | Besser |
| --- | --- |
| \`x = 5\` ohne vorherige Deklaration | \`Deklaration und Initialisierung: x als Ganzzahl = 5\` |
| \`Ausgabe: Ergebnis ist summe\` | \`Ausgabe: "Ergebnis ist " + summe\` |
| \`Einlesen: zahl\` ohne Typ | \`Einlesen: zahl als Ganzzahl\` |
| \`summe + note\` ohne Ziel | \`Zuweisung: summe = summe + note\` |

Der Editor markiert viele dieser Fehler direkt am Kasten, zum Beispiel unbekannte Variablen. Wie das funktioniert, steht in [Variablen, Datentypen und Gültigkeitsbereich](/blog/variablen-tracking-und-gueltigkeitsbereich).
`,
      faq: [
        { q: 'Was ist der Unterschied zwischen Deklaration und Initialisierung?', a: 'Die Deklaration legt Name und Datentyp fest, die Initialisierung gibt den ersten Wert. Meist schreibt man beides in eine Zeile.' },
        { q: 'Warum ist summe = summe + 1 kein Fehler?', a: 'Das Gleichheitszeichen bedeutet hier „wird zu“: Erst wird rechts gerechnet, dann wird das Ergebnis links gespeichert.' },
        { q: 'Wie gebe ich Text und Variablen zusammen aus?', a: 'Text in Anführungszeichen, Variablen ohne, verbunden mit +: Ausgabe: "Summe: " + summe.' },
      ],
    },
  },

  {
    slug: 'struktogramm-verzweigung-if-else',
    category: 'grundlagen',
    date: '2026-12-11',
    example: 'eintritt',
    related: ['struktogramm-verzweigung-switch-case', 'schaltjahr-berechnung-struktogramm', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      eintritt: sg('eintritt', 'eintrittspreis', [
        anw('Einlesen: alter als Ganzzahl'),
        anw('Deklaration und Initialisierung: preis als Dezimalzahl = 12'),
        wenn('alter < 14', [anw('Zuweisung: preis = 6')], [
          wenn('alter >= 65', [anw('Zuweisung: preis = 8')]),
        ]),
        anw('Ausgabe: "Preis: " + preis + " Euro"'),
      ]),
      max: sg('max', 'groessteZahl', [
        anw('Einlesen: a als Ganzzahl'),
        anw('Einlesen: b als Ganzzahl'),
        wenn('a > b', [anw('Ausgabe: a')], [anw('Ausgabe: b')]),
      ]),
    },
    de: {
      title: 'Verzweigung (wenn, dann, sonst) im Struktogramm',
      metaTitle: 'Verzweigung im Struktogramm: wenn, dann, sonst (if/else)',
      description:
        'Die Verzweigung im Struktogramm erklärt: Aufbau, Bedingungen mit AND, OR, NOT, verschachtelte Verzweigungen, leere Zweige und typische Fehler, mit Beispielen.',
      excerpt:
        'Mit der Verzweigung trifft ein Algorithmus Entscheidungen. So zeichnest du sie richtig, formulierst Bedingungen und vermeidest unnötig tiefe Verschachtelung.',
      keywords: ['Verzweigung Struktogramm', 'if else Struktogramm', 'wenn dann sonst Struktogramm', 'Bedingung Struktogramm'],
      body: `
Mit einer **Verzweigung** kann ein Algorithmus abhängig von einer Bedingung unterschiedliche Wege gehen. In Programmiersprachen heißt sie \`if\` und \`else\`, im Deutschen „wenn, dann, sonst“. Im Struktogramm erkennst du sie an ihrem typischen **Dreieck**.

## Aufbau

Oben im Dreieck steht die **Bedingung**, also eine Aussage, die wahr oder falsch ist. Darunter teilt sich der Kasten in zwei Spalten: Links steht, was passiert, wenn die Bedingung **wahr** ist, rechts, was passiert, wenn sie **falsch** ist. Danach laufen beide Wege wieder zusammen, und es geht mit dem nächsten Kasten darunter weiter.

[[diagram:max]]

Dieses Beispiel gibt die größere von zwei Zahlen aus. Egal welcher Zweig genommen wird: Danach ist der Algorithmus zu Ende, denn unter der Verzweigung steht nichts mehr.

## Bedingungen formulieren

Eine Bedingung vergleicht meist zwei Werte. Die Vergleichsoperatoren sind \`==\` (gleich), \`!=\` (ungleich), \`<\`, \`<=\`, \`>\` und \`>=\`. Mehrere Bedingungen verbindest du mit **AND** (beide müssen gelten), **OR** (mindestens eine muss gelten) und **NOT** (Gegenteil).

| Aussage | Bedingung |
| --- | --- |
| x liegt zwischen 1 und 10 | \`x >= 1 AND x <= 10\` |
| Wochenende | \`tag == "Sa" OR tag == "So"\` |
| nicht gefunden | \`NOT gefunden\` |

> Schreibe Bedingungen so, dass sie ohne Kontext verständlich sind. „x“ ist schlecht, „x > 0“ ist gut. Der Editor zeigt einen Hinweis, wenn eine Variable in der Bedingung noch nicht angelegt wurde.

## Ein Zweig darf leer bleiben

Oft soll nur dann etwas passieren, wenn die Bedingung gilt, sonst nichts. Dann bleibt der rechte Zweig leer. In DIN 66261 ist das ausdrücklich erlaubt. Viele Lehrkräfte möchten, dass der leere Zweig mit einem Strich oder dem Wort „leer“ gekennzeichnet wird. Der Editor zeigt ihn als „Leer“ an.

## Verschachtelte Verzweigungen

Gibt es mehr als zwei Möglichkeiten, kann man Verzweigungen ineinander stecken. Das nächste Beispiel berechnet einen Eintrittspreis: Kinder unter 14 zahlen 6 Euro, Senioren ab 65 zahlen 8 Euro, alle anderen 12 Euro.

[[diagram:eintritt]]

Der Normalpreis wird vorher gesetzt, die Verzweigungen ändern ihn nur in den Sonderfällen. Dadurch bleibt ein Zweig leer und die Verschachtelung flach. So sieht der Algorithmus in Python aus:

[[python:eintritt]]

Ab drei oder mehr Fällen, die alle vom **selben Wert** abhängen, ist eine [Fallauswahl](/blog/struktogramm-verzweigung-switch-case) übersichtlicher.

## Reihenfolge der Bedingungen

Bei verschachtelten Verzweigungen kommt es auf die Reihenfolge an. Prüfst du zuerst \`alter >= 0\` und erst danach \`alter < 14\`, landet jedes Kind schon im ersten Zweig. Faustregel: **Von speziell nach allgemein prüfen.**

## Typische Fehler

- **Bedingung ohne Vergleich:** \`wenn alter\` ist unklar. Gemeint ist meist \`alter > 0\` oder \`alter >= 18\`.
- **Zuweisung statt Vergleich:** \`wenn x = 5\` statt \`x == 5\`. In der Operatorenliste wird verglichen, nicht zugewiesen.
- **Grenzen vergessen:** Bei \`< 14\` und \`> 65\` fallen 65-Jährige durch. Prüfe immer die Grenzwerte.
- **Gleicher Code in beiden Zweigen:** Was in beiden Zweigen steht, gehört vor oder hinter die Verzweigung.

Die Verzweigung ist auch Teil fast jeder Schleife. Weiter geht es mit [Schleifen im Struktogramm](/blog/struktogramm-schleifen-erklaert).
`,
      faq: [
        { q: 'Darf der Sonst-Zweig leer sein?', a: 'Ja, DIN 66261 erlaubt einen leeren Zweig. Oft wird er mit „leer“ oder einem Strich gekennzeichnet.' },
        { q: 'Wann nehme ich eine Fallauswahl statt Verzweigung?', a: 'Wenn drei oder mehr Fälle vom selben Wert abhängen, zum Beispiel von einer Note oder einem Menüpunkt.' },
        { q: 'Wie verbinde ich mehrere Bedingungen?', a: 'Mit AND (beide gelten), OR (mindestens eine gilt) und NOT (Gegenteil).' },
      ],
    },
  },

  {
    slug: 'struktogramm-verzweigung-switch-case',
    category: 'grundlagen',
    date: '2026-12-11',
    example: 'noten',
    related: ['struktogramm-verzweigung-if-else', 'taschenrechner-menue-struktogramm', 'struktogramm-schleifen-erklaert'],
    diagrams: {
      noten: sg('noten', 'notenText', [
        anw('Einlesen: note als Ganzzahl'),
        fall('note', [
          ['1', [anw('Ausgabe: "sehr gut"')]],
          ['2', [anw('Ausgabe: "gut"')]],
          ['3', [anw('Ausgabe: "befriedigend"')]],
          ['4', [anw('Ausgabe: "ausreichend"')]],
          ['5, 6', [anw('Ausgabe: "nicht bestanden"')]],
        ], [anw('Ausgabe: "keine gültige Note"')]),
      ], 640),
      tage: sg('tage', 'tageImMonat', [
        anw('Einlesen: monat als Ganzzahl'),
        anw('Deklaration und Initialisierung: tage als Ganzzahl = 31'),
        fall('monat', [
          ['4, 6, 9, 11', [anw('Zuweisung: tage = 30')]],
          ['2', [anw('Zuweisung: tage = 28')]],
        ]),
        anw('Ausgabe: tage'),
      ]),
    },
    de: {
      title: 'Fallauswahl (switch/case) im Struktogramm',
      metaTitle: 'Fallauswahl im Struktogramm (switch/case) mit Beispielen',
      description:
        'Die Fallauswahl im Struktogramm: Aufbau, mehrere Werte pro Fall, Sonst-Fall, Unterschied zur Verzweigung und Umsetzung in Python, mit Beispielen.',
      excerpt:
        'Wenn ein Wert viele mögliche Ausprägungen hat, ist die Fallauswahl übersichtlicher als verschachtelte Verzweigungen. So wird sie gezeichnet und eingesetzt.',
      keywords: ['Fallauswahl Struktogramm', 'switch case Struktogramm', 'Mehrfachverzweigung', 'Struktogramm Fallunterscheidung'],
      body: `
Die **Fallauswahl** (auch Mehrfachverzweigung, englisch \`switch\` oder \`case\`) wählt abhängig von **einem Wert** einen von mehreren Wegen. Sie ersetzt eine Kette von verschachtelten Verzweigungen, die alle dieselbe Variable prüfen, und ist dabei viel übersichtlicher.

## Aufbau

Oben steht der **Ausdruck**, dessen Wert geprüft wird, meist einfach eine Variable. Darunter folgt für jeden möglichen Wert eine eigene Spalte mit dem **Fallwert** oben und den Anweisungen darunter. Ganz rechts steht der **Sonst-Fall**, der greift, wenn keiner der anderen passt.

[[diagram:noten]]

Das Beispiel übersetzt eine Schulnote in Text. Beim Lesen suchst du die Spalte, deren Wert passt, und führst nur diese aus. Danach geht es unter der Fallauswahl weiter.

## Mehrere Werte in einem Fall

Ein Fall darf für mehrere Werte gelten. Sie werden mit Komma getrennt, wie \`5, 6\` im Beispiel oben. Das spart Spalten und Wiederholungen. Ein zweites Beispiel: die Anzahl der Tage im Monat (ohne Schaltjahr).

[[diagram:tage]]

Hier wird zuerst 31 als häufigster Wert gesetzt. Die Fallauswahl ändert ihn nur für die Monate mit 30 Tagen und für den Februar. Einen Sonst-Fall braucht es deshalb nicht. Die Schaltjahrregel ergänzt der Artikel [Schaltjahr als Struktogramm](/blog/schaltjahr-berechnung-struktogramm).

## Fallauswahl oder Verzweigung?

| Situation | Besser |
| --- | --- |
| Eine Ja-Nein-Entscheidung | Verzweigung |
| Bereiche wie „unter 14“, „ab 65“ | Verzweigung |
| Viele feste Werte einer Variablen (Note, Monat, Menüpunkt) | Fallauswahl |
| Bedingungen mit verschiedenen Variablen | Verzweigung |

Faustregel: Wenn du in jeder Bedingung \`variable == wert\` schreibst, ist eine Fallauswahl die schönere Lösung.

## Der Sonst-Fall

Der Sonst-Fall fängt alles ab, was nicht vorgesehen ist, typischerweise **ungültige Eingaben**. In Menüs und bei Benutzereingaben gehört er fast immer dazu. Fehlt er, passiert bei unerwarteten Werten einfach nichts, was Fehler schwer auffindbar macht.

> Im Editor fügst du Fälle über das Plus am rechten Rand hinzu. Den Sonst-Fall kannst du ein- und ausschalten.

## In Python

Python kennt seit Version 3.10 \`match\` und \`case\`. Der Editor erzeugt wahlweise diese Form oder eine Kette aus \`if\`, \`elif\` und \`else\`, die in jeder Python-Version läuft:

[[python:noten]]

## Typische Fehler

- **Bereiche als Fallwert:** \`< 5\` ist kein fester Wert. Bereiche gehören in eine Verzweigung.
- **Derselbe Wert in zwei Fällen:** Dann ist unklar, welcher Fall gilt.
- **Fallauswahl über einen Wahrheitswert:** Für wahr und falsch genügt eine normale Verzweigung.
- **Ausdruck fehlt:** Oben muss stehen, *was* geprüft wird, zum Beispiel \`note\`.

Ein ausführliches Praxisbeispiel mit Menü und Schleife zeigt [Taschenrechner und Menüsteuerung](/blog/taschenrechner-menue-struktogramm).
`,
      faq: [
        { q: 'Was ist der Sonst-Fall?', a: 'Der Fall ganz rechts, der greift, wenn kein anderer Fallwert passt. Er fängt vor allem ungültige Eingaben ab.' },
        { q: 'Kann ein Fall mehrere Werte haben?', a: 'Ja, mit Komma getrennt, zum Beispiel „5, 6“.' },
        { q: 'Kann ich Bereiche wie „größer als 10“ als Fall verwenden?', a: 'Besser nicht. Bereiche gehören in eine Verzweigung, die Fallauswahl prüft feste Werte.' },
      ],
    },
  },

  {
    slug: 'struktogramm-schleifen-erklaert',
    category: 'grundlagen',
    date: '2026-12-11',
    example: 'zaehl',
    related: ['verschachtelte-schleifen-verstehen-struktogramm', 'tracertabelle-schreibtischtest-struktogramm', 'taschenrechner-menue-struktogramm'],
    diagrams: {
      zaehl: sg('zaehl', 'einmaleins', [
        anw('Einlesen: zahl als Ganzzahl'),
        zaehle('Zähle i von 1 bis 10, Schrittweite 1', [anw('Ausgabe: i + " x " + zahl + " = " + i * zahl')]),
      ]),
      kopf: sg('kopf', 'verdoppeln', [
        anw('Deklaration und Initialisierung: betrag als Dezimalzahl = 100'),
        anw('Deklaration und Initialisierung: jahre als Ganzzahl = 0'),
        solange('Wiederhole solange betrag < 200', [
          anw('Zuweisung: betrag = betrag * 1.05'),
          anw('Zuweisung: jahre = jahre + 1'),
        ]),
        anw('Ausgabe: jahre'),
      ]),
      fuss: sg('fuss', 'eingabePruefen', [
        wiederhole('Wiederhole solange zahl < 1 OR zahl > 6', [anw('Einlesen: zahl als Ganzzahl')]),
        anw('Ausgabe: "Danke, " + zahl'),
      ]),
    },
    de: {
      title: 'Schleifen im Struktogramm: while, do-while und Zählschleife',
      metaTitle: 'Schleifen im Struktogramm: while, do-while, Zählschleife',
      description:
        'Alle drei Schleifen im Struktogramm erklärt: kopfgesteuert, fußgesteuert und Zählschleife. Wann welche passt, Endlosschleifen vermeiden, Beispiele mit Python.',
      excerpt:
        'Drei Schleifenarten, drei Einsatzzwecke. Hier siehst du, wie sie gezeichnet werden, wann du welche nimmst und wie du Endlosschleifen vermeidest.',
      keywords: ['Schleife Struktogramm', 'while Schleife Struktogramm', 'Zählschleife Struktogramm', 'do while Struktogramm'],
      body: `
Schleifen wiederholen Anweisungen. Ohne sie müsste man jede Wiederholung einzeln hinschreiben, was bei hundert Durchläufen unmöglich ist. Ein Struktogramm kennt **drei Arten von Schleifen**. Sie unterscheiden sich darin, *wann* geprüft wird, ob es weitergeht.

## Die Zählschleife

Die **Zählschleife** (in Python \`for\`) wird verwendet, wenn die Anzahl der Durchläufe **vorher feststeht**. Eine Zählvariable läuft von einem Startwert bis zu einem Endwert, bei jedem Durchlauf um die Schrittweite verändert.

[[diagram:zaehl]]

Die Formulierung nach der Operatorenliste lautet: \`Zähle i von 1 bis 10, Schrittweite 1\`. Der Endwert ist **eingeschlossen**, die Schleife läuft also zehnmal. Zum Abwärtszählen gibst du eine negative Schrittweite an, etwa \`Zähle i von 10 bis 1, Schrittweite -1\`.

## Die kopfgesteuerte Schleife

Die **kopfgesteuerte Schleife** (in Python \`while\`) prüft die Bedingung **vor** jedem Durchlauf. Ist sie schon am Anfang falsch, wird der Körper kein einziges Mal ausgeführt. Sie passt, wenn die Anzahl der Durchläufe vorher unbekannt ist.

[[diagram:kopf]]

Das Beispiel berechnet, wie viele Jahre ein Betrag bei 5 % Zinsen braucht, um sich zu verdoppeln. Niemand weiß vorher, wie viele Durchläufe es werden, also ist eine Zählschleife ungeeignet. Die Bedingung steht oben, der Körper ist eingerückt, links bleibt ein Balken.

## Die fußgesteuerte Schleife

Die **fußgesteuerte Schleife** (do-while) prüft die Bedingung **nach** jedem Durchlauf. Der Körper wird also **mindestens einmal** ausgeführt. Im Struktogramm steht die Bedingung deshalb unten. Typischer Einsatz: Eingaben so lange wiederholen, bis sie gültig sind.

[[diagram:fuss]]

Hier wird so lange eine Zahl eingelesen, bis sie zwischen 1 und 6 liegt. Weil vor der ersten Eingabe nichts zu prüfen ist, passt die fußgesteuerte Schleife perfekt.

> Achte auf das Wort in der Bedingung. „Wiederhole solange ungültig“ und „Wiederhole bis gültig“ meinen dasselbe, sind aber genau entgegengesetzt formuliert. Bleib in einem Struktogramm bei einer Form.

## Welche Schleife wann?

| Frage | Schleife |
| --- | --- |
| Steht die Anzahl der Durchläufe vorher fest? | Zählschleife |
| Kann es sein, dass gar kein Durchlauf nötig ist? | kopfgesteuert |
| Muss der Körper mindestens einmal laufen? | fußgesteuert |

## Endlosschleifen vermeiden

Eine Schleife endet nur, wenn sich im Körper etwas ändert, das die Bedingung irgendwann falsch macht. Fehlt im Zinsbeispiel die Zeile \`betrag = betrag * 1.05\`, bleibt der Betrag bei 100, und die Schleife läuft für immer. Stelle dir bei jeder Schleife zwei Fragen:

1. **Welche Variable** entscheidet, ob es weitergeht?
2. **Wird sie im Körper verändert**, und zwar in die richtige Richtung?

Der [Schreibtischtest](/blog/tracertabelle-schreibtischtest-struktogramm) im Editor bricht nach 10 000 Schritten ab und zeigt dir, an welcher Stelle sich nichts mehr bewegt.

## In Python

So sieht das Zinsbeispiel als Python-Programm aus, direkt vom Editor erzeugt:

[[python:kopf]]

Wie Schleifen ineinander gesteckt werden, zeigt [Verschachtelte Schleifen verstehen](/blog/verschachtelte-schleifen-verstehen-struktogramm).
`,
      faq: [
        { q: 'Ist der Endwert bei der Zählschleife eingeschlossen?', a: 'Ja. „Zähle i von 1 bis 10“ läuft zehnmal, i nimmt die Werte 1 bis 10 an.' },
        { q: 'Was ist der Unterschied zwischen kopf- und fußgesteuerter Schleife?', a: 'Die kopfgesteuerte prüft vor jedem Durchlauf und kann null Durchläufe haben. Die fußgesteuerte prüft danach und läuft mindestens einmal.' },
        { q: 'Wie verhindere ich eine Endlosschleife?', a: 'Im Schleifenkörper muss sich die Variable der Bedingung so ändern, dass die Bedingung irgendwann falsch wird.' },
      ],
    },
    en: {
      title: 'Loops in Structograms: While, Do-While and Counting Loop',
      metaTitle: 'Loops in Structograms: While, Do-While, For',
      description:
        'The three loops of a structogram explained: pre-test, post-test and counting loop. When to use which, how to avoid endless loops, with Python examples.',
      excerpt: 'Three kinds of loops, three purposes, and how to avoid endless loops.',
      keywords: ['structogram loop', 'Nassi-Shneiderman while loop', 'structogram for loop'],
      body: `
Loops repeat statements. A structogram has **three kinds of loop**; they differ in *when* the condition is checked.

## Counting loop

Use the **counting loop** (\`for\` in Python) when the number of passes is **known in advance**. A counter runs from a start value to an end value, changing by the step each time. The end value is **included**.

[[diagram:zaehl]]

## Pre-test loop

The **pre-test loop** (\`while\`) checks the condition **before** every pass. If it is false at the start, the body never runs. Use it when the number of passes is unknown.

[[diagram:kopf]]

This example counts the years until an amount doubles at 5 % interest. Nobody knows the number of passes beforehand.

## Post-test loop

The **post-test loop** (do-while) checks **after** each pass, so the body runs **at least once**. The condition is drawn at the bottom. Typical use: repeat an input until it is valid.

[[diagram:fuss]]

## Which loop when?

| Question | Loop |
| --- | --- |
| Is the number of passes known? | counting loop |
| Might zero passes be needed? | pre-test |
| Must the body run at least once? | post-test |

## Avoiding endless loops

A loop only ends if something inside the body changes the condition. Ask: which variable decides whether to continue, and does the body change it in the right direction? The editor's desk check stops after 10,000 steps and shows where nothing changes any more.

[[python:kopf]]
`,
      faq: [
        { q: 'Is the end value of a counting loop included?', a: 'Yes, "count i from 1 to 10" runs ten times.' },
        { q: 'Pre-test or post-test loop?', a: 'Pre-test may run zero times; post-test always runs at least once.' },
      ],
    },
  },

  {
    slug: 'unterprogramme-und-funktionen-mit-parametern',
    category: 'grundlagen',
    date: '2026-12-11',
    example: 'haupt',
    related: ['rekursion-im-struktogramm-erklaert', 'variablen-tracking-und-gueltigkeitsbereich', 'struktogramm-erstellen-anleitung'],
    diagrams: {
      quadrat: sg('quadrat', 'quadrat(x als Ganzzahl)', [anw('Rückgabe: x * x')]),
      haupt: sg('haupt', 'quadratsumme', [
        anw('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
        zaehle('Zähle i von 1 bis 4, Schrittweite 1', [anw('Zuweisung: summe = summe + quadrat(i)')]),
        anw('Ausgabe: summe'),
      ]),
      linie: sg('linie', 'zeichneLinie(laenge als Ganzzahl)', [
        anw('Deklaration und Initialisierung: linie als Zeichenkette = ""'),
        zaehle('Zähle i von 1 bis laenge, Schrittweite 1', [anw('Zuweisung: linie = linie + "-"')]),
        anw('Ausgabe: linie'),
      ]),
      rahmen: sg('rahmen', 'rahmen', [
        auf('Aufruf: zeichneLinie(20)'),
        anw('Ausgabe: "  Willkommen"'),
        auf('Aufruf: zeichneLinie(20)'),
      ]),
    },
    de: {
      title: 'Unterprogramme, Parameter und Rückgabewerte im Struktogramm',
      metaTitle: 'Unterprogramme im Struktogramm: Parameter und Rückgabe',
      description:
        'Unterprogramme im Struktogramm: Kopf mit Parametern, Aufruf, Rückgabewerte, Methoden ohne Rückgabe und typische Fehler. Mit Beispielen und Python-Code.',
      excerpt:
        'Große Aufgaben werden in kleine Struktogramme zerlegt, die sich gegenseitig aufrufen. So schreibst du Kopf, Parameter, Aufruf und Rückgabe richtig.',
      keywords: ['Unterprogramm Struktogramm', 'Parameter Struktogramm', 'Rückgabe Struktogramm', 'Methode Struktogramm'],
      body: `
Je größer eine Aufgabe ist, desto unübersichtlicher wird ein einzelnes Struktogramm. Die Lösung sind **Unterprogramme**: eigene, kleine Struktogramme für Teilaufgaben, die von anderen Struktogrammen aufgerufen werden. In Programmiersprachen heißen sie Funktionen oder Methoden.

## Der Kopf mit Parametern

Ein Unterprogramm hat oben einen **Kopf** mit seinem Namen und, in Klammern, seinen **Parametern**. Parameter sind die Werte, die das Unterprogramm von außen bekommt. Wie bei einer Deklaration steht bei jedem der Datentyp dabei:

[[diagram:quadrat]]

Dieses Unterprogramm \`quadrat\` bekommt eine Ganzzahl \`x\` und gibt ihr Quadrat zurück. Im Editor bearbeitest du Name und Parameter direkt in der Kopfzeile des Fensters.

## Rückgabe

Mit \`Rückgabe:\` liefert ein Unterprogramm ein Ergebnis an die Stelle zurück, von der es aufgerufen wurde. Danach ist das Unterprogramm sofort beendet. Was nach einer Rückgabe steht, wird nicht mehr ausgeführt.

## Aufruf

Ein Unterprogramm mit Rückgabewert wird wie eine Rechnung verwendet, also mitten in einem Ausdruck:

[[diagram:haupt]]

In jedem Durchlauf wird \`quadrat(i)\` aufgerufen, das Ergebnis wird zur Summe addiert. Am Ende steht 1 + 4 + 9 + 16 = 30. Der Name im Aufruf muss genau zum Kopf passen, und die Anzahl der Werte in der Klammer muss zur Anzahl der Parameter passen.

## Unterprogramme ohne Rückgabe

Nicht jedes Unterprogramm liefert ein Ergebnis. Manche erledigen nur eine Aufgabe, zum Beispiel eine Ausgabe. Sie werden mit dem eigenen **Aufruf-Element** dargestellt, einem Kasten mit doppelten senkrechten Linien:

[[diagram:linie]]

[[diagram:rahmen]]

Das Struktogramm \`rahmen\` ruft \`zeichneLinie\` zweimal auf, jeweils mit der Länge 20. Ohne Unterprogramm stünde dieselbe Schleife zweimal im Struktogramm.

## Warum Unterprogramme?

- **Übersicht:** Jedes Struktogramm passt auf eine Seite und hat eine klare Aufgabe.
- **Wiederverwendung:** Einmal geschrieben, beliebig oft aufgerufen.
- **Testbarkeit:** Ein kleines Unterprogramm lässt sich leicht einzeln prüfen.
- **Arbeitsteilung:** In Gruppen kann jeder ein Unterprogramm übernehmen.

> Ein guter Name beschreibt, was das Unterprogramm tut, und beginnt meist mit einem Verb: \`berechneDurchschnitt\`, \`zeichneLinie\`, \`istPrimzahl\`. Unterprogramme, die wahr oder falsch liefern, beginnen gern mit „ist“ oder „hat“.

## Mehrere Struktogramme im Editor

Im Editor liegen alle Struktogramme eines Projekts nebeneinander auf einer Fläche und werden gemeinsam gespeichert. Der Python-Export macht aus jedem Unterprogramm eine Funktion und aus dem aktiven Struktogramm das Hauptprogramm. Für das Beispiel oben entsteht:

[[python:haupt]]

## Typische Fehler

- **Rückgabe vergessen:** Das Unterprogramm rechnet, aber das Ergebnis kommt nie an.
- **Parameter neu einlesen:** Ein Parameter hat schon einen Wert. Ein \`Einlesen\` im Unterprogramm überschreibt ihn.
- **Falsche Anzahl beim Aufruf:** \`quadrat(3, 4)\` passt nicht zu einem Parameter.
- **Variablen des Hauptprogramms verwenden:** Innerhalb des Unterprogramms gibt es nur die Parameter und eigene Variablen. Mehr dazu unter [Gültigkeitsbereich](/blog/variablen-tracking-und-gueltigkeitsbereich).

Ein Unterprogramm darf sich übrigens auch selbst aufrufen. Das nennt man [Rekursion](/blog/rekursion-im-struktogramm-erklaert).
`,
      faq: [
        { q: 'Wie schreibe ich Parameter in den Kopf?', a: 'In Klammern hinter den Namen, mit Datentyp: berechne(a als Ganzzahl, b als Ganzzahl).' },
        { q: 'Was passiert nach einer Rückgabe?', a: 'Das Unterprogramm endet sofort, der Wert wird an die Aufrufstelle zurückgegeben.' },
        { q: 'Wie rufe ich ein Unterprogramm ohne Rückgabe auf?', a: 'Mit dem Aufruf-Element, dem Kasten mit doppelten senkrechten Linien: Aufruf: zeichneLinie(20).' },
      ],
    },
  },

  {
    slug: 'variablen-tracking-und-gueltigkeitsbereich',
    category: 'grundlagen',
    date: '2026-12-11',
    example: 'typen',
    related: ['anweisung-deklaration-ein-ausgabe-struktogramm', 'unterprogramme-und-funktionen-mit-parametern', 'struktogramm-typische-fehler-vermeiden'],
    diagrams: {
      typen: sg('typen', 'steckbrief', [
        anw('Deklaration und Initialisierung: name als Zeichenkette = "Ada"'),
        anw('Deklaration und Initialisierung: alter als Ganzzahl = 17'),
        anw('Deklaration und Initialisierung: groesse als Dezimalzahl = 1.68'),
        anw('Deklaration und Initialisierung: volljaehrig als Wahrheitswert = alter >= 18'),
        anw('Deklaration und Initialisierung: noten als Array = [2, 1, 3]'),
        anw('Ausgabe: name + " ist " + alter + " Jahre alt"'),
        wenn('NOT volljaehrig', [anw('Ausgabe: "noch nicht volljährig"')]),
      ]),
      division: sg('division', 'teilen', [
        anw('Deklaration und Initialisierung: a als Ganzzahl = 7'),
        anw('Deklaration und Initialisierung: b als Ganzzahl = 2'),
        anw('Deklaration und Initialisierung: ganz als Ganzzahl = a / b'),
        anw('Deklaration und Initialisierung: genau als Dezimalzahl = a / b'),
        anw('Ausgabe: ganz'),
        anw('Ausgabe: genau'),
      ]),
    },
    de: {
      title: 'Variablen, Datentypen und Gültigkeitsbereich im Struktogramm',
      metaTitle: 'Variablen und Datentypen im Struktogramm erklärt',
      description:
        'Variablen im Struktogramm: Namen, Datentypen (Ganzzahl, Dezimalzahl, Zeichenkette, Wahrheitswert, Array), Ganzzahldivision und Gültigkeitsbereich erklärt.',
      excerpt:
        'Welche Datentypen gibt es, warum ist 7 / 2 manchmal 3, und wo gilt eine Variable? Grundwissen, das in jeder Klausur gebraucht wird.',
      keywords: ['Variablen Struktogramm', 'Datentypen Struktogramm', 'Gültigkeitsbereich', 'Ganzzahl Dezimalzahl'],
      body: `
Variablen sind das Gedächtnis eines Algorithmus. Jede Variable hat einen **Namen**, einen **Datentyp** und zu jedem Zeitpunkt einen **Wert**. Wer diese drei Dinge sauber auseinanderhält, vermeidet die meisten Fehler in Struktogrammen.

## Gute Namen

Ein Variablenname beschreibt, was gespeichert wird: \`anzahl\`, \`summe\`, \`maxWert\`. Einbuchstabige Namen sind nur für Zählvariablen üblich (\`i\`, \`j\`). Namen beginnen klein, bestehen aus Buchstaben und Ziffern und enthalten keine Leerzeichen. Für zusammengesetzte Namen nimmt man **camelCase** (\`maxWert\`) oder Unterstriche (\`max_wert\`). Umlaute funktionieren im Editor, im Programmcode sind sie aber unüblich.

> Der Editor schreibt Variablennamen beim Tippen auf Wunsch automatisch klein und bietet bereits angelegte Variablen als Vorschlag an. So entstehen keine zwei Schreibweisen derselben Variable.

## Die Datentypen

| Datentyp | Werte | Beispiel |
| --- | --- | --- |
| Ganzzahl | ganze Zahlen | \`17\`, \`-3\` |
| Dezimalzahl | Kommazahlen | \`1.68\` (mit Punkt) |
| Zeichenkette | Text | \`"Ada"\` |
| Zeichen | ein einzelnes Zeichen | \`'x'\` |
| Wahrheitswert | wahr oder falsch | \`alter >= 18\` |
| Array | Liste mehrerer Werte | \`[2, 1, 3]\` |

Das folgende Struktogramm verwendet alle wichtigen Typen auf einmal:

[[diagram:typen]]

Achte auf den Wahrheitswert: \`volljaehrig\` bekommt direkt das Ergebnis des Vergleichs \`alter >= 18\`. Ein Vergleich ist selbst schon wahr oder falsch, eine Verzweigung ist dafür nicht nötig.

## Warum der Datentyp wichtig ist: Ganzzahldivision

Bei einer Division zweier Ganzzahlen gilt in vielen Sprachen und in der Operatorenliste: Das Ergebnis wird **abgeschnitten**, wenn es in eine Ganzzahl-Variable kommt. \`7 / 2\` ergibt dort 3, nicht 3,5.

[[diagram:division]]

Der Python-Export berücksichtigt das: Wird das Ergebnis in einer als Ganzzahl deklarierten Variable gespeichert, verwendet er \`//\`, sonst \`/\`.

[[python:division]]

## Gültigkeitsbereich

Eine Variable gilt ab der Zeile, in der sie angelegt wird, bis zum Ende ihres Struktogramms. Das nennt man ihren **Gültigkeitsbereich** (englisch *scope*). Daraus folgen zwei Regeln:

1. **Erst anlegen, dann verwenden.** Wird \`summe\` in Zeile 5 benutzt, aber erst in Zeile 7 angelegt, ist das ein Fehler.
2. **Jedes Unterprogramm hat seine eigenen Variablen.** Eine Variable des Hauptprogramms ist im Unterprogramm nicht bekannt. Werte kommen nur über Parameter hinein und über die Rückgabe heraus.

Eine Zählvariable gilt nach der Operatorenliste nur innerhalb ihrer Schleife. Willst du sie danach noch verwenden, merke dir den Wert in einer eigenen Variable.

## Wie der Editor hilft

Der Editor verfolgt beim Tippen, welche Variablen an welcher Stelle bekannt sind. Er schlägt nur diese vor und markiert unbekannte Namen gelb, etwa wenn du \`sume\` statt \`summe\` schreibst. Unter **Prüfen** siehst du alle Hinweise des Projekts als Liste. Im Prüfungsmodus ist das alles ausgeschaltet.

## Typische Fehler

- **Tippfehler im Namen:** \`Summe\` und \`summe\` sind zwei verschiedene Variablen.
- **Dezimalzahl mit Komma:** \`1,68\` ist in den meisten Sprachen ein Fehler. Schreibe \`1.68\`.
- **Text ohne Anführungszeichen:** \`name = Ada\` meint eine Variable \`Ada\`, nicht den Text.
- **Typ wechselt:** Eine Ganzzahl-Variable sollte später keinen Text bekommen.
`,
      faq: [
        { q: 'Welche Datentypen gibt es im Struktogramm?', a: 'Üblich sind Ganzzahl, Dezimalzahl, Zeichenkette, Zeichen, Wahrheitswert und Array.' },
        { q: 'Warum ergibt 7 / 2 manchmal 3?', a: 'Bei der Ganzzahldivision wird der Nachkommateil abgeschnitten, wenn das Ergebnis in einer Ganzzahl-Variable landet.' },
        { q: 'Kann ein Unterprogramm Variablen des Hauptprogramms benutzen?', a: 'Nein, Werte kommen nur über Parameter hinein und über die Rückgabe heraus.' },
      ],
    },
  },
];
