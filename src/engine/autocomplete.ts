import type { NodeType, StruktogrammDocument } from '../model/types';
import {
  activeCustomOperators,
  scanTemplate,
  type CompiledOperator,
  type Placeholder,
} from './customOperators';
import {
  collectProjectFunctions,
  collectVariablesInScope,
  isCursorInString,
  type ScopedVariable,
} from './variableContext';

export type SuggestionKind =
  | 'operator'
  | 'keyword'
  | 'type'
  | 'parameter'
  | 'variable'
  | 'loop'
  | 'function';

export type CompletionPhase =
  | 'string'
  | 'operator_prefix'
  | 'decl_name'
  | 'decl_after_name'
  | 'decl_type'
  | 'decl_after_type'
  | 'assign_target'
  | 'call_target'
  | 'expression';

export interface AutocompleteSuggestion {
  id: string;
  kind: SuggestionKind;
  label: string;
  detail?: string;
  insertText: string;
  replaceStart: number;
  /** Cursor offset relative to `replaceStart` after insertion (defaults to `insertText.length`) */
  cursorOffset?: number;
  /** Keep popup open right after insertion (e.g. after inserting "als " -> immediately show types) */
  keepOpenAfterInsert?: boolean;
}

export interface PhaseAnalysis {
  phase: CompletionPhase;
  prefix: string;
  replaceStart: number;
  isInitializerDecl: boolean;
  isCallDecl: boolean;
  inCondition: boolean;
}

export const STATEMENT_OPERATORS: readonly { label: string; detail: string; detailEn: string }[] = [
  { label: 'Deklaration: ', detail: 'Neue Variable anlegen', detailEn: 'Declare new variable' },
  {
    label: 'Deklaration und Initialisierung: ',
    detail: 'Variable mit Startwert',
    detailEn: 'Declare & initialize',
  },
  {
    label: 'Deklaration und Einlesen: ',
    detail: 'Variable anlegen & einlesen',
    detailEn: 'Declare & read input',
  },
  {
    label: 'Deklaration und Initialisierung und Aufruf: ',
    detail: 'Mit Rückgabewert einer Funktion',
    detailEn: 'Declare from function call',
  },
  { label: 'Initialisierung: ', detail: 'Startwert setzen', detailEn: 'Initialize variable' },
  { label: 'Zuweisung: ', detail: 'Bestehende Variable ändern', detailEn: 'Assign variable' },
  { label: 'Einlesen: ', detail: 'Wert einlesen', detailEn: 'Read input' },
  { label: 'Ausgabe: ', detail: 'Text / Variable ausgeben', detailEn: 'Print output' },
  { label: 'Rückgabe: ', detail: 'Ergebnis zurückgeben', detailEn: 'Return value' },
  { label: 'Aufruf: ', detail: 'Anderes Struktogramm aufrufen', detailEn: 'Call subroutine' },
];

export const DATA_TYPES: readonly { name: string; detailDe: string; detailEn: string }[] = [
  { name: 'Ganzzahl', detailDe: 'Ganze Zahl (int)', detailEn: 'Integer' },
  { name: 'Dezimalzahl', detailDe: 'Kommazahl (double)', detailEn: 'Decimal / Float' },
  { name: 'Zeichenkette', detailDe: 'Text (String)', detailEn: 'String' },
  { name: 'Wahrheitswert', detailDe: 'wahr / falsch (boolean)', detailEn: 'Boolean' },
  { name: 'Zeichen', detailDe: 'Einzelnes Zeichen (char)', detailEn: 'Character' },
  { name: 'Feld', detailDe: 'Array / Liste', detailEn: 'Array / List' },
];

