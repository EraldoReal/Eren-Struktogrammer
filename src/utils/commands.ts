/** Entries of the command search (⌘K / Ctrl+K). */
export interface Command {
  id: string;
  label: string;
  /** Extra words that should find the command, e.g. "bild" for the PNG export. */
  keywords?: string;
  shortcut?: string;
  run: () => void;
}

const normalize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');

/** Every typed word has to occur; commands whose name starts with the query come first. */
export function filterCommands(commands: readonly Command[], query: string): Command[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...commands];
  const rank = (command: Command): number => {
    const label = normalize(command.label);
    if (label.startsWith(words[0])) return 0;
    return words.every((w) => label.includes(w)) ? 1 : 2;
  };
  return commands
    .filter((c) => {
      const haystack = normalize(`${c.label} ${c.keywords ?? ''}`);
      return words.every((w) => haystack.includes(w));
    })
    .sort((a, b) => rank(a) - rank(b));
}
