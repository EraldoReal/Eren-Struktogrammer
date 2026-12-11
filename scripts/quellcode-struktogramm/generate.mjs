// Erzeugt aus dem gesamten Quellcode dieses Projekts Struktogrammer-Projektdateien (.stgp).
// Aufruf: node scripts/quellcode-struktogramm/generate.mjs  ->  Ausgabe in quellcode-struktogramm/
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const outDir = path.join(root, 'quellcode-struktogramm');

// ---------------------------------------------------------------- Elemente ---
const seq = (text) => ({ type: 'sequence', text });
const sub = (text) => ({ type: 'subroutine', text });
const iff = (text, thenBranch, elseBranch = []) => ({ type: 'if', text, thenBranch, elseBranch });
const loop = (type, text, body) => ({ type, text, body });

// ------------------------------------------------------- TypeScript / TSX ---
let sf; // aktuelle Quelldatei
let diagrams; // Struktogramme der aktuellen Datei
let usedComments;
let usedNames;
let isTest = false;

const raw = (node) => sf.text.slice(node.getStart(sf), node.end);

function newDiagram(name, params = '') {
  let unique = name;
  for (let i = 2; usedNames.has(unique); i++) unique = `${name} #${i}`;
  usedNames.add(unique);
  const d = { name: unique, params, nodes: [] };
  diagrams.push(d);
  return d;
}

function dedent(text) {
  const lines = text.split('\n');
  const indents = lines.slice(1).filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length);
  const cut = indents.length ? Math.min(...indents) : 0;
  return [lines[0], ...lines.slice(1).map((l) => l.slice(cut))].join('\n');
}

function commentRanges(pos) {
  return [...(ts.getLeadingCommentRanges(sf.text, pos) ?? []), ...(ts.getTrailingCommentRanges(sf.text, pos) ?? [])];
}

function commentNodes(ranges) {
  const texts = [];
  for (const r of ranges) {
    if (usedComments.has(r.pos)) continue;
    usedComments.add(r.pos);
    texts.push(dedent(sf.text.slice(r.pos, r.end)));
  }
  return texts.length ? [seq(texts.join('\n'))] : [];
}

const isFn = (n) => ts.isArrowFunction(n) || ts.isFunctionExpression(n);
const isBlockFn = (n) =>
  (isFn(n) && n.body && ts.isBlock(n.body) && n.body.statements.length > 0) ||
  ((ts.isMethodDeclaration(n) || ts.isGetAccessorDeclaration(n) || ts.isSetAccessorDeclaration(n)) && !!n.body);
const isJsx = (n) => ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n);

function containsJsx(n) {
  if (isJsx(n)) return true;
  if (isBlockFn(n)) return false;
  return !!ts.forEachChild(n, (c) => containsJsx(c) || undefined);
}

const OPERATORS = new Map([
  [ts.SyntaxKind.AmpersandAmpersandToken, 'AND'],
  [ts.SyntaxKind.BarBarToken, 'OR'],
  [ts.SyntaxKind.EqualsEqualsEqualsToken, '=='],
  [ts.SyntaxKind.ExclamationEqualsEqualsToken, '!='],
  [ts.SyntaxKind.QuestionQuestionToken, 'ERSATZ'],
]);

const params = (fn) => fn.parameters.map((p) => expr(p, 'Parameter')).join(', ');

/** Ausdruck als Text: Operatoren übersetzt, Funktionen mit Block in eigene Struktogramme ausgelagert. */
function expr(node, owner, label) {
  const edits = [];
  const visit = (n, name) => {
    if (isBlockFn(n)) {
      const key = n.name ? raw(n.name) : name ?? 'Funktion';
      const full = `${owner} › ${key}`;
      const d = functionDiagram(n, full);
      const prefix = ts.isMethodDeclaration(n) || ts.isAccessor(n) ? `${key}: ` : '';
      edits.push([n.getStart(sf), n.end, `${prefix}⟨Funktion → ${d.name}⟩`]);
      return;
    }
    let next = name;
    if ((ts.isPropertyAssignment(n) || ts.isVariableDeclaration(n) || ts.isPropertyDeclaration(n)) && n.name) next = raw(n.name);
    if (ts.isJsxAttribute(n)) next = raw(n.name);
    if (ts.isCallExpression(n)) {
      const callee = raw(n.expression).split('\n').pop().replace(/^\s*\./, '');
      next = name ? `${name}.${callee}` : callee.length > 40 ? 'Aufruf' : callee;
    }
    if (ts.isBinaryExpression(n) && OPERATORS.has(n.operatorToken.kind)) {
      edits.push([n.operatorToken.getStart(sf), n.operatorToken.end, OPERATORS.get(n.operatorToken.kind)]);
    }
    if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken) {
      edits.push([n.getStart(sf), n.getStart(sf) + 1, 'NOT ']);
    }
    if (ts.isAwaitExpression(n)) edits.push([n.getStart(sf), n.getStart(sf) + 5, 'WARTE AUF']);
    ts.forEachChild(n, (c) => visit(c, next));
  };
  visit(node, label);
  // Von hinten ersetzen, damit die Positionen gültig bleiben.
  let text = raw(node);
  const base = node.getStart(sf);
  for (const [a, b, t] of edits.sort((x, y) => y[0] - x[0])) text = text.slice(0, a - base) + t + text.slice(b - base);
  return dedent(text);
}

function functionDiagram(fn, name) {
  const d = newDiagram(name);
  d.params = fn.parameters.map((p) => expr(p, d.name)).join(', ');
  const head = [];
  const mods = (ts.canHaveModifiers(fn) ? ts.getModifiers(fn) : undefined)?.map(raw) ?? [];
  if (mods.includes('async')) head.push(seq('Asynchrone Funktion (darf WARTE AUF benutzen)'));
  if (fn.type) head.push(seq(`Rückgabetyp: ${raw(fn.type)}`));
  d.nodes = [...head, ...body(fn.body, d.name)];
  return d;
}

