// Quotation marks of the structogram texts, shared by the variable tracking and the own operators.

export const STRING_CLOSERS: Record<string, readonly string[]> = {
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