const CONDITION_KEYWORDS: readonly { name: string; detailDe: string; detailEn: string }[] = [
  { name: 'UND ', detailDe: 'Logisches UND', detailEn: 'Logical AND' },
  { name: 'ODER ', detailDe: 'Logisches ODER', detailEn: 'Logical OR' },
  { name: 'NICHT ', detailDe: 'Logisches NICHT', detailEn: 'Logical NOT' },
  { name: 'MOD ', detailDe: 'Divisionsrest', detailEn: 'Modulo' },
  { name: 'DIV ', detailDe: 'Ganzzahl-Division', detailEn: 'Integer division' },
  { name: 'wahr', detailDe: 'Wahrheitswert', detailEn: 'Boolean true' },
  { name: 'falsch', detailDe: 'Wahrheitswert', detailEn: 'Boolean false' },
];

const PLACEHOLDER_VAR_WORDS = new Set(['variable', 'element', 'wert', 'inhalt', 'datentyp']);

function isConditionNode(nodeType: NodeType | null): boolean {
  return (
    nodeType === 'if' ||
    nodeType === 'while' ||
    nodeType === 'doWhile' ||
    nodeType === 'for' ||
    nodeType === 'switch'
  );
}

/**
 * Determines what syntactic phase the cursor is currently in on the active statement line.
 */
