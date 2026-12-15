/**
 * Programs ask for input with `prompt(...)`. A worker cannot block, so the program runs as an async
 * function: every function of the program becomes `async` and every call of such a function and of
 * `prompt` gets an `await`. Line numbers stay the same (only text inside lines changes).
 */

interface Tok {
  kind: 'id' | 'str' | 'tpl' | 'num' | 'other' | 'comment' | 'regex';
  text: string;
}

/** A small JavaScript scanner: identifiers, strings, template strings, comments and everything else. */
export function scan(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  let prevSignificant = '';
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      let j = i;
      while (j < src.length && /\s/.test(src[j])) j++;
      out.push({ kind: 'other', text: src.slice(i, j) });
      i = j;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      let j = i;
      while (j < src.length && src[j] !== '\n') j++;
      out.push({ kind: 'comment', text: src.slice(i, j) });
      i = j;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const j = src.indexOf('*/', i + 2);
      const end = j < 0 ? src.length : j + 2;
      out.push({ kind: 'comment', text: src.slice(i, end) });
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      out.push({ kind: 'str', text: src.slice(i, j + 1) });
      i = j + 1;
      prevSignificant = 'v';
      continue;
    }
    if (c === '`') {
      // template string: ${…} parts are not rewritten (rare in generated code)
      let j = i + 1;
      while (j < src.length && src[j] !== '`') j += src[j] === '\\' ? 2 : 1;
      out.push({ kind: 'tpl', text: src.slice(i, j + 1) });
      i = j + 1;
      prevSignificant = 'v';
      continue;
    }
    if (c === '/' && !/[\w)\]]/.test(prevSignificant)) {
      // regular expression literal
      let j = i + 1;
      let inClass = false;
      while (j < src.length && src[j] !== '\n' && (src[j] !== '/' || inClass)) {
        if (src[j] === '\\') j += 1;
        else if (src[j] === '[') inClass = true;
        else if (src[j] === ']') inClass = false;
        j += 1;
      }
      j += 1;
      while (j < src.length && /[a-z]/.test(src[j])) j++;
      out.push({ kind: 'regex', text: src.slice(i, j) });
      i = j;
      prevSignificant = 'v';
      continue;
    }
    if (/[\p{L}_$]/u.test(c)) {
      let j = i;
      while (j < src.length && /[\p{L}\p{N}_$]/u.test(src[j])) j++;
      out.push({ kind: 'id', text: src.slice(i, j) });
      i = j;
      prevSignificant = 'a';
      continue;
    }
    if (/\d/.test(c)) {
      let j = i;
      while (j < src.length && /[\w.]/.test(src[j])) j++;
      out.push({ kind: 'num', text: src.slice(i, j) });
      i = j;
      prevSignificant = 'v';
      continue;
    }
    out.push({ kind: 'other', text: c });
    prevSignificant = c;
    i += 1;
  }
  return out;
}

/** The names the program declares with `function name(`. */
export function declaredFunctions(tokens: Tok[]): Set<string> {
  const names = new Set<string>();
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].kind === 'id' && tokens[i].text === 'function') {
      let j = i + 1;
      while (tokens[j] && tokens[j].kind === 'other' && /^\s+$/.test(tokens[j].text)) j++;
      if (tokens[j]?.kind === 'id') names.add(tokens[j].text);
    }
  }
  return names;
}

export function makeAsync(src: string): string {
  const tokens = scan(src);
  const fns = declaredFunctions(tokens);
  const out: string[] = [];
  /** for every open "(": does it need an extra ")" behind its closing one? */
  const open: boolean[] = [];
  let pendingWrap = false;
  const significant = (): string => {
    for (let k = out.length - 1; k >= 0; k--) if (!/^\s*$/.test(out[k])) return out[k];
    return '';
  };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kind === 'id') {
      const prev = significant();
      let j = i + 1;
      while (tokens[j] && tokens[j].kind === 'other' && /^\s+$/.test(tokens[j].text)) j++;
      const isCall = tokens[j]?.kind === 'other' && tokens[j].text === '(';
      if (t.text === 'function' && prev !== 'async') {
        out.push('async ', 'function');
        continue;
      }
      if ((fns.has(t.text) || t.text === 'prompt') && isCall && prev !== 'function' && prev !== '.') {
        out.push(`(await ${t.text}`);
        pendingWrap = true;
        continue;
      }
    }
    if (t.kind === 'other' && t.text === '(') {
      open.push(pendingWrap);
      pendingWrap = false;
      out.push('(');
      continue;
    }
    if (t.kind === 'other' && t.text === ')') {
      out.push(')');
      if (open.pop()) out.push(')');
      continue;
    }
    out.push(t.text);
  }
  return out.join('');
}
