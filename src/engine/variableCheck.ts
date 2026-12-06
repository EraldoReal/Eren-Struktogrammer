import { normalizeText } from './customOperators.ts';
import type { DiagramNode, StruktogrammDocument } from '../model/types';
import {
  collectAllScopes,
  collectProjectFunctions,
  collectVariablesInScope,
  extractVariablesFromNode,
  stripStringLiterals,
} from './variableContext';

export interface NodeVariableWarning {
  nodeId: string;
  unknownNames: string[];
  message: string;
}

const IGNORE_IDENTIFIERS = new Set([
  // Statement operators & keywords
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
  'return',
  'aufruf',
  'call',
  'als',
  'as',
  'lies',
  'eingabe',
  'input',
  'output',
  'print',
  'write',
  'read',
  // Logic & arithmetic keywords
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
  'null',
  'nil',
  'none',
  'undefined',
  'nan',
  // Control & loop keywords
  'wenn',
  'falls',
  'dann',
  'sonst',
  'solange',
  'wiederhole',
  'bis',
  'von',
  'schrittweite',
  'schritt',
  'zähle',
  'zaehle',
  'für',
  'fuer',
  'jedes',
  'jede',
  'jeder',
  'alle',
  'in',
  'to',
  'step',
  'for',
  'each',
  'while',
  'until',
  'repeat',
  'if',
  'then',
  'else',
  'switch',
  'case',
  'default',
  // Data types
  'ganzzahl',
  'dezimalzahl',
  'kommazahl',
  'gleitkommazahl',
  'zeichenkette',
  'zeichen',
  'wahrheitswert',
  'feld',
  'array',
  'liste',
  'int',
  'integer',
  'long',
  'short',
  'byte',
  'double',
  'float',
  'real',
  'string',
  'char',
  'boolean',
  'bool',
  // ('zahl' and 'text' are NOT listed: they are the most common variable names in class,
  // and type names after "als" are never checked anyway.)
  // Common math / library helpers & placeholders
  'math',
  'system',
  'console',
  'sqrt',
  'abs',
  'round',
  'floor',
  'ceil',
  'pow',
  'min',
  'max',
  'random',
  'zufall',
  'len',
  'length',
  'size',
  'pi',
  'anweisung',
  'bedingung',
  'ausdruck',
  'unterprogramm',
  'inhalt',
  'wert',
  'variable',
  'datentyp',
  'methode',
  'parameter',
  'element',
  'feldindex',
  'startwert',
  'endwert',
  'zählvariable',
  'zaehlvariable',
]);

/**
 * German filler / comparison words that appear in semi-formal conditions such as
 * "zahl ist positiv" or "i < länge der liste". They are never variables there.
 * (Words that are often real variable names, like "anzahl", are deliberately not listed.)
 */
const CONDITION_FILLER_WORDS = new Set([
  'ist', 'sind', 'hat', 'haben', 'wird', 'werden', 'war', 'kann',
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
  'kein', 'keine', 'keinen', 'gleich', 'ungleich', 'größer', 'groesser', 'kleiner',
  'gerade', 'ungerade', 'positiv', 'negativ', 'leer', 'voll', 'vorhanden', 'noch', 'mehr',
  'weniger', 'mindestens', 'höchstens', 'hoechstens', 'genau', 'teilbar', 'durch', 'mit',
  'länge', 'laenge', 'ende', 'erreicht',
]);

/** Words of English pseudocode that are no variables (only used in English mode). */
const ENGLISH_IGNORE_IDENTIFIERS = new Set([
  'datatype', 'expression', 'function', 'arguments', 'method', 'parameters', 'decimal', 'character',
  'integer', 'declare', 'print', 'output', 'input', 'return', 'call', 'as', 'do', 'next', 'end',
  'endif', 'endwhile', 'endfor', 'endfunction', 'endprocedure', 'procedure', 'otherwise', 'elseif', 'when',
]);

/** Filler words of English conditions such as "total is greater than limit". */
const ENGLISH_FILLER_WORDS = new Set([
  'is', 'are', 'was', 'were', 'be', 'the', 'equals', 'equal', 'greater', 'less', 'smaller', 'bigger', 'larger',
  'than', 'of', 'empty', 'even', 'odd', 'positive', 'negative', 'divisible', 'by', 'with', 'reached', 'remaining',
  'contains', 'contain', 'has', 'have', 'does', 'at', 'inside', 'nothing',
]);