function body(node, owner) {
  if (!node) return [];
  if (ts.isBlock(node)) {
    const out = statements(node.statements, owner);
    return [...out, ...commentNodes(commentRanges(node.statements.end))];
  }
  if (ts.isExpression(node)) return valueNodes('Rückgabe', node, owner);
  return statement(node, owner);
}

function statements(list, owner) {
  const out = [];
  let imports = [];
  const flush = () => {
    if (imports.length) out.push(seq(imports.join('\n')));
    imports = [];
  };
  for (const s of list) {
    const comments = commentNodes(ts.getLeadingCommentRanges(sf.text, s.pos) ?? []);
    if (comments.length) flush();
    out.push(...comments);
    if (ts.isImportDeclaration(s)) imports.push(`Einbinden: ${raw(s).replace(/\s*\n\s*/g, ' ')}`);
    else {
      flush();
      const before = diagrams.length;
      const converted = statement(s, owner);
      out.push(...forgottenComments(s, converted, diagrams.slice(before)), ...converted);
    }
    const trailing = commentNodes(ts.getTrailingCommentRanges(sf.text, s.end) ?? []);
    if (trailing.length) flush();
    out.push(...trailing);
  }
  flush();
  return out;
}

/** Kommentare mitten in einer Anweisung (z. B. zwischen Eigenschaften), die sonst nirgends auftauchen. */
function forgottenComments(statementNode, converted, created) {
  const found = new Map();
  const visit = (n) => {
    for (const r of ts.getLeadingCommentRanges(sf.text, n.pos) ?? []) found.set(r.pos, r);
    for (const r of ts.getTrailingCommentRanges(sf.text, n.end) ?? []) if (r.end <= statementNode.end) found.set(r.pos, r);
    n.getChildren(sf).forEach(visit);
  };
  statementNode.getChildren(sf).forEach(visit);
  if (!found.size) return [];
  const squash = (t) => t.replace(/\\n|\s+/g, '');
  const shown = squash(JSON.stringify([converted, created]));
  const lost = [...found.values()].filter((r) => {
    if (r.pos < statementNode.getStart(sf)) return false; // steht schon vor der Anweisung
    const first = sf.text.slice(r.pos, r.end).split('\n')[0];
    return !shown.includes(squash(JSON.stringify(first).slice(1, -1)));
  });
  lost.forEach((r) => usedComments.delete(r.pos));
  return commentNodes(lost.sort((a, b) => a.pos - b.pos));
}

const unwrap = (n) => {
  while (n && (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n))) n = n.expression;
  return n;
};

/** "prefix: wert" – baut bei Anzeige (JSX) oder sehr großen Datenliteralen mehrere Elemente. */
function valueNodes(prefix, value, owner, label) {
  const inner = unwrap(value);
  if (containsJsx(value)) {
    const viewable = isJsx(inner) || ts.isConditionalExpression(inner) || ts.isBinaryExpression(inner);
    if (viewable) return [seq(`${prefix}: Anzeige – Anfang`), ...view(inner, owner), seq(`Ende Anzeige (${prefix})`)];
  }
  const lines = raw(value).split('\n').length;
  if (lines > 25 && (ts.isObjectLiteralExpression(inner) || ts.isArrayLiteralExpression(inner))) {
    const object = ts.isObjectLiteralExpression(inner);
    const items = object ? inner.properties : inner.elements;
    const out = [seq(`${prefix}: ${object ? '{' : '['}`)];
    items.forEach((item, i) => {
      out.push(...commentNodes(ts.getLeadingCommentRanges(sf.text, item.pos) ?? []));
      const key = item.name ? raw(item.name) : `Eintrag ${i + 1}`;
      if (ts.isPropertyAssignment(item)) {
        const v = unwrap(item.initializer);
        if (isBlockFn(v)) out.push(sub(`Eintrag ${key}: ${expr(v, owner, key)}`));
        else out.push(...valueNodes(`Eintrag ${key}`, item.initializer, `${owner} › ${key}`, key));
      } else if (isBlockFn(item)) out.push(sub(`Eintrag ${expr(item, owner, key)}`));
      else if (!object) out.push(...valueNodes(`Eintrag ${i + 1}`, item, owner, key));
      else out.push(seq(`Eintrag: ${expr(item, owner, key)}`));
      out.push(...commentNodes(ts.getTrailingCommentRanges(sf.text, item.end) ?? []));
    });
    out.push(...commentNodes(commentRanges(items.end)));
    const rest = sf.text.slice(inner.end, value.end).trim();
    out.push(seq(`${object ? '}' : ']'} ${rest} (Ende ${prefix.split('\n')[0].slice(0, 60)})`));
    return out;
  }
  const text = expr(value, owner, label);
  const kind = text.includes('⟨Funktion →') ? sub : seq;
  return [kind(`${prefix}: ${text}`)];
}

// ------------------------------------------------------------- Anzeige (JSX) ---
function attributes(element, owner) {
  const lines = [];
  const extra = [];
  const tag = raw(element.tagName);
  for (const a of element.attributes.properties) {
    if (ts.isJsxSpreadAttribute(a)) {
      lines.push(`• ${expr(a, owner)}`);
      continue;
    }
    const name = raw(a.name);
    const init = a.initializer;
    if (init && ts.isJsxExpression(init) && init.expression) {
      const e = unwrap(init.expression);
      if (containsJsx(e)) {
        extra.push(...valueNodes(`Eigenschaft ${name} von <${tag}>`, e, owner, name));
        continue;
      }
      lines.push(`• ${name} = ${expr(init.expression, owner, `<${tag}> ${name}`)}`);
    } else lines.push(`• ${raw(a)}`);
  }
  return { lines, extra };
}

