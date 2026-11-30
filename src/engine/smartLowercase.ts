import { isCursorInString, stringEndAt } from './variableContext';

const PROTECTED_WORDS = new Set([
  // Keywords & operators
  'deklaration',
  'declaration',
  'initialisierung',
  'initialiseurng',
  'initialisation',
  'zuweisung',
  'einlesen',
  'ausgabe',
  'zeilenweise',
  'zeilenumbruch',
  'rückgabe',
  'rueckgabe',
  'aufruf',
  'wiederhole',
  'solange',
  'zähle',
  'zaehle',
  'wenn',
  'falls',
  'sonst',
  'dann',
  'als',
  'bis',
  'von',
  'schrittweite',
  'und',
  'oder',
  'nicht',
  'and',
  'or',
  'not',
  'xor',
  'mod',
  'div',
  'wahr',
  'falsch',
  'true',
  'false',
  'return',
  'output',
  'input',
  'read',
  'call',
  'while',
  'for',
  // Types
  'ganzzahl',
  'dezimalzahl',
  'gleitkommazahl',
  'zeichenkette',
  'zeichen',
  'text',
  'wahrheitswert',
  'boolean',
  'bool',
  'int',
  'integer',
  'double',
  'float',
  'string',
  'char',
  'feld',
  'array',
  'liste',
  'void',
]);

export interface LowercaseCorrection {
  original: string;
  corrected: string;
  start: number;
}

export interface SmartLowercaseResult {
  nextText: string;
  nextCursorPos: number;
  correction: LowercaseCorrection | null;
}

export interface SmartLowercaseOptions {
  /**
   * Lower-case names of variables known at this point. A capitalized word that is
   * only *used* (not defined) is lower-cased only when it matches one of these, so
   * free text ("Ausgabe: Hallo Welt"), classes ("Math.sqrt") and calls of other
   * structograms ("Aufruf: Berechnen") are left alone.
   */
  knownVariables?: ReadonlySet<string>;
  /**
   * Whether "Name = …" at the start of a statement and the names after
   * "Deklaration…:" count as definitions. Only true for statement boxes;
   * in conditions "Note = 1" is a comparison.
   */
  allowDefinitions?: boolean;
}

const IDENT_START = /[A-Za-zäöüÄÖÜß_]/;
const IDENT_CHAR = /[A-Za-zäöüÄÖÜß0-9_]/;
const DECL_LABEL = /(deklar|declar|init|einles|eingabe|zuweis)/i;

function statementRanges(text: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  let start = 0;
  let i = 0;
  while (i < text.length) {
    const end = stringEndAt(text, i);
    if (end !== -1) {
      i = end;
      continue;
    }
    if (text[i] === '\n' || text[i] === ';') {
      ranges.push([start, i]);
      start = i + 1;
    }
    i += 1;
  }
  ranges.push([start, text.length]);
  return ranges;
}

/** First index >= from (outside strings) where `re` matches, or `limit`. */
function searchOutsideStrings(text: string, from: number, limit: number, re: RegExp): number {
  let i = from;
  while (i < limit) {
    const end = stringEndAt(text, i);
    if (end !== -1) {
      i = end;
      continue;
    }
    re.lastIndex = 0;
    const m = re.exec(text.slice(i, limit));
    if (m && m.index === 0) return i;
    i += 1;
  }
  return limit;
}

interface StatementInfo {
  s: number;
  e: number;
  labelEnd: number;
  defStart: number;
  defEnd: number;
}

function analyzeStatements(text: string, allowDefinitions: boolean): StatementInfo[] {
  const infos: StatementInfo[] = [];
  for (const [s, e] of statementRanges(text)) {
    const stmt = text.slice(s, e);

    // "<Operator label>: …" — the label itself is never touched. ":=" is an assignment, not a label.
    const labelMatch = stmt.match(/^\s*([A-Za-zäöüÄÖÜß ]+?)\s*:(?!=)/);
    const labelEnd = labelMatch ? s + labelMatch[0].length : s;

    // Range holding newly defined names.
    let defStart = -1;
    let defEnd = -1;
    if (allowDefinitions) {
      if (labelMatch && DECL_LABEL.test(labelMatch[1])) {
        defStart = labelEnd;
        defEnd = searchOutsideStrings(text, labelEnd, e, /(?<![=!<>])=(?!=)|←|:=|:|\bals\b/y);
      } else if (!labelMatch) {
        const m = stmt.match(
          /^\s*([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)(?:\[[^\]]*\])?\s*(?:(?<![=!<>])=(?!=)|←|:=)/,
        );
        if (m) {
          defStart = s + stmt.indexOf(m[1]);
          defEnd = defStart + m[1].length;
        }
      }
    }
    infos.push({ s, e, labelEnd, defStart, defEnd });
  }
  return infos;
}

