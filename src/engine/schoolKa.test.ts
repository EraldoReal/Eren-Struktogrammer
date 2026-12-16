// Programs like the ones in a school exam preparation (Vorbereitung KA, Python): typical wording
// ("Kommazahl", "Zeichenkette", "Anweisung:", snake_case, several values in one output, a function with a
// parameter). The outputs come from the worksheet's solution; all four languages must print them.
import { afterEach, describe, expect, it } from 'vitest';
import { setCustomOperators } from './customOperators.ts';
import { convertProjectToCSharpDetailed } from './csharpExport.ts';
import { convertProjectToJavaDetailed } from './javaExport.ts';
import { convertProjectToJavaScriptDetailed } from './javascriptExport.ts';
import { convertProjectToPythonDetailed } from './pythonExport.ts';
import { hasDotnet, runCSharpBatch } from './testUtils/csharp.ts';
import { hasJava, runJava } from './testUtils/java.ts';
import { runJs } from './testUtils/jsRun.ts';
import { hasPython, runPython } from './testUtils/python.ts';
import { doc, forN, iff, project, seq, whileN } from './testUtils/pythonFuzz.ts';

afterEach(() => setCustomOperators([]));

const BUSREISE = doc('Busreise', [
  seq('Deklaration und Initialisierung: kosten_je_km als Kommazahl = 0.4'),
  seq('Deklaration und Initialisierung: mwSt_satz als Kommazahl = 0.19'),
  seq('Deklaration und Initialisierung: fixkosten als Kommazahl = 100'),
  seq('Deklaration und Einlesen: zielort als Zeichenkette'),
  seq('Deklaration und Einlesen: entfernung als Ganzzahl'),
  seq('Deklaration und Initialisierung: gesamtkosten = kosten_je_km * entfernung + fixkosten'),
  seq('Zuweisung: gesamtkosten = gesamtkosten * (1 + mwSt_satz)'),
  seq('Anweisung: "Die Gesamtkosten betragen", gesamtkosten, "Euro."'),
]);

const ZINSEN = [
  doc('zinsen_berechnen(p_handypreis als Kommazahl)', [
    seq('Deklaration und Initialisierung: zinssatz als Kommazahl = 0.12'),
    seq('Deklaration und Initialisierung: kosten = zinssatz * p_handypreis * 180 / 360'),
    seq('Anweisung: "Die Zinsen für das Handy betragen:", kosten, "Euro im halben Jahr."'),
  ]),
  doc('start', [
    seq('Anweisung: "Hallo."'),
    seq('Deklaration und Einlesen: handy_preis als Kommazahl'),
    seq('Aufruf: zinsen_berechnen(handy_preis)'),
  ]),
];

const TEST = doc('schreibtischtest', [
  seq('Deklaration und Initialisierung: x als Kommazahl = 6.0'),
  seq('Deklaration und Initialisierung: y als Kommazahl = x + 10'),
  seq('Deklaration und Initialisierung: z als Kommazahl = x - y / 2'),
  seq('Anweisung: "Result at :"'),
  seq('Anweisung: "x =", x'),
  seq('Anweisung: "y =", y'),
  seq('Anweisung: "z =", z'),
]);

const FAHRPREIS = doc('Fahrpreis', [
  seq('Deklaration und Einlesen: alter als Ganzzahl'),
  seq('Deklaration und Initialisierung: preis als Kommazahl = 4.0'),
  iff('alter < 6', [seq('Zuweisung: preis = 0.0')], [iff('alter < 18', [seq('Zuweisung: preis = 2.5')])]),
  seq('Anweisung: "Der Preis beträgt", preis, "Euro."'),
]);

const NOTEN = doc('Notendurchschnitt', [
  seq('Deklaration und Initialisierung: summe als Kommazahl = 0'),
  forN('Zähle i von 1 bis 3, Schrittweite 1', [
    seq('Deklaration und Einlesen: note als Ganzzahl'),
    seq('Anweisung: summe = summe + note'),
  ]),
  seq('Anweisung: "Durchschnitt:", summe / 3'),
]);

