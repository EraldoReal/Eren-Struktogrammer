/**
 * "Anweisung: …" is how some worksheets write any statement. What follows is an ordinary statement; a list that
 * starts with a text ("Anweisung: "Die Kosten betragen", kosten, "Euro.") is an output.
 */
export function normalizeAnweisung(line: string): string {
  const m = /^anweisung\s*:\s*(.*)$/iu.exec(line.trim());
  if (!m) return line;
  const rest = m[1].trim();
  return /^["'„“]/.test(rest) ? `Ausgabe: ${rest}` : rest;
}