function view(node, owner) {
  const n = unwrap(node);
  if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n)) {
    const open = ts.isJsxElement(n) ? n.openingElement : n;
    const tag = raw(open.tagName);
    const { lines, extra } = attributes(open, owner);
    const children = ts.isJsxElement(n) ? n.children.flatMap((c) => view(c, owner)) : [];
    const nested = children.length || extra.length;
    const head = [`Element <${tag}>${nested ? ' – Anfang' : ''}`, ...lines].join('\n');
    const first = head.includes('⟨Funktion →') ? sub(head) : seq(head);
    return nested ? [first, ...extra, ...children, seq(`Ende </${tag}>`)] : [first];
  }
  if (ts.isJsxFragment(n)) return n.children.flatMap((c) => view(c, owner));
  if (ts.isJsxText(n)) {
    const text = n.text.replace(/\s+/g, ' ').trim();
    return text ? [seq(`Text: "${text}"`)] : [];
  }
  if (ts.isJsxExpression(n)) {
    if (!n.expression) return commentNodes(commentRanges(n.getStart(sf) + 1));
    return view(n.expression, owner);
  }
  if (containsJsx(n)) {
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
      return [iff(expr(n.left, owner), view(n.right, owner))];
    }
    if (ts.isConditionalExpression(n)) {
      return [iff(expr(n.condition, owner), view(n.whenTrue, owner), view(n.whenFalse, owner))];
    }
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && /^(map|flatMap)$/.test(n.expression.name.text)) {
      const cb = n.arguments[0];
      if (cb && isFn(cb)) {
        const inner = ts.isBlock(cb.body) ? body(cb.body, owner) : view(cb.body, owner);
        return [loop('for', `Für jedes (${params(cb)}) in ${expr(n.expression.expression, owner)}  [${n.expression.name.text}]`, inner)];
      }
    }
    return [seq('Anzeige aus Ausdruck:'), ...jsxInside(n, owner)];
  }
  if (n.kind === ts.SyntaxKind.NullKeyword) return [seq('Nichts anzeigen')];
  return [seq(`Wert anzeigen: ${expr(n, owner)}`)];
}

/** Sonderfälle (z. B. IIFE mit JSX): Aufbau Anweisung für Anweisung. */
function jsxInside(n, owner) {
  const out = [];
  const visit = (c) => {
    if (isJsx(c)) out.push(...view(c, owner));
    else if (isFn(c)) out.push(...body(c.body, owner));
    else ts.forEachChild(c, visit);
  };
  if (ts.isCallExpression(n)) {
    out.push(seq(`Aufruf: ${raw(n.expression).includes('<') ? '(direkt ausgeführte Funktion)' : expr(n.expression, owner)}`));
    n.arguments.forEach(visit);
    if (isFn(unwrap(n.expression))) visit(unwrap(n.expression));
  } else visit(n);
  return out.length ? out : [seq(expr(n, owner))];
}

