import { describe, expect, it } from 'vitest';
import { placeSymbolBar, type Rect } from './placeSymbolBar';

const rect = (left: number, top: number, width: number, height: number): Rect => ({ left, top, right: left + width, bottom: top + height });
const canvas = rect(0, 100, 1200, 700);
const size = { width: 300, height: 36 };
const overlaps = (a: Rect, b: Rect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const place = (diagram: Rect, field: Rect, area = canvas) => {
  const p = placeSymbolBar(field, diagram, area, size);
  return { ...p, bar: rect(p.x, p.y, size.width, size.height) };
};

describe('symbol bar placement', () => {
  it.each([
    ['right', rect(40, 160, 500, 300), canvas],
    ['left', rect(800, 160, 390, 300), canvas],
    ['above', rect(100, 300, 1000, 300), canvas],
    ['below', rect(100, 110, 1000, 300), canvas],
  ] as const)('goes %s of the diagram without covering it', (spot, diagram, area) => {
    const field = rect(diagram.left + 10, diagram.top + 60, diagram.right - diagram.left - 20, 34);
    const result = place(diagram, field, area);
    expect(result.spot).toBe(spot);
    expect(overlaps(result.bar, diagram)).toBe(false);
    expect(overlaps(result.bar, area)).toBe(true);
  });

  it('stays at the field when the diagram fills the canvas, without covering the field', () => {
    const diagram = rect(0, 80, 1200, 800);
    const field = rect(20, 400, 1100, 34);
    const result = place(diagram, field);
    expect(result.spot).toBe('field');
    expect(overlaps(result.bar, field)).toBe(false);
  });

  it('stays inside the canvas next to a field near its lower edge', () => {
    const result = place(rect(40, 160, 500, 900), rect(50, 780, 480, 34));
    expect(result.bar.bottom).toBeLessThanOrEqual(canvas.bottom);
  });
});
