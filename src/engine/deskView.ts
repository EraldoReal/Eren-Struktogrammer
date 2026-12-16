/**
 * Small pure helpers of the desk-check view: which hint to show, and the remembered view settings
 * (hidden variable columns, size of the separate window).
 */

export const DESK_PREFS_KEY = 'strukto.deskCheck';
export const DESK_WINDOW_MIN = { width: 420, height: 360 } as const;
export const DESK_WINDOW_MAX = { width: 4000, height: 3000 } as const;
export const DESK_WINDOW_DEFAULT = { width: 900, height: 720 } as const;
/** Above this many variables the table shows a note about the sticky columns / the column menu. */
export const MANY_COLUMNS = 6;

export interface DeskPrefs {
  /** Variable columns the user switched off. */
  hidden: string[];
  window: { width: number; height: number };
}

const clamp = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

export function readDeskPrefs(raw: string | null): DeskPrefs {
  let data: { hidden?: unknown; window?: { width?: unknown; height?: unknown } } = {};
  try {
    const parsed: unknown = JSON.parse(raw ?? '{}');
    if (parsed && typeof parsed === 'object') data = parsed as typeof data;
  } catch {
    // damaged storage: defaults
  }
  const hidden = Array.isArray(data.hidden)
    ? [...new Set(data.hidden.filter((c): c is string => typeof c === 'string' && c.length > 0 && c.length < 200))].slice(0, 500)
    : [];
  return {
    hidden,
    window: {
      width: clamp(data.window?.width, DESK_WINDOW_MIN.width, DESK_WINDOW_MAX.width, DESK_WINDOW_DEFAULT.width),
      height: clamp(data.window?.height, DESK_WINDOW_MIN.height, DESK_WINDOW_MAX.height, DESK_WINDOW_DEFAULT.height),
    },
  };
}

export function loadDeskPrefs(): DeskPrefs {
  try {
    return readDeskPrefs(globalThis.localStorage?.getItem(DESK_PREFS_KEY) ?? null);
  } catch {
    return readDeskPrefs(null);
  }
}

export function saveDeskPrefs(patch: Partial<DeskPrefs>): DeskPrefs {
  const next = { ...loadDeskPrefs(), ...patch };
  try {
    globalThis.localStorage?.setItem(DESK_PREFS_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: the setting only lives as long as the window
  }
  return next;
}

/** Columns to show: all columns minus the hidden ones that still exist (a renamed variable shows up again). */
export function visibleColumns(columns: readonly string[], hidden: readonly string[]): string[] {
  const off = new Set(hidden);
  return columns.filter((c) => !off.has(c));
}

export function toggleHidden(hidden: readonly string[], column: string): string[] {
  return hidden.includes(column) ? hidden.filter((c) => c !== column) : [...hidden, column];
}

export interface DeskHintInput {
  hasResult: boolean;
  /** Content (all diagrams) of the run and of the project now. */
  runContent: string | null;
  currentContent: string;
  runDiagramId: string | null;
  activeDiagramId: string | undefined;
}

export type DeskHint = 'none' | 'edited' | 'other';

/**
 * "edited": the structogram changed after the run (amber). "other": nothing changed, but another
 * structogram is selected than the one the table shows (blue). A change wins over the other hint.
 */
export function deskHint(i: DeskHintInput): DeskHint {
  if (!i.hasResult) return 'none';
  if (i.runContent !== null && i.runContent !== i.currentContent) return 'edited';
  if (i.runDiagramId !== null && i.activeDiagramId !== undefined && i.activeDiagramId !== i.runDiagramId) return 'other';
  return 'none';
}
