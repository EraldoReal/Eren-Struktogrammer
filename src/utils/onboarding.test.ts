import { describe, expect, it } from 'vitest';
import { firstStartPatch } from './onboarding';

describe('first start', () => {
  it('asks for the welcome dialog and takes the system language', () => {
    expect(firstStartPatch(['de-DE', 'en'], '/app')).toEqual({ onboardingPending: true, language: 'de' });
    expect(firstStartPatch(['fr-FR'], '/')).toEqual({ onboardingPending: true, language: 'en' });
    expect(firstStartPatch(['de-DE'], '/en/blog')).toEqual({ onboardingPending: true, language: 'en' });
  });
});
