// Struktogramm -> C#.
//
// The program is first written as Java by javaExport.ts (typed, with all operator lists, phrases and own operators),
// then rewritten to C# line by line. Both languages are close relatives: the control flow, the types and the
// arithmetic are the same, so only the library calls and a few spellings change. Everything that cannot be
// rewritten safely stays a `// TODO (nicht übersetzt)` line of the Java export.
import type { ProjectDocument, StruktogrammDocument } from '../model/types.ts';
import {
  convertDiagramToJavaDetailed,
  convertProjectToJavaDetailed,
  type JavaExportOptions,
  type JavaExportResult,
  type JavaExportWarning,
  type JavaTodoLine,
} from './javaExport.ts';

export type CSharpExportOptions = JavaExportOptions;
export type CSharpExportResult = JavaExportResult;
export type CSharpExportWarning = JavaExportWarning;
export type CSharpTodoLine = JavaTodoLine;

// ---------------------------------------------------------------------------
// Masking: strings, characters and comments are put aside so that the rules only see code
// ---------------------------------------------------------------------------

interface Masked {
  text: string;
  store: string[];
}

const MARK = '\u0001';
const MARK_END = '\u0002';

function mask(line: string): Masked {
  const store: string[] = [];
  let out = '';
  let i = 0;
  const put = (s: string) => {
    out += `${MARK}${store.length}${MARK_END}`;
    store.push(s);
  };
  while (i < line.length) {
    const ch = line[i];
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < line.length && line[j] !== ch) j += line[j] === '\\' ? 2 : 1;
      put(line.slice(i, j + 1));
      i = j + 1;
    } else if (ch === '/' && line[i + 1] === '/') {
      put(line.slice(i));
      i = line.length;
    } else {
      out += ch;
      i += 1;
    }
  }
  return { text: out, store };
}

