import type { DiagramNode, StruktogrammDocument } from '../model/types';
import type { BlogPost } from './blogPosts';

// Articles for version 3.3: pseudocode dialects, own operators, downloads. Written for English searches first.

let counter = 0;
const seq = (text: string): DiagramNode => ({ id: `b5-${(counter += 1)}`, type: 'sequence', text });

/** The same small program (counting up to a limit) in the notation of one exam board. */
function dialectDiagram(name: string, before: string[], condition: string, body: string[]): StruktogrammDocument {
  return {
    id: `b5-doc-${(counter += 1)}`,
    name,
    x: 0,
    y: 0,
    width: 440,
    zIndex: 1,
    nodes: [...before.map(seq), { id: `b5-${(counter += 1)}`, type: 'while', text: condition, body: body.map(seq) }],
  };
}

export const BLOG_POSTS_PART_5: BlogPost[] = [
  {
    slug: 'cambridge-igcse-pseudocode-structogram',
    date: '2026-12-06',
    readTimeMin: 6,
    category: 'exam',
    categoryDe: 'Prüfung & Pseudocode',
    categoryEn: 'Exams & Pseudocode',
    keywordsDe: ['Cambridge IGCSE Pseudocode', 'A Level Pseudocode Struktogramm', 'DECLARE INTEGER OUTPUT'],
    keywordsEn: ['Cambridge IGCSE pseudocode', 'A Level pseudocode structogram', 'DECLARE INTEGER OUTPUT', 'Nassi-Shneiderman Cambridge'],
    titleDe: 'Cambridge IGCSE & A Level Pseudocode als Struktogramm zeichnen',
    titleEn: 'Cambridge IGCSE & A Level Pseudocode as a Structogram',
    metaTitleDe: 'Cambridge IGCSE & A Level Pseudocode als Struktogramm',
    metaTitleEn: 'Cambridge IGCSE & A Level Pseudocode as a Structogram (Free Tool)',
    metaDescriptionDe:
      'DECLARE, ←, INPUT, OUTPUT: So zeichnest du Cambridge-Pseudocode als Nassi-Shneiderman-Struktogramm und wandelst ihn in Python um. Mit fertiger Befehlsliste.',
    metaDescriptionEn:
      'DECLARE, ←, INPUT, OUTPUT: draw Cambridge IGCSE and A Level pseudocode as a Nassi-Shneiderman structogram and convert it to Python. Ready-made command list included.',
    excerptDe: 'Die Befehle der Cambridge-Prüfungen passen in Struktogramm-Kästen. Mit der fertigen Liste erkennt das Programm sie und macht Python daraus.',
    excerptEn: 'The commands of the Cambridge exams fit into structogram boxes. With the ready-made list the program recognises them and turns them into Python.',
    sectionsDe: [
      {
        heading: 'Was Cambridge-Pseudocode ausmacht',
        paragraphs: [
          'Cambridge International (IGCSE Computer Science 0478, AS & A Level 9618) schreibt Algorithmen in einem einheitlichen Pseudocode: Schlüsselwörter in Großbuchstaben, Zuweisung mit Pfeil und Datentypen wie INTEGER, REAL, STRING, BOOLEAN und CHAR.',
          'Ein Struktogramm zeigt dieselbe Logik als Kästen. Die Zeilen im Kasten bleiben dabei im Cambridge-Stil, nur Verzweigungen und Schleifen werden gezeichnet statt geschrieben.',
        ],
        table: {
          headers: ['Aufgabe', 'Cambridge-Pseudocode'],
          rows: [
            ['Variable anlegen', 'DECLARE Total : INTEGER'],
            ['Wert zuweisen', 'Total ← Total + 1'],
            ['Konstante', 'CONSTANT Pi ← 3.14'],
            ['Eingabe', 'INPUT Name'],
            ['Ausgabe', 'OUTPUT Total'],
            ['Rückgabe', 'RETURN Total'],
            ['Aufruf', 'CALL Greet(Name)'],
          ],
        },
      },
      {
        heading: 'So nutzt du die fertige Liste',
        paragraphs: [
          'Im Onboarding (Sprache Englisch) oder im Operatoren-Panel unter „Operator lists“ wählst du „Cambridge IGCSE & A Level“. Danach versteht das Programm die Zeilen: Variablen aus DECLARE werden erkannt, Tippfehler gemeldet, und die Python-Umwandlung funktioniert.',
        ],
        bullets: [
          'Beim Tippen von „DEC“ bietet die Autovervollständigung DECLARE an.',
          'Nach dem Doppelpunkt schlägt sie die Datentypen vor.',
          '„Total ←“ nach einem bekannten Variablennamen wird als Zuweisung vorgeschlagen.',
        ],
        callout: 'Die Prüfungsregeln ändern sich: Schau für deinen Jahrgang in die aktuelle Spezifikation von Cambridge.',
      },
    ],
    sectionsEn: [
      {
        heading: 'What Cambridge pseudocode looks like',
        paragraphs: [
          'Cambridge International (IGCSE Computer Science 0478, AS & A Level 9618) writes algorithms in one pseudocode style: capital keywords, an arrow for assignment, and data types such as INTEGER, REAL, STRING, BOOLEAN and CHAR.',
          'A Nassi-Shneiderman structogram shows the same logic as boxes. The lines inside the boxes stay in the Cambridge style; only selection and loops are drawn instead of written.',
        ],
        table: {
          headers: ['Task', 'Cambridge pseudocode'],
          rows: [
            ['Create a variable', 'DECLARE Total : INTEGER'],
            ['Assign a value', 'Total ← Total + 1'],
            ['Constant', 'CONSTANT Pi ← 3.14'],
            ['Input', 'INPUT Name'],
            ['Output', 'OUTPUT Total'],
            ['Return', 'RETURN Total'],
            ['Call', 'CALL Greet(Name)'],
          ],
        },
        codeBlock: {
          language: 'text',
          code: 'DECLARE Total : INTEGER\nTotal ← 0\nINPUT Limit\nWHILE Total < Limit DO\n   Total ← Total + 1\n   OUTPUT Total\nENDWHILE',
        },
      },
      {
        heading: 'Using the ready-made list',
        paragraphs: [
          'In the onboarding (language English) or in the Operators panel under “Operator lists”, tick “Cambridge IGCSE & A Level”. From then on the program understands the lines: variables from DECLARE are recognised, typos are reported and the Python conversion works.',
        ],
        bullets: [
          'Type “DEC” and the auto-completion offers DECLARE.',
          'After the colon it suggests the data types.',
          'After a known variable name it offers the arrow for an assignment.',
        ],
        callout: 'Exam rules change: check the current Cambridge specification for your year.',
      },
    ],
    faqEn: [
      { q: 'Is this the official Cambridge notation?', a: 'It follows the pseudocode style Cambridge publishes for its Computer Science courses. Always check the current specification and past papers for details.' },
      { q: 'Can I draw WHILE and FOR loops?', a: 'Yes. Loops and selections are drawn as structogram elements; the statements inside the boxes use the list.' },
    ],
    exampleDiagram: dialectDiagram('countUp', ['DECLARE Total : INTEGER', 'Total ← 0', 'INPUT Limit'], 'Total < Limit', ['Total ← Total + 1', 'OUTPUT Total']),
  },
  {
    slug: 'aqa-gcse-pseudocode-structogram',
    date: '2026-12-06',
    readTimeMin: 5,
    category: 'exam',
    categoryDe: 'Prüfung & Pseudocode',
    categoryEn: 'Exams & Pseudocode',
    keywordsDe: ['AQA GCSE Pseudocode', 'USERINPUT OUTPUT Struktogramm'],
    keywordsEn: ['AQA GCSE pseudocode', 'AQA pseudocode structogram', 'USERINPUT OUTPUT', 'GCSE computer science flowchart alternative'],
    titleDe: 'AQA GCSE Pseudocode als Struktogramm',
    titleEn: 'AQA GCSE Pseudocode as a Structogram',
    metaTitleDe: 'AQA GCSE Pseudocode als Struktogramm zeichnen',
    metaTitleEn: 'AQA GCSE Pseudocode as a Structogram (USERINPUT, OUTPUT)',
    metaDescriptionDe: 'x ← USERINPUT, OUTPUT x: AQA-Pseudocode im Struktogramm, mit fertiger Liste, Autovervollständigung und Python-Umwandlung.',
    metaDescriptionEn: 'x ← USERINPUT, OUTPUT x: AQA pseudocode in a structogram, with a ready-made list, auto-completion and Python conversion.',
    excerptDe: 'Die AQA-Schreibweise mit Pfeil, USERINPUT und OUTPUT, als Liste zum Anhaken.',
    excerptEn: 'The AQA notation with the arrow, USERINPUT and OUTPUT, as a list you tick.',
    sectionsDe: [
      {
        heading: 'Die AQA-Schreibweise',
        paragraphs: [
          'AQA (GCSE Computer Science 8525) verwendet einen Pseudocode mit Pfeil für Zuweisungen, USERINPUT für Eingaben und OUTPUT für Ausgaben. Schleifen heißen WHILE … ENDWHILE, Unterprogramme SUBROUTINE … ENDSUBROUTINE.',
        ],
        codeBlock: { language: 'text', code: 'total ← 0\nlimit ← USERINPUT\nWHILE total < limit\n   total ← total + 1\n   OUTPUT total\nENDWHILE' },
      },
      {
        heading: 'Als Struktogramm',
        paragraphs: [
          'Die Schleife wird zur Kopfgesteuerten Schleife, die Zeilen davor und darin bleiben im AQA-Stil. Wähle in den Operator-Listen „AQA GCSE“, dann erkennt der Struktogrammer „limit ← USERINPUT“ als Eingabe und „total ← 0“ als neue Variable.',
        ],
        callout: 'Prüfe die aktuelle Spezifikation und die Musterklausuren von AQA, bevor du dich auf Details verlässt.',
      },
    ],
    sectionsEn: [
      {
        heading: 'The AQA notation',
        paragraphs: [
          'AQA (GCSE Computer Science 8525) uses pseudocode with an arrow for assignment, USERINPUT for input and OUTPUT for output. Loops are WHILE … ENDWHILE, subroutines are SUBROUTINE … ENDSUBROUTINE.',
        ],
        codeBlock: { language: 'text', code: 'total ← 0\nlimit ← USERINPUT\nWHILE total < limit\n   total ← total + 1\n   OUTPUT total\nENDWHILE' },
      },
      {
        heading: 'As a structogram',
        paragraphs: [
          'The loop becomes a pre-test loop element; the lines before and inside it stay in the AQA style. Pick “AQA GCSE” in the operator lists and the Struktogrammer reads “limit ← USERINPUT” as an input and “total ← 0” as a new variable.',
          'You can type the arrow as ← or as <- : both are in the list.',
        ],
        callout: 'Check the current AQA specification and sample papers before relying on details.',
      },
    ],
    exampleDiagram: dialectDiagram('countUp', ['total ← 0', 'limit ← USERINPUT'], 'total < limit', ['total ← total + 1', 'OUTPUT total']),
  },
  {
    slug: 'eigene-operatoren-mit-platzhaltern-pseudocode',
    date: '2026-12-06',
    readTimeMin: 6,
    category: 'guide',
    categoryDe: 'Anpassung & Unterricht',
    categoryEn: 'Customization',
    keywordsDe: ['Eigene Operatoren Platzhalter', 'Pseudocode Vorlage Struktogramm', 'Struktogramm Python Umwandlung anpassen'],
    keywordsEn: ['custom pseudocode operators', 'structogram placeholders', 'own pseudocode syntax converter'],
    titleDe: 'Eigene Operatoren mit Platzhaltern: dein Pseudocode, dein Struktogramm',
    titleEn: 'Own Operators with Placeholders: Your Pseudocode, Your Structogram',
    metaTitleDe: 'Eigene Struktogramm-Operatoren mit Platzhaltern anlegen',
    metaTitleEn: 'Create Own Structogram Operators with Placeholders',
    metaDescriptionDe: 'Lege Befehle wie „Setze {name} auf {value}“ an: Der Struktogrammer versteht die Bedeutung und wandelt in Python um, auch auf Deutsch.',
    metaDescriptionEn: 'Create commands like “Set {name} to {value}”: the Struktogrammer understands what they mean and converts them to Python.',
    excerptDe: 'Platzhalter sagen dem Programm, was gemeint ist. So funktionieren auch deine eigenen Schreibweisen mit Python-Umwandlung und Prüfung.',
    excerptEn: 'Placeholders tell the program what you mean, so your own wording works with Python conversion and checks.',
    sectionsDe: [
      {
        heading: 'Vorlage plus Bedeutung',
        paragraphs: [
          'Ein eigener Operator besteht aus einer Vorlage mit Platzhaltern und einer Bedeutung. Aus „Setze {name} auf {value}“ mit der Bedeutung „Wert zuweisen“ weiß das Programm: Die Zeile „Setze x auf 5“ ist eine Zuweisung an x.',
        ],
        table: {
          headers: ['Platzhalter', 'Steht für'],
          rows: [
            ['{name}', 'Variable (auch feld[i] oder a, b)'],
            ['{type}', 'Datentyp'],
            ['{value}', 'Wert oder Ausdruck'],
            ['{function}', 'Name eines anderen Struktogramms'],
            ['{arguments}', 'Argumente eines Aufrufs'],
          ],
        },
      },
      {
        heading: 'Was das Programm damit macht',
        paragraphs: ['Die Bedeutung bestimmt, was passiert: Eine Zeile mit „Variable anlegen“ erzeugt eine neue Variable, „Ausgeben“ wird zu print, „Struktogramm aufrufen“ zu einem Funktionsaufruf.'],
        bullets: [
          'Umwandlung nach Python und Variablenverfolgung verstehen deine Befehle.',
          'Die Prüfung meldet unbekannte Variablen und Typfehler auch in deiner Schreibweise.',
          'Die Autovervollständigung schlägt Schlüsselwort, Variablen, Datentypen und Funktionen vor.',
          'Ein Vorschau-Fenster zeigt beim Anlegen sofort das Python-Ergebnis.',
        ],
        callout: 'Im Prüfungsmodus und in der Prüfungsversion sind eigene Operatoren ausgeschaltet.',
      },
    ],
    sectionsEn: [
      {
        heading: 'A template plus a meaning',
        paragraphs: [
          'An own operator is a template with placeholders and a meaning. From “Set {name} to {value}” with the meaning “Assign a value” the program knows: the line “Set x to 5” assigns to x.',
        ],
        table: {
          headers: ['Placeholder', 'Stands for'],
          rows: [
            ['{name}', 'A variable (also feld[i] or a, b)'],
            ['{type}', 'A data type'],
            ['{value}', 'A value or expression'],
            ['{function}', 'The name of another structogram'],
            ['{arguments}', 'The arguments of a call'],
          ],
        },
      },
      {
        heading: 'What the program does with it',
        paragraphs: ['The meaning decides what happens: a line meaning “create a variable” makes a new variable, “output” becomes print, “call a structogram” becomes a function call.'],
        bullets: [
          'The Python conversion and variable tracking understand your commands.',
          'The checks report unknown variables and type mistakes in your wording, too.',
          'Auto-completion suggests the keyword, variables, data types and functions.',
          'A preview shows the Python result while you create the operator.',
        ],
        callout: 'In Exam Mode and in the Exam Edition, own operators are switched off.',
      },
    ],
    faqEn: [
      { q: 'Do own operators work in German?', a: 'Yes. Every language has its own operator lists; German keeps the built-in Baden-Württemberg list and your own commands.' },
      { q: 'Are my operators stored in the project file?', a: 'No, they live in the app settings. Someone who opens your file needs the same operators for them to be understood.' },
    ],
  },
  {
    slug: 'pseudocode-styles-ocr-edexcel-ap-csp-ib',
    date: '2026-12-06',
    readTimeMin: 7,
    category: 'comparison',
    categoryDe: 'Vergleich',
    categoryEn: 'Comparison',
    keywordsDe: ['Pseudocode Stile Vergleich', 'OCR Edexcel AP CSP IB Pseudocode'],
    keywordsEn: ['pseudocode styles compared', 'OCR reference language', 'Edexcel pseudocode', 'AP CSP pseudocode', 'IB computer science pseudocode'],
    titleDe: 'Pseudocode-Stile im Vergleich: Cambridge, AQA, OCR, Edexcel, AP CSP und IB',
    titleEn: 'Pseudocode Styles Compared: Cambridge, AQA, OCR, Edexcel, AP CSP and IB',
    metaTitleDe: 'Pseudocode-Stile im Vergleich (Cambridge, AQA, OCR, AP CSP, IB)',
    metaTitleEn: 'Pseudocode Styles Compared: Cambridge, AQA, OCR, Edexcel, AP CSP, IB',
    metaDescriptionDe: 'Dasselbe Programm in sechs Pseudocode-Stilen nebeneinander, dazu wie du jeden als Struktogramm zeichnest.',
    metaDescriptionEn: 'The same program in six pseudocode styles side by side, and how to draw each as a structogram.',
    excerptDe: 'Pfeil oder Gleichheitszeichen? OUTPUT, print oder DISPLAY? Ein Überblick über die verbreiteten Schreibweisen.',
    excerptEn: 'Arrow or equals sign? OUTPUT, print or DISPLAY? An overview of the common notations.',
    sectionsDe: [
      {
        heading: 'Dasselbe Programm, sechs Schreibweisen',
        paragraphs: ['Das Programm zählt bis zu einer Grenze und gibt jede Zahl aus. Die Unterschiede liegen in Zuweisung, Eingabe und Ausgabe.'],
        table: {
          headers: ['Stil', 'Zuweisung', 'Eingabe', 'Ausgabe'],
          rows: [
            ['Cambridge', 'total ← 0', 'INPUT limit', 'OUTPUT total'],
            ['AQA', 'total ← 0', 'limit ← USERINPUT', 'OUTPUT total'],
            ['OCR / Edexcel', 'total = 0', 'limit = input()', 'print(total)'],
            ['AP CSP', 'total ← 0', 'limit ← INPUT()', 'DISPLAY(total)'],
            ['IB', 'total = 0', 'input limit', 'output total'],
          ],
        },
      },
      {
        heading: 'Alle als Liste im Struktogrammer',
        paragraphs: ['Jeder Stil ist eine fertige Liste. Du kannst mehrere gleichzeitig aktivieren, zum Beispiel für eine Klasse, die zwischen Prüfungsvorbereitungen wechselt. Prüfe immer die aktuelle Spezifikation deiner Prüfungsstelle.'],
      },
    ],
    sectionsEn: [
      {
        heading: 'The same program in six notations',
        paragraphs: ['The program counts up to a limit and prints every number. The differences are in assignment, input and output.'],
        table: {
          headers: ['Style', 'Assignment', 'Input', 'Output'],
          rows: [
            ['Cambridge', 'total ← 0', 'INPUT limit', 'OUTPUT total'],
            ['AQA', 'total ← 0', 'limit ← USERINPUT', 'OUTPUT total'],
            ['OCR / Edexcel', 'total = 0', 'limit = input()', 'print(total)'],
            ['AP CSP', 'total ← 0', 'limit ← INPUT()', 'DISPLAY(total)'],
            ['IB', 'total = 0', 'input limit', 'output total'],
          ],
        },
        codeBlock: {
          language: 'text',
          code: '// AP CSP\ntotal ← 0\nlimit ← INPUT()\nREPEAT UNTIL (total ≥ limit)\n{\n   total ← total + 1\n   DISPLAY(total)\n}\n\n// IB\ntotal = 0\ninput limit\nloop while total < limit\n   total = total + 1\n   output total\nend loop',
        },
      },
      {
        heading: 'Every one is a ready-made list',
        paragraphs: ['Each style is a list you can switch on. Several can be on at once, for example for a class that moves between exam preparations. Always check the current specification of your exam board.'],
        bullets: ['Plain English', 'Cambridge IGCSE & A Level', 'AQA GCSE', 'Python-style (OCR, Edexcel)', 'AP Computer Science Principles', 'IB Computer Science'],
      },
    ],
    exampleDiagram: dialectDiagram('countUp', ['total = 0', 'input limit'], 'total < limit', ['total = total + 1', 'output total']),
  },
  {
    slug: 'nassi-shneiderman-diagram-generator-online-free',
    date: '2026-12-06',
    readTimeMin: 5,
    category: 'guide',
    categoryDe: 'Anleitung & Beispiele',
    categoryEn: 'Guide & Examples',
    keywordsDe: ['Nassi-Shneiderman Generator', 'Struktogramm Generator kostenlos'],
    keywordsEn: ['Nassi-Shneiderman diagram generator', 'structogram maker online free', 'NSD editor offline', 'structured flowchart generator'],
    titleDe: 'Nassi-Shneiderman-Diagramm erstellen: kostenloser Generator ohne Anmeldung',
    titleEn: 'Nassi-Shneiderman Diagram Generator: Free, No Sign-Up, Works Offline',
    metaTitleDe: 'Nassi-Shneiderman-Generator: kostenlos, offline, ohne Konto',
    metaTitleEn: 'Free Nassi-Shneiderman Diagram Generator (No Sign-Up, Offline)',
    metaDescriptionDe: 'Struktogramme im Browser oder als App für Windows, macOS und Linux zeichnen: ohne Konto, ohne Java, mit Export als SVG, PNG und PDF.',
    metaDescriptionEn: 'Draw Nassi-Shneiderman diagrams in the browser or as an app for Windows, macOS and Linux: no account, no Java, export to SVG, PNG and PDF.',
    excerptDe: 'Ein Werkzeug, das sofort startet: kein Konto, keine Installation nötig, alles bleibt auf deinem Gerät.',
    excerptEn: 'A tool that starts right away: no account, no installation needed, everything stays on your device.',
    sectionsDe: [
      {
        heading: 'Sofort loslegen',
        paragraphs: [
          'Öffne den Editor im Browser und wähle ein Element der Leiste: Sequenz, Verzweigung, Schleifen. Du klickst auf eine Einfügelinie, tippst den Text und bist fertig. Es gibt kein Konto, und deine Diagramme bleiben als Dateien bei dir.',
        ],
        bullets: ['Alle sieben Elemente nach DIN 66261', 'Export als SVG, PNG, PDF und Druck', 'Dateien in .stgp, .stgr und .nsd', 'Dunkles Design, auch auf iPad und Chromebook'],
      },
      {
        heading: 'Auch ohne Internet',
        paragraphs: ['Die Apps für Windows, macOS und Linux laufen komplett offline. Python-Umwandlung und -Ausführen gibt es in der Desktop-App.'],
      },
    ],
    sectionsEn: [
      {
        heading: 'Start in seconds',
        paragraphs: [
          'Open the editor in your browser and pick an element in the toolbar: sequence, selection, loops. Click an insertion line, type the text and you are done. There is no account, and your diagrams stay as files with you.',
        ],
        bullets: ['All seven elements of DIN 66261', 'Export to SVG, PNG, PDF and print', 'Files in .stgp, .stgr and .nsd', 'Dark mode, also on iPad and Chromebook'],
      },
      {
        heading: 'Without internet, too',
        paragraphs: ['The apps for Windows, macOS and Linux run completely offline. Python conversion and running are in the desktop app.'],
      },
    ],
    faqEn: [
      { q: 'Do I need to create an account?', a: 'No. Open the editor and start drawing; your files stay on your device.' },
      { q: 'Is it really free?', a: 'Yes, for non-commercial use, such as schools, students and private learning (PolyForm Noncommercial License).' },
    ],
  },
  {
    slug: 'nassi-shneiderman-diagram-vs-flowchart-exams',
    date: '2026-12-06',
    readTimeMin: 6,
    category: 'comparison',
    categoryDe: 'Vergleich',
    categoryEn: 'Comparison',
    keywordsDe: ['Struktogramm oder Flussdiagramm', 'Nassi-Shneiderman vs Flowchart'],
    keywordsEn: ['Nassi-Shneiderman vs flowchart', 'structogram vs flowchart', 'which diagram for programming exams', 'structured diagram GCSE'],
    titleDe: 'Struktogramm oder Flussdiagramm? Was sich für Programmieraufgaben eignet',
    titleEn: 'Nassi-Shneiderman Diagram or Flowchart? Which Fits Programming Tasks',
    metaTitleDe: 'Struktogramm vs. Flussdiagramm: Vergleich für Schule und Prüfung',
    metaTitleEn: 'Nassi-Shneiderman Diagram vs Flowchart: A Practical Comparison',
    metaDescriptionDe: 'Wann ein Struktogramm klarer ist als ein Flussdiagramm und wann nicht: Struktur, Lesbarkeit, Aufwand und Prüfungsformate im Überblick.',
    metaDescriptionEn: 'When a structogram is clearer than a flowchart and when it is not: structure, readability, effort and exam formats at a glance.',
    excerptDe: 'Beide zeigen Abläufe. Das Struktogramm erlaubt nur strukturierte Konstrukte und bleibt dadurch übersichtlich.',
    excerptEn: 'Both show how a program flows. The structogram only allows structured constructs, which keeps it tidy.',
    sectionsDe: [
      {
        heading: 'Die wichtigsten Unterschiede',
        paragraphs: ['Ein Flussdiagramm zeichnet Pfeile zwischen Formen, ein Struktogramm schachtelt Kästen. Dadurch kann ein Struktogramm keine Sprünge enthalten.'],
        table: {
          headers: ['', 'Struktogramm', 'Flussdiagramm'],
          rows: [
            ['Aufbau', 'Verschachtelte Kästen', 'Formen mit Pfeilen'],
            ['Sprünge', 'Nicht möglich', 'Möglich'],
            ['Schleifen', 'Eigene Elemente', 'Pfeil zurück'],
            ['Platz', 'Wächst nach unten und innen', 'Breitet sich aus'],
          ],
        },
      },
      {
        heading: 'Was verlangt wird, steht in der Aufgabe',
        paragraphs: ['Manche Prüfungen verlangen Pseudocode oder Flussdiagramme. Ein Struktogramm eignet sich zum Planen und Erklären, zum Beispiel mit der passenden Pseudocode-Liste. Lies die Aufgabenstellung deiner Prüfung.'],
      },
    ],
    sectionsEn: [
      {
        heading: 'The main differences',
        paragraphs: ['A flowchart draws arrows between shapes; a structogram nests boxes. That is why a structogram cannot contain jumps.'],
        table: {
          headers: ['', 'Structogram', 'Flowchart'],
          rows: [
            ['Layout', 'Nested boxes', 'Shapes with arrows'],
            ['Jumps', 'Not possible', 'Possible'],
            ['Loops', 'Own elements', 'An arrow going back'],
            ['Space', 'Grows down and inward', 'Spreads out'],
          ],
        },
      },
      {
        heading: 'The task says what is expected',
        paragraphs: ['Some exams ask for pseudocode or flowcharts. A structogram is good for planning and explaining, for example with the matching pseudocode list. Read the instructions of your exam.'],
      },
    ],
  },
  {
    slug: 'struktogramm-editor-linux-appimage-deb-rpm',
    date: '2026-12-06',
    readTimeMin: 4,
    category: 'guide',
    categoryDe: 'Anleitung & Beispiele',
    categoryEn: 'Guide & Examples',
    keywordsDe: ['Struktogramm Editor Linux', 'Nassi-Shneiderman Linux AppImage'],
    keywordsEn: ['structogram editor Linux', 'Nassi-Shneiderman Linux AppImage', 'NSD editor Ubuntu Fedora'],
    titleDe: 'Struktogramm-Editor für Linux: AppImage, .deb und .rpm installieren',
    titleEn: 'Structogram Editor for Linux: Installing the AppImage, .deb and .rpm',
    metaTitleDe: 'Struktogramm-Editor für Linux (AppImage, deb, rpm)',
    metaTitleEn: 'Nassi-Shneiderman Editor for Linux (AppImage, deb, rpm)',
    metaDescriptionDe: 'So installierst du den Struktogrammer unter Ubuntu, Debian, Fedora und anderen Distributionen: AppImage, .deb oder .rpm in wenigen Schritten.',
    metaDescriptionEn: 'How to install the Struktogrammer on Ubuntu, Debian, Fedora and other distributions: AppImage, .deb or .rpm in a few steps.',
    excerptDe: 'Drei Installer für 64-Bit-Linux. Die Linux-Version ist neu und noch wenig getestet.',
    excerptEn: 'Three installers for 64-bit Linux. The Linux version is new and has seen little testing.',
    sectionsDe: [
      {
        heading: 'Drei Wege, ein Programm',
        paragraphs: ['Auf der Download-Seite stehen für Linux (x86-64) ein AppImage, ein .deb- und ein .rpm-Paket bereit.'],
        codeBlock: {
          language: 'bash',
          code: '# AppImage (fast überall)\nchmod +x Eren-Struktogrammer-Linux.AppImage\n./Eren-Struktogrammer-Linux.AppImage\n\n# Debian, Ubuntu, Linux Mint\nsudo apt install ./Eren-Struktogrammer-Linux.deb\n\n# Fedora, openSUSE\nsudo dnf install ./Eren-Struktogrammer-Linux.rpm',
        },
      },
      {
        heading: 'Hinweis',
        paragraphs: ['Die Linux-Version ist neu und wurde noch wenig getestet. Wenn etwas nicht klappt, hilft eine kurze Meldung über „Fehler melden“ oder per E-Mail.'],
      },
    ],
    sectionsEn: [
      {
        heading: 'Three ways, one program',
        paragraphs: ['On the download page there is an AppImage, a .deb and an .rpm package for Linux (x86-64).'],
        codeBlock: {
          language: 'bash',
          code: '# AppImage (almost everywhere)\nchmod +x Eren-Struktogrammer-Linux.AppImage\n./Eren-Struktogrammer-Linux.AppImage\n\n# Debian, Ubuntu, Linux Mint\nsudo apt install ./Eren-Struktogrammer-Linux.deb\n\n# Fedora, openSUSE\nsudo dnf install ./Eren-Struktogrammer-Linux.rpm',
        },
      },
      {
        heading: 'A note',
        paragraphs: ['The Linux version is new and has seen little testing. If something does not work, a short message via “Report a bug” or by email helps.'],
      },
    ],
  },
  {
    slug: 'structogram-to-python-pseudocode-converter',
    date: '2026-12-06',
    readTimeMin: 6,
    category: 'guide',
    categoryDe: 'Anleitung & Beispiele',
    categoryEn: 'Guide & Examples',
    keywordsDe: ['Struktogramm in Python umwandeln', 'Pseudocode Python Umwandler'],
    keywordsEn: ['structogram to Python', 'pseudocode to Python converter', 'convert Nassi-Shneiderman to code', 'run pseudocode'],
    titleDe: 'Aus Pseudocode wird Python: Struktogramm in Code umwandeln und ausführen',
    titleEn: 'From Pseudocode to Python: Convert and Run a Structogram',
    metaTitleDe: 'Struktogramm in Python umwandeln und ausführen',
    metaTitleEn: 'Convert a Structogram to Python and Run It (Pseudocode to Code)',
    metaDescriptionDe: 'Die Desktop-App wandelt Struktogramme in Python um und führt sie offline aus, auch Pseudocode im Cambridge-, AQA- oder eigenem Stil.',
    metaDescriptionEn: 'The desktop app converts structograms to Python and runs them offline, including pseudocode in Cambridge, AQA or your own style.',
    excerptDe: 'Zeichnen, umwandeln, ausprobieren: Wie die Umwandlung vorgeht und woran du erkennst, was sie nicht versteht.',
    excerptEn: 'Draw, convert, try: how the conversion works and how you can tell what it did not understand.',
    sectionsDe: [
      {
        heading: 'Vom Kasten zur Python-Zeile',
        paragraphs: ['Jede Zeile eines Kastens wird zu Python. Was die Umwandlung nicht sicher versteht, steht als TODO-Zeile im Code. Ein Klick auf diese Zeile springt zum Kasten und erklärt, woran es liegt.'],
        bullets: ['Eingaben werden zu input(), Ausgaben zu print()', 'Schleifen und Verzweigungen werden zu while, for und if', 'Aufrufe anderer Struktogramme werden zu Funktionen'],
      },
      {
        heading: 'Ausführen und eigene Schreibweisen',
        paragraphs: ['In der Desktop-App läuft der Code direkt in einer Konsole, komplett offline. Mit einer Pseudocode-Liste oder eigenen Operatoren versteht die Umwandlung auch deine Schreibweise.'],
      },
    ],
    sectionsEn: [
      {
        heading: 'From a box to a line of Python',
        paragraphs: ['Every line in a box becomes Python. What the conversion cannot read with certainty shows up as a TODO line in the code. Click that line to jump to the box and see what is wrong.'],
        bullets: ['Input becomes input(), output becomes print()', 'Loops and selections become while, for and if', 'Calls to other structograms become functions'],
      },
      {
        heading: 'Running it, and your own notation',
        paragraphs: ['In the desktop app the code runs right in a console, completely offline. With a pseudocode list or own operators the conversion understands your notation, too.'],
        codeBlock: { language: 'python', code: 'total = 0\nlimit = int(input("limit: "))\nwhile total < limit:\n    total = total + 1\n    print(total)' },
      },
    ],
    exampleDiagram: dialectDiagram('countUp', ['Declare total as Integer = 0', 'Read limit as Integer'], 'total < limit', ['Set total to total + 1', 'Print line total']),
  },
  {
    slug: 'struktogrammer-3-3-neuheiten-ueberblick',
    date: '2026-12-06',
    readTimeMin: 4,
    category: 'guide',
    categoryDe: 'Neuigkeiten',
    categoryEn: 'News',
    keywordsDe: ['Struktogrammer 3.3', 'Neuheiten Eren Struktogrammer'],
    keywordsEn: ['Struktogrammer 3.3 release', 'structogram editor new features'],
    titleDe: 'Neu in Version 3.3: Pseudocode-Listen, eigene Operatoren und Linux',
    titleEn: 'New in Version 3.3: Pseudocode Lists, Own Operators and Linux',
    metaTitleDe: 'Eren Struktogrammer 3.3: Neuheiten im Überblick',
    metaTitleEn: 'Eren Struktogrammer 3.3: What Is New',
    metaDescriptionDe: 'Version 3.3 bringt fertige Pseudocode-Listen für Englisch, eigene Operatoren mit Bedeutung, die Prüfung auf Englisch und Installer für Linux.',
    metaDescriptionEn: 'Version 3.3 brings ready-made pseudocode lists for English, own operators with a meaning, checks in English and installers for Linux.',
    excerptDe: 'Alles Neue auf einen Blick: Listen für sechs Pseudocode-Stile, Prüfung auf Englisch, Sprachwünsche und die Linux-Installer.',
    excerptEn: 'Everything new at a glance: lists for six pseudocode styles, checks in English, language requests and the Linux installers.',
    sectionsDe: [
      {
        heading: 'Die wichtigsten Neuerungen',
        paragraphs: ['Version 3.3 macht den Struktogrammer für Englisch deutlich stärker, ohne das Deutsche zu verändern.'],
        bullets: [
          'Sechs Pseudocode-Listen: Plain English, Cambridge, AQA, OCR/Edexcel, AP CSP und IB',
          'Eigene Operatoren mit Platzhaltern und Bedeutung, auch auf Deutsch',
          'Die Struktogramm-Prüfung gibt es jetzt auch auf Englisch',
          '„Sprache anfragen“: Wünsche für weitere Sprachen gehen direkt an den Entwickler',
          'Installer für Linux (AppImage, .deb, .rpm) auf einer neuen Download-Seite',
        ],
      },
      {
        heading: 'Update',
        paragraphs: ['Die Desktop-Apps bieten das Update beim Start an. Die Prüfungsversion aktualisiert sich nicht selbst: Dort bitte den neuen Installer verwenden.'],
      },
    ],
    sectionsEn: [
      {
        heading: 'The main changes',
        paragraphs: ['Version 3.3 makes the Struktogrammer much stronger for English, without changing German.'],
        bullets: [
          'Six pseudocode lists: Plain English, Cambridge, AQA, OCR/Edexcel, AP CSP and IB',
          'Own operators with placeholders and a meaning, in German, too',
          'The structogram checks now work in English',
          '“Request a language”: wishes for more languages go straight to the developer',
          'Installers for Linux (AppImage, .deb, .rpm) on a new download page',
        ],
      },
      {
        heading: 'Updating',
        paragraphs: ['The desktop apps offer the update at start-up. The Exam Edition does not update itself: use the new installer there.'],
      },
    ],
  },
];