const BUILTIN_DOT_TARGETS = new Set([
  'math',
  'system',
  'console',
  'string',
  'integer',
  'double',
  'array',
  'arrays',
  'list',
  'lists',
  'number',
  'object',
]);

const TEMPLATE_SNIPPETS = new Set([
  'anweisung',
  'bedingung',
  'ausdruck',
  'unterprogramm',
  'variable als datentyp',
  'variable = wert',
  'variable als datentyp = wert',
  'element = wert',
  'inhalt',
  'inhalt + zeilenumbruch',
  'wert',
  'methode(parameter)',
  'bedingung1 and bedingung2',
  'wiederhole solange bedingung',
  'wiederhole von startwert solange bedingung',
  'zähle zählvariable von startwert bis endwert',
  'array[feldindex] = wert',
  'länge(array)',
  'laenge(array)',
]);

function isPlainProse(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  // Contains formal expression/operator punctuation -> definitely code/expression
  if (/[=<>+\-*/%()[\]{}.,]/.test(trimmed)) return false;
  // Two or more bare words separated only by spaces (e.g. "Hallo Welt", "noch Elemente da")
  const words = trimmed.split(/\s+/).filter(Boolean);
  return words.length >= 2;
}

function collectUnknownsInExpression(
  expr: string,
  knownLower: Set<string>,
  projectFuncsLower: Set<string>,
  out: string[],
  seenUnknownLower: Set<string>,
  lang: 'de' | 'en' = 'de',
): void {
  // school phrases that the Python converter understands: their words are not variables
  let clean = stripStringLiterals(expr)
    .replace(/(?<![\p{L}\p{Nd}_])(?:eine\s+)?zufallszahl\s+(?:zwischen|von)(?![\p{L}\p{Nd}_])/giu, ' ')
    .replace(
      /(?<![\p{L}\p{Nd}_])anzahl\s+(?:der\s+)?elemente(?:\s+(?:des|im|in|von|vom|der))?(?:\s+(?:arrays?|feld(?:es)?|liste|listen)(?=\s+[\p{L}_]))?(?![\p{L}\p{Nd}_])/giu,
      ' ',
    );

  // Blank out calls matching multi-word project functions right before "("
  for (const fn of projectFuncsLower) {
    if (!fn.includes(' ')) continue;
    const escaped = fn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`\\b${escaped}\\s*(?=\\()`, 'gi'), ' ');
  }

  const re = /[A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean)) !== null) {
    const token = m[0];
    const start = m.index;
    const end = start + token.length;
    const prevChar = start > 0 ? clean[start - 1] : '';
    const nextChar = end < clean.length ? clean[end] : '';

    // Skip property/method name after "." (e.g. Math.sqrt, liste.length)
    if (prevChar === '.') continue;
    // Part of a number such as 1.5e3 or 2x
    if (/[0-9]/.test(prevChar)) continue;
    // A call "name(...)" is a function (built-in like wurzel(), länge(), runden() or
    // another structogram), not a variable — this check only reports variables.
    if (/^\s*\(/.test(clean.slice(end))) continue;
    // Skip known static namespaces before "." (e.g. Math in Math.sqrt)
    const lower = token.toLowerCase();
    if (nextChar === '.' && BUILTIN_DOT_TARGETS.has(lower)) continue;
    // Skip numeric-unit typos or single placeholders / reserved words
    if (IGNORE_IDENTIFIERS.has(lower) || CONDITION_FILLER_WORDS.has(lower)) continue;
    if (lang === 'en' && (ENGLISH_IGNORE_IDENTIFIERS.has(lower) || ENGLISH_FILLER_WORDS.has(lower))) continue;
    if (knownLower.has(lower) || projectFuncsLower.has(lower)) continue;

    if (!seenUnknownLower.has(lower)) {
      seenUnknownLower.add(lower);
      out.push(token);
    }
  }
}

/** Texts of freshly inserted boxes (see model/defaults.ts); nothing to report until they are edited. */
const UNCHANGED_PLACEHOLDERS: Partial<Record<DiagramNode['type'], string>> = {
  switch: 'Auswahl',
  for: 'Für i = 1 bis n',
};

