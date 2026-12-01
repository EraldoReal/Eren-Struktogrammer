import { describe, expect, it, vi } from 'vitest';
import { IS_EXAM_EDITION, enforceEditionSettings } from './edition.ts';
import { createDefaultAppSettings } from '../model/defaults.ts';

describe('edition configuration', () => {
  it('defaults IS_EXAM_EDITION to false in standard test environment', () => {
    expect(IS_EXAM_EDITION).toBe(false);
    expect(createDefaultAppSettings().examMode).toBe(false);
  });

  it('returns settings unchanged when not in exam edition', () => {
    const settings = { ...createDefaultAppSettings(), examMode: false };
    expect(enforceEditionSettings(settings).examMode).toBe(false);
  });

  it('forces examMode=true when __IS_EXAM_EDITION__ is true', async () => {
    vi.stubGlobal('__IS_EXAM_EDITION__', true);
    vi.resetModules();
    const editionMod = await import('./edition.ts');
    const defaultsMod = await import('../model/defaults.ts');

    expect(editionMod.IS_EXAM_EDITION).toBe(true);
    expect(defaultsMod.createDefaultAppSettings().examMode).toBe(true);
    expect(
      editionMod.enforceEditionSettings({
        ...defaultsMod.createDefaultAppSettings(),
        examMode: false,
      }).examMode,
    ).toBe(true);

    vi.unstubAllGlobals();
    vi.resetModules();
  });
});
