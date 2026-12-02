import { describe, expect, it } from 'vitest';
import { createDefaultAppSettings } from '../model/defaults.ts';
import { startWindowMode } from './windowMode.ts';

describe('start window mode', () => {
  it('starts maximised unless the user chose otherwise', () => {
    expect(createDefaultAppSettings().startWindowMode).toBe('maximized');
    // settings saved by older versions have no value yet
    expect(startWindowMode(undefined)).toBe('maximized');
    expect(startWindowMode('quatsch')).toBe('maximized');
    expect(startWindowMode('fullscreen')).toBe('fullscreen');
    expect(startWindowMode('window')).toBe('window');
  });
});