// -------------------------------------------------------------- Anweisungen ---
const exported = (s) =>
  ts.canHaveModifiers(s) && ts.getModifiers(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ? 'Öffentlich: ' : '';

function declaration(d, owner, isExport) {
  const name = expr(d.name, owner);
  const type = d.type ? ` als ${dedent(raw(d.type))}` : '';
  const init = d.initializer;
  if (!init) return [seq(`${isExport}Deklaration: ${name}${type}`)];
  const value = unwrap(init);
  const call = ts.isAwaitExpression(value) ? undefined : ts.isCallExpression(value) ? value : undefined;
  const callee = call ? raw(call.expression) : '';
  if (isFn(value)) {
    if (isBlockFn(value) || containsJsx(value)) {
      const fd = functionDiagram(value, `${owner} › ${name}`);
      if (d.type) fd.nodes.unshift(seq(`Typ: ${raw(d.type)}`));
      return [sub(`${isExport}Funktion definieren: ${name} → ${fd.name}`)];
    }
  }
  if (callee === 'useState' || callee.startsWith('useState<')) {
    const start = call.arguments[0] ? expr(call.arguments[0], owner, name) : 'leer';
    const generic = call.typeArguments ? ` als ${call.typeArguments.map(raw).join(', ')}` : '';
    const kind = start.includes('⟨Funktion →') ? sub : seq;
    return [kind(`Zustand: ${name}${generic} = ${start}`)];
  }
  const generics = call?.typeArguments ? ` <${call.typeArguments.map(raw).join(', ')}>` : '';
  if (callee === 'useRef') {
    return [seq(`Referenz: ${name}${type}${generics} = ${call.arguments.map((a) => expr(a, owner, name)).join(', ') || 'leer'}`)];
  }
  if ((callee === 'useMemo' || callee === 'useCallback') && call.arguments[0] && isFn(call.arguments[0])) {
    const what = callee === 'useMemo' ? 'Gemerkter Wert' : 'Gemerkte Funktion';
    const deps = call.arguments[1] ? ` (neu bei Änderung von ${expr(call.arguments[1], owner)})` : '';
    const fn = call.arguments[0];
    if (isBlockFn(fn) || containsJsx(fn)) {
      const fd = functionDiagram(fn, `${owner} › ${name}`);
      return [sub(`${what}: ${name}${generics}${deps} → ${fd.name}`)];
    }
    return [seq(`${what}: ${name}${generics}${deps} = ${expr(fn, owner, name)}`)];
  }
  if (callee === 'useEditorStore' || callee === 'usePythonEditorStore') {
    return [seq(`Aus Speicher (${callee}) lesen: ${name}${generics} = ${call.arguments.map((a) => expr(a, owner, name)).join(', ') || 'alles'}`)];
  }
  return valueNodes(`${isExport}Deklaration und Initialisierung: ${name}${type} =`.replace(/ =$/, ' '), init, owner, name)
    .map((n, i) => (i === 0 ? { ...n, text: n.text.replace(/ : /, ' = ') } : n));
}

/** Aufruf mit Funktionsargument direkt im Ablauf darstellen (Effekte, Tests). */
function inlineCall(call, owner) {
  const callee = raw(call.expression);
  if (/^use(Layout)?Effect$/.test(callee) && call.arguments[0] && isFn(call.arguments[0])) {
    const deps = call.arguments[1] ? expr(call.arguments[1], owner) : null;
    const when = deps === null ? 'nach jeder Anzeige' : deps === '[]' ? 'einmal beim Start' : `wenn sich ändert: ${deps}`;
    const kind = callee === 'useEffect' ? 'Effekt' : 'Sofort-Effekt';
    const d = newDiagram(`${owner} › ${kind}`);
    d.nodes = [seq(`Wird ausgeführt ${when}`), ...body(call.arguments[0].body, d.name)];
    return [sub(`${kind} (${when}) → ${d.name}`)];
  }
  const last = call.arguments[call.arguments.length - 1];
  if (isTest && last && isBlockFn(last) && /^(describe|it|test|beforeEach|afterEach|beforeAll|afterAll)\b/.test(callee)) {
    const args = call.arguments.slice(0, -1).map((a) => expr(a, owner)).join(', ');
    const word = callee.startsWith('describe') ? 'Testgruppe' : /^(it|test)\b/.test(callee) ? 'Test' : 'Testvorbereitung';
    const title = `${word}: ${callee}(${args})`;
    const inner = body(last.body, owner);
    if (callee.startsWith('describe')) return [seq(`${title} – Anfang`), ...inner, seq(`Ende ${word} (${args})`)];
    const d = newDiagram(`${owner} › ${args.replace(/\s+/g, ' ').slice(0, 70) || callee}`, params(last));
    d.nodes = [seq(title), ...inner];
    return [sub(`${title} → ${d.name}`)];
  }
  return null;
}

function expressionStatement(e, owner) {
  const v = unwrap(e);
  if (ts.isBinaryExpression(v) && v.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && v.operatorToken.kind <= ts.SyntaxKind.LastAssignment) {
    const left = expr(v.left, owner);
    return valueNodes(`Zuweisung: ${left} ${raw(v.operatorToken)}`, v.right, owner, left);
  }
  if ((ts.isPostfixUnaryExpression(v) || ts.isPrefixUnaryExpression(v)) && (v.operator === ts.SyntaxKind.PlusPlusToken || v.operator === ts.SyntaxKind.MinusMinusToken)) {
    const t = expr(v.operand, owner);
    return [seq(`Zuweisung: ${t} = ${t} ${v.operator === ts.SyntaxKind.PlusPlusToken ? '+' : '-'} 1`)];
  }
  const awaited = ts.isAwaitExpression(v);
  const call = awaited ? unwrap(v.expression) : v;
  if (ts.isCallExpression(call)) {
    const special = inlineCall(call, owner);
    if (special) return special;
    const text = expr(call, owner);
    const word = /^console\./.test(text) ? 'Ausgabe (Konsole)' : awaited ? 'Aufruf (WARTE AUF)' : 'Aufruf';
    return [(text.includes('⟨Funktion →') ? sub : seq)(`${word}: ${text}`)];
  }
  return [seq(expr(e, owner))];
}

function countingLoop(s, owner) {
  const init = s.initializer;
  const inc = s.incrementor;
  let step = null;
  if (inc && (ts.isPostfixUnaryExpression(inc) || ts.isPrefixUnaryExpression(inc))) {
    step = inc.operator === ts.SyntaxKind.PlusPlusToken ? '1' : '-1';
  } else if (inc && ts.isBinaryExpression(inc)) {
    if (inc.operatorToken.kind === ts.SyntaxKind.PlusEqualsToken) step = expr(inc.right, owner);
    if (inc.operatorToken.kind === ts.SyntaxKind.MinusEqualsToken) step = `-${expr(inc.right, owner)}`;
  }
  const start = init
    ? ts.isVariableDeclarationList(init)
      ? init.declarations.map((d) => expr(d, owner)).join(', ')
      : expr(init, owner)
    : '';
  const cond = s.condition ? expr(s.condition, owner) : 'Wahr';
  if (step !== null && start) return `Wiederhole von ${start} solange ${cond}, Schrittweite ${step}`;
  const parts = [start && `Start: ${start}`, `solange ${cond}`, inc && `danach jeweils: ${expr(inc, owner)}`];
  return `Wiederhole ${parts.filter(Boolean).join('; ')}`;
}

function statement(s, owner) {
  if (ts.isVariableStatement(s)) {
    return s.declarationList.declarations.flatMap((d) => declaration(d, owner, exported(s)));
  }
  if (ts.isFunctionDeclaration(s)) {
    if (!s.body) return [seq(raw(s))];
    const name = s.name ? raw(s.name) : 'default';
    const d = functionDiagram(s, `${owner} › ${name}`);
    return [sub(`${exported(s)}Funktion definieren: ${name} → ${d.name}`)];
  }
  if (ts.isClassDeclaration(s)) {
    const name = s.name ? raw(s.name) : 'Klasse';
    const d = newDiagram(`${owner} › ${name}`);
    const heritage = s.heritageClauses?.map(raw).join(' ') ?? '';
    d.nodes = [seq(`Klasse ${name} ${heritage}`.trim())];
    for (const m of s.members) {
      d.nodes.push(...commentNodes(ts.getLeadingCommentRanges(sf.text, m.pos) ?? []));
      if ((ts.isMethodDeclaration(m) || ts.isConstructorDeclaration(m) || ts.isAccessor(m)) && m.body) {
        const key = ts.isConstructorDeclaration(m) ? 'Konstruktor' : raw(m.name);
        const md = functionDiagram(m, `${d.name}.${key}`);
        const mods = ts.getModifiers(m)?.map(raw).join(' ') ?? '';
        d.nodes.push(sub(`Methode definieren: ${mods} ${key} → ${md.name}`));
      } else if (ts.isPropertyDeclaration(m) && m.initializer) {
        const mods = ts.getModifiers(m)?.map(raw).join(' ') ?? '';
        d.nodes.push(...valueNodes(`Eigenschaft: ${mods} ${raw(m.name)}${m.type ? ` als ${raw(m.type)}` : ''} `, m.initializer, d.name, raw(m.name)));
      } else d.nodes.push(seq(`Eigenschaft: ${dedent(raw(m))}`));
      d.nodes.push(...commentNodes(ts.getTrailingCommentRanges(sf.text, m.end) ?? []));
    }
    return [sub(`${exported(s)}Klasse definieren: ${name} → ${d.name}`)];
  }
  if (ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s) || ts.isEnumDeclaration(s) || ts.isModuleDeclaration(s)) {
    return [seq(`Datentyp festlegen:\n${dedent(raw(s))}`)];
  }
  if (ts.isIfStatement(s)) {
    return [iff(expr(s.expression, owner, 'Bedingung'), body(s.thenStatement, owner), s.elseStatement ? body(s.elseStatement, owner) : [])];
  }
  if (ts.isReturnStatement(s)) {
    if (!s.expression) return [seq('Rückgabe')];
    return valueNodes('Rückgabe', s.expression, owner, 'Rückgabe');
  }
  if (ts.isExpressionStatement(s)) return expressionStatement(s.expression, owner);
  if (ts.isForStatement(s)) return [loop('for', countingLoop(s, owner), body(s.statement, owner))];
  if (ts.isForOfStatement(s) || ts.isForInStatement(s)) {
    const v = ts.isVariableDeclarationList(s.initializer) ? raw(s.initializer.declarations[0].name) : raw(s.initializer);
    const text = ts.isForOfStatement(s)
      ? `Für jedes ${v} in ${expr(s.expression, owner)}`
      : `Für jeden Schlüssel ${v} in ${expr(s.expression, owner)}`;
    return [loop('for', text, body(s.statement, owner))];
  }
  if (ts.isWhileStatement(s)) return [loop('while', `Wiederhole solange ${expr(s.expression, owner)}`, body(s.statement, owner))];
  if (ts.isDoStatement(s)) return [loop('doWhile', `Wiederhole solange ${expr(s.expression, owner)}`, body(s.statement, owner))];
  if (ts.isSwitchStatement(s)) {
    const cases = [];
    let labels = [];
    let fallback = null;
    const clauses = s.caseBlock.clauses;
    clauses.forEach((c, i) => {
      const comments = commentNodes(ts.getLeadingCommentRanges(sf.text, c.pos) ?? []);
      labels.push(ts.isDefaultClause(c) ? 'Sonst' : expr(c.expression, owner));
      if (!c.statements.length && !comments.length && i < clauses.length - 1) return;
      let list = [...c.statements];
      if (list.length === 1 && ts.isBlock(list[0])) list = [...list[0].statements];
      const ends = list.length && ts.isBreakStatement(list[list.length - 1]);
      if (ends) list.pop();
      const content = [...comments, ...statements(list, owner)];
      const last = list[list.length - 1];
      if (!ends && i < clauses.length - 1 && !(last && (ts.isReturnStatement(last) || ts.isThrowStatement(last) || ts.isContinueStatement(last)))) {
        content.push(seq('Weiter mit dem nächsten Fall'));
      }
      if (labels.includes('Sonst')) fallback = { label: labels.join(' / '), body: content };
      else cases.push({ label: labels.join(' / '), body: content });
      labels = [];
    });
    return [{ type: 'switch', text: expr(s.expression, owner), cases, fallback }];
  }
  if (ts.isTryStatement(s)) {
    const out = [seq('Versuche:'), ...body(s.tryBlock, owner)];
    if (s.catchClause) {
      const v = s.catchClause.variableDeclaration ? ` (${raw(s.catchClause.variableDeclaration)})` : '';
      out.push(iff(`Fehler aufgetreten${v}?`, body(s.catchClause.block, owner)));
    }
    if (s.finallyBlock) out.push(seq('Abschließend immer:'), ...body(s.finallyBlock, owner), seq('Ende Abschluss'));
    return [...out, seq('Ende Versuch')];
  }
  if (ts.isThrowStatement(s)) return [seq(`Fehler auslösen: ${expr(s.expression, owner)}`)];
  if (ts.isBreakStatement(s)) return [seq(s.label ? `Schleife ${raw(s.label)} abbrechen` : 'Schleife abbrechen')];
  if (ts.isContinueStatement(s)) return [seq(s.label ? `Nächster Durchlauf von ${raw(s.label)}` : 'Nächster Durchlauf')];
  if (ts.isBlock(s)) return body(s, owner);
  if (ts.isLabeledStatement(s)) return [seq(`Marke ${raw(s.label)}:`), ...statement(s.statement, owner)];
  if (ts.isExportAssignment(s)) return valueNodes('Öffentlich (Standard-Export)', s.expression, owner, 'default');
  if (ts.isEmptyStatement(s)) return [];
  return [seq(dedent(raw(s)))];
}

