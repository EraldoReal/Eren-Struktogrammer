const WORD = /[\p{L}\p{Nd}_]/u;

/** Index of `token` in `text` as a whole word (a number is not matched inside "x12"), or -1. */
export function findToken(text: string, token: string): number {
  if (!token) return -1;
  for (let at = text.indexOf(token); at !== -1; at = text.indexOf(token, at + 1)) {
    const before = at > 0 ? text[at - 1] : '';
    const after = text[at + token.length] ?? '';
    const cutsStart = WORD.test(token[0]) && WORD.test(before);
    const cutsEnd = WORD.test(token[token.length - 1]) && WORD.test(after);
    if (!cutsStart && !cutsEnd) return at;
  }
  return -1;
}
