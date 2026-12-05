import { describe, expect, it } from 'vitest';
import { createDefaultAppSettings } from '../model/defaults';
import { checkModePatch, structogramCheckMode } from './checkMode';

describe('structogram check mode', () => {
  it('is on by default', () => {
    expect(structogramCheckMode(createDefaultAppSettings())).toBe('on');
  });
  it('keeps the choice of users who had switched the old checkbox off', () => {
    expect(structogramCheckMode({ ...createDefaultAppSettings(), enableVariableCheck: false })).toBe('check');
  });
  it.each(['on', 'check', 'off'] as const)('stores %s and keeps the old flag in step', (mode) => {
    const settings = { ...createDefaultAppSettings(), ...checkModePatch(mode) };
    expect(structogramCheckMode(settings)).toBe(mode);
    expect(settings.enableVariableCheck).toBe(mode === 'on');
  });
});
