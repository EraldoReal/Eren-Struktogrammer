import { describe, expect, it } from 'vitest';
import { createDefaultAppSettings } from '../model/defaults.ts';
import { startWindowMode } from './windowMode.ts';

describe('start window mode', () => {
  it('starts in full screen unless the user chose otherwise', () => {
    expect(createDefaultAppSettings().startWindowMode).toBe('fullscreen');
    // settings saved by older versions have no value yet
    expect(startWindowMode(undefined)).toBe('fullscreen');
    expect(startWindowMode('quatsch')).toBe('fullscreen');
    expect(startWindowMode('maximized')).toBe('maximized');
    expect(startWindowMode('window')).toBe('window');
  });
});