function convertTs(file, text) {
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : /\.m?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  usedComments = new Set();
  isTest = /\.test\.tsx?$|testUtils/.test(file);
  const main = newDiagram(file);
  main.nodes = [...statements(sf.statements, file), ...commentNodes(commentRanges(sf.endOfFileToken.pos))];
}

// --------------------------------------------------------------------- Rust ---
/** Kleiner Block-Leser für die drei Rust-Dateien (Zeilen, Blöcke in { }). */
function convertRust(file, text) {
  const lines = text.split('\n');
  let i = 0;
  const read = (owner) => {
    const out = [];
    let pending = [];
    const flush = () => {
      if (pending.length) out.push(seq(dedent(pending.join('\n').trim())));
      pending = [];
    };
    while (i < lines.length) {
      const line = lines[i];
      const t = line.trim();
      i++;
      if (!t) {
        flush();
        continue;
      }
      if (/^\}[);?,]*$/.test(t) || t.startsWith('} else')) {
        flush();
        return { out, close: t };
      }
      if (t.startsWith('//') || t.startsWith('#[')) {
        flush();
        out.push(seq(t));
        continue;
      }
      if (t.endsWith('{') && !t.startsWith('use ')) {
        const head = [...pending.map((l) => l.trim()), t.slice(0, -1).trim()].join(' ').trim();
        pending = [];
        const fn = head.match(/^(?:pub )?fn (\w+)\s*\((.*)\)(.*)$/);
        if (fn) {
          const d = newDiagram(`${owner} › ${fn[1]}`, fn[2]);
          const inner = read(d.name);
          d.nodes = [...(fn[3].trim() ? [seq(`Rückgabe: Typ ${fn[3].replace('->', '').trim()}`)] : []), ...inner.out];
          out.push(sub(`Funktion definieren: ${fn[1]} → ${d.name}`));
          continue;
        }
        let inner = read(owner);
        if (head.startsWith('if ')) {
          let other = [];
          if (inner.close.startsWith('} else')) other = read(owner).out;
          out.push(iff(head.slice(3), inner.out, other));
        } else {
          out.push(seq(`${head || 'Block'} – Anfang`), ...inner.out, seq(`Ende ${inner.close}`));
        }
        continue;
      }
      pending.push(line);
      if (t.endsWith(';')) flush();
    }
    flush();
    return { out, close: '' };
  };
  const main = newDiagram(file);
  main.nodes = read(file).out;
}

