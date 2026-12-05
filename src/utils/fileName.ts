export const RECENT_ON_START = 3;

/** The last part of a path (desktop: full path, web: just the name). */
export function fileName(path: string): string {
  return path.split(/[/\\]/).filter(Boolean).pop() ?? path;
}
