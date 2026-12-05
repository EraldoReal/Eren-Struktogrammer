/** Commands the user pinned into the free space of the toolbar. */
export const MAX_FAVORITES = 6;

/** Adds or removes a command; adding beyond the limit changes nothing. */
export function toggleFavorite(favorites: readonly string[], id: string): string[] {
  if (favorites.includes(id)) return favorites.filter((f) => f !== id);
  return favorites.length >= MAX_FAVORITES ? [...favorites] : [...favorites, id];
}

/** The pinned commands that exist right now (locked ones are hidden, but stay pinned). */
export function favoriteCommands<T extends { id: string }>(favorites: readonly string[], commands: readonly T[]): T[] {
  return favorites.flatMap((id) => commands.filter((c) => c.id === id));
}

/** Without a query the pinned commands lead the list, so they are reachable in narrow windows too. */
export function pinnedFirst<T extends { id: string }>(favorites: readonly string[], commands: readonly T[]): T[] {
  const pinned = favoriteCommands(favorites, commands);
  return [...pinned, ...commands.filter((c) => !favorites.includes(c.id))];
}
