import type { DiagramNode, StruktogrammDocument } from '../model/types';

export type VariableSource =
  | 'parameter'
  | 'declaration'
  | 'assignment'
  | 'input'
  | 'forLoop'
  | 'function';

export interface ScopedVariable {
  name: string;
  source: VariableSource;
  typeHint?: string;
  /** Parameter signature when source === 'function' */
  signature?: string;
}

const RESERVED_IDENTIFIERS = new Set([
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
  'als',
  'und',
  'oder',
  'nicht',
  'and',
  'or',
  'not',
  'mod',
  'div',
  'wahr',
  'falsch',
  'true',
  'false',
  'sonst',
  'bis',
  'von',
  'schrittweite',
  'ganzzahl',
  'dezimalzahl',
  'zeichenkette',
  'wahrheitswert',
  'boolean',
  'int',
  'integer',
  'double',
  'float',
  'string',
  'solange',
  'wiederhole',
  'zähle',
  'zaehle',
]);

const TYPE_WORDS = new Set([
  'int', 'integer', 'long', 'short', 'byte', 'double', 'float', 'real', 'string', 'char',
  'boolean', 'bool', 'ganzzahl', 'dezimalzahl', 'kommazahl', 'gleitkommazahl',
  'zeichenkette', 'zeichen', 'wahrheitswert', 'text', 'zahl',
]);

function isValidIdent(token: string): boolean {
  if (!/^[A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*$/.test(token)) return false;
  return !RESERVED_IDENTIFIERS.has(token.toLowerCase());
}

const STRING_CLOSERS: Record<string, readonly string[]> = {
  '"': ['"'],
  "'": ["'"],
  '„': ['“', '”', '"'],
  '“': ['”', '“'],
  '‚': ['‘', '’'],
  '«': ['»'],
  '»': ['«'],
};

/**
 * If a string literal starts at `i`, returns the index just after its closing quote
 * (or text.length when it is not closed yet); otherwise -1. Supports German quotes
 * („…“, ‚…‘, «…») and treats an apostrophe inside a word ("geht's") as plain text.
 */
export function stringEndAt(text: string, i: number): number {
  const ch = text[i];
  const closers = STRING_CLOSERS[ch];
  if (!closers) return -1;
  if (ch === "'" && i > 0 && /[A-Za-zäöüÄÖÜß0-9]/.test(text[i - 1])) return -1;
  for (let j = i + 1; j < text.length; j++) {
    if (closers.includes(text[j]) && text[j - 1] !== '\\') return j + 1;
  }
  return text.length;
}

/** Strip quoted string literals so identifiers inside quotes are ignored. */
export function stripStringLiterals(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const end = stringEndAt(text, i);
    if (end !== -1) {
      out += '""';
      i = end;
    } else {
      out += text[i];
      i += 1;
    }
  }
  return out;
}

