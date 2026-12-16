/** How console.log writes its values in the JavaScript console (close to what Node prints). */
export function formatValue(value: unknown, nested = false, depth = 0): string {
  if (typeof value === 'string') return nested ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'` : value;
  if (typeof value === 'number') return Object.is(value, -0) ? '-0' : String(value);
  if (typeof value === 'bigint') return `${value}n`;
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'function') return `[Function: ${value.name || '(anonymous)'}]`;
  if (Array.isArray(value)) {
    if (depth > 6) return '[Array]';
    if (value.length === 0) return '[]';
    return `[ ${value.map((v) => formatValue(v, true, depth + 1)).join(', ')} ]`;
  }
  if (typeof value === 'object') {
    if (depth > 6) return '[Object]';
    try {
      const entries = Object.entries(value as Record<string, unknown>).map(([k, v]) => `${k}: ${formatValue(v, true, depth + 1)}`);
      return entries.length === 0 ? '{}' : `{ ${entries.join(', ')} }`;
    } catch {
      return '[Object]';
    }
  }
  return String(value);
}

export function formatArgs(args: unknown[]): string {
  return args.map((a) => formatValue(a)).join(' ');
}