export function findUnknownVariablesInText(
  rawText: string,
  nodeType: DiagramNode['type'],
  knownLowerInput: ReadonlySet<string>,
  projectFuncsLower: ReadonlySet<string>,
  lang: 'de' | 'en' = 'de',
): string[] {
  // own operators are read as the built-in operator they stand for
  const text = nodeType === 'sequence' || nodeType === 'subroutine' ? normalizeText(rawText) : rawText;
  const localKnown = new Set(knownLowerInput);
  const projectFuncs = new Set(projectFuncsLower);
  const unknowns: string[] = [];
  const seenUnknownLower = new Set<string>();

  const lines = text.split(/[\n;]+/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (TEMPLATE_SNIPPETS.has(line.toLowerCase())) continue;
    if (UNCHANGED_PLACEHOLDERS[nodeType] === line) continue;

    // 1. For-loop headers: extract defined loop variable, check bounds expressions
    if (nodeType === 'for') {
      const dummy: DiagramNode = { id: '__chk__', type: 'for', text: line, body: [] };
      for (const v of extractVariablesFromNode(dummy)) {
        localKnown.add(v.name.toLowerCase());
      }
      const forEachMatch = line.match(/\bin\s+(.+)$/i);
      if (forEachMatch) {
        collectUnknownsInExpression(
          forEachMatch[1],
          localKnown,
          projectFuncs,
          unknowns,
          seenUnknownLower,
          lang);
        continue;
      }
      const rangeMatch = line.match(/(?:\bvon\b|=|←|:=)\s*(.+)$/i);
      if (rangeMatch) {
        collectUnknownsInExpression(
          rangeMatch[1],
          localKnown,
          projectFuncs,
          unknowns,
          seenUnknownLower,
          lang);
      }
      continue;
    }

    // 2. Conditions (if / while / doWhile / switch)
    if (
      nodeType === 'if' ||
      nodeType === 'while' ||
      nodeType === 'doWhile' ||
      nodeType === 'switch'
    ) {
      const strippedCond = line
        .replace(/^(?:wiederhole\s+solange|solange|wenn|falls|while|until|repeat)\b\s*/i, '')
        .trim();
      if (!strippedCond || isPlainProse(strippedCond)) continue;
      collectUnknownsInExpression(
        strippedCond,
        localKnown,
        projectFuncs,
        unknowns,
        seenUnknownLower,
          lang);
      continue;
    }

    // 3. Operator-prefixed statement ("Op: rest")
    const opMatch = line.match(/^([A-Za-zäöüÄÖÜß\s]+?)\s*:(?!=)\s*(.*)$/);
    if (opMatch) {
      const opLabel = opMatch[1].trim().toLowerCase();
      const afterColon = opMatch[2].trim();
      if (!afterColon || TEMPLATE_SNIPPETS.has(afterColon.toLowerCase())) continue;

      if (
        opLabel.includes('deklar') ||
        opLabel.includes('declar') ||
        opLabel.includes('init')
      ) {
        // Add LHS declared variable to localKnown
        const dummy: DiagramNode = { id: '__chk__', type: 'sequence', text: line };
        for (const v of extractVariablesFromNode(dummy)) {
          localKnown.add(v.name.toLowerCase());
        }
        // Only check RHS expression after "=" / "←" / ":=" / second ":"
        const assignMatch = afterColon.match(/(?:(?<![=!<>])=(?!=)|←|:=|:)\s*(.+)$/);
        if (assignMatch) {
          collectUnknownsInExpression(
            assignMatch[1],
            localKnown,
            projectFuncs,
            unknowns,
            seenUnknownLower,
          lang);
        }
        continue;
      }

      if (opLabel.includes('einles')) {
        const dummy: DiagramNode = { id: '__chk__', type: 'sequence', text: line };
        for (const v of extractVariablesFromNode(dummy)) {
          localKnown.add(v.name.toLowerCase());
        }
        // Only inspect bracket expressions like Einlesen: arr[idx]
        const bracketMatches = afterColon.match(/\[([^\]]+)\]/g);
        if (bracketMatches) {
          for (const bm of bracketMatches) {
            collectUnknownsInExpression(
              bm,
              localKnown,
              projectFuncs,
              unknowns,
              seenUnknownLower,
          lang);
          }
        }
        continue;
      }

      if (opLabel.startsWith('zuweis')) {
        // Zuweisung: target = expr -> BOTH target and expr must reference declared vars
        collectUnknownsInExpression(
          afterColon,
          localKnown,
          projectFuncs,
          unknowns,
          seenUnknownLower,
          lang);
        continue;
      }

      if (opLabel.startsWith('aufruf') || opLabel.startsWith('call')) {
        if (projectFuncs.has(afterColon.toLowerCase())) continue;
        collectUnknownsInExpression(
          afterColon,
          localKnown,
          projectFuncs,
          unknowns,
          seenUnknownLower,
          lang);
        continue;
      }

      if (
        opLabel.includes('ausgab') ||
        opLabel.includes('rückgab') ||
        opLabel.includes('rueckgab') ||
        opLabel.includes('return')
      ) {
        if (isPlainProse(afterColon)) continue;
        collectUnknownsInExpression(
          afterColon,
          localKnown,
          projectFuncs,
          unknowns,
          seenUnknownLower,
          lang);
        continue;
      }

      continue;
    }

    // 4. Bare assignment without "Op:" (e.g. "x := 5", "preis = a + b", "a ← b") -> defines LHS
    const bareAssign = line.match(
      /^([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)\s*(?:(?<![=!<>])=(?!=)|←|:=)\s*(.+)$/,
    );
    if (bareAssign) {
      localKnown.add(bareAssign[1].toLowerCase());
      collectUnknownsInExpression(
        bareAssign[2],
        localKnown,
        projectFuncs,
        unknowns,
        seenUnknownLower,
          lang);
      continue;
    }

    // 5. Bare "Lies x" / "eingabe(a, b)" definitions
    if (/^(?:lies|eingabe)\b/i.test(line)) {
      const dummy: DiagramNode = { id: '__chk__', type: 'sequence', text: line };
      for (const v of extractVariablesFromNode(dummy)) {
        localKnown.add(v.name.toLowerCase());
      }
      continue;
    }

    // 6. Subroutine bare call (e.g. "abo_berechnen(a, b)") or bare function call
    if (nodeType === 'subroutine') {
      if (projectFuncs.has(line.toLowerCase())) continue;
      if (line.includes('(')) {
        collectUnknownsInExpression(
          line,
          localKnown,
          projectFuncs,
          unknowns,
          seenUnknownLower,
          lang);
      }
      continue;
    }

    if (/^[A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_ ]*\([^)]*\)/.test(line)) {
      collectUnknownsInExpression(
        line,
        localKnown,
        projectFuncs,
        unknowns,
        seenUnknownLower,
          lang);
    }
  }

  return unknowns;
}