/** C# ends a line at U+0085, U+2028 and U+2029, Java does not: in text they become escapes, in comments blanks. */
function safeLiteral(lit: string): string {
  if (!/[\u0085\u2028\u2029]/.test(lit)) return lit;
  if (lit.startsWith('//')) return lit.replace(/[\u0085\u2028\u2029]/g, ' ');
  return lit.replace(/[\u0085\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

function unmask(m: Masked): string {
  return m.text.replace(new RegExp(`${MARK}(\\d+)${MARK_END}`, 'g'), (_a, n: string) => safeLiteral(m.store[Number(n)]));
}

/** The contents of a masked string, for the rules that need to look inside (`"\\s+"`, `""`). */
const peek = (m: Masked, token: string): string | null => {
  const hit = token.match(new RegExp(`^${MARK}(\\d+)${MARK_END}$`));
  return hit ? m.store[Number(hit[1])] : null;
};

// ---------------------------------------------------------------------------
// Calls: find `name(` and its balanced arguments
// ---------------------------------------------------------------------------

interface CallSpan {
  start: number; // index of the first character of the callee
  open: number; // index of "("
  end: number; // index after ")"
  args: string[];
}

function parseArgs(text: string, open: number): { args: string[]; end: number } | null {
  let depth = 0;
  const args: string[] = [];
  let from = open + 1;
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') {
      depth -= 1;
      if (depth === 0) {
        const last = text.slice(from, i).trim();
        if (last !== '' || args.length > 0) args.push(last);
        return { args, end: i + 1 };
      }
    } else if (ch === ',' && depth === 1) {
      args.push(text.slice(from, i).trim());
      from = i + 1;
    }
  }
  return null;
}

/** All calls of `callee(` (a literal text such as `Math.abs` or `.get`), last one first. */
function callsOf(text: string, callee: string): CallSpan[] {
  const found: CallSpan[] = [];
  let from = 0;
  for (;;) {
    const at = text.indexOf(`${callee}(`, from);
    if (at === -1) break;
    from = at + 1;
    // a callee that starts with a letter must not be the tail of a longer name (`xMath.abs`)
    if (/^[A-Za-z_]/.test(callee) && at > 0 && /[\w.$]/.test(text[at - 1])) continue;
    const open = at + callee.length;
    const parsed = parseArgs(text, open);
    if (parsed) found.push({ start: at, open, end: parsed.end, args: parsed.args });
  }
  return found.reverse();
}

function rewriteCalls(text: string, callee: string, make: (args: string[], span: CallSpan) => string | null): string {
  let out = text;
  for (const span of callsOf(text, callee)) {
    // the span was found in the original text: re-find it in the current text because inner rewrites moved things
    const current = callsOf(out, callee).find((c) => c.start === span.start) ?? callsOf(out, callee).find((c) => c.open === span.open);
    if (!current) continue;
    const replaced = make(current.args, current);
    if (replaced !== null) out = out.slice(0, current.start) + replaced + out.slice(current.end);
  }
  return out;
}

// ---------------------------------------------------------------------------
// The rewrite of one line
// ---------------------------------------------------------------------------

export interface Needs {
  show: boolean; // Arrays.toString / deepToString
  jag: boolean; // rectangular jagged arrays
  pop: boolean; // list.remove(index) as an expression
  culture: boolean; // numbers are written and read with the invariant culture
  linq: boolean;
  cmp: boolean; // String.compareTo is an ordinal comparison
  dbl: boolean; // doubles are written the Java way (36.0)
}

const MATH: Record<string, string> = {
  abs: 'Abs', max: 'Max', min: 'Min', pow: 'Pow', sqrt: 'Sqrt', floor: 'Floor', ceil: 'Ceiling', sin: 'Sin', cos: 'Cos', tan: 'Tan',
  asin: 'Asin', acos: 'Acos', atan: 'Atan', atan2: 'Atan2', exp: 'Exp', log: 'Log', log10: 'Log10', cbrt: 'Cbrt', signum: 'Sign',
  sinh: 'Sinh', cosh: 'Cosh', tanh: 'Tanh', hypot: 'Hypot',
};

const STRING_METHODS: Record<string, string> = {
  trim: 'Trim', compareTo: 'CompareToJava', toLowerCase: 'ToLower', toUpperCase: 'ToUpper', startsWith: 'StartsWith', endsWith: 'EndsWith', contains: 'Contains',
  indexOf: 'IndexOf', lastIndexOf: 'LastIndexOf', replace: 'Replace', equals: 'Equals', equalsIgnoreCase: 'Equals', repeat: 'Repeat',
  isEmpty: 'IsEmpty', add: 'Add', clear: 'Clear', addAll: 'AddRange', sort: 'Sort', size: 'Count',
};

const SPLIT_WS = '.Split((char[])null, StringSplitOptions.RemoveEmptyEntries)';

function rewriteLine(raw: string, needs: Needs): string {
  const m = mask(raw);
  let t = m.text;

  // whitespace splitting of the input lines: `.trim().split("\\s+")`
  t = t.replace(new RegExp(`\\.split\\((${MARK}\\d+${MARK_END})\\)`, 'g'), (whole, lit: string) => {
    const s = peek(m, lit);
    if (s === '"\\\\s+"') return SPLIT_WS;
    if (s === '""') return '.Select(c_ => c_.ToString())';
    return whole;
  });
  // text.split(java.util.regex.Pattern.quote(x))
  t = rewriteCalls(t, 'java.util.regex.Pattern.quote', (a) => `${a[0]}`);
  t = t.replace(/\.split\(/g, '.Split(');

  // streams over the pieces of an input line
  t = t.replace(
    /Arrays\.stream\(([^;]*?)\)\.filter\(s_ -> !s_\.isEmpty\(\)\)\.mapTo(Int|Long|Double)\((?:Integer|Long|Double)::parse(?:Int|Long|Double)\)\.toArray\(\)/g,
    (_w, src: string, kind: string) => {
      needs.linq = true;
      const parse = kind === 'Int' ? 'int.Parse' : kind === 'Long' ? 'long.Parse' : 'double.Parse';
      return `${src}.Select(${parse}).ToArray()`;
    },
  );

  // letters / digits tests
  t = t.replace(/\(!([\w.\[\]()]+)\.isEmpty\(\) && \1\.chars\(\)\.allMatch\(Character::is(Digit|Letter)\)\)/g, (_w, s: string, kind: string) => {
    needs.linq = true;
    return `(${s}.Length > 0 && ${s}.All(char.Is${kind}))`;
  });

  // Arrays.* / Collections.* / List.of
  t = rewriteCalls(t, 'Arrays.deepToString', (a) => ((needs.show = true), `Helpers.Show(${a[0]})`));
  t = rewriteCalls(t, 'Arrays.toString', (a) => ((needs.show = true), `Helpers.Show(${a[0]})`));
  t = rewriteCalls(t, 'Arrays.sort', (a) => `Array.Sort(${a.join(', ')})`);
  t = rewriteCalls(t, 'Collections.sort', (a) => `${a[0]}.Sort()`);
  t = rewriteCalls(t, 'Collections.reverse', (a) => `${a[0]}.Reverse()`);
  t = rewriteCalls(t, 'Collections.frequency', (a) => ((needs.linq = true), `${a[0]}.Count(e_ => e_.Equals(${a[1]}))`));
  t = rewriteCalls(t, 'Arrays.asList', (a, span) => {
    // Arrays.asList(r).contains(x)
    const rest = t.slice(span.end);
    const hit = rest.match(/^\.contains\(/);
    if (hit && a.length === 1) {
      needs.linq = true;
      return `${a[0]}`;
    }
    return null;
  });
  t = rewriteCalls(t, 'Arrays.stream', (a, span) => {
    // Arrays.stream(r).anyMatch(e__ -> e__ == x)
    const rest = t.slice(span.end);
    const hit = rest.match(/^\.anyMatch\(e__ -> e__ == ([^)]*)\)/);
    if (hit) {
      needs.linq = true;
      return `${a[0]}`;
    }
    return null;
  });
  t = t.replace(/(\w+(?:\[[^\]]*\])*)\.anyMatch\(e__ -> e__ == ([^)]*)\)/g, (_w, arr: string, x: string) => `${arr}.Contains(${x})`);
  t = t.replace(/\.contains\(/g, '.Contains(');
  t = rewriteCalls(t, 'List.of', (a) => ((needs.linq = true), `new[] { ${a.join(', ')} }`));

  // lists: new ArrayList<>(...)
  t = t.replace(/new ArrayList<>\(Collections\.nCopies\(([^,]+), (.+)\)\)/g, (_w, n: string, v: string) => ((needs.linq = true), `Enumerable.Repeat(${v}, ${n}).ToList()`));
  t = rewriteCalls(t, 'new ArrayList<>', (a) => (a.length === 0 ? 'new()' : null));
  t = t.replace(/new ArrayList<>\(\)/g, 'new()');
  t = rewriteCalls(t, 'new ArrayList<>', (a) => {
    // new ArrayList<>(Arrays.asList(1, 2, 3)) -> new() { 1, 2, 3 }; new ArrayList<>(other) -> new(other)
    const asList = a.length === 1 ? a[0].match(/^Arrays\.asList\((.*)\)$/s) : null;
    if (asList) return `new() { ${asList[1]} }`;
    return `new(${a.join(', ')})`;
  });

  // rectangular arrays: new int[3][4]
  t = t.replace(/new (\w+)\[([^\[\]]+)\]\[([^\[\]]+)\](?:\[([^\[\]]+)\])?(?!\s*[\[{])/g, (_w, ty: string, a: string, b: string, c?: string) => {
    needs.jag = true;
    return c ? `Helpers.Jag3<${ty}>(${a}, ${b}, ${c})` : `Helpers.Jag<${ty}>(${a}, ${b})`;
  });

  // list element access and changes
  t = rewriteCalls(t, '.get', (a) => `[${a[0]}]`);
  t = rewriteCalls(t, '.size', (a) => (a.length === 0 ? '.Count' : null));
  t = t.replace(/\.size\(\)/g, '.Count');
  t = rewriteCalls(t, '.length', (a) => (a.length === 0 ? '.Length' : null));
  t = t.replace(/\.length\(\)/g, '.Length');
  t = t.replace(/\.length\b(?!\()/g, '.Length');
  t = rewriteCalls(t, '.set', (a, span) => {
    // list.set(i, v);  (a statement)
    const before = t.slice(0, span.start);
    const after = t.slice(span.end);
    if (!/^\s*;/.test(after) || /[\w\])]\s*$/.test(before) === false) return null;
    return `[${a[0]}] = ${a.slice(1).join(', ')}`;
  });
  t = rewriteCalls(t, '.add', (a) => (a.length === 2 ? `.Insert(${a[0]}, ${a[1]})` : `.Add(${a[0]})`));
  t = rewriteCalls(t, '.addAll', (a) => `.AddRange(${a[0]})`);
  t = rewriteCalls(t, '.remove', (a) => {
    const boxed = a[0]?.match(/^Integer\.valueOf\((.*)\)$/s);
    if (boxed) return `.Remove(${boxed[1]})`;
    needs.pop = true;
    return `.RemoveAtGet(${a[0]})`;
  });
  t = rewriteCalls(t, '.clear', () => '.Clear()');
  t = rewriteCalls(t, '.indexOf', (a) => `.IndexOf(${a.join(', ')})`);
  t = rewriteCalls(t, '.charAt', (a) => `[${a[0]}]`);
  t = rewriteCalls(t, '.substring', (a) => (a.length === 1 ? `.Substring(${a[0]})` : `.Substring(${a[0]}, ${a[1]} - ${/[+-]/.test(a[0]) ? `(${a[0]})` : a[0]})`));
  t = t.replace(/\.(trim|toLowerCase|toUpperCase)\(\)/g, (_w, name: string) => `.${STRING_METHODS[name]}()`);
  t = t.replace(/\.(startsWith|endsWith|replace)\(/g, (_w, name: string) => `.${STRING_METHODS[name]}(`);
  t = t.replace(/\.equals\(/g, '.Equals(');
  if (/\.compareTo\(/.test(t)) needs.cmp = true;
  t = t.replace(/\.compareTo\(/g, '.CompareToJava(');
  t = t.replace(/\.isEmpty\(\)/g, '.Length == 0');

  // numbers and text
  t = t.replace(/Integer::parseInt/g, 'int.Parse').replace(/Long::parseLong/g, 'long.Parse').replace(/Double::parseDouble/g, 'double.Parse');
  t = t.replace(/\bInteger\.parseInt\(/g, 'int.Parse(').replace(/\bLong\.parseLong\(/g, 'long.Parse(').replace(/\bDouble\.parseDouble\(/g, 'double.Parse(');
  t = rewriteCalls(t, 'String.valueOf', (a) => `Convert.ToString(${a[0]})`);
  t = rewriteCalls(t, 'Math.round', (a) => `Math.Round(${a[0]}, MidpointRounding.AwayFromZero)`);
  t = t.replace(/\bMath\.(\w+)/g, (w, name: string) => {
    if (name === 'PI') return 'Math.PI';
    if (name === 'random') return 'Random.Shared.NextDouble';
    if (name === 'Round') return w;
    return MATH[name] ? `Math.${MATH[name]}` : w;
  });
  t = t.replace(/random\.nextInt\(/g, 'random.Next(');

  // C# refuses an integer division by the literal 0 at compile time; Java throws when it runs
  t = t.replace(/([/%]) 0(?![\d.\w])/g, '$1 int.Parse("0")');

  // input and output
  t = t.replace(/System\.out\.println\(/g, 'Console.WriteLine(').replace(/System\.out\.print\(/g, 'Console.Write(');
  t = t.replace(/\bscanner\.nextLine\(\)/g, 'Console.ReadLine()');

  // types and loops
  t = t.replace(/\bboolean\b/g, 'bool').replace(/\bString\b/g, 'string').replace(/\bInteger\b/g, 'int').replace(/\bDouble\b/g, 'double').replace(/\bLong\b/g, 'long').replace(/\bBoolean\b/g, 'bool');
  t = t.replace(/\b(?:ArrayList|List)</g, 'List<');
  t = t.replace(/^(\s*)for \(((?:final )?[\w<>\[\],]+ \w+) : (.+)\) \{$/, (_w, sp: string, decl: string, src: string) => `${sp}foreach (${decl} in ${src}) {`);
  t = t.replace(/ -> /g, ' => ');

  return unmask({ text: t, store: m.store });
}

/** Java narrows `int x; x += 0.5;` silently, C# refuses: write the cast out. */
function narrowing(line: string, whole: string[]): string {
  const hit = line.match(/^(\s*)(?:for \(.*; )?(\w+) ([+\-*/])= (.+?)(\);? \{|;)$/);
  void whole;
  if (!hit) return line;
  const [, , name, op, rhs] = hit;
  if (!/\d\.\d|Math\.|\(double\)/.test(rhs)) return line;
  const declared = whole.some((l) => new RegExp(`\\b(?:int|long) ${name}\\b`).test(l));
  if (!declared) return line;
  return line.replace(`${name} ${op}= ${rhs}`, `${name} = (int)(${name} ${op} ${/[+\-]/.test(rhs) && /[+\-]/.test(op) ? `(${rhs})` : rhs})`);
}

// ---------------------------------------------------------------------------
// Names that are keywords in C# but ordinary words in Java, and names the helpers use
// ---------------------------------------------------------------------------

const CS_ONLY_KEYWORDS = new Set([
  'as', 'base', 'checked', 'decimal', 'delegate', 'event', 'explicit', 'extern', 'fixed', 'implicit', 'in', 'internal', 'is', 'lock',
  'namespace', 'object', 'operator', 'out', 'override', 'params', 'readonly', 'ref', 'sbyte', 'sealed', 'sizeof', 'stackalloc', 'string',
  'struct', 'typeof', 'uint', 'ulong', 'unchecked', 'unsafe', 'ushort', 'using', 'virtual', 'volatile', 'bool', 'foreach', 'var',
]);
/** Words of the .NET library the generated code uses: a variable with such a name gets a suffix. */
const TAKEN = new Set(['Console', 'Convert', 'Enumerable', 'Array', 'Program', 'Helpers', 'CultureInfo', 'StringSplitOptions', 'MidpointRounding', 'Main']);

function escapeNames(line: string): string {
  const m = mask(line);
  const t = m.text.replace(/(?<![\w.@])[A-Za-z_]\w*(?!\w)/g, (w, offset: number, whole: string) => {
    if (whole[offset - 1] === '.') return w;
    if (CS_ONLY_KEYWORDS.has(w)) return `@${w}`;
    if (TAKEN.has(w)) return `${w}_`;
    return w;
  });
  return unmask({ text: t, store: m.store });
}

// ---------------------------------------------------------------------------
// Assembly
// ---------------------------------------------------------------------------

const HELPERS = {
  show: [
    '    public static string Show(object o)',
    '    {',
    '        if (o is string s) return s;',
    '        if (o is bool b) return b ? "true" : "false";',
    '        if (o is System.Collections.IEnumerable items)',
    '        {',
    '            var parts = new List<string>();',
    '            foreach (var item in items) parts.Add(Show(item));',
    '            return "[" + string.Join(", ", parts) + "]";',
    '        }',
    '        return Convert.ToString(o);',
    '    }',
  ],
  jag: [
    '    public static T[][] Jag<T>(int rows, int columns)',
    '    {',
    '        var result = new T[rows][];',
    '        for (int i = 0; i < rows; i++) result[i] = new T[columns];',
    '        return result;',
    '    }',
    '',
    '    public static T[][][] Jag3<T>(int a, int b, int c)',
    '    {',
    '        var result = new T[a][][];',
    '        for (int i = 0; i < a; i++) result[i] = Jag<T>(b, c);',
    '        return result;',
    '    }',
  ],
  dbl: [
    '    public static string Dbl(double d)',
    '    {',
    '        if (double.IsNaN(d) || double.IsInfinity(d)) return d.ToString(CultureInfo.InvariantCulture);',
    '        return d == Math.Floor(d) && Math.Abs(d) < 1e15 ? d.ToString("0.0", CultureInfo.InvariantCulture) : d.ToString("R", CultureInfo.InvariantCulture);',
    '    }',
  ],
  cmp: [
    '    public static int CompareToJava(this string a, string b)',
    '    {',
    '        return string.CompareOrdinal(a, b);',
    '    }',
  ],
  pop: [
    '    public static T RemoveAtGet<T>(this List<T> list, int index)',
    '    {',
    '        T value = list[index];',
    '        list.RemoveAt(index);',
    '        return value;',
    '    }',
  ],
};

/** Names declared as lists anywhere in the program (variables and parameters). */
function listNames(lines: string[]): Set<string> {
  const names = new Set<string>();
  for (const line of lines) for (const m of line.matchAll(/\b(?:ArrayList|List)<[^;=()]*?>+ (\w+)/g)) names.add(m[1]);
  return names;
}

/** Java prints a list with its toString: [1, 2]. C# needs the helper for that. */
function showLists(line: string, lists: Set<string>, needs: Needs): string {
  if (lists.size === 0) return line;
  const m = mask(line);
  let t = m.text;
  for (const v of lists) {
    const name = v.replace(/[$]/g, '\\$');
    const before = t;
    t = t.replace(new RegExp(`Console\\.(Write|WriteLine)\\(${name}\\)`, 'g'), `Console.$1(Helpers.Show(${v}))`);
    t = t.replace(new RegExp(`(?<=\\+ )${name}(?![\\w.\\[(])`, 'g'), `Helpers.Show(${v})`);
    t = t.replace(new RegExp(`(?<![\\w.])${name}(?= \\+ (?:${MARK}|[\\w(]))`, 'g'), (w, off: number, whole: string) => (/\+\s*$/.test(whole.slice(0, off)) || /(?:Write|WriteLine)\($/.test(whole.slice(0, off)) ? `Helpers.Show(${v})` : w));
    if (t !== before) needs.show = true;
  }
  return unmask({ text: t, store: m.store });
}

function transform(java: JavaExportResult): JavaExportResult {
  const needs: Needs = { show: false, jag: false, pop: false, culture: true, linq: false, cmp: false, dbl: false };
  const src = java.code.replace(/\n$/, '').split('\n');
  const out: string[] = [];
  const lineMap = new Map<number, number>(); // Java line (1-based) -> C# line (1-based)
  let inMain = false;
  let mainDone = false;
  let usesConsoleInput = false;

  src.forEach((line, index) => {
    const javaLine = index + 1;
    const trimmed = line.trim();
    if (/^import java\./.test(trimmed)) return;
    if (/^static Scanner scanner = /.test(trimmed)) return;
    if (/^public class Main \{$/.test(trimmed)) {
      out.push('class Program');
      out.push('{');
      return;
    }
    if (/^public static void main\(String\[\] args\) \{$/.test(trimmed)) {
      inMain = true;
      out.push('    static void Main(string[] args)');
      out.push('    {');
      out.push('        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;');
      return;
    }
    if (/^static Random random = new Random\(\);$/.test(trimmed)) {
      out.push(`    static Random random = new Random();`);
      return;
    }
    const previous = out[out.length - 1]?.trim();
    if (trimmed === '' && (previous === '' || previous === '{')) {
      lineMap.set(javaLine, out.length);
      return;
    }
    lineMap.set(javaLine, out.length + 1);
    if (/scanner\.nextLine\(\)/.test(line)) usesConsoleInput = true;
    out.push(rewriteLine(escapeNames(line), needs));
  });
  const lists = listNames(out);
  for (let i = 0; i < out.length; i++) out[i] = narrowing(showLists(out[i], lists, needs), out);
  // `NkDbl(x)` is the Java text's stand-in for the helper that writes a double as 36.0 (the name `Helpers` would be escaped above)
  for (let i = 0; i < out.length; i++) out[i] = out[i].replace(/\bNkDbl\(/g, 'Helpers.Dbl(');
  void inMain;
  void mainDone;
  void usesConsoleInput;

  // helpers go after the class Program
  const helperLines: string[] = [];
  if (/\bHelpers\.Dbl\(/.test(out.join('\n'))) needs.dbl = true;
  if (needs.show || needs.jag || needs.pop || needs.cmp || needs.dbl) {
    helperLines.push('', 'static class Helpers', '{');
    const blocks = [needs.show ? HELPERS.show : null, needs.jag ? HELPERS.jag : null, needs.pop ? HELPERS.pop : null, needs.cmp ? HELPERS.cmp : null, needs.dbl ? HELPERS.dbl : null].filter((b): b is string[] => !!b);
    blocks.forEach((b, i) => helperLines.push(...(i > 0 ? [''] : []), ...b));
    helperLines.push('}');
  }
  const usings = ['using System;', 'using System.Collections.Generic;', 'using System.Globalization;'];
  if (needs.linq || needs.pop) usings.push('using System.Linq;');
  usings.sort((a, b) => a.replace(';', '').localeCompare(b.replace(';', '')));
  const header = [...usings, ''];
  const body = out;
  const all = [...header, ...body, ...helperLines];

  const shift = header.length;
  const todos = java.todos?.map((t) => ({ ...t, line: (lineMap.get(t.line) ?? t.line) + shift }));
  return { code: `${all.join('\n')}\n`, warnings: java.warnings, ...(todos ? { todos } : {}) };
}

/** Converts a single structogram into `Program.cs`. */
export function convertDiagramToCSharpDetailed(doc: StruktogrammDocument, options: CSharpExportOptions = {}): CSharpExportResult {
  return transform(convertDiagramToJavaDetailed(doc, { ...options, doubleText: 'NkDbl' }));
}

export function convertDiagramToCSharp(doc: StruktogrammDocument, options: CSharpExportOptions = {}): string {
  return convertDiagramToCSharpDetailed(doc, options).code;
}

/** Converts a project: helper structograms become `static` methods, the active one is the main program. */
export function convertProjectToCSharpDetailed(
  project: ProjectDocument,
  activeDiagramId: string | null,
  options: CSharpExportOptions = {},
): CSharpExportResult {
  return transform(convertProjectToJavaDetailed(project, activeDiagramId, { ...options, doubleText: 'NkDbl' }));
}

export function convertProjectToCSharp(project: ProjectDocument, activeDiagramId: string | null, options: CSharpExportOptions = {}): string {
  return convertProjectToCSharpDetailed(project, activeDiagramId, options).code;
}