const SPAREN = doc('Sparen', [
  seq('Deklaration und Initialisierung: kapital als Kommazahl = 1000'),
  seq('Deklaration und Initialisierung: jahre als Ganzzahl = 0'),
  whileN('solange kapital < 1200', [seq('kapital = kapital * 1.05'), seq('jahre = jahre + 1')]),
  seq('Anweisung: "Jahre:", jahre'),
]);

const KREIS = [
  doc('flaeche_kreis(r als Kommazahl)', [seq('Rückgabe: 3.14 * r * r')]),
  doc('start', [seq('Anweisung: "Fläche:", flaeche_kreis(2)')]),
];

const CASES = [
  { name: 'Busreise', docs: [BUSREISE], inputs: ['Berlin', '620'], prompts: ['zielort: ', 'entfernung: '], expect: 'Die Gesamtkosten betragen 414.12 Euro.' },
  { name: 'Zinsen mit Parameter', docs: ZINSEN, inputs: ['600'], prompts: ['handy_preis: '], expect: 'Hallo.\nDie Zinsen für das Handy betragen: 36.0 Euro im halben Jahr.' },
  { name: 'Fahrpreis mit Verzweigung', docs: [FAHRPREIS], inputs: ['12'], prompts: ['alter: '], expect: 'Der Preis beträgt 2.5 Euro.' },
  { name: 'Fahrpreis Kleinkind', docs: [FAHRPREIS], inputs: ['4'], prompts: ['alter: '], expect: 'Der Preis beträgt 0.0 Euro.' },
  { name: 'Notendurchschnitt mit Zählschleife', docs: [NOTEN], inputs: ['1', '2', '2'], prompts: ['note: '], expect: 'Durchschnitt: 1.6666666666666667' },
  { name: 'Sparen mit while', docs: [SPAREN], inputs: [], prompts: [], expect: 'Jahre: 4' },
  { name: 'Kreisfläche mit Rückgabe', docs: KREIS, inputs: [], prompts: [], expect: 'Fläche: 12.56' },
  { name: 'Schreibtischtest', docs: [TEST], inputs: [], prompts: [], expect: 'Result at :\nx = 6.0\ny = 16.0\nz = -2.0' },
];

describe.skipIf(!(hasPython && hasJava && hasDotnet))('school exam programs', () => {
  it('print what the worksheet solution prints, in all four languages', async () => {
    const built = CASES.map((c) => {
      const p = project(c.docs);
      return { c, py: convertProjectToPythonDetailed(p, null), java: convertProjectToJavaDetailed(p, null), js: convertProjectToJavaScriptDetailed(p, null), cs: convertProjectToCSharpDetailed(p, null) };
    });
    const cs = runCSharpBatch(built.map((b) => ({ code: b.cs.code, input: b.c.inputs.map((i) => `${i}\n`).join('') })));
    const strip = (s: string, prompts: string[]) => prompts.reduce((a, p) => a.split(p).join(''), s).replace(/\r/g, '').trimEnd();
    const bad: string[] = [];
    for (let k = 0; k < built.length; k++) {
      const b = built[k];
      const stdin = b.c.inputs.map((i) => `${i}\n`).join('');
      const got = {
        Python: runPython(b.py.code, stdin).stdout,
        Java: runJava(b.java.code, stdin).stdout,
        JavaScript: (await runJs(b.js.code, b.c.inputs)).stdout,
        'C#': cs[k].compileError ? `COMPILE ${cs[k].compileError}\n${b.cs.code}` : cs[k].stdout,
      };
      for (const [lang, out] of Object.entries(got)) {
        // JavaScript has one number type: a whole decimal prints as 6, not 6.0
        const want = lang === 'JavaScript' ? b.c.expect.replace(/(\d)\.0\b/g, '$1') : b.c.expect;
        if (strip(out, b.c.prompts) !== want) bad.push(`${lang} | ${b.c.name}\n want ${JSON.stringify(b.c.expect)}\n got  ${JSON.stringify(strip(out, b.c.prompts))}`);
      }
      for (const [lang, code] of [['Python', b.py.code], ['Java', b.java.code], ['JavaScript', b.js.code], ['C#', b.cs.code]]) {
        if (/(#|\/\/) TODO/.test(code)) bad.push(`${lang} TODO | ${b.c.name}\n${code}`);
      }
    }
    expect(bad, bad.join('\n---\n')).toEqual([]);
  }, 600_000);
});