function warningMessage(unknownNames: readonly string[]): string {
  return unknownNames.length === 1
    ? `Unbekannte Variable: ${unknownNames[0]}`
    : `Unbekannte Variablen: ${unknownNames.join(', ')}`;
}

export function checkNodeVariables(
  doc: StruktogrammDocument,
  nodeId: string,
  nodeType: DiagramNode['type'],
  text: string,
  projectDiagrams: readonly StruktogrammDocument[],
  lang: 'de' | 'en' = 'de',
): NodeVariableWarning | null {
  const scoped = collectVariablesInScope(doc, nodeId);
  const knownLower = new Set(scoped.map((v) => v.name.toLowerCase()));
  const funcs = collectProjectFunctions(projectDiagrams, doc.id);
  const projectFuncsLower = new Set(funcs.map((f) => f.name.toLowerCase()));

  const unknownNames = findUnknownVariablesInText(text, nodeType, knownLower, projectFuncsLower, lang);
  if (unknownNames.length === 0) return null;

  return { nodeId, unknownNames, message: warningMessage(unknownNames) };
}

export function collectDiagramWarnings(
  doc: StruktogrammDocument,
  projectDiagrams: readonly StruktogrammDocument[],
  lang: 'de' | 'en' = 'de',
): Map<string, NodeVariableWarning> {
  const warnings = new Map<string, NodeVariableWarning>();
  // Computed once for the whole diagram (per-node lookups would be quadratic).
  const scopes = collectAllScopes(doc);
  const projectFuncsLower = new Set(
    collectProjectFunctions(projectDiagrams, doc.id).map((f) => f.name.toLowerCase()),
  );

  const walk = (nodes: readonly DiagramNode[]) => {
    for (const node of nodes) {
      const known = scopes.get(node.id) ?? new Set<string>();
      const unknownNames = findUnknownVariablesInText(node.text, node.type, known, projectFuncsLower, lang);
      if (unknownNames.length > 0) {
        warnings.set(node.id, { nodeId: node.id, unknownNames, message: warningMessage(unknownNames) });
      }
      switch (node.type) {
        case 'if':
          walk(node.thenBranch);
          walk(node.elseBranch);
          break;
        case 'switch':
          for (const c of node.cases) walk(c.body);
          walk(node.defaultBranch);
          break;
        case 'while':
        case 'doWhile':
        case 'for':
          walk(node.body);
          break;
        default:
          break;
      }
    }
  };
  walk(doc.nodes);
  return warnings;
}
