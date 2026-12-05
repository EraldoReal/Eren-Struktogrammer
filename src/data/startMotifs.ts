/** The little structograms of the start screen: jokes from programming and school, and quotes from the making of this app. */
/** A plain string is a statement box; "\n" starts a second line in it. */
export type MotifPart =
  | string
  | { loop: string; body: MotifPart[] }
  | { check: string; yes: string; no: string };

export interface MotifText {
  title: string;
  parts: MotifPart[];
}

export interface StartMotifData {
  de: MotifText;
  en: MotifText;
  /** a real sentence of the author, said while the app was built */
  quote?: boolean;
}

/** Longest texts that still fit into their box (checked by a test). */
export const MOTIF_LIMITS = { title: 40, line: 40, nestedLine: 36, check: 28, branch: 19 };

const ALL: StartMotifData[] = [
  {
    quote: true,
    de: { title: 'ausrichten()', parts: ['„Nicht ganz mittig – oder\nhalluziniere ich nur?“', { check: 'Wirklich schief?', yes: 'Du hattest recht', no: 'Halluziniert' }] },
    en: { title: 'align()', parts: ['“Not quite centred – or am\nI just hallucinating?”', { check: 'Really off?', yes: 'You were right', no: 'Hallucinated' }] },
  },
  {
    quote: true,
    de: { title: 'neueIdee()', parts: ['„Mir ist schon wieder eine\nMordsidee gekommen!“', { check: 'Feierabend geplant?', yes: 'War einmal', no: 'Sofort loslegen' }] },
    en: { title: 'newIdea()', parts: ['“I’ve just had another\nbrilliant idea!”', { check: 'Planned to stop?', yes: 'Not any more', no: 'Start right away' }] },
  },
  {
    quote: true,
    de: { title: 'domainKaufen()', parts: ['„Habe für 8 Euro eine neue\nDomain gekauft.“', { check: 'War das schlau?', yes: 'Behalten', no: 'Trotzdem behalten' }] },
    en: { title: 'buyDomain()', parts: ['“I bought a new domain\nfor 8 euros.”', { check: 'Was that smart?', yes: 'Keep it', no: 'Keep it anyway' }] },
  },
  {
    quote: true,
    de: { title: 'startbildRetten()', parts: [{ loop: '„Der Screen wirkt noch irgendwie tot.“', body: ['Struktogramm reinsetzen', { check: 'Lebt er?', yes: 'Noch eins dazu', no: 'Noch zwei dazu' }] }] },
    en: { title: 'saveStartScreen()', parts: [{ loop: '“The screen still feels kind of dead.”', body: ['Add a structogram', { check: 'Alive now?', yes: 'Add one more', no: 'Add two more' }] }] },
  },
  {
    quote: true,
    de: { title: 'testAppHolen()', parts: ['„Sonst hast du einfach eine\nTest-App gebaut. Wieso jetzt nicht?“', { loop: 'Solange der Build hängt', body: ['Ungeduldig nachfragen'] }] },
    en: { title: 'getTestApp()', parts: ['“You usually just build a test app.\nWhy not now?”', { loop: 'While the build hangs', body: ['Ask impatiently'] }] },
  },
  {
    quote: true,
    de: { title: 'windowsTest()', parts: ['„Auf Windows getestet –\nläuft einwandfrei!“', { check: 'Wirklich?', yes: 'Release!', no: 'Nochmal testen' }] },
    en: { title: 'windowsTest()', parts: ['“Tested on Windows –\nruns flawlessly!”', { check: 'Really?', yes: 'Release!', no: 'Test again' }] },
  },
  {
    quote: true,
    de: { title: 'späterTesten()', parts: ['„Ich teste es morgen …“', { check: 'Ist schon morgen?', yes: 'Jetzt testen', no: 'Weiter warten' }] },
    en: { title: 'testLater()', parts: ['“I’ll test it tomorrow …”', { check: 'Is it tomorrow yet?', yes: 'Test now', no: 'Keep waiting' }] },
  },
  {
    quote: true,
    de: { title: 'erklären()', parts: ['„Checkst du, wie ich mein?“', { check: 'Verstanden?', yes: 'Bauen', no: 'Screenshot schicken' }] },
    en: { title: 'explain()', parts: ['“Do you get what I mean?”', { check: 'Got it?', yes: 'Build it', no: 'Send a screenshot' }] },
  },
  {
    quote: true,
    de: { title: 'weiterentwickeln()', parts: [{ loop: '„Solange du nix kaputt machst.“', body: ['Neues Feature bauen', { check: 'Etwas kaputt?', yes: 'Sofort aufhören', no: 'Weiter so' }] }] },
    en: { title: 'keepBuilding()', parts: [{ loop: '“As long as you break nothing.”', body: ['Build a new feature', { check: 'Something broken?', yes: 'Stop right now', no: 'Carry on' }] }] },
  },
  {
    quote: true,
    de: { title: 'feierabend()', parts: ['„Du meldest dich dann, oder?“', '„Ich kann Fußball schauen gehen.“', { check: 'Build grün?', yes: 'Halbzeit genießen', no: 'Doch an den Rechner' }] },
    en: { title: 'callItADay()', parts: ['“You’ll let me know, right?”', '“I can go and watch football.”', { check: 'Build green?', yes: 'Enjoy half-time', no: 'Back to the desk' }] },
  },
  {
    quote: true,
    de: { title: 'schönerMachen()', parts: ['„Aber an der Programmlogik\ndarf sich nichts ändern!“', { check: 'Logik geändert?', yes: 'Ärger', no: 'Glück gehabt' }] },
    en: { title: 'makeItPretty()', parts: ['“But the program logic\nmust not change!”', { check: 'Logic changed?', yes: 'Trouble', no: 'Lucky you' }] },
  },
  {
    quote: true,
    de: { title: 'testen()', parts: [{ loop: 'Solange noch ein Fehler da ist', body: ['Fehler suchen', 'Fehler beheben'] }, 'Ausgabe: „Funktioniert alles? Mega!“'] },
    en: { title: 'test()', parts: [{ loop: 'While there is still a bug', body: ['Find the bug', 'Fix the bug'] }, 'Output: “It all works? Awesome!”'] },
  },
  {
    de: { title: 'lernen()', parts: ['Kaffee oder Tee holen', { loop: 'Solange Aufgaben offen sind', body: ['Struktogramm zeichnen', { check: 'Alles klar?', yes: 'Abhaken ✓', no: 'Nochmal ansehen' }] }, 'Ausgabe: „Geschafft!“'] },
    en: { title: 'study()', parts: ['Grab a drink', { loop: 'While tasks are left', body: ['Draw a structogram', { check: 'All clear?', yes: 'Tick it off ✓', no: 'Look again' }] }, 'Output: “Done!”'] },
  },
  {
    de: { title: 'debuggen()', parts: [{ loop: 'Solange es nicht läuft', body: ['print("hier")', 'print("hier 2")', 'print("WARUM")'] }, 'Alle prints wieder löschen'] },
    en: { title: 'debug()', parts: [{ loop: 'While it does not work', body: ['print("here")', 'print("here 2")', 'print("WHY")'] }, 'Delete all the prints again'] },
  },
  {
    de: { title: 'montagmorgen()', parts: ['Wecker klingelt', { loop: 'Solange müde', body: ['Schlummertaste drücken'] }, { check: 'Bus noch da?', yes: 'Rennen', no: 'Nächster Bus' }] },
    en: { title: 'mondayMorning()', parts: ['Alarm rings', { loop: 'While tired', body: ['Hit snooze'] }, { check: 'Bus still there?', yes: 'Run', no: 'Next bus' }] },
  },
  {
    de: { title: 'klausur()', parts: ['Aufgabe zweimal lesen', { check: 'Idee?', yes: 'Zeichnen', no: 'Nächste Aufgabe' }, 'Zeit übrig? Nochmal prüfen'] },
    en: { title: 'exam()', parts: ['Read the task twice', { check: 'Got an idea?', yes: 'Draw it', no: 'Next task' }, 'Time left? Check again'] },
  },
  {
    de: { title: 'hausaufgaben()', parts: [{ check: 'Morgen fällig?', yes: 'Jetzt anfangen', no: 'Morgen anfangen' }, 'Ausgabe: „Läuft bei mir“'] },
    en: { title: 'homework()', parts: [{ check: 'Due tomorrow?', yes: 'Start now', no: 'Start tomorrow' }, 'Output: “I’m on top of it”'] },
  },
  {
    de: { title: 'kaffee()', parts: [{ loop: 'Solange Tasse leer', body: ['Kaffee nachfüllen'] }, 'Weiterprogrammieren', 'Rückgabe: wach'] },
    en: { title: 'coffee()', parts: [{ loop: 'While the cup is empty', body: ['Refill coffee'] }, 'Keep coding', 'Return: awake'] },
  },
  {
    de: { title: 'speichern()', parts: [{ check: 'Gespeichert?', yes: 'Entspannt bleiben', no: 'Jetzt speichern!' }, 'Wirklich. Jetzt.'] },
    en: { title: 'save()', parts: [{ check: 'Saved?', yes: 'Stay relaxed', no: 'Save now!' }, 'Really. Now.'] },
  },
  {
    de: { title: 'endlosschleife()', parts: [{ loop: 'Solange wahr', body: ['„Nur noch ein Level“'] }, 'Diese Zeile wird nie erreicht'] },
    en: { title: 'foreverLoop()', parts: [{ loop: 'While true', body: ['“Just one more level”'] }, 'This line is never reached'] },
  },
];

const quotes = ALL.filter((m) => m.quote);
const jokes = ALL.filter((m) => !m.quote);
/** Quotes and jokes take turns. */
export const START_MOTIFS: StartMotifData[] = Array.from({ length: Math.max(quotes.length, jokes.length) }, (_, i) =>
  [quotes[i], jokes[i]].filter(Boolean),
).flat();
