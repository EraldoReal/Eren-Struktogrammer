/** Ids of all boxes below `value` (diagram nodes carry an id and a type, whatever holds them). */
export function collectNodeIds(value: unknown, into: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => collectNodeIds(item, into));
  else if (value && typeof value === 'object') {
    const { id, type } = value as { id?: unknown; type?: unknown };
    if (typeof id === 'string' && typeof type === 'string') into.add(id);
    Object.values(value).forEach((item) => collectNodeIds(item, into));
  }
  return into;
}