/**
 * Finds every capitalized identifier that should be written in lower case
 * (Word-style auto-correction for variable names).
 */
export function computeLowercaseCorrections(
  text: string,
  ignoredWords: ReadonlySet<string>,
  options: SmartLowercaseOptions = {},
): LowercaseCorrection[] {
  const known = options.knownVariables ?? new Set<string>();
  const allowDefinitions = options.allowDefinitions ?? true;
  const corrections: LowercaseCorrection[] = [];

  const statements = analyzeStatements(text, allowDefinitions);

  // Names defined anywhere in this text count as known for later uses in it.
  const knownHere = new Set(known);
  for (const st of statements) {
    if (st.defStart === -1) continue;
    for (const m of text.slice(st.defStart, st.defEnd).matchAll(/[A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*/g)) {
      knownHere.add(m[0].toLowerCase());
    }
  }

  for (const { s, e, labelEnd, defStart, defEnd } of statements) {
    let i = labelEnd;
    while (i < e) {
      const strEnd = stringEndAt(text, i);
      if (strEnd !== -1) {
        i = strEnd;
        continue;
      }
      if (!IDENT_START.test(text[i]) || (i > 0 && IDENT_CHAR.test(text[i - 1]))) {
        i += 1;
        continue;
      }
      let we = i + 1;
      while (we < text.length && IDENT_CHAR.test(text[we])) we += 1;
      const word = text.slice(i, we);
      const next = text[we] ?? '';
      const prev = i > 0 ? text[i - 1] : '';
      const before = text.slice(s, i);

      const eligible =
        /^[A-ZÄÖÜ]/.test(word) &&
        /[a-zäöüß]/.test(word) &&
        !PROTECTED_WORDS.has(word.toLowerCase()) &&
        !ignoredWords.has(word) &&
        next !== '(' && // call of a function / another structogram
        next !== '.' && // class or object: Math.sqrt, Konto.anlegen
        prev !== '.' && // member after a dot
        !/\bals\s*$/i.test(before); // type after "als"

      if (eligible) {
        const isDefinition = defStart !== -1 && i >= defStart && we <= defEnd;
        if (isDefinition || knownHere.has(word.toLowerCase())) {
          corrections.push({
            original: word,
            corrected: word[0].toLowerCase() + word.slice(1),
            start: i,
          });
        }
      }
      i = we;
    }
  }
  return corrections;
}

function applyCorrections(text: string, corrections: readonly LowercaseCorrection[]): string {
  let out = text;
  for (const c of [...corrections].sort((a, b) => b.start - a.start)) {
    out = out.slice(0, c.start) + c.corrected + out.slice(c.start + c.original.length);
  }
  return out;
}

/**
 * Called while typing: when a delimiter was just typed, lower-cases the word in
 * front of it if it is a variable name (see computeLowercaseCorrections).
 */
export function applySmartLowercaseOnDelimiter(
  nextText: string,
  cursorPos: number,
  ignoredWords: ReadonlySet<string>,
  options: SmartLowercaseOptions = {},
): SmartLowercaseResult {
  const unchanged = { nextText, nextCursorPos: cursorPos, correction: null };
  if (cursorPos < 2) return unchanged;
  const delimiter = nextText[cursorPos - 1];
  if (!/[\s=,:;)+\-*/[\]<>←]/.test(delimiter)) return unchanged;
  if (isCursorInString(nextText.slice(0, cursorPos - 1))) return unchanged;

  const upToCursor = nextText.slice(0, cursorPos);
  // The word may be separated from the delimiter by spaces ("Monatspreis =").
  let wordEnd = cursorPos - 1;
  while (wordEnd > 0 && nextText[wordEnd - 1] === ' ') wordEnd -= 1;
  const hit = computeLowercaseCorrections(upToCursor, ignoredWords, options).find(
    (c) => c.start + c.original.length === wordEnd,
  );
  if (!hit) return unchanged;
  return {
    nextText: applyCorrections(nextText, [hit]),
    nextCursorPos: cursorPos,
    correction: hit,
  };
}

/** Normalizes all variable names in a box's text when the edit is committed. */
export function applySmartLowercaseToText(
  text: string,
  ignoredWords: ReadonlySet<string>,
  options: SmartLowercaseOptions = {},
): { nextText: string; corrections: LowercaseCorrection[] } {
  const corrections = computeLowercaseCorrections(text, ignoredWords, options);
  return { nextText: applyCorrections(text, corrections), corrections };
}