// --------------------------------------------------------- Python / CSS / HTML ---
function convertPython(file) {
  const json = execFileSync('python3', ['-I', path.join(here, 'python_nodes.py'), path.join(root, file), file], { maxBuffer: 1 << 26 });
  for (const d of JSON.parse(json)) Object.assign(newDiagram(d.name, d.params), { nodes: d.nodes });
}

function convertPlain(file, text) {
  const d = newDiagram(file);
  d.nodes = text.split(/\n\s*\n/).filter((b) => b.trim()).map((b) => seq(b.replace(/^\n+|\s+$/g, '')));
}

// ------------------------------------------------------------------- Legende ---
function legend(stats) {
  const entry = (title, ...lines) => seq(`${title}\n${lines.join('\n')}`);
  return [
    {
      name: 'LIES MICH – So ist diese Datei aufgebaut',
      nodes: [
        seq(`Dies ist der Quellcode von Eren Struktogrammer v${stats.version} als Struktogramme.`),
        seq(`${stats.files} Quelldateien, ${stats.diagrams} Struktogramme, ${stats.nodes} Elemente.`),
        seq('Pro Quelldatei gibt es ein Struktogramm mit dem Dateinamen. Jede Funktion mit eigenem Block hat ein weiteres: "Datei › Funktion › innere Funktion".'),
        seq('Alle Struktogramme außer den Erklärungen sind eingeklappt (auch das Inhaltsverzeichnis). Zum Öffnen auf das Vergrößern-Symbol im Fensterkopf klicken.'),
        sub('Unterprogramm-Kästen mit "→ Name" verweisen auf das Struktogramm mit diesem Namen.'),
        seq('Tipp: Den Struktogramm-Check ausschalten (Einstellungen), da er für die Abitur-Syntax gedacht ist und hier überall Hinweise zeigen würde.'),
        seq('Die Datei dient zum Lesen. Sie ist nicht als Programm ausführbar (auch nicht über "Python ausführen"), weil die App aus TypeScript, React und Rust besteht.'),
      ],
    },
    {
      name: 'LEGENDE – Operatoren der Operatorenliste',
      nodes: [
        entry('Deklaration: x als Typ', 'Variable anlegen. "Typ" steht nur da, wenn er im Code steht.'),
        entry('Deklaration und Initialisierung: x als Typ = wert', 'Variable anlegen und Wert geben (const / let).'),
        entry('Zuweisung: x = wert', 'Wert ändern. Auch += und -= kommen vor (addieren bzw. abziehen).'),
        entry('Aufruf: funktion(parameter)', 'Funktion oder Methode ausführen.'),
        entry('Rückgabe: wert', 'Funktion beenden und Wert zurückgeben.'),
        entry('Wiederhole solange bedingung', 'Kopfgesteuert (oben) bzw. fußgesteuert (unten).'),
        entry('Wiederhole von i = 0 solange i < n, Schrittweite 1', 'Zählschleife.'),
        entry('Für jedes x in liste', 'Schleife über alle Elemente.'),
        entry('Ausgabe (Konsole): …', 'Ausgabe mit console.log / console.error.'),
        entry('AND, OR, NOT, ==, !=', 'Logik und Vergleich (im Code &&, ||, !, ===, !==).'),
      ],
    },
    {
      name: 'LEGENDE – Eigene Operatoren (React, Speicher, Sprache)',
      nodes: [
        entry('Zustand: [wert, setWert] = start', 'React useState: Wert, den sich die Komponente merkt. setWert ändert ihn und baut die Anzeige neu.'),
        entry('Referenz: name = start', 'React useRef: Merkplatz in name.current, ändert die Anzeige nicht.'),
        entry('Effekt (wenn sich ändert: [a, b]) → Name', 'React useEffect: läuft nach der Anzeige, wenn sich a oder b ändert. "einmal beim Start" = leere Liste. Eine Rückgabe darin ist die Aufräum-Funktion.'),
        entry('Sofort-Effekt', 'React useLayoutEffect: wie Effekt, aber noch vor dem Zeichnen auf dem Bildschirm.'),
        entry('Gemerkter Wert: x (neu bei Änderung von [a])', 'React useMemo: wird nur neu berechnet, wenn sich a ändert.'),
        entry('Gemerkte Funktion: f', 'React useCallback.'),
        entry('Aus Speicher (useEditorStore) lesen: x = auswahl', 'Liest aus dem zentralen Zustand-Speicher (Bibliothek "zustand"). Die Komponente reagiert auf Änderungen.'),
        entry('Element <Tag> – Anfang … Ende </Tag>', 'Anzeige (JSX): HTML-Element oder React-Komponente. Zeilen mit • sind Eigenschaften. Alles dazwischen liegt in diesem Element.'),
        entry('Text: "…"  /  Wert anzeigen: x', 'Fester Text bzw. berechneter Inhalt in der Anzeige.'),
        entry('Verzweigung bzw. Schleife in der Anzeige', 'Im Code {bedingung && …}, {a ? … : …} oder liste.map(…): nur anzeigen wenn / für jeden Eintrag anzeigen.'),
        entry('⟨Funktion → Name⟩', 'An dieser Stelle wird eine Funktion übergeben. Ihr Inhalt steht im genannten Struktogramm.'),
        entry('WARTE AUF', 'await: erst weitermachen, wenn das Ergebnis da ist.'),
        entry('a ERSATZ b', '?? : a, außer a ist leer (null/undefined), dann b.'),
        entry('a?.b', 'b nur lesen, wenn a vorhanden ist, sonst leer.'),
        entry('bedingung ? a : b', 'Kurzform: a wenn die Bedingung wahr ist, sonst b.'),
        entry('(x) => ausdruck', 'Kurze Funktion: bekommt x, gibt den Ausdruck zurück.'),
        entry('...liste', 'Alle Elemente einer Liste oder eines Objekts hier einsetzen.'),
        entry('Versuche: … Fehler aufgetreten? … Abschließend immer: … Ende Versuch', 'try / catch / finally.'),
        entry('Fehler auslösen: x', 'throw.'),
        entry('Schleife abbrechen  /  Nächster Durchlauf', 'break / continue.'),
        entry('Einbinden: …', 'import: Funktionen aus anderen Dateien oder Bibliotheken holen.'),
        entry('Öffentlich: …', 'export: von anderen Dateien nutzbar.'),
        entry('Datentyp festlegen: …', 'TypeScript interface / type: Aufbau von Daten, kein Ablauf.'),
        entry('Testgruppe / Test', 'Automatische Prüfungen (Vitest) in den *.test.ts-Dateien.'),
        entry('Rust und Python', 'Die Dateien in src-tauri/ (Rust) und runner.py (Python) behalten ihre eigene Schreibweise innerhalb der Kästen. CSS und HTML haben keinen Ablauf und stehen blockweise.'),
      ],
    },
  ];
}

