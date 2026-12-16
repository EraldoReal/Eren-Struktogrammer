import type { WikiArticle } from '../types';
import { anw, auf, sg, solange, wenn, zaehle } from '../build';

export const PROGRAMMIEREN: WikiArticle[] = [
  {
    slug: 'struktogramm-in-python-java-umwandeln',
    category: 'programmieren',
    date: '2026-12-11',
    example: 'zins',
    related: ['struktogramm-in-java-uebersetzen', 'tracertabelle-schreibtischtest-struktogramm', 'anweisung-deklaration-ein-ausgabe-struktogramm'],
    diagrams: {
      zins: sg('zins', 'sparplan', [
        anw('Einlesen: rate als Dezimalzahl'),
        anw('Einlesen: jahre als Ganzzahl'),
        anw('Deklaration und Initialisierung: guthaben als Dezimalzahl = 0'),
        zaehle('Zähle j von 1 bis jahre, Schrittweite 1', [
          anw('Zuweisung: guthaben = (guthaben + rate * 12) * 1.03'),
          anw('Ausgabe: "Jahr " + j + ": " + runden(guthaben)'),
        ]),
      ]),
      max: sg('max', 'maximum(a als Ganzzahl, b als Ganzzahl)', [
        wenn('a > b', [anw('Rückgabe: a')], [anw('Rückgabe: b')]),
      ]),
    },
    de: {
      title: 'Struktogramm in Python umwandeln und ausführen',
      metaTitle: 'Struktogramm in Python umwandeln und direkt ausführen',
      description:
        'Struktogramme per Klick in Python umwandeln und ausführen, im Browser oder offline in der App: wie die Übersetzung funktioniert, Eingaben, Fehler und Grenzen.',
      excerpt:
        'Ein Struktogramm ist ein Programm auf Papier. Der Editor macht daraus per Klick echten Python-Code und führt ihn aus, auch mit Eingaben.',
      keywords: ['Struktogramm in Python', 'Struktogramm Python umwandeln', 'Struktogramm ausführen', 'Struktogramm zu Code'],
      body: `
Ein Struktogramm beschreibt einen Algorithmus so genau, dass man ihn fast Zeile für Zeile in eine Programmiersprache übertragen kann. Der Editor nimmt dir diese Arbeit ab: Er wandelt jedes Struktogramm per Klick in **Python** um und kann das Programm direkt **ausführen**. So siehst du sofort, ob dein Struktogramm wirklich tut, was es soll.

## So geht es

1. Öffne ein Struktogramm, zum Beispiel das Beispiel dieses Artikels.
2. Klicke in der Werkzeugleiste auf **Python → In Python umwandeln**.
3. Links steht der erzeugte Code, rechts die Konsole. Mit **Ausführen** startet das Programm.
4. Fragt es nach Eingaben, tippst du sie direkt in die Konsole.

In den Desktop-Apps ist Python enthalten und läuft offline. Im Browser fragt der Editor beim ersten Ausführen, ob Python (Pyodide, etwa 10 MB) vom Dienst jsDelivr geladen werden darf. Danach läuft auch dort alles auf deinem Gerät, die Programme werden nirgends hingeschickt.

[[shot:python-de.webp|Struktogramm und erzeugter Python-Code mit Konsole]]

## Was wird wie übersetzt?

| Struktogramm | Python |
| --- | --- |
| \`Deklaration und Initialisierung: x als Ganzzahl = 0\` | \`x = 0\` |
| \`Einlesen: x als Ganzzahl\` | \`x = int(input(...))\` |
| \`Ausgabe: "Text " + x\` | \`print("Text " + str(x))\` |
| Verzweigung | \`if\` / \`else\` |
| Fallauswahl | \`if\` / \`elif\` oder \`match\` |
| Zählschleife | \`for i in range(...)\` |
| Schleife mit Bedingung | \`while\` |
| fußgesteuerte Schleife | \`while True\` mit \`break\` |
| Unterprogramm | \`def\` mit \`return\` |
| \`a mod b\`, \`a div b\` | \`a % b\`, \`a // b\` |
| AND, OR, NOT | \`and\`, \`or\`, \`not\` |

Der Übersetzer kennt die Formulierungen der Operatorenliste, viele freie Schreibweisen wie „Setze x auf 5“ oder „Erhöhe x um 1“ und auch Java-ähnliche Ausdrücke. Ganzzahldivision wird korrekt behandelt: Landet \`7 / 2\` in einer Ganzzahl-Variable, entsteht \`//\`.

## Ein Beispiel

Ein Sparplan: monatliche Rate, Laufzeit in Jahren, 3 % Zinsen pro Jahr.

[[diagram:zins]]

Daraus erzeugt der Editor:

[[python:zins]]

Bei Unterprogrammen entsteht eine Funktion und, damit das Programm ausführbar ist, ein Hauptteil, der die Parameter einliest und das Ergebnis ausgibt:

[[python:max]]

## Wenn etwas nicht übersetzt werden kann

Freier Text wie „Sortiere die Liste irgendwie“ lässt sich nicht automatisch übersetzen. Solche Zeilen erscheinen im Code als Kommentar mit **TODO** und als Hinweis über dem Code. Ein Klick auf den Hinweis springt zum betreffenden Kasten im Struktogramm. Das ist zugleich ein guter Test, ob eine Formulierung eindeutig genug ist.

> Fehler beim Ausführen, etwa eine Division durch 0, werden in der Konsole mit der Zeilennummer angezeigt, und die Zeile wird im Code markiert.

## Wozu ist das gut?

- **Kontrolle:** Liefert das Programm das erwartete Ergebnis, stimmt die Logik des Struktogramms.
- **Brücke zum Programmieren:** Der Code zeigt, wie Struktogramm-Elemente in einer echten Sprache aussehen.
- **Experimentieren:** Im freien Python-Editor neben dem Struktogramm kann der Code verändert und erweitert werden.

Wer Schritt für Schritt sehen möchte, was passiert, nimmt den [Schreibtischtest](/blog/tracertabelle-schreibtischtest-struktogramm). Er nutzt dieselbe Technik, zeigt aber nach jedem Element die Werte aller Variablen. Im Prüfungsmodus sind Umwandlung und Ausführung gesperrt.
`,
      faq: [
        { q: 'Kann ich ein Struktogramm in Python umwandeln?', a: 'Ja, per Klick über Python → In Python umwandeln. Der Code kann direkt ausgeführt werden.' },
        { q: 'Läuft Python auch im Browser?', a: 'Ja, nach einmaliger Zustimmung zum Laden von Python von jsDelivr. In der Desktop-App ist Python enthalten.' },
        { q: 'Was passiert mit Zeilen, die nicht übersetzt werden können?', a: 'Sie erscheinen als TODO-Kommentar und als Hinweis, der zum Kasten im Struktogramm springt.' },
      ],
    },
    en: {
      title: 'Convert a Structogram to Python and Run It',
      metaTitle: 'Structogram to Python Converter – Run It Instantly',
      description:
        'Convert structograms (Nassi-Shneiderman diagrams) to Python in one click and run them in the browser or offline in the desktop app, including input.',
      excerpt: 'The editor turns any structogram into real Python code and runs it, including input.',
      keywords: ['structogram to Python', 'Nassi-Shneiderman to Python', 'pseudocode to Python converter'],
      body: `
A structogram describes an algorithm so precisely that it can be translated almost line by line. The editor does it for you: **Python → Convert to Python** turns any structogram into Python, and **Run** executes it.

## How it works

1. Open a structogram.
2. Choose **Python → Convert to Python**.
3. The code is on the left, the console on the right. Press **Run**; input is typed straight into the console.

The desktop apps ship Python and work offline. In the browser, the editor asks once whether it may load Python (Pyodide, about 10 MB) from jsDelivr; after that everything runs on your device.

## An example

[[diagram:zins]]

[[python:zins]]

## Translation table

| Structogram | Python |
| --- | --- |
| if / else | \`if\` / \`else\` |
| case selection | \`if\` / \`elif\` or \`match\` |
| counting loop | \`for i in range(...)\` |
| pre-test loop | \`while\` |
| post-test loop | \`while True\` + \`break\` |
| subroutine | \`def\` + \`return\` |

Lines that cannot be translated become a **TODO** comment with a hint that jumps to the box. Runtime errors show the line number. Exam mode locks conversion and running.
`,
      faq: [
        { q: 'Can I run the generated code in the browser?', a: 'Yes, after a one-time consent to load Python from jsDelivr. The desktop app includes Python.' },
        { q: 'What happens with lines that cannot be translated?', a: 'They become TODO comments plus a hint that jumps to the box.' },
      ],
    },
  },

  {
    slug: 'struktogramm-in-java-uebersetzen',
    category: 'programmieren',
    date: '2026-12-11',
    example: 'java',
    related: ['struktogramm-in-csharp-uebersetzen', 'struktogramm-in-python-java-umwandeln', 'ihk-fachinformatiker-ap1-ap2-struktogramm', 'unterprogramme-und-funktionen-mit-parametern'],
    diagrams: {
      java: sg('java', 'zaehleGerade(werte als Array von Ganzzahlen)', [
        anw('Deklaration und Initialisierung: anzahl als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: n = Anzahl der Elemente des Arrays werte'),
        zaehle('Zähle i von 0 bis n - 1, Schrittweite 1', [
          wenn('werte[i] mod 2 == 0', [anw('Zuweisung: anzahl = anzahl + 1')]),
        ]),
        anw('Rückgabe: anzahl'),
      ]),
    },
    de: {
      title: 'Struktogramm in Java übersetzen (auch C#, C++, JavaScript)',
      metaTitle: 'Struktogramm in Java übersetzen – mit Tabelle',
      description:
        'Struktogramme in Java übersetzen: Datentypen, Schleifen, Verzweigungen, Fallauswahl, Arrays, Ein- und Ausgabe mit Scanner. Mit Hinweisen für C#, C++ und JavaScript.',
      excerpt:
        'Viele Ausbildungen und Studiengänge programmieren in Java. So wird aus jedem Struktogramm-Element die passende Java-Anweisung.',
      keywords: ['Struktogramm in Java', 'Struktogramm Java übersetzen', 'Struktogramm C#', 'Struktogramm JavaScript'],
      body: `
In der Schule wird oft Python programmiert, in Ausbildung und Studium dagegen häufig **Java**, **C#** oder **JavaScript**. Ein Struktogramm lässt sich in jede dieser Sprachen übertragen, denn alle kennen dieselben Grundstrukturen. Dieser Artikel zeigt die Übersetzung nach Java und weist auf die Unterschiede in verwandten Sprachen hin.

## Datentypen

Java ist **streng typisiert**: Jede Variable braucht einen festen Typ. Die Typen aus dem Struktogramm haben direkte Entsprechungen.

| Struktogramm | Java | C# | JavaScript |
| --- | --- | --- | --- |
| Ganzzahl | \`int\` | \`int\` | \`let\` (Zahl) |
| Dezimalzahl | \`double\` | \`double\` | \`let\` (Zahl) |
| Zeichenkette | \`String\` | \`string\` | \`let\` (String) |
| Zeichen | \`char\` | \`char\` | \`let\` (String) |
| Wahrheitswert | \`boolean\` | \`bool\` | \`let\` (Boolean) |
| Array von Ganzzahlen | \`int[]\` | \`int[]\` | \`let\` (Array) |

## Die Elemente

| Struktogramm | Java |
| --- | --- |
| \`Deklaration und Initialisierung: x als Ganzzahl = 0\` | \`int x = 0;\` |
| \`Zuweisung: x = x + 1\` | \`x = x + 1;\` oder \`x++;\` |
| \`Ausgabe: x\` | \`System.out.println(x);\` |
| \`Einlesen: x als Ganzzahl\` | \`int x = scanner.nextInt();\` |
| Verzweigung | \`if (bedingung) { … } else { … }\` |
| Fallauswahl | \`switch (x) { case 1: …; break; default: … }\` |
| Zählschleife \`von 0 bis n - 1\` | \`for (int i = 0; i < n; i++) { … }\` |
| Schleife mit Bedingung | \`while (bedingung) { … }\` |
| fußgesteuerte Schleife | \`do { … } while (bedingung);\` |
| \`a mod b\` | \`a % b\` |
| AND, OR, NOT | \`&&\`, \`||\`, \`!\` |
| \`Anzahl der Elemente des Arrays a\` | \`a.length\` |
| Unterprogramm mit Rückgabe | \`static int name(int p) { … return …; }\` |

> Achtung bei der Zählschleife: Im Struktogramm ist der Endwert eingeschlossen, in Java schreibt man meist \`i < n\` statt \`i <= n - 1\`. Beides ist gleichwertig.

## Ein Beispiel

[[diagram:java]]

In Java wird daraus:

\`\`\`
static int zaehleGerade(int[] werte) {
    int anzahl = 0;
    int n = werte.length;
    for (int i = 0; i <= n - 1; i++) {
        if (werte[i] % 2 == 0) {
            anzahl = anzahl + 1;
        }
    }
    return anzahl;
}
\`\`\`

Die Struktur ist identisch: Jeder Kasten wird zu einer Zeile oder einem Block in geschweiften Klammern. Die Einrückung im Struktogramm entspricht der Einrückung im Code.

## Automatisch im Editor

Du musst das nicht von Hand übersetzen: Der Editor erzeugt aus jedem Struktogramm direkt ein vollständiges Java-Programm. In der Desktop-App stellst du unter **Einstellungen → Programmiersprache** (oder beim ersten Start) **Java** ein. Danach heißt der Menüpunkt **Java → In Java umwandeln**. Der Code steht in einer Datei **Main.java**, mit \`Scanner\` für Eingaben und einer \`main\`-Methode, die das Ergebnis ausgibt. Aus dem Beispiel oben wird:

[[java:java]]

Die Übersetzung geht direkt vom Struktogramm aus und nicht über Python. Deshalb funktionieren die deutschen und englischen Operatoren und deine eigenen Operatoren genauso. Stellen, die sich nicht übersetzen lassen, erscheinen als \`// TODO\`-Kommentar mit einem Hinweis, der zum Kasten springt. Mit **Ausführen** wird das Programm übersetzt (\`javac\`) und gestartet; dafür braucht die App ein JDK ab Version 11. Findet sie keins, bietet sie **Java herunterladen** an (Temurin von Adoptium, nur nach deiner Zustimmung, mit Prüfsumme). Im Browser gibt es die Java-Umwandlung nicht, dort bleibt es bei Python. Im Prüfungsmodus sind Umwandlung und Ausführung gesperrt.

## Eingaben mit Scanner

Für Eingaben von der Tastatur braucht Java einen \`Scanner\`, der einmal am Anfang angelegt wird:

\`\`\`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        int zahl = scanner.nextInt();
        System.out.println(zahl * 2);
    }
}
\`\`\`

In C# heißt das Gegenstück \`int.Parse(Console.ReadLine())\` (mehr dazu in [Struktogramm in C# übersetzen](/blog/struktogramm-in-csharp-uebersetzen)), in JavaScript im Browser \`prompt()\`.

## Unterschiede zu Python

Der Editor erzeugt aus jedem Struktogramm automatisch Python-Code (siehe [Struktogramm in Python umwandeln](/blog/struktogramm-in-python-java-umwandeln)). Wer Java lernt, kann diesen Code als Zwischenschritt nutzen. Die wichtigsten Unterschiede:

- Java braucht **Typen**, **Semikolons** und **geschweifte Klammern**, Python Einrückung und Doppelpunkte.
- In Java steht jedes Programm in einer **Klasse** mit einer \`main\`-Methode.
- Die Division zweier \`int\`-Werte schneidet in Java immer ab, genau wie in der Operatorenliste.

## Typische Fehler beim Übertragen

- **\`=\` statt \`==\` in Bedingungen:** In Java ein Compilerfehler oder ein Logikfehler.
- **\`break\` in switch vergessen:** Ohne \`break\` läuft Java in den nächsten Fall weiter.
- **Strings mit \`==\` vergleichen:** In Java vergleicht man Texte mit \`equals\`.
`,
      faq: [
        { q: 'Wie übersetze ich eine Zählschleife nach Java?', a: 'Als for-Schleife: for (int i = 0; i < n; i++). Der Endwert im Struktogramm ist eingeschlossen.' },
        { q: 'Wie lese ich in Java eine Zahl ein?', a: 'Mit einem Scanner: int x = scanner.nextInt();' },
        { q: 'Was wird aus „mod“ in Java?', a: 'Der Operator %, zum Beispiel a % b.' },
        { q: 'Kann der Editor ein Struktogramm automatisch in Java umwandeln?', a: 'Ja, in der Desktop-App: Einstellungen → Programmiersprache → Java, dann Java → In Java umwandeln. Der Code kann direkt ausgeführt werden (JDK ab Version 11 nötig).' },
      ],
    },
    en: {
      title: 'Convert a Structogram to Java (and Run It)',
      metaTitle: 'Structogram to Java Converter – Main.java in One Click',
      description:
        'Turn a structogram (Nassi-Shneiderman diagram) into a complete Java program, Main.java with Scanner input, and run it in the desktop app. Data types, loops, arrays.',
      excerpt: 'The desktop app turns any structogram into a Java program and runs it, with input and error messages.',
      keywords: ['structogram to Java', 'Nassi-Shneiderman to Java', 'struktogramm java converter'],
      body: `
Many courses and apprenticeships program in **Java**. A structogram maps onto it almost one to one, because both know the same basic structures. The desktop app does the translation for you.

## How to use it

1. In the desktop app choose **Settings → Programming language → Java** (the app also asks on first start).
2. Open a structogram and choose **Java → Convert to Java**.
3. The code appears in a file called **Main.java**. Press **Run**; input is typed straight into the console.

Running needs a JDK, version 11 or newer. If the app finds none, it offers **Download Java** (Temurin from Adoptium, only after you agree, checked with a checksum). The browser version only converts to Python.

## An example

[[diagram:java]]

[[java:java]]

## Data types

| Structogram | Java |
| --- | --- |
| Integer | \`int\` |
| Real | \`double\` |
| String | \`String\` |
| Character | \`char\` |
| Boolean | \`boolean\` |
| Array of integers | \`int[]\` |

## Good to know

- The translation goes straight from the structogram, not through Python, so German, English and your own operators all work.
- Lines that cannot be translated become a \`// TODO\` comment with a hint that jumps to the box.
- Compile errors are shown with the line number; the line is marked in the code.
- Exam mode locks conversion and running.
`,
      faq: [
        { q: 'Can the editor convert a structogram to Java automatically?', a: 'Yes, in the desktop app: Settings → Programming language → Java, then Java → Convert to Java.' },
        { q: 'Do I need Java installed to run the code?', a: 'You need a JDK 11 or newer. If there is none, the app offers to download one after you agree.' },
      ],
    },
  },

  {
    slug: 'struktogramm-in-csharp-uebersetzen',
    category: 'programmieren',
    date: '2026-12-16',
    example: 'csharp',
    related: ['struktogramm-in-java-uebersetzen', 'struktogramm-in-python-java-umwandeln', 'unterprogramme-und-funktionen-mit-parametern'],
    diagrams: {
      csharp: sg('csharp', 'zaehleGerade(werte als Array von Ganzzahlen)', [
        anw('Deklaration und Initialisierung: anzahl als Ganzzahl = 0'),
        anw('Deklaration und Initialisierung: n = Anzahl der Elemente des Arrays werte'),
        zaehle('Zähle i von 0 bis n - 1, Schrittweite 1', [
          wenn('werte[i] mod 2 == 0', [anw('Zuweisung: anzahl = anzahl + 1')]),
        ]),
        anw('Rückgabe: anzahl'),
      ]),
    },
    de: {
      title: 'Struktogramm in C# übersetzen und ausführen',
      metaTitle: 'Struktogramm in C# übersetzen – Program.cs in einem Klick',
      description:
        'Struktogramme in C# umwandeln: Datentypen, Schleifen, Verzweigungen, Arrays, Ein- und Ausgabe. Die Desktop-App erzeugt Program.cs und führt es mit dem .NET SDK aus.',
      excerpt:
        'Aus jedem Struktogramm wird per Klick ein vollständiges C#-Programm, das sich direkt ausführen lässt.',
      keywords: ['Struktogramm in C#', 'Struktogramm C# übersetzen', 'Nassi-Shneiderman C#', 'Struktogramm .NET'],
      body: `
C# ist in Ausbildung, Studium und Spieleentwicklung (zum Beispiel mit Unity) weit verbreitet. Es kennt dieselben Grundstrukturen wie ein Struktogramm: Folge, Verzweigung, Schleife und Unterprogramm. Die Desktop-App wandelt jedes Struktogramm deshalb direkt in ein vollständiges C#-Programm um und führt es auf Wunsch aus.

## So gehst du vor

1. Wähle in der Desktop-App **Einstellungen → Programmiersprache → C#** (die App fragt auch beim ersten Start).
2. Öffne ein Struktogramm und wähle **C# → In C# umwandeln**.
3. Der Code steht in einer Datei **Program.cs**. Mit **Ausführen** wird er übersetzt und gestartet; Eingaben tippst du direkt in die Konsole.

Auch der **C#-Editor** neben dem Struktogramm funktioniert wie bei den anderen Sprachen. Dein Code wird mit dem Projekt gespeichert.

## Ein Beispiel

[[diagram:csharp]]

Daraus erzeugt der Editor:

[[csharp:csharp]]

Die Übersetzung geht direkt vom Struktogramm aus. Deshalb funktionieren die deutschen und englischen Operatoren und deine eigenen Operatoren genauso. Stellen, die sich nicht übersetzen lassen, erscheinen als \`// TODO\`-Kommentar mit einem Hinweis, der zum Kasten springt.

## Datentypen und Elemente

| Struktogramm | C# |
| --- | --- |
| Ganzzahl | \`int\` |
| Dezimalzahl | \`double\` |
| Zeichenkette | \`string\` |
| Zeichen | \`char\` |
| Wahrheitswert | \`bool\` |
| Array von Ganzzahlen | \`int[]\` |
| \`Ausgabe: x\` | \`Console.WriteLine(x);\` |
| \`Einlesen: x als Ganzzahl\` | \`int x = int.Parse(Console.ReadLine());\` |
| Zählschleife \`von 0 bis n - 1\` | \`for (int i = 0; i <= n - 1; i++) { … }\` |
| Verzweigung | \`if (bedingung) { … } else { … }\` |
| \`a mod b\` | \`a % b\` |
| \`Anzahl der Elemente des Arrays a\` | \`a.Length\` (bei Listen \`.Count\`) |
| Unterprogramm mit Rückgabe | \`static int Name(int p) { … return …; }\` |

## .NET SDK und Ausführen

Zum Ausführen braucht die App das **.NET SDK ab Version 6**. Findet sie keins auf deinem Rechner, bietet sie **.NET SDK herunterladen** an. Das passiert nur nach deiner Zustimmung: Die App lädt das Paket von Microsoft (rund 230 MB), prüft die Prüfsumme und legt es nur in ihrem eigenen Datenordner ab. Dein Programm und deine Eingaben werden nicht übertragen. In den Einstellungen kannst du das heruntergeladene .NET wieder entfernen.

Das erste Übersetzen dauert ein paar Sekunden, weil das SDK ein ganzes Projekt baut. Compilerfehler erscheinen mit Zeilennummer, die Zeile wird im Code markiert.

Im Browser gibt es die C#-Umwandlung nicht, dort stehen Python und JavaScript zur Verfügung. Die Prüfungsversion lädt nichts herunter; im Prüfungsmodus sind Umwandlung und Ausführung gesperrt, genau wie bei Python.

## Unterschiede zu Java und Python

- C# schreibt Methodennamen und Eigenschaften üblicherweise groß: \`Console.WriteLine\`, \`Math.Sqrt\`, \`.Length\`.
- Texte heißen \`string\` und Wahrheitswerte \`bool\`, beides klein geschrieben.
- Die Division zweier \`int\`-Werte schneidet auch in C# ab, wie in Java und in der Operatorenliste.
- Zahlen werden mit Punkt als Dezimaltrenner ausgegeben, unabhängig von der Sprache deines Rechners.
- Listen heißen \`List<int>\`, der Zugriff läuft über \`liste[i]\`.

## Typische Fehler beim Übertragen

- **\`=\` statt \`==\` in Bedingungen:** In C# ein Compilerfehler oder ein Logikfehler.
- **Text mit Zahl vergleichen:** Eingaben kommen immer als Text und müssen mit \`int.Parse\` umgewandelt werden.
- **Fehlendes \`using\`:** Für Listen und \`Select\` braucht C# \`using System.Collections.Generic;\` und \`using System.Linq;\`. Der Editor setzt sie für dich.
`,
      faq: [
        { q: 'Kann der Editor ein Struktogramm automatisch in C# umwandeln?', a: 'Ja, in der Desktop-App: Einstellungen → Programmiersprache → C#, dann C# → In C# umwandeln. Der Code liegt in Program.cs und lässt sich direkt ausführen.' },
        { q: 'Was brauche ich, um das C#-Programm auszuführen?', a: 'Das .NET SDK ab Version 6. Findet die App keins, bietet sie nach deiner Zustimmung den Download von Microsoft an.' },
        { q: 'Wie lese ich in C# eine Zahl ein?', a: 'Mit int x = int.Parse(Console.ReadLine());' },
        { q: 'Gibt es die C#-Umwandlung im Browser?', a: 'Nein, nur in der Desktop-App. Im Browser stehen Python und JavaScript zur Verfügung.' },
      ],
    },
    en: {
      title: 'Convert a Structogram to C# (and Run It)',
      metaTitle: 'Structogram to C# Converter – Program.cs in One Click',
      description:
        'Turn a structogram (Nassi-Shneiderman diagram) into a complete C# program, Program.cs with Console input, and run it in the desktop app with the .NET SDK.',
      excerpt: 'The desktop app turns any structogram into a C# program and runs it, with input and error messages.',
      keywords: ['structogram to C#', 'Nassi-Shneiderman to C#', 'structogram dotnet'],
      body: `
C# is widely used in apprenticeships, university courses and game development (for example with Unity). It knows the same basic structures as a structogram: sequence, branch, loop and subroutine. The desktop app therefore converts every structogram straight into a complete C# program and can run it.

## How to use it

1. In the desktop app choose **Settings → Programming language → C#** (the app also asks on first start).
2. Open a structogram and choose **C# → Convert to C#**.
3. The code appears in a file called **Program.cs**. Press **Run**; input is typed straight into the console.

The **C# editor** next to the structogram works like the other languages, and your code is saved with the project.

## An example

[[diagram:csharp]]

The editor produces:

[[csharp:csharp]]

## Data types and elements

| Structogram | C# |
| --- | --- |
| Integer | \`int\` |
| Real | \`double\` |
| String | \`string\` |
| Character | \`char\` |
| Boolean | \`bool\` |
| Array of integers | \`int[]\` |
| Output | \`Console.WriteLine(x);\` |
| Input | \`int x = int.Parse(Console.ReadLine());\` |

## The .NET SDK

Running needs the **.NET SDK, version 6 or newer**. If the app finds none, it offers **Download the .NET SDK**. That only happens after you agree: the app fetches the package from Microsoft (about 230 MB), verifies the checksum and stores it in its own data folder. Your program and input are not sent anywhere. You can remove the downloaded .NET in the settings.

The first build takes a few seconds because the SDK builds a whole project. Compiler errors are shown with the line number and the line is marked in the code.

The browser version does not convert to C#; Python and JavaScript are available there. The exam edition downloads nothing, and exam mode locks conversion and running just like Python.

## Good to know

- The translation goes straight from the structogram, so German, English and your own operators all work.
- Lines that cannot be translated become a \`// TODO\` comment with a hint that jumps to the box.
- Dividing two \`int\` values truncates in C#, as in Java.
- Numbers always print with a decimal point, whatever the language of your computer.
`,
      faq: [
        { q: 'Can the editor convert a structogram to C# automatically?', a: 'Yes, in the desktop app: Settings → Programming language → C#, then C# → Convert to C#.' },
        { q: 'What do I need to run the C# code?', a: 'The .NET SDK, version 6 or newer. If there is none, the app offers to download it from Microsoft after you agree.' },
      ],
    },
  },

  {
    slug: 'struktogramm-exportieren-svg-png-pdf-word',
    category: 'programmieren',
    date: '2026-12-11',
    example: 'export',
    related: ['struktogramm-fuer-lehrkraefte-arbeitsblaetter', 'daten-austausch-24h-share-links-schule', 'structorizer-nsd-dateien-konvertieren-oeffnen'],
    diagrams: {
      export: sg('export', 'ampel(farbe als Zeichenkette)', [
        wenn('farbe == "grün"', [anw('Ausgabe: "fahren"')], [
          wenn('farbe == "gelb"', [anw('Ausgabe: "bremsen"')], [anw('Ausgabe: "halten"')]),
        ]),
      ]),
    },
    de: {
      title: 'Struktogramme exportieren: Word, PowerPoint, LaTeX und PDF',
      metaTitle: 'Struktogramm exportieren: SVG, PNG, PDF, Word, LaTeX',
      description:
        'Struktogramme als SVG, PNG oder PDF exportieren, in Word, PowerPoint und LaTeX einfügen, drucken und die passenden Dateiformate .stgp, .stgr und .nsd.',
      excerpt:
        'Welches Format für welchen Zweck? So kommen Struktogramme scharf in Word, PowerPoint, LaTeX und auf Papier.',
      keywords: ['Struktogramm exportieren', 'Struktogramm Word', 'Struktogramm PDF', 'Struktogramm LaTeX'],
      body: `
Ein Struktogramm soll selten nur im Editor bleiben. Es kommt in Hausaufgaben, Referate, Arbeitsblätter, Abschlussarbeiten oder auf den Drucker. Je nach Ziel ist ein anderes Format das richtige. Alle Exporte findest du in der Werkzeugleiste unter **Exportieren** und im Menü **Datei**.

## Die Formate im Überblick

| Format | Eigenschaften | Ideal für |
| --- | --- | --- |
| **SVG** | Vektorgrafik, beliebig skalierbar, kleine Datei | LaTeX, Webseiten, Grafikprogramme |
| **PNG 1x** | Pixelbild in Bildschirmgröße | E-Mail, Chat |
| **PNG 2x / 3x** | Pixelbild in hoher Auflösung | Word, PowerPoint, Druck |
| **PDF** | druckfertig, Vektor | Abgabe, Archiv, Druck |
| **Zwischenablage** | direkt einfügen | Word, PowerPoint, OneNote |

[[diagram:export]]

## Word und PowerPoint

Am schnellsten geht es über die **Zwischenablage**: Exportieren → In Zwischenablage kopieren, dann in Word mit Strg+V einfügen. Alternativ ein **PNG in 2- oder 3-facher Auflösung** speichern und über Einfügen → Bild einbinden. Die höhere Auflösung sorgt dafür, dass Schrift und Linien auch im Ausdruck scharf bleiben.

> Ziehe ein eingefügtes Struktogramm in Word nicht größer als nötig. Wird es zu breit, wähle lieber im Editor eine schmalere Fensterbreite, dann bricht der Text in den Kästen um.

## LaTeX

Für LaTeX eignet sich **PDF** oder **SVG**. Ein PDF wird direkt mit \`\\includegraphics\` eingebunden:

\`\`\`
\\begin{figure}[h]
  \\centering
  \\includegraphics[width=0.8\\textwidth]{ampel.pdf}
  \\caption{Struktogramm der Ampelsteuerung}
\\end{figure}
\`\`\`

SVG-Dateien benötigen das Paket \`svg\` und Inkscape. Als Vektorformate bleiben beide bei jeder Größe gestochen scharf.

## Drucken

Über **Datei → Drucken** lassen sich ein oder mehrere Struktogramme direkt drucken oder als PDF speichern. In der Druckvorschau stellst du Seitenformat, Ausrichtung und Skalierung ein. Der Druck ist immer schwarz auf weiß, auch wenn du im Dunkelmodus arbeitest.

## Die eigenen Dateiformate

Zum Weiterbearbeiten speicherst du nicht als Bild, sondern im Dateiformat des Editors:

- **.stgp** speichert ein ganzes **Projekt** mit allen Struktogrammen, ihrer Anordnung und dem Python-Editor-Inhalt.
- **.stgr** speichert ein **einzelnes Struktogramm**.
- **.nsd** ist das Format des Structorizers. Damit tauschst du Struktogramme mit Leuten aus, die noch diesen Editor nutzen (siehe [Structorizer-Dateien](/blog/structorizer-nsd-dateien-konvertieren-oeffnen)).

Mit **Strg+S** wird das Projekt gespeichert, bei Cloud-Projekten direkt in die Cloud.

## Hintergrund und Aussehen

Beim Export ist der Hintergrund weiß, damit das Struktogramm auf jedem Papier und in jedem Dokument gut aussieht. Schriftart, Schriftgröße und Farben einzelner Elemente kannst du in den Einstellungen und über das Kontextmenü eines Kastens anpassen. Das exportierte Bild entspricht dann genau dem, was du siehst.
`,
      faq: [
        { q: 'Wie füge ich ein Struktogramm in Word ein?', a: 'Über die Zwischenablage oder als PNG in 2- oder 3-facher Auflösung.' },
        { q: 'Welches Format eignet sich für LaTeX?', a: 'PDF oder SVG, beide sind verlustfrei skalierbar.' },
        { q: 'Was ist der Unterschied zwischen .stgp und .stgr?', a: '.stgp speichert ein ganzes Projekt mit mehreren Struktogrammen, .stgr ein einzelnes Struktogramm.' },
      ],
    },
  },

  {
    slug: 'eigene-operatoren-mit-platzhaltern-pseudocode',
    category: 'programmieren',
    date: '2026-12-11',
    example: 'eigen',
    related: ['informatik-abi-baden-wuerttemberg-operatoren', 'pseudocode-styles-ocr-edexcel-ap-csp-ib', 'struktogramm-fuer-lehrkraefte-arbeitsblaetter'],
    diagrams: {
      eigen: sg('eigen', 'hochzaehlen', [
        anw('Setze summe auf 0'),
        zaehle('Zähle i von 1 bis 5, Schrittweite 1', [anw('Erhöhe summe um i')]),
        anw('Ausgabe: summe'),
      ]),
    },
    de: {
      title: 'Eigene Operatoren mit Platzhaltern anlegen',
      metaTitle: 'Eigene Operatoren mit Platzhaltern im Struktogramm',
      description:
        'Eigene Formulierungen für Struktogramme anlegen: Vorlagen mit Platzhaltern wie {name} und {value}, Bedeutung zuordnen, Vorschläge und Python-Umwandlung nutzen.',
      excerpt:
        'Deine Schule schreibt „Setze x auf 5“ statt „Zuweisung: x = 5“? Mit eigenen Operatoren versteht der Editor jede Schreibweise.',
      keywords: ['eigene Operatoren', 'Struktogramm Schreibweise anpassen', 'Pseudocode Vorlage', 'Platzhalter Struktogramm'],
      body: `
Nicht jede Schule verwendet die Operatorenliste aus Baden-Württemberg. Manche schreiben „Setze x auf 5“, andere „x ← 5“, wieder andere „Gib x aus“. Mit **eigenen Operatoren** bringst du dem Editor deine Schreibweise bei. Danach erscheint sie als Vorschlag beim Tippen, und alle Funktionen, die Texte verstehen müssen, kommen damit zurecht: Variablen-Erkennung, Hinweise, Python-Umwandlung und Schreibtischtest.

## Aufbau eines eigenen Operators

Ein eigener Operator besteht aus zwei Teilen:

1. Einer **Vorlage** mit festem Text und **Platzhaltern** in geschweiften Klammern, zum Beispiel \`Setze {name} auf {value}\`.
2. Einer **Bedeutung**: Was tut diese Zeile? Etwa eine Zuweisung.

Die Bedeutung sagt dem Editor, wie er die Zeile verstehen soll. Intern wird „Setze summe auf 0“ dann genauso behandelt wie „Zuweisung: summe = 0“.

## Die Platzhalter

| Platzhalter | steht für |
| --- | --- |
| \`{name}\` | einen Variablennamen |
| \`{type}\` | einen Datentyp |
| \`{value}\` | einen Wert oder Ausdruck |
| \`{function}\` | den Namen eines Unterprogramms |
| \`{arguments}\` | die Werte beim Aufruf |

## Die Bedeutungen

| Bedeutung | braucht | Beispielvorlage |
| --- | --- | --- |
| Deklaration | name, optional type | \`Lege {name} als {type} an\` |
| Initialisierung | name, value | \`Starte {name} mit {value}\` |
| Deklaration und Initialisierung | name, value, optional type | \`Neue Variable {name} = {value}\` |
| Zuweisung | name, value | \`Setze {name} auf {value}\` |
| Einlesen | name, optional type | \`Lies {name} ein\` |
| Ausgabe | value | \`Gib {value} aus\` |
| Rückgabe | value | \`Gib {value} zurück\` |
| Aufruf | function, optional arguments | \`Rufe {function} mit {arguments} auf\` |

## So legst du einen an

1. Öffne die **Operatoren-Leiste** über die Werkzeugleiste.
2. Klicke auf **+ Neu**.
3. Gib die Vorlage ein, zum Beispiel \`Gib {value} aus\`, und wähle die Bedeutung **Ausgabe**.
4. Speichern. Ab sofort schlägt der Editor „Gib … aus“ vor, sobald du „Gib“ tippst.

Der Editor prüft die Vorlage beim Anlegen: Fehlt ein nötiger Platzhalter oder stehen zwei Platzhalter direkt hintereinander, erscheint ein Hinweis.

> Eigene Operatoren funktionieren auf Deutsch und auf Englisch. Die eingebauten Vorschläge der Operatorenliste gibt es dagegen nur bei deutscher Oberfläche.

## Ein Beispiel

Das folgende Struktogramm nutzt freie Formulierungen, die der Editor ohnehin versteht. Mit eigenen Operatoren lassen sich beliebige weitere hinzufügen.

[[diagram:eigen]]

[[python:eigen]]

## Fertige Listen

Für englischsprachige Prüfungen gibt es fertige Listen mit den Formulierungen von Cambridge, AQA, OCR, Edexcel, AP CSP und IB. Sie lassen sich mit einem Klick laden. Mehr dazu unter [Pseudocode-Stile](/blog/pseudocode-styles-ocr-edexcel-ap-csp-ib).

## Teilen mit der Klasse

Eigene Operatoren werden in den Einstellungen des jeweiligen Geräts gespeichert. Damit die ganze Klasse dieselben Formulierungen nutzt, gibt die Lehrkraft die Vorlagen am besten als kurze Liste aus, die alle einmal anlegen. Im Prüfungsmodus sind Vorschläge ausgeschaltet, die Formulierungen bleiben aber gültig.
`,
      faq: [
        { q: 'Was sind eigene Operatoren?', a: 'Vorlagen mit Platzhaltern wie „Setze {name} auf {value}“, denen eine Bedeutung zugeordnet ist.' },
        { q: 'Funktioniert die Python-Umwandlung mit eigenen Operatoren?', a: 'Ja, die Zeilen werden entsprechend ihrer Bedeutung übersetzt.' },
        { q: 'Gibt es eigene Operatoren auch auf Englisch?', a: 'Ja, sie funktionieren in beiden Sprachen.' },
      ],
    },
  },

  {
    slug: 'pseudocode-styles-ocr-edexcel-ap-csp-ib',
    category: 'programmieren',
    date: '2026-12-11',
    example: 'cambridge',
    related: ['eigene-operatoren-mit-platzhaltern-pseudocode', 'struktogramm-vs-pseudocode-vergleich', 'was-ist-ein-struktogramm-din-66261'],
    diagrams: {
      cambridge: sg('cambridge', 'countUp', [
        anw('total ← 0'),
        anw('INPUT limit'),
        solange('WHILE total < limit', [anw('total ← total + 1')]),
        anw('OUTPUT total'),
      ]),
    },
    de: {
      title: 'Pseudocode-Stile: Cambridge, AQA, OCR, Edexcel, AP CSP und IB',
      metaTitle: 'Pseudocode-Stile im Struktogramm: Cambridge, AQA, OCR',
      description:
        'Struktogramme mit englischem Prüfungs-Pseudocode: fertige Listen für Cambridge, AQA, OCR, Edexcel, AP Computer Science Principles und IB im Vergleich.',
      excerpt:
        'Für Englischunterricht, bilinguale Klassen und Prüfungen im Ausland: fertige Pseudocode-Listen der großen Prüfungsbehörden.',
      keywords: ['Pseudocode Cambridge', 'AQA Pseudocode', 'OCR Pseudocode', 'Pseudocode Struktogramm Englisch'],
      body: `
In englischsprachigen Ländern werden Algorithmen in Prüfungen meist als **Pseudocode** geschrieben, und jede Prüfungsbehörde hat dafür ihren eigenen Stil. Für bilinguale Klassen, internationale Schulen und alle, die eine Prüfung wie IGCSE, GCSE, A-Level, AP oder IB ablegen, bringt der Editor **fertige Listen** dieser Stile mit.

## Die Stile im Vergleich

| | Zuweisung | Ausgabe | Schleife |
| --- | --- | --- | --- |
| Plain English | \`set x to 5\` | \`display x\` | \`repeat while …\` |
| Cambridge (IGCSE, A-Level) | \`x ← 5\` | \`OUTPUT x\` | \`WHILE … ENDWHILE\` |
| AQA (GCSE) | \`x ← 5\` | \`OUTPUT x\` | \`WHILE … ENDWHILE\` |
| OCR / Edexcel | \`x = 5\` | \`print(x)\` | \`while … endwhile\` |
| AP CSP | \`x ← 5\` | \`DISPLAY(x)\` | \`REPEAT UNTIL(…)\` |
| IB | \`X = 5\` | \`output X\` | \`loop while …\` |

Die Unterschiede wirken klein, werden in Prüfungen aber genau beachtet. Cambridge verlangt etwa \`DECLARE x : INTEGER\` mit Doppelpunkt, AP CSP schreibt Prozeduren als \`PROCEDURE name(p)\`.

## Ein Beispiel im Cambridge-Stil

[[diagram:cambridge]]

Das Struktogramm sieht aus wie jedes andere, nur die Texte folgen dem Stil der Prüfungsbehörde. Ist die Cambridge-Liste geladen, erkennt der Editor Zuweisungen mit Pfeil, \`INPUT\`, \`OUTPUT\` und \`DECLARE\` als echte Anweisungen. Dadurch funktionieren Variablen-Erkennung, Hinweise, Schreibtischtest und die Umwandlung in Python genauso wie mit der deutschen Operatorenliste. Für eine Deklaration schreibst du im Cambridge-Stil zum Beispiel \`DECLARE total : INTEGER\` mit Doppelpunkt zwischen Name und Typ.

## So lädst du eine Liste

1. Stelle die Sprache der Oberfläche auf **Englisch**.
2. Öffne die **Operatoren-Leiste** und wähle den gewünschten Stil.
3. Die Formulierungen erscheinen als Vorschläge beim Tippen.

> Die Listen sind als [eigene Operatoren](/blog/eigene-operatoren-mit-platzhaltern-pseudocode) umgesetzt. Du kannst sie also an deinen Unterricht anpassen und erweitern.

## Struktogramm oder Pseudocode?

In Großbritannien und den USA werden Struktogramme seltener gezeichnet als in Deutschland, Flussdiagramme und Pseudocode sind verbreiteter. Ein Struktogramm mit Pseudocode-Texten verbindet beides: Die Struktur ist sichtbar, und die Formulierungen entsprechen genau dem, was in der Prüfung geschrieben werden muss. Viele Lernende planen so den Algorithmus und schreiben ihn danach als reinen Text ab.

## Für deutsche Schulen

Bilingualer Informatikunterricht profitiert davon, dass Fachbegriffe auf Englisch geübt werden, ohne die vertraute Struktogramm-Darstellung aufzugeben. Die Oberfläche lässt sich jederzeit zwischen Deutsch und Englisch umschalten.
`,
      faq: [
        { q: 'Welche Pseudocode-Stile werden unterstützt?', a: 'Plain English, Cambridge, AQA, OCR/Edexcel, AP CSP und IB.' },
        { q: 'Wie aktiviere ich einen Stil?', a: 'Oberfläche auf Englisch stellen und in der Operatoren-Leiste den Stil wählen.' },
        { q: 'Kann ich die Listen anpassen?', a: 'Ja, sie sind als eigene Operatoren umgesetzt und lassen sich bearbeiten und erweitern.' },
      ],
    },
    en: {
      title: 'Pseudocode Styles: Cambridge, AQA, OCR, Edexcel, AP CSP and IB',
      metaTitle: 'Pseudocode Styles for Structograms: Cambridge, AQA, OCR',
      description:
        'Draw structograms with exam-board pseudocode: ready-made lists for Cambridge, AQA, OCR, Edexcel, AP Computer Science Principles and IB, compared.',
      excerpt: 'Ready-made pseudocode lists of the big exam boards, as suggestions while you type.',
      keywords: ['Cambridge pseudocode', 'AQA pseudocode', 'OCR pseudocode', 'AP CSP pseudocode', 'IB pseudocode'],
      body: `
Every exam board has its own **pseudocode** style. The editor ships **ready-made lists** for the big ones, so the suggestions you get while typing match exactly what your exam expects.

## The styles compared

| | Assignment | Output | Loop |
| --- | --- | --- | --- |
| Plain English | \`set x to 5\` | \`display x\` | \`repeat while …\` |
| Cambridge (IGCSE, A Level) | \`x ← 5\` | \`OUTPUT x\` | \`WHILE … ENDWHILE\` |
| AQA (GCSE) | \`x ← 5\` | \`OUTPUT x\` | \`WHILE … ENDWHILE\` |
| OCR / Edexcel | \`x = 5\` | \`print(x)\` | \`while … endwhile\` |
| AP CSP | \`x ← 5\` | \`DISPLAY(x)\` | \`REPEAT UNTIL(…)\` |
| IB | \`X = 5\` | \`output X\` | \`loop while …\` |

## A Cambridge-style example

[[diagram:cambridge]]

With the Cambridge list loaded, the editor understands arrow assignments, \`INPUT\`, \`OUTPUT\` and \`DECLARE\`, tracks the variables and converts the structogram to Python.

## How to load a list

1. Switch the interface to **English**.
2. Open the **operator panel** and pick a style.
3. Its phrases appear as suggestions while you type.

The lists are built as custom operators with placeholders, so teachers can adapt and extend them.

## Structogram or pseudocode?

Structograms are less common in the UK and US than flowcharts and plain pseudocode. A structogram with exam-board wording combines both: the structure is visible, and every line is exactly what you would write in the exam. Many students plan with the structogram and then copy the text.
`,
      faq: [
        { q: 'Which pseudocode styles are included?', a: 'Plain English, Cambridge, AQA, OCR/Edexcel, AP CSP and IB.' },
        { q: 'Can I edit the lists?', a: 'Yes, they are custom operators you can change and extend.' },
      ],
    },
  },

  {
    slug: 'daten-austausch-24h-share-links-schule',
    category: 'programmieren',
    date: '2026-12-11',
    example: 'teilen',
    related: ['struktogramm-auf-dem-ipad-und-tablet', 'struktogramm-fuer-lehrkraefte-arbeitsblaetter', 'struktogramm-exportieren-svg-png-pdf-word'],
    diagrams: {
      teilen: sg('teilen', 'hausaufgabe', [
        anw('Einlesen: n als Ganzzahl'),
        anw('Deklaration und Initialisierung: summe als Ganzzahl = 0'),
        zaehle('Zähle i von 1 bis n, Schrittweite 1', [anw('Zuweisung: summe = summe + i * i')]),
        auf('Aufruf: zeigeErgebnis(summe)'),
      ]),
      zeige: sg('zeige', 'zeigeErgebnis(wert als Ganzzahl)', [anw('Ausgabe: "Ergebnis: " + wert')]),
    },
    de: {
      title: 'Struktogramme teilen: Link und Cloud zwischen Schule und Zuhause',
      metaTitle: 'Struktogramme teilen: Link und Cloud für die Schule',
      description:
        'Struktogramme zwischen Schule und Zuhause austauschen: verschlüsselter 24-Stunden-Link ohne Konto, Dateien und die freiwillige Best-Tools Cloud mit Ordnern.',
      excerpt:
        'In der Schule angefangen, zu Hause weitermachen: per Link ohne Konto, als Datei oder über die freiwillige Cloud.',
      keywords: ['Struktogramm teilen', 'Struktogramm Link', 'Struktogramm Cloud', 'Struktogramm speichern online'],
      body: `
Eine Aufgabe wird im Unterricht begonnen und zu Hause fertiggestellt. Eine Lehrkraft verteilt eine Musterlösung. Eine Gruppe arbeitet gemeinsam an einem Projekt. Für den Austausch von Struktogrammen gibt es **drei Wege**, vom schnellen Link bis zur dauerhaften Ablage.

## Weg 1: Teilen-Link (24 Stunden, ohne Konto)

Über **Datei → Link zum Teilen erstellen** entsteht mit einem Klick ein Link, der in der Zwischenablage landet. Wer ihn öffnet, sieht das Projekt im Browser und kann es bearbeiten und speichern.

- **Kein Konto nötig**, weder zum Erstellen noch zum Öffnen.
- **Verschlüsselt:** Das Projekt wird auf deinem Gerät verschlüsselt, bevor es hochgeladen wird. Der Schlüssel steht nur im Link selbst, der Server kann den Inhalt nicht lesen.
- **24 Stunden gültig:** Danach wird das Projekt automatisch gelöscht.

Ideal für Hausaufgaben, Gruppenarbeit und schnelle Hilfe. Weil der Link nach einem Tag verfällt, eignet er sich nicht als Ablage.

## Weg 2: Dateien

Projekte lassen sich als **.stgp**-Datei speichern und über jeden Weg austauschen: USB-Stick, E-Mail, Lernplattform, Schulcloud. Das ist dauerhaft und unabhängig von jedem Dienst. Einzelne Struktogramme gehen auch als **.stgr**. Details zu den Formaten stehen unter [Exportieren](/blog/struktogramm-exportieren-svg-png-pdf-word).

## Weg 3: Best-Tools Cloud (freiwillig)

Wer regelmäßig an verschiedenen Geräten arbeitet, kann ein kostenloses Konto in der **Best-Tools Cloud** anlegen. Dann:

- öffnest und speicherst du Projekte über ein **Explorer-Fenster** mit Ordnern,
- speichert **Strg+S** Cloud-Projekte direkt in die Cloud,
- kann **automatisches Speichern** eingeschaltet werden (schonend: höchstens alle zwei Minuten und nur bei Änderungen),
- zeigt der Startbildschirm die **zuletzt geöffneten Cloud-Projekte**,
- erkennt der Editor **Konflikte**, wenn dasselbe Projekt auf zwei Geräten geändert wurde.

Die Cloud bietet 20 MB kostenlosen Speicher auf Servern in Deutschland. Sie ist **freiwillig**: Ohne Konto funktioniert alles wie bisher. Wichtig zu wissen: Die Cloud ist kein garantiert sicherer Speicher, und ein vergessenes Passwort kann nicht zurückgesetzt werden. Wichtige Projekte solltest du zusätzlich als Datei sichern.

> Im Prüfungsmodus ist die Cloud nicht erreichbar, die Prüfungsversion hat gar keine Internetverbindung.

## Ein Beispielprojekt

Ein Projekt kann mehrere Struktogramme enthalten, etwa ein Hauptprogramm und ein Unterprogramm. Beim Teilen werden alle gemeinsam übertragen.

[[diagram:teilen]]

[[diagram:zeige]]

## Welcher Weg wofür?

| Situation | Empfehlung |
| --- | --- |
| Schnell einer Mitschülerin etwas zeigen | Teilen-Link |
| Musterlösung für die Klasse | Teilen-Link oder Datei über die Lernplattform |
| Abgabe einer Aufgabe | Datei (.stgp) und zusätzlich PDF |
| Regelmäßig in Schule und zu Hause arbeiten | Cloud |
| Prüfung | Datei, ohne Internet |

Für Geräte ohne eigene Dateiverwaltung, etwa iPads, sind Link und Cloud besonders praktisch. Mehr dazu unter [Struktogramme auf iPad, Chromebook und Linux](/blog/struktogramm-auf-dem-ipad-und-tablet).
`,
      faq: [
        { q: 'Brauche ich ein Konto zum Teilen?', a: 'Nein. Der Teilen-Link funktioniert ohne Konto und ist 24 Stunden gültig.' },
        { q: 'Kann der Server meine geteilten Projekte lesen?', a: 'Nein. Sie werden auf deinem Gerät verschlüsselt, der Schlüssel steht nur im Link.' },
        { q: 'Ist die Cloud Pflicht?', a: 'Nein, sie ist freiwillig. Ohne Konto funktioniert alles wie bisher.' },
      ],
    },
  },
];
