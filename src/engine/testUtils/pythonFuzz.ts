// Shared builders and random-diagram generators for the Python export tests.
import { OPERATORS_LIST } from '../../data/operators.ts';
import { createDefaultPrintSettings, createDefaultStyle } from '../../model/defaults.ts';
import type { DiagramNode, ProjectDocument, StruktogrammDocument } from '../../model/types.ts';

// ---------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------
let idCounter = 0;
const id = () => `n${(idCounter += 1)}`;

export const seq = (text: string): DiagramNode => ({ id: id(), type: 'sequence', text });
export const call = (text: string): DiagramNode => ({ id: id(), type: 'subroutine', text });
export const iff = (text: string, thenBranch: DiagramNode[], elseBranch: DiagramNode[] = []): DiagramNode => ({
  id: id(), type: 'if', text, trueLabel: 'Wahr', falseLabel: 'Falsch', thenBranch, elseBranch,
});
export const whileN = (text: string, body: DiagramNode[]): DiagramNode => ({ id: id(), type: 'while', text, body });
export const doWhile = (text: string, body: DiagramNode[]): DiagramNode => ({ id: id(), type: 'doWhile', text, body });
export const forN = (text: string, body: DiagramNode[]): DiagramNode => ({ id: id(), type: 'for', text, body });
export const sw = (
  text: string,
  cases: [string, DiagramNode[]][],
  defaultBranch: DiagramNode[] | null = null,
): DiagramNode => ({
  id: id(),
  type: 'switch',
  text,
  cases: cases.map(([label, body]) => ({ id: id(), label, body })),
  hasDefault: defaultBranch !== null,
  defaultLabel: 'Sonst',
  defaultBranch: defaultBranch ?? [],
});

export function doc(name: string, nodes: DiagramNode[], parameterList = ''): StruktogrammDocument {
  return { id: id(), name, parameterList, nodes, x: 0, y: 0, zIndex: 1 };
}

export function project(diagrams: StruktogrammDocument[], activeIdx = diagrams.length - 1): ProjectDocument {
  return {
    id: 'p',
    name: 'Projekt',
    diagrams,
    activeDiagramId: diagrams[activeIdx].id,
    zoom: 1,
    panX: 0,
    panY: 0,
    globalStyle: createDefaultStyle(),
    printSettings: createDefaultPrintSettings(),
  };
}


// PY_FUZZ_SCALE=20 PY_FUZZ_SEED=3 npx vitest run src/engine/pythonExport.stress.test.ts   (longer soak run)
const env = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
export const FUZZ_SCALE = Math.max(1, Number.parseInt(env.PY_FUZZ_SCALE ?? '1', 10) || 1);
export const FUZZ_SEED = Number.parseInt(env.PY_FUZZ_SEED ?? '0', 10) || 0;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const VALID_STATEMENTS = [
  ...OPERATORS_LIST.map((o) => o.example),
  'Deklaration: alter als Ganzzahl',
  'Deklaration: zahlen als Array',
  'Deklaration: feld als Ganzzahl[10]',
  'Deklaration und Initialisierung: x als Dezimalzahl = 3,5',
  'Einlesen: n',
  'Einlesen: a als Ganzzahl, b',
  'Ausgabe: "Wert: " + n + " Euro" + Zeilenumbruch',
  'Ausgabe: a, b, "c"',
  'Ausgabe: n + 1',
  'Zuweisung: arr[i + 1] = arr[i]',
  'summe = summe + arr[i] * 2',
  'x ← x + 1',
  'x := y DIV 2',
  'x++',
  'tausche a und b',
  'erhöhe i um 2',
  'Rückgabe: n * f(n - 1)',
  'Rückgabe',
  'return x',
  'Aufruf: sortiere(arr)',
  'sortiere(arr, 1)',
  'liste.append(x)',
  'Daten ausgeben',
  'weiter',
  'Abbruch',
  '// Kommentar',
  '# noch ein Kommentar',
  'a = 1; b = 2; c = a + b',
  'x = Wurzel(a^2 + b²)',
  'ok = NICHT a UND b ODER c',
  'text = „Hallo“ + name',
  'pi = 3,14159',
  'i = 0815',
  'x = arr.length',
  'x = Länge von arr',
  'int z = 5',
  'Gib "x" aus',
  'Lies q ein',
  'Anweisung',
  '-',
];

export const VALID_CONDITIONS = [
  'a > b', 'a = b', 'x ≠ 0', 'NICHT ok', 'a UND b', '(a > 1) ODER (b < 2)', 'n MOD 2 = 0',
  'arr[j] > arr[j + 1]', 'name == "Eren"', 'Wenn x > 5 dann', 'x > 5?', 'a ist größer als b', 'Bedingung',
  'wahr', 'eingabe == pin', 'i < Länge von arr', 'a >= b && c <= d',
];

