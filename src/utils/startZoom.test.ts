import { describe, expect, it } from 'vitest';
import { startZoom } from './startZoom';

describe('start screen size', () => {
  it('grows in large windows only, as far as width and height allow', () => {
    expect(startZoom(1200, 700)).toBe(1);
    expect(startZoom(2560, 900)).toBe(1.65);
    expect(startZoom(2560, 650)).toBeCloseTo(650 / 500);
    expect(startZoom(2560, 900, 20.8)).toBeCloseTo(900 / 650);
    expect(startZoom(0, 0)).toBe(1);
  });
});