// ----------------------------------------------------------------- Ausgabe ---
let idCounter = 0;
const id = () => `q-${(++idCounter).toString(36)}`;

function finishNodes(list) {
  return list.map((n) => {
    const base = { id: id(), type: n.type, text: n.text };
    if (n.type === 'if') return { ...base, trueLabel: 'Wahr', falseLabel: 'Falsch', thenBranch: finishNodes(n.thenBranch), elseBranch: finishNodes(n.elseBranch) };
    if (n.type === 'switch') {
      return {
        ...base,
        cases: n.cases.map((c) => ({ id: id(), label: c.label, body: finishNodes(c.body) })),
        hasDefault: !!n.fallback,
        defaultLabel: n.fallback?.label ?? 'Sonst',
        defaultBranch: finishNodes(n.fallback?.body ?? []),
      };
    }
    if (n.body) return { ...base, body: finishNodes(n.body) };
    return base;
  });
}

const countNodes = (list) =>
  list.reduce(
    (sum, n) =>
      sum + 1 + countNodes([...(n.thenBranch ?? []), ...(n.elseBranch ?? []), ...(n.body ?? []), ...(n.defaultBranch ?? []), ...(n.cases ?? []).flatMap((c) => c.body), ...(n.fallback?.body ?? [])]),
    0,
  );

/** Breite so wählen, dass auch verschachtelte Zweige lesbar bleiben. */
function columns(list) {
  let max = 1;
  for (const n of list) {
    if (n.type === 'if') max = Math.max(max, columns(n.thenBranch) + columns(n.elseBranch));
    else if (n.type === 'switch') max = Math.max(max, [...n.cases.map((c) => c.body), n.fallback?.body ?? []].reduce((s, b) => s + columns(b), 0));
    else if (n.body) max = Math.max(max, columns(n.body));
  }
  return max;
}

function toDocument(d, x, y, minimized, z) {
  return {
    id: id(),
    name: d.name,
    parameterList: (d.params ?? '').replace(/\s+/g, ' '),
    nodes: finishNodes(d.nodes),
    x,
    y,
    width: Math.min(2400, Math.max(720, columns(d.nodes) * 230)),
    zIndex: z,
    minimized,
    dirty: false,
  };
}

function project(name, key, intro, groups) {
  const docs = [];
  // Erklärungen offen nebeneinander links, rechts davon Inhalt und die eingeklappten Fenster.
  const open = intro.filter((d) => !d.name.startsWith('INHALT'));
  open.forEach((d, i) => docs.push(toDocument(d, 40 + i * 780, 40, false, 2)));
  let x = 40 + open.length * 780;
  const y = 100;
  intro.filter((d) => !open.includes(d)).forEach((d) => docs.push(toDocument(d, x, 40, true, 3)));
  const perColumn = Math.max(24, Math.ceil(groups.reduce((s, g) => s + g.length, 0) / 8));
  let row = 0;
  for (const group of groups) {
    if (row && row + group.length > perColumn) {
      x += 800;
      row = 0;
    }
    for (const d of group) {
      if (row >= perColumn) {
        x += 800;
        row = 0;
      }
      docs.push(toDocument(d, x, y + row * 52, true, 1));
      row++;
    }
  }
  return {
    $schema: 'hus-struktogrammer/project/v1',
    magic: 'STPR',
    version: 1,
    project: {
      id: `quellcode-${key}`,
      name,
      diagrams: docs,
      activeDiagramId: docs[0].id,
      zoom: 0.8,
      panX: 0,
      panY: 0,
    },
  };
}