export const VALID_HEADERS = [
  'Zähle i von 0 bis n - 1, Schrittweite 1', 'Zähle i von n bis 1, Schrittweite -1', 'Für i = 1 bis n',
  'i = 0 bis laenge(arr) - 2', 'for i ← 0 to n', 'Wiederhole von i = 0 solange i < 5, Schrittweite 1',
  'Für jedes x in liste', 'Wiederhole 3 mal', 'Zähle x von 0 bis 1, Schrittweite 0,25', 'Für i = 1 bis n, Schrittweite 1',
];

export const GARBAGE_ALPHABET = [
  '"', "'", '„', '“', '”', '‚', '‘', '«', '»', '(', ')', '[', ']', '{', '}', ',', ';', ':', '.', '=', '==',
  '+', '-', '*', '/', '%', '^', '!', '?', '&', '|', '<', '>', '←', '≠', '≤', '≥', '²', '\\', '#', '//', '$',
  '@', '~', '`', '\t', '\n', ' ', '  ', 'ä', 'Ö', 'ß', 'é', 'ж', 'α', '日', '😀', 'x', 'y', 'if', 'else', 'def',
  'lambda', 'None', 'import', 'und', 'oder', 'nicht', 'wahr', 'DIV', 'MOD', 'als', 'Ausgabe:', 'Einlesen:',
  'Rückgabe:', 'Deklaration:', 'Zuweisung:', 'bis', 'von', 'solange', 'Schrittweite', '0', '1', '007', '3.14',
  '\u0000', '\u0007', '\r', ' ', ' ', '​', 'ℵ', 'ǅ',
];

export function garbage(rnd: () => number): string {
  const n = Math.floor(rnd() * 14);
  let out = '';
  for (let i = 0; i < n; i++) out += GARBAGE_ALPHABET[Math.floor(rnd() * GARBAGE_ALPHABET.length)];
  return out;
}

export function mutate(rnd: () => number, text: string): string {
  const chars = [...text];
  const edits = 1 + Math.floor(rnd() * 3);
  for (let e = 0; e < edits; e++) {
    const at = Math.floor(rnd() * (chars.length + 1));
    const r = rnd();
    const piece = GARBAGE_ALPHABET[Math.floor(rnd() * GARBAGE_ALPHABET.length)];
    if (r < 0.4) chars.splice(at, 0, piece);
    else if (r < 0.7) chars.splice(at, 1);
    else chars.splice(at, 1, piece);
  }
  return chars.join('');
}

export function pickText(rnd: () => number, pool: string[]): string {
  const r = rnd();
  const base = pool[Math.floor(rnd() * pool.length)];
  if (r < 0.45) return base;
  if (r < 0.85) return mutate(rnd, base);
  return garbage(rnd);
}

export function randomNodes(rnd: () => number, depth: number, count: number): DiagramNode[] {
  const nodes: DiagramNode[] = [];
  for (let i = 0; i < count; i++) {
    const kind = depth <= 0 ? 0 : Math.floor(rnd() * 8);
    const sub = () => randomNodes(rnd, depth - 1, Math.floor(rnd() * 4));
    switch (kind) {
      case 0: case 1: case 2:
        nodes.push(seq(pickText(rnd, VALID_STATEMENTS)));
        break;
      case 3:
        nodes.push(call(pickText(rnd, VALID_STATEMENTS)));
        break;
      case 4:
        nodes.push(iff(pickText(rnd, VALID_CONDITIONS), sub(), sub()));
        break;
      case 5:
        nodes.push(rnd() < 0.5 ? whileN(pickText(rnd, VALID_CONDITIONS), sub()) : doWhile(pickText(rnd, VALID_CONDITIONS), sub()));
        break;
      case 6:
        nodes.push(forN(pickText(rnd, VALID_HEADERS), sub()));
        break;
      default: {
        const caseCount = Math.floor(rnd() * 4);
        const cases: [string, DiagramNode[]][] = [];
        for (let c = 0; c < caseCount; c++) {
          cases.push([pickText(rnd, ['1', '2, 3', '"a"', '< 0', '4..9', 'Fall 1', 'wahr', '>= 10']), sub()]);
        }
        nodes.push(sw(pickText(rnd, ['x', 'note', 'a + b', 'Auswahl']), cases, rnd() < 0.6 ? sub() : null));
      }
    }
  }
  return nodes;
}

export function randomDoc(rnd: () => number): StruktogrammDocument {
  const names = ['Test', 'berechne(a, b)', 'Neues Struktogramm', 'sort(arr: Array)', 'f(x: Ganzzahl)', 'class', 'ä ö', '123abc', '', 'g(a, a)'];
  const name = rnd() < 0.8 ? names[Math.floor(rnd() * names.length)] : garbage(rnd);
  const params = rnd() < 0.2 ? garbage(rnd) : rnd() < 0.3 ? 'a: Ganzzahl, b als Text' : '';
  return doc(name, randomNodes(rnd, 3, 1 + Math.floor(rnd() * 6)), params);
}

