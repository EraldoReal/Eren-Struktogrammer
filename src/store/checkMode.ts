import type { AppSettings, StructogramCheckMode } from '../model/types.ts';

/**
 * 'on': hints on the elements and the "Prüfen" list · 'check': only the list · 'off': neither.
 * Settings saved before v3.1 only know the checkbox; unchecked meant "no hints on the elements".
 */
export function structogramCheckMode(settings: Partial<AppSettings>): StructogramCheckMode {
  return settings.structogramCheckMode ?? (settings.enableVariableCheck === false ? 'check' : 'on');
}

export function checkModePatch(mode: StructogramCheckMode): Partial<AppSettings> {
  // the old flag is kept in step, so that an older version reads the settings correctly
  return { structogramCheckMode: mode, enableVariableCheck: mode === 'on' };
}