export function parseParameterList(parameterList?: string): ScopedVariable[] {
  if (!parameterList || !parameterList.trim()) return [];
  const result: ScopedVariable[] = [];
  for (const rawPart of parameterList.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    // Supports "p_monate", "preis: Dezimalzahl", "preis als Dezimalzahl"
    const colonMatch = part.match(/^([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)\s*(?::|\bals\b)\s*(.+)$/i);
    if (colonMatch) {
      const name = colonMatch[1];
      const typeHint = colonMatch[2].trim();
      if (isValidIdent(name)) {
        result.push({ name, source: 'parameter', typeHint });
      }
      continue;
    }
    const nameMatch = part.match(/^([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)/);
    if (nameMatch && isValidIdent(nameMatch[1])) {
      result.push({ name: nameMatch[1], source: 'parameter' });
    }
  }
  return result;
}

export function parseDiagramParameters(doc: Pick<StruktogrammDocument, 'name' | 'parameterList'>): ScopedVariable[] {
  const merged: string[] = [];
  if (doc.parameterList?.trim()) {
    merged.push(doc.parameterList);
  }
  const titleParamsMatch = doc.name.match(/^[^(]+\(([^)]*)\)/);
  if (titleParamsMatch && titleParamsMatch[1].trim()) {
    merged.push(titleParamsMatch[1]);
  }
  // Parameters may be given both in the title "f(a, b)" and in the parameter list.
  const seen = new Set<string>();
  return parseParameterList(merged.join(',')).filter((p) => {
    const key = p.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function extractDiagramFunctionName(docName: string): string {
  const idx = docName.indexOf('(');
  return (idx !== -1 ? docName.slice(0, idx) : docName).trim();
}

/**
 * Collects all other structograms in the active project so they can be
 * suggested when writing calls (e.g. "Aufruf: ..." or "... = abo_...").
 */
export function collectProjectFunctions(
  diagrams: readonly StruktogrammDocument[],
  currentDiagramId?: string,
): ScopedVariable[] {
  const out: ScopedVariable[] = [];
  const seen = new Set<string>();

  // The current diagram is included on purpose, but last: recursive calls such as
  // fakultaet(n - 1) are possible without it crowding out the other structograms.
  const ordered = [
    ...diagrams.filter((d) => d.id !== currentDiagramId),
    ...diagrams.filter((d) => d.id === currentDiagramId),
  ];
  for (const d of ordered) {
    const funcName = extractDiagramFunctionName(d.name).replace(/\s+/g, ' ');
    if (!funcName || !/^[A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_ ]*$/.test(funcName)) continue;
    if (seen.has(funcName)) continue;
    seen.add(funcName);

    const params = parseDiagramParameters(d).map((p) => p.name);
    const sig = params.join(', ');
    out.push({
      name: funcName,
      source: 'function',
      signature: sig,
      typeHint: `(${sig})`,
    });
  }
  return out;
}

export function extractVariablesFromNode(node: DiagramNode): ScopedVariable[] {
  const text = node.text.trim();
  if (!text) return [];
  const out: ScopedVariable[] = [];

  if (node.type === 'for') {
    const forMatch = text.match(
      /^(?:z[äa]hle\s+|f[üu]r\s+|for\s*\(\s*(?:int\s+)?|for\s+)?([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)\s*(?:=|←|:=|\bvon\b)/i,
    );
    if (forMatch && isValidIdent(forMatch[1])) {
      out.push({ name: forMatch[1], source: 'forLoop' });
      return out;
    }
    // "für jedes element in liste", "for each x in xs", "for x in xs"
    const eachMatch = text.match(
      /^(?:f[üu]r\s+(?:jedes|jede|jeden)|for\s+each|for)\s+([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)\s+(?:in|aus|of)\b/i,
    );
    if (eachMatch && isValidIdent(eachMatch[1])) {
      out.push({ name: eachMatch[1], source: 'forLoop' });
    }
    return out;
  }

  if (node.type !== 'sequence' && node.type !== 'subroutine') {
    return out;
  }

  for (const rawLine of text.split(/\r?\n|;/)) {
    const line = rawLine.trim();
    if (!line) continue;

    // 1. General "<OperatorLabel>: <rest>" pattern
    // Matches "Deklaration und Initialisierung: ...", "deklartion und iniatlaisrung: random als Zeichenkette: name+alter",
    // "Zuweisung: name = \"Eren\"", "Einlesen: alter", etc.
    const colonOpMatch = line.match(/^([A-Za-zäöüÄÖÜß\s]+?)\s*:(?!=)\s*(.+)$/);
    if (colonOpMatch) {
      const opLabel = colonOpMatch[1].trim().toLowerCase();
      let rest = colonOpMatch[2].trim();

      // Skip output/return/call statements — they consume variables rather than declaring new ones
      if (
        !opLabel.startsWith('ausgabe') &&
        !opLabel.startsWith('zeilenweise') &&
        !opLabel.startsWith('rückgabe') &&
        !opLabel.startsWith('rueckgabe') &&
        !opLabel.startsWith('return') &&
        !opLabel.startsWith('output') &&
        !opLabel.startsWith('aufruf') &&
        !opLabel.startsWith('call')
      ) {
        // Cut off initializer after "=", "←", ":=" OR a second ":" (e.g. "random als Zeichenkette: name+alter")
        const exprIdx = rest.search(/(?<![=!<>])=(?!=)|←|:=|:/);
        if (exprIdx !== -1) {
          rest = rest.slice(0, exprIdx).trim();
        }
        let typeHint: string | undefined;
        const typeMatch = rest.match(/^(.*?)\s+\bals\b\s+([A-Za-zäöüÄÖÜß0-9_\[\]]+)$/i);
        if (typeMatch) {
          rest = typeMatch[1].trim();
          typeHint = typeMatch[2].trim();
        }
        for (const v of rest.split(',')) {
          const cleaned = v.trim().replace(/\[\]$/, '');
          if (isValidIdent(cleaned)) {
            out.push({
              name: cleaned,
              source: opLabel.startsWith('einles') || opLabel.startsWith('input') ? 'input' : 'declaration',
              typeHint,
            });
          }
        }
        continue;
      }
    }

    const cleanLine = stripStringLiterals(line);

    // 2a. Type-first declaration: "int zahl = 5", "Ganzzahl zahl ← 5", "String a, b"
    const typeFirst = cleanLine.match(
      /^([A-Za-zäöüÄÖÜß]+)(?:\[\])?\s+([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*(?:\s*,\s*[A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)*)\s*(?:(?<![=!<>])=(?!=)|←|:=|$)/,
    );
    if (typeFirst && TYPE_WORDS.has(typeFirst[1].toLowerCase())) {
      for (const v of typeFirst[2].split(',')) {
        const name = v.trim();
        if (isValidIdent(name)) out.push({ name, source: 'declaration', typeHint: typeFirst[1] });
      }
      continue;
    }

    // 2b. Read statements: "Lies x", "lese a, b", "eingabe(x)", "einlesen(x)", "read(x)"
    const readMatch = cleanLine.match(
      /^(?:lies|lese|eingabe|einlesen|input|read)\s*(?:\(\s*([^)]*)\)|\s([^=]+))$/i,
    );
    if (readMatch) {
      for (const v of (readMatch[1] ?? readMatch[2] ?? '').split(',')) {
        const name = v.trim();
        if (isValidIdent(name)) out.push({ name, source: 'input' });
      }
      continue;
    }

    // 2c. Plain assignment without operator prefix: "kosten = ...", "summe ← 0", "summe := 0", "arr[i] = ..."
    const assignMatch = cleanLine.match(
      /^([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)(?:\[[^\]]*\])?\s*(?:(?<![=!<>])=(?!=)|←|:=)/,
    );
    if (assignMatch && isValidIdent(assignMatch[1])) {
      out.push({ name: assignMatch[1], source: 'assignment' });
    }
  }

  return out;
}

function addVars(target: Map<string, ScopedVariable>, vars: readonly ScopedVariable[]) {
  for (const v of vars) {
    const key = v.name.toLowerCase();
    const prev = target.get(key);
    if (!prev) {
      target.set(key, v);
    } else if (!prev.typeHint && v.typeHint) {
      target.set(key, { ...prev, typeHint: v.typeHint });
    }
  }
}

/** All variables a subtree creates (loop counters stay local to their loop). */
function collectDeep(nodes: readonly DiagramNode[], target: Map<string, ScopedVariable>): void {
  for (const node of nodes) {
    if (node.type === 'sequence' || node.type === 'subroutine') {
      addVars(target, extractVariablesFromNode(node));
    } else if (node.type === 'if') {
      collectDeep(node.thenBranch, target);
      collectDeep(node.elseBranch, target);
    } else if (node.type === 'switch') {
      for (const c of node.cases) collectDeep(c.body, target);
      collectDeep(node.defaultBranch, target);
    } else {
      collectDeep(node.body, target);
    }
  }
}

/**
 * Walks the diagram in reading order and returns the variables visible at
 * `targetNodeId`. Structograms are pseudocode, so a variable assigned inside a
 * branch or loop body stays known after that block (e.g. "ergebnis" set in both
 * branches of an if). A do-while condition is evaluated after its body, so it
 * also sees the body's variables.
 */
function walkNodesUntil(
  nodes: readonly DiagramNode[],
  targetNodeId: string,
  scope: Map<string, ScopedVariable>,
): Map<string, ScopedVariable> | null {
  for (const node of nodes) {
    if (node.id === targetNodeId) {
      if (node.type === 'doWhile') {
        const withBody = new Map(scope);
        collectDeep(node.body, withBody);
        return withBody;
      }
      return scope;
    }

    if (node.type === 'for') {
      const innerScope = new Map(scope);
      addVars(innerScope, extractVariablesFromNode(node));
      const hit = walkNodesUntil(node.body, targetNodeId, innerScope);
      if (hit) return hit;
    } else if (node.type === 'while' || node.type === 'doWhile') {
      const hit = walkNodesUntil(node.body, targetNodeId, new Map(scope));
      if (hit) return hit;
    } else if (node.type === 'if') {
      const hitThen = walkNodesUntil(node.thenBranch, targetNodeId, new Map(scope));
      if (hitThen) return hitThen;
      const hitElse = walkNodesUntil(node.elseBranch, targetNodeId, new Map(scope));
      if (hitElse) return hitElse;
    } else if (node.type === 'switch') {
      for (const c of node.cases) {
        const hitCase = walkNodesUntil(c.body, targetNodeId, new Map(scope));
        if (hitCase) return hitCase;
      }
      const hitDef = walkNodesUntil(node.defaultBranch, targetNodeId, new Map(scope));
      if (hitDef) return hitDef;
    }

    // Variables created by this node (or anywhere inside its block) are known afterwards.
    collectDeep([node], scope);
  }
  return null;
}

/**
 * The lower-case names visible at every node, computed in ONE walk with the same
 * rules as collectVariablesInScope (which is per node and would make a whole-diagram
 * check quadratic: ~3 s at 1 200 nodes).
 */
export function collectAllScopes(doc: StruktogrammDocument): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const base = new Map<string, ScopedVariable>();
  addVars(base, parseDiagramParameters(doc));

  const walk = (nodes: readonly DiagramNode[], scope: Map<string, ScopedVariable>) => {
    for (const node of nodes) {
      if (node.type === 'doWhile') {
        const withBody = new Map(scope);
        collectDeep(node.body, withBody);
        out.set(node.id, new Set(withBody.keys()));
      } else {
        out.set(node.id, new Set(scope.keys()));
      }

      if (node.type === 'for') {
        const inner = new Map(scope);
        addVars(inner, extractVariablesFromNode(node));
        walk(node.body, inner);
      } else if (node.type === 'while' || node.type === 'doWhile') {
        walk(node.body, new Map(scope));
      } else if (node.type === 'if') {
        walk(node.thenBranch, new Map(scope));
        walk(node.elseBranch, new Map(scope));
      } else if (node.type === 'switch') {
        for (const c of node.cases) walk(c.body, new Map(scope));
        walk(node.defaultBranch, new Map(scope));
      }

      collectDeep([node], scope);
    }
  };
  walk(doc.nodes, base);
  return out;
}

export function collectVariablesInScope(
  doc: StruktogrammDocument,
  targetNodeId: string,
): ScopedVariable[] {
  const scope = new Map<string, ScopedVariable>();
  addVars(scope, parseDiagramParameters(doc));
  const resolved = walkNodesUntil(doc.nodes, targetNodeId, scope) ?? scope;
  return Array.from(resolved.values());
}

export interface EditingContext {
  inString: boolean;
  allowSuggestions: boolean;
  preferFunctions: boolean;
  prefix: string;
  replaceStart: number;
}

export function isCursorInString(textBeforeCursor: string): boolean {
  let i = 0;
  while (i < textBeforeCursor.length) {
    const end = stringEndAt(textBeforeCursor, i);
    if (end === -1) {
      i += 1;
      continue;
    }
    // An unterminated literal reaching the cursor means we are inside it.
    const closed = end <= textBeforeCursor.length &&
      end - 1 > i &&
      (STRING_CLOSERS[textBeforeCursor[i]] ?? []).includes(textBeforeCursor[end - 1]);
    if (!closed) return true;
    i = end;
  }
  return false;
}

export function detectEditingContext(textBeforeCursor: string): EditingContext {
  if (isCursorInString(textBeforeCursor)) {
    return {
      inString: true,
      allowSuggestions: false,
      preferFunctions: false,
      prefix: '',
      replaceStart: textBeforeCursor.length,
    };
  }

  // Only examine current statement line
  const lastBreak = Math.max(
    textBeforeCursor.lastIndexOf('\n'),
    textBeforeCursor.lastIndexOf(';'),
  );
  const currentLine = textBeforeCursor.slice(lastBreak + 1);
  let preferFunctions = false;

  // Check if cursor is in the *new variable name* part of a declaration
  const declHeaderMatch = currentLine.match(
    /^\s*([A-Za-zäöüÄÖÜß\s]+?)\s*:(?!=)\s*(.*)$/i,
  );
  if (declHeaderMatch) {
    const opLabel = declHeaderMatch[1].trim().toLowerCase();
    const afterColon = declHeaderMatch[2];
    const isCallOp = opLabel.startsWith('aufruf') || opLabel.startsWith('call');
    if (isCallOp && !afterColon.includes('(')) {
      preferFunctions = true;
    }

    const isDeclLike =
      opLabel.includes('deklar') ||
      opLabel.includes('declar') ||
      opLabel.includes('init') ||
      opLabel.includes('einles');
    // Still before "=", "←", ":=", "(", or a second ":" (e.g. "als Zeichenkette: name+alter")
    if (isDeclLike && !/(?:=|←|:=|\(|:)/.test(afterColon)) {
      return {
        inString: false,
        allowSuggestions: false,
        preferFunctions: false,
        prefix: '',
        replaceStart: textBeforeCursor.length,
      };
    }
  }

  const wordMatch = textBeforeCursor.match(/([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)$/);
  if (!wordMatch) {
    return {
      inString: false,
      allowSuggestions: true,
      preferFunctions,
      prefix: '',
      replaceStart: textBeforeCursor.length,
    };
  }

  const prefix = wordMatch[1];
  return {
    inString: false,
    allowSuggestions: true,
    preferFunctions,
    prefix,
    replaceStart: textBeforeCursor.length - prefix.length,
  };
}