export function analyzeCompletionPhase(
  textBeforeCursor: string,
  nodeType: NodeType | null = 'sequence',
): PhaseAnalysis {
  const len = textBeforeCursor.length;
  if (isCursorInString(textBeforeCursor)) {
    return {
      phase: 'string',
      prefix: '',
      replaceStart: len,
      isInitializerDecl: false,
      isCallDecl: false,
      inCondition: false,
    };
  }

  const lastBreak = Math.max(
    textBeforeCursor.lastIndexOf('\n'),
    textBeforeCursor.lastIndexOf(';'),
  );
  const lineOffset = lastBreak + 1;
  const rawLine = textBeforeCursor.slice(lineOffset);
  const trimmedLeftOffset = lineOffset + (rawLine.length - rawLine.trimStart().length);
  const line = rawLine.trimStart();

  const wordMatch = textBeforeCursor.match(/([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)$/);
  const wordPrefix = wordMatch ? wordMatch[1] : '';
  const wordStart = len - wordPrefix.length;

  // Conditions (if / while / doWhile / for / switch) never use statement operators like "Deklaration:"
  if (isConditionNode(nodeType)) {
    return {
      phase: 'expression',
      prefix: wordPrefix,
      replaceStart: wordStart,
      isInitializerDecl: false,
      isCallDecl: false,
      inCondition: true,
    };
  }

  // ":=" is an assignment, not the colon after an operator label like "Ausgabe:"
  const colonIdx = line.search(/:(?!=)/);
  const assignOrParenIdx = line.search(/(?<![=!<>])=(?!=)|←|:=|\(/);

  // 1. Before the first ":" and before any "=" / "("
  if (colonIdx === -1 && assignOrParenIdx === -1) {
    return {
      phase: 'operator_prefix',
      prefix: line,
      replaceStart: trimmedLeftOffset,
      isInitializerDecl: false,
      isCallDecl: nodeType === 'subroutine',
      inCondition: false,
    };
  }

  // 2. Line has "<OperatorLabel>: <afterColon>"
  if (colonIdx !== -1 && (assignOrParenIdx === -1 || colonIdx < assignOrParenIdx)) {
    const opLabel = line.slice(0, colonIdx).trim().toLowerCase();
    const afterColon = line.slice(colonIdx + 1);

    const isCallOp = opLabel.startsWith('aufruf') || opLabel.startsWith('call');
    const isAssignOp = opLabel.startsWith('zuweis');
    const isDeclOp =
      opLabel.includes('deklar') ||
      opLabel.includes('declar') ||
      opLabel.includes('init') ||
      opLabel.includes('einles');
    const isInitializerDecl =
      opLabel.includes('init') || opLabel.includes('aufruf');
    const isCallDecl = opLabel.includes('aufruf');

    // Has an expression already started after "=" / "(" / second ":"?
    const exprStartInAfter = afterColon.search(/(?<![=!<>])=(?!=)|←|:=|\(|:/);
    if (exprStartInAfter !== -1) {
      return {
        phase: 'expression',
        prefix: wordPrefix,
        replaceStart: wordStart,
        isInitializerDecl,
        isCallDecl,
        inCondition: false,
      };
    }

    if (isCallOp) {
      return {
        phase: 'call_target',
        prefix: wordPrefix,
        replaceStart: wordStart,
        isInitializerDecl: false,
        isCallDecl: true,
        inCondition: false,
      };
    }

    if (isAssignOp) {
      return {
        phase: 'assign_target',
        prefix: wordPrefix,
        replaceStart: wordStart,
        isInitializerDecl: false,
        isCallDecl: false,
        inCondition: false,
      };
    }

    if (isDeclOp) {
      // Check for "als <typePrefix>"
      const alsMatch = afterColon.match(/\bals\s+([A-Za-zäöüÄÖÜß0-9_]*)$/i);
      if (alsMatch) {
        const typePref = alsMatch[1];
        return {
          phase: 'decl_type',
          prefix: typePref,
          replaceStart: len - typePref.length,
          isInitializerDecl,
          isCallDecl,
          inCondition: false,
        };
      }

      // Check for "<name> als <Type> <trailing>"
      const afterTypeMatch = afterColon.match(
        /^\s*[A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*\s+\bals\s+[A-Za-zäöüÄÖÜß0-9_\[\]]+\s+(.*)$/i,
      );
      if (afterTypeMatch) {
        return {
          phase: 'decl_after_type',
          prefix: wordPrefix,
          replaceStart: wordStart,
          isInitializerDecl,
          isCallDecl,
          inCondition: false,
        };
      }

      // Check for "<name> <optional 'a'/'al'>" -> ready for "als " or "= "
      const afterNameMatch = afterColon.match(
        /^\s*([A-Za-zäöüÄÖÜß_][A-Za-zäöüÄÖÜß0-9_]*)\s+([A-Za-zäöüÄÖÜß]*)$/,
      );
      if (afterNameMatch && !PLACEHOLDER_VAR_WORDS.has(afterNameMatch[1].toLowerCase())) {
        const trailing = afterNameMatch[2];
        return {
          phase: 'decl_after_name',
          prefix: trailing,
          replaceStart: len - trailing.length,
          isInitializerDecl,
          isCallDecl,
          inCondition: false,
        };
      }

      // Still typing the new variable name right after "Deklaration...: "
      return {
        phase: 'decl_name',
        prefix: wordPrefix,
        replaceStart: wordStart,
        isInitializerDecl,
        isCallDecl,
        inCondition: false,
      };
    }

    // Ausgabe:, Rückgabe:, etc. -> expression
    return {
      phase: 'expression',
      prefix: wordPrefix,
      replaceStart: wordStart,
      isInitializerDecl: false,
      isCallDecl: false,
      inCondition: false,
    };
  }

  // Fallback (e.g. plain assignment "kosten = ...") -> expression
  return {
    phase: 'expression',
    prefix: wordPrefix,
    replaceStart: wordStart,
    isInitializerDecl: false,
    isCallDecl: false,
    inCondition: false,
  };
}

function mapScopedVarToSuggestion(
  v: ScopedVariable,
  replaceStart: number,
  options?: { appendAssign?: boolean; afterCursor?: string },
): AutocompleteSuggestion {
  const kind: SuggestionKind =
    v.source === 'parameter'
      ? 'parameter'
      : v.source === 'forLoop'
        ? 'loop'
        : v.source === 'function'
          ? 'function'
          : 'variable';

  if (v.source === 'function') {
    const hasParenAfter = options?.afterCursor?.trimStart().startsWith('(') ?? false;
    const insertText = hasParenAfter ? v.name : `${v.name}()`;
    const cursorOffset =
      !hasParenAfter && v.signature && v.signature.length > 0
        ? v.name.length + 1
        : insertText.length;
    return {
      id: `fn:${v.name}`,
      kind,
      label: v.name,
      detail: v.typeHint,
      insertText,
      replaceStart,
      cursorOffset,
      keepOpenAfterInsert: !hasParenAfter && Boolean(v.signature),
    };
  }

  const shouldAppendAssign =
    options?.appendAssign &&
    !(options.afterCursor?.trimStart().startsWith('=') ?? false);
  const insertText = shouldAppendAssign ? `${v.name} = ` : v.name;
  return {
    id: `var:${v.name}`,
    kind,
    label: v.name,
    detail: v.typeHint,
    insertText,
    replaceStart,
    cursorOffset: insertText.length,
    keepOpenAfterInsert: shouldAppendAssign,
  };
}

function rankMatches<T extends { label: string }>(items: T[], prefix: string): T[] {
  const q = prefix.trim().toLowerCase();
  if (!q) return items;
  const starts: T[] = [];
  const contains: T[] = [];
  for (const item of items) {
    const lower = item.label.toLowerCase();
    if (lower.trim() === q) continue;
    if (lower.startsWith(q)) starts.push(item);
    // Substring matches only from 2 characters on; a single letter would match almost everything.
    else if (q.length >= 2 && lower.includes(q)) contains.push(item);
  }
  return [...starts, ...contains];
}


export const ENGLISH_TYPES: readonly { name: string; detail: string }[] = [
  { name: 'Integer', detail: 'Whole number' },
  { name: 'Decimal', detail: 'Decimal / float' },
  { name: 'String', detail: 'Text' },
  { name: 'Boolean', detail: 'true / false' },
  { name: 'Character', detail: 'Single character' },
  { name: 'Array', detail: 'Array / list' },
];

/** The name of a new variable is typed freely, so no variables are offered there. */
function slotOffersVariables(op: CompiledOperator, slot: Placeholder): boolean {
  if (slot !== 'name') return slot === 'value' || slot === 'arguments';
  if (op.role === 'declaration' || op.role === 'declinit') return false;
  if (op.role === 'input') return !op.order.includes('type'); // with a type the variable is new
  return true;
}

/**
 * Suggestions for lines that begin like one of the own operators. `override` means the cursor is already
 * past the first fixed word of such a template, so the built-in suggestions would only get in the way.
 */
function customOperatorSuggestions(params: {
  lineText: string;
  lineStart: number;
  cursorPos: number;
  afterCursor: string;
  isDe: boolean;
  scopedVars: readonly ScopedVariable[];
  projectFuncs: readonly ScopedVariable[];
}): { override: boolean; items: AutocompleteSuggestion[] } {
  const { lineText, lineStart, cursorPos, afterCursor, isDe, scopedVars, projectFuncs } = params;
  const lead = lineText.length - lineText.trimStart().length;
  const text = lineText.slice(lead);
  const base = lineStart + lead;
  const operatorItems: AutocompleteSuggestion[] = [];
  const insideItems: AutocompleteSuggestion[] = [];
  /** the first word of a template that starts with a placeholder ("x ← 5") could just as well be a keyword */
  const openingItems: AutocompleteSuggestion[] = [];
  const seen = new Set<string>();
  const push = (list: AutocompleteSuggestion[], item: AutocompleteSuggestion) => {
    const key = `${item.kind}|${item.label}|${item.insertText}|${item.replaceStart}`;
    if (seen.has(key)) return;
    seen.add(key);
    list.push(item);
  };

  for (const op of [...activeCustomOperators()].sort((a, b) => a.index - b.index)) {
    const state = scanTemplate(op, text);
    if (!state || state.kind === 'complete') continue;

    if (state.kind === 'literal') {
      if (state.tokenIndex === 0) {
        if (!state.typed) continue;
        const literal = (op.tokens[0] as { lit: string }).lit;
        push(operatorItems, {
          id: `custom:${op.def.id}`,
          kind: 'operator',
          label: op.def.syntax,
          detail: op.def.title,
          insertText: literal,
          replaceStart: base + state.start,
          keepOpenAfterInsert: true,
        });
      } else if (state.completion.trim()) {
        push(insideItems, {
          id: `custom-lit:${op.def.id}:${state.tokenIndex}`,
          kind: 'keyword',
          label: state.completion.trim(),
          detail: op.def.title,
          insertText: state.completion,
          replaceStart: cursorPos,
          keepOpenAfterInsert: true,
        });
      }
      continue;
    }

    // the cursor is inside a placeholder; `fragment` is the part that is being typed right now
    const typed = state.typed;
    let fragment: string;
    if (state.slot === 'name') fragment = (/[^,]*$/.exec(typed)?.[0] ?? '').trimStart(); // "a, b" lists
    else if (state.slot === 'type' || state.slot === 'function') fragment = typed.trimStart();
    else fragment = /[\p{L}\p{N}_]*$/u.exec(typed)?.[0] ?? '';
    const replaceStart = cursorPos - fragment.length;
    const items: AutocompleteSuggestion[] = [];

    if (state.slot === 'type') {
      const types = isDe ? DATA_TYPES.map((t) => ({ name: t.name, detail: t.detailDe })) : ENGLISH_TYPES;
      for (const t of types) {
        items.push({ id: `type:${t.name}`, kind: 'type', label: t.name, detail: t.detail, insertText: t.name, replaceStart });
      }
    } else if (state.slot === 'function') {
      for (const f of projectFuncs) items.push(mapScopedVarToSuggestion(f, replaceStart, { afterCursor }));
    } else if (slotOffersVariables(op, state.slot)) {
      for (const v of scopedVars) items.push(mapScopedVarToSuggestion(v, replaceStart, { afterCursor }));
      if (state.slot !== 'name') for (const f of projectFuncs) items.push(mapScopedVarToSuggestion(f, replaceStart, { afterCursor }));
    }
    // a placeholder for an expression stays quiet until something is typed
    const quietWhenEmpty = state.slot === 'value' || state.slot === 'arguments';
    const shown = fragment ? rankMatches(items, fragment) : quietWhenEmpty ? [] : items;
    const opening = state.tokenIndex === 0;
    for (const item of shown.slice(0, 8)) push(opening ? openingItems : insideItems, item);

    // the fixed text that follows the placeholder ("as" in "Declare x as ...")
    // (only when there is nothing left to pick from: first the name, then the "as")
    const typedWord = typed.trim().toLowerCase();
    const knownWord = !opening || scopedVars.some((v) => v.name.toLowerCase() === typedWord);
    if (shown.length === 0 && knownWord && state.nextLiteral && typed.trim() && !/\s$/.test(typed) && state.nextLiteral.trim()) {
      push(opening ? openingItems : insideItems, {
        id: `custom-next:${op.def.id}:${state.tokenIndex}`,
        kind: 'keyword',
        label: state.nextLiteral.trim(),
        detail: op.def.title,
        insertText: state.nextLiteral,
        replaceStart: cursorPos,
        keepOpenAfterInsert: true,
      });
    }
  }

  return insideItems.length > 0
    ? { override: true, items: insideItems.slice(0, 8) }
    : { override: false, items: [...operatorItems, ...openingItems].slice(0, 8) };
}

export interface BuildSuggestionsParams {
  doc: StruktogrammDocument;
  nodeId: string;
  nodeType: NodeType | null;
  projectDiagrams: readonly StruktogrammDocument[];
  textValue: string;
  cursorPos: number;
  language: 'de' | 'en';
}

export function buildAutocompleteSuggestions({
  doc,
  nodeId,
  nodeType,
  projectDiagrams,
  textValue,
  cursorPos,
  language,
}: BuildSuggestionsParams): { analysis: PhaseAnalysis; suggestions: AutocompleteSuggestion[] } {
  const safePos = Math.max(0, Math.min(cursorPos, textValue.length));
  const beforeCursor = textValue.slice(0, safePos);
  const afterCursor = textValue.slice(safePos);

  const analysis = analyzeCompletionPhase(beforeCursor, nodeType);
  const isDe = language === 'de';

  // The built-in operators and their suggestions exist in German mode only; own operators work in both languages.
  if (analysis.phase === 'string') return { analysis, suggestions: [] };
  const hasOwnOperators =
    (nodeType === 'sequence' || nodeType === 'subroutine') && activeCustomOperators().length > 0;
  if (!hasOwnOperators && (!isDe || analysis.phase === 'decl_name')) {
    return { analysis, suggestions: [] };
  }

  const scopedVars = collectVariablesInScope(doc, nodeId);
  const projectFuncs = collectProjectFunctions(projectDiagrams, doc.id);

  let ownOperatorItems: AutocompleteSuggestion[] = [];
  if (hasOwnOperators) {
    const lineStart = beforeCursor.lastIndexOf('\n') + 1;
    const own = customOperatorSuggestions({
      lineText: beforeCursor.slice(lineStart),
      lineStart,
      cursorPos: safePos,
      afterCursor,
      isDe,
      scopedVars,
      projectFuncs,
    });
    if (own.override || !isDe) return { analysis, suggestions: own.items };
    ownOperatorItems = own.items;
    if (analysis.phase === 'decl_name') return { analysis, suggestions: [] };
  }

  // 1. Line start -> Operators (+ callable functions in subroutine + existing variables if single word)
  if (analysis.phase === 'operator_prefix') {
    const q = analysis.prefix.trim();
    const isSubroutine = nodeType === 'subroutine';

    const opSuggestions: AutocompleteSuggestion[] = STATEMENT_OPERATORS.map((op) => ({
      id: `op:${op.label}`,
      kind: 'operator',
      label: op.label.trimEnd(),
      detail: isDe ? op.detail : op.detailEn,
      insertText: op.label,
      replaceStart: analysis.replaceStart,
      keepOpenAfterInsert:
        op.label.startsWith('Aufruf') || op.label.startsWith('Zuweisung'),
    }));

    const funcSuggestions =
      isSubroutine && !q.includes(' ')
        ? projectFuncs.map((f) =>
            mapScopedVarToSuggestion(f, safePos - q.length, { afterCursor }),
          )
        : [];

    if (q.length === 0) {
      if (isSubroutine) {
        const subOps = opSuggestions.filter(
          (op) =>
            op.label.startsWith('Aufruf') ||
            op.label.includes('Initialisierung und Aufruf'),
        );
        return {
          analysis,
          suggestions: [...funcSuggestions, ...subOps].slice(0, 8),
        };
      }
      return { analysis, suggestions: [] };
    }

    const varSuggestions = !q.includes(' ')
      ? scopedVars.map((v) =>
          mapScopedVarToSuggestion(v, safePos - q.length, { appendAssign: false, afterCursor }),
        )
      : [];

    const rankedOps = rankMatches(opSuggestions, q);
    const rankedFuncs = rankMatches(funcSuggestions, q);
    const rankedVars = rankMatches(varSuggestions, q);
    // own operators match by their first word, so they rank with the built-in ones that start the same way
    const lowerQ = q.toLowerCase();
    const startingOps = rankedOps.filter((o) => o.label.toLowerCase().startsWith(lowerQ));
    const containingOps = rankedOps.filter((o) => !o.label.toLowerCase().startsWith(lowerQ));
    const ops = [...startingOps, ...ownOperatorItems, ...containingOps];
    const combined = isSubroutine ? [...rankedFuncs, ...ops, ...rankedVars] : [...ops, ...rankedVars];
    return { analysis, suggestions: combined.slice(0, 8) };
  }

  // 2. After variable name in declaration -> suggest "als " (and "= " for initializers)
  if (analysis.phase === 'decl_after_name') {
    const items: AutocompleteSuggestion[] = [
      {
        id: 'kw:als',
        kind: 'keyword',
        label: 'als',
        detail: isDe ? 'Datentyp festlegen' : 'Specify data type',
        insertText: 'als ',
        replaceStart: analysis.replaceStart,
        keepOpenAfterInsert: true,
      },
    ];
    if (analysis.isInitializerDecl) {
      items.push({
        id: 'kw:=',
        kind: 'keyword',
        label: '=',
        detail: isDe ? 'Startwert zuweisen' : 'Assign initial value',
        insertText: '= ',
        replaceStart: analysis.replaceStart,
        keepOpenAfterInsert: analysis.isCallDecl,
      });
    }
    const filtered = analysis.prefix ? rankMatches(items, analysis.prefix) : items;
    return { analysis, suggestions: filtered };
  }

  // 3. Data types right after "als "
  if (analysis.phase === 'decl_type') {
    const hasEqualsAfter = /^\s*=/.test(afterCursor);
    const typeItems: AutocompleteSuggestion[] = DATA_TYPES.map((dt) => {
      const appendEq = analysis.isInitializerDecl && !hasEqualsAfter;
      const insertText = appendEq ? `${dt.name} = ` : `${dt.name} `;
      return {
        id: `type:${dt.name}`,
        kind: 'type',
        label: dt.name,
        detail: isDe ? dt.detailDe : dt.detailEn,
        insertText,
        replaceStart: analysis.replaceStart,
        keepOpenAfterInsert: appendEq && analysis.isCallDecl,
      };
    });
    const ranked = analysis.prefix ? rankMatches(typeItems, analysis.prefix) : typeItems;
    return { analysis, suggestions: ranked.slice(0, 8) };
  }

  // 4. After data type in initializer declaration -> suggest "= "
  if (analysis.phase === 'decl_after_type') {
    if (!analysis.isInitializerDecl || /^\s*=/.test(afterCursor)) {
      return { analysis, suggestions: [] };
    }
    return {
      analysis,
      suggestions: [
        {
          id: 'kw:=',
          kind: 'keyword',
          label: '=',
          detail: isDe ? 'Wert / Funktionsaufruf zuweisen' : 'Assign value',
          insertText: '= ',
          replaceStart: analysis.replaceStart,
          keepOpenAfterInsert: analysis.isCallDecl,
        },
      ],
    };
  }

  // 5. After "Zuweisung: " -> ONLY existing variables (NO operators, NO types!)
  if (analysis.phase === 'assign_target') {
    const varItems = scopedVars.map((v) =>
      mapScopedVarToSuggestion(v, analysis.replaceStart, { appendAssign: true, afterCursor }),
    );
    const ranked = analysis.prefix ? rankMatches(varItems, analysis.prefix) : varItems;
    return { analysis, suggestions: ranked.slice(0, 8) };
  }

  // 6. After "Aufruf: " or in subroutine -> ONLY functions first (NO Deklaration/Zuweisung!)
  if (analysis.phase === 'call_target') {
    const funcItems = projectFuncs.map((f) =>
      mapScopedVarToSuggestion(f, analysis.replaceStart, { afterCursor }),
    );
    const ranked = analysis.prefix ? rankMatches(funcItems, analysis.prefix) : funcItems;
    return { analysis, suggestions: ranked.slice(0, 8) };
  }

  // 7. Expression phase (after "=", in Ausgabe/Rückgabe/Einlesen/args/conditions)
  if (!analysis.prefix && !analysis.isCallDecl) {
    return { analysis, suggestions: [] };
  }

  const varItems = scopedVars.map((v) =>
    mapScopedVarToSuggestion(v, analysis.replaceStart, { afterCursor }),
  );
  const funcItems = projectFuncs.map((f) =>
    mapScopedVarToSuggestion(f, analysis.replaceStart, { afterCursor }),
  );
  const condItems: AutocompleteSuggestion[] = analysis.inCondition
    ? CONDITION_KEYWORDS.map((kw) => ({
        id: `kw:${kw.name}`,
        kind: 'keyword',
        label: kw.name.trim(),
        detail: isDe ? kw.detailDe : kw.detailEn,
        insertText: kw.name,
        replaceStart: analysis.replaceStart,
      }))
    : [];

  const pool = analysis.isCallDecl
    ? [...funcItems, ...varItems, ...condItems]
    : [...varItems, ...funcItems, ...condItems];

  const ranked = analysis.prefix ? rankMatches(pool, analysis.prefix) : funcItems;
  return { analysis, suggestions: ranked.slice(0, 8) };
}