// ------------------------------------------------------------------- Ablauf ---
const tracked = execFileSync('git', ['ls-files'], { cwd: root }).toString().split('\n');
const sources = tracked.filter(
  (f) => /\.(tsx?|mts|mjs|js|rs|py|css|html)$/.test(f) && !f.startsWith('public/') && !f.startsWith('scripts/quellcode-struktogramm/'),
);

const PARTS = [
  ['01-Programmstart-und-Konfiguration', (f) => !f.includes('/') || /^src\/[^/]+$|^src\/(config|platform)\//.test(f)],
  ['02-Datenmodell-und-Speicher', (f) => /^src\/(model|store|utils|export)\//.test(f)],
  ['03-Engines', (f) => f.startsWith('src/engine/') && !f.includes('python')],
  ['04-Python', (f) => f.startsWith('src/engine/')],
  ['05-Oberflaeche-Editor', (f) => f.startsWith('src/components/') && !/LandingPage|BlogPages|SeoPages/.test(f)],
  ['06-Webseiten', (f) => /LandingPage|BlogPages|SeoPages/.test(f)],
  ['07-Inhalte-und-Daten', (f) => f.startsWith('src/data/')],
  ['08-Desktop-Server-Skripte', (f) => /^(src-tauri|server|scripts)\//.test(f)],
  ['09-Tests', (f) => /\.test\.tsx?$|testUtils/.test(f)],
];
const partOf = (f) => (/\.test\.tsx?$|testUtils/.test(f) ? '09-Tests' : PARTS.find(([, test]) => test(f))?.[0]);

usedNames = new Set();
const perFile = [];
for (const file of sources) {
  const text = readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  diagrams = [];
  if (file.endsWith('.rs')) convertRust(file, text);
  else if (file.endsWith('.py')) convertPython(file);
  else if (/\.(css|html)$/.test(file)) convertPlain(file, text);
  else convertTs(file, text);
  const part = partOf(file);
  if (!part) throw new Error(`Keinem Teil zugeordnet: ${file}`);
  perFile.push({ file, part, diagrams, text });
}

const version = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const all = perFile.flatMap((f) => f.diagrams);
const stats = {
  version,
  files: perFile.length,
  diagrams: all.length,
  nodes: all.reduce((s, d) => s + countNodes(d.nodes), 0),
};

function tableOfContents(list) {
  return {
    name: 'INHALT – Dateien und ihre Struktogramme',
    nodes: list.map((f) => seq(`${f.file}  (${f.diagrams.length} Struktogramm${f.diagrams.length === 1 ? '' : 'e'})`)),
  };
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(path.join(outDir, 'Teile'), { recursive: true });
const write = (target, data) => writeFileSync(path.join(outDir, target), JSON.stringify(data));

const ordered = PARTS.flatMap(([p]) => perFile.filter((f) => f.part === p));
write(
  'Struktogrammer-Quellcode-komplett.stgp',
  project('Struktogrammer-Quellcode', 'komplett', [...legend(stats), tableOfContents(ordered)], ordered.map((f) => f.diagrams)),
);
for (const [part] of PARTS) {
  const list = perFile.filter((f) => f.part === part);
  const partStats = {
    version,
    files: list.length,
    diagrams: list.reduce((s, f) => s + f.diagrams.length, 0),
    nodes: list.reduce((s, f) => s + f.diagrams.reduce((t, d) => t + countNodes(d.nodes), 0), 0),
  };
  write(`Teile/${part}.stgp`, project(part, part, [...legend(partStats), tableOfContents(list)], list.map((f) => f.diagrams)));
  console.log(part, partStats.files, 'Dateien', partStats.diagrams, 'Struktogramme', partStats.nodes, 'Elemente');
}
console.log('Gesamt', stats);

// ------------------------------------------------------- Vollständigkeitsprüfung ---
// Jeder Name, jede Zeichenkette, Zahl und jeder Kommentar der Quelldatei muss in ihren Struktogrammen vorkommen.
const squash = (s) => s.replace(/\s+/g, '');
function allText(list) {
  return list
    .map((n) =>
      [n.text, ...(n.cases ?? []).map((c) => c.label), allText([...(n.thenBranch ?? []), ...(n.elseBranch ?? []), ...(n.body ?? []), ...(n.cases ?? []).flatMap((c) => c.body), ...(n.fallback?.body ?? [])])].join(' '),
    )
    .join(' ');
}
let missing = 0;
for (const f of perFile.filter((p) => /\.(tsx?|mts|mjs|js)$/.test(p.file))) {
  const haystack = squash(f.diagrams.map((d) => `${d.name} ${d.params} ${allText(d.nodes)}`).join(' '));
  const source = ts.createSourceFile(f.file, f.text, ts.ScriptTarget.Latest, true, f.file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const lost = new Set();
  const comments = new Map();
  const visit = (n) => {
    for (const r of ts.getLeadingCommentRanges(f.text, n.pos) ?? []) comments.set(r.pos, f.text.slice(r.pos, r.end));
    for (const r of ts.getTrailingCommentRanges(f.text, n.end) ?? []) comments.set(r.pos, f.text.slice(r.pos, r.end));
    const leaf = n.getChildCount(source) === 0;
    if (leaf && (ts.isIdentifier(n) || ts.isLiteralExpression(n) || ts.isTemplateLiteralToken(n) || ts.isJsxText(n))) {
      const t = squash(n.getText(source));
      if (t && !haystack.includes(t)) lost.add(t.slice(0, 80));
    }
    n.getChildren(source).forEach(visit);
  };
  visit(source);
  for (const c of comments.values()) {
    const first = squash(c.split('\n')[0]);
    if (!haystack.includes(first)) lost.add(first.slice(0, 80));
  }
  if (lost.size) {
    missing += lost.size;
    console.log('FEHLT in', f.file, lost.size, [...lost].slice(0, 6));
  }
}
console.log('Fehlende Bestandteile:', missing);
