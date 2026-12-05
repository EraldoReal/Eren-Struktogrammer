import { describe, expect, it } from 'vitest';
import { MOTIF_LIMITS, START_MOTIFS, type MotifPart } from './startMotifs';
import { nextMotifIndex } from '../utils/motifRotation';

function tooLong(parts: MotifPart[], max: number): string[] {
  return parts.flatMap((part) => {
    if (typeof part === 'string') return part.split('\n').filter((line) => line.length > max);
    if ('loop' in part) return [...(part.loop.length > max ? [part.loop] : []), ...tooLong(part.body, MOTIF_LIMITS.nestedLine)];
    return [
      ...(part.check.length > MOTIF_LIMITS.check ? [part.check] : []),
      ...[part.yes, part.no].filter((t) => t.length > MOTIF_LIMITS.branch),
    ];
  });
}

describe('start screen motifs', () => {
  it('offers many of them, with texts that fit into the boxes in both languages', () => {
    expect(START_MOTIFS.length).toBeGreaterThanOrEqual(12);
    for (const motif of START_MOTIFS) {
      for (const { title, parts } of [motif.de, motif.en]) {
        expect(title.length).toBeLessThanOrEqual(MOTIF_LIMITS.title);
        expect(tooLong(parts, MOTIF_LIMITS.line)).toEqual([]);
      }
    }
  });

  it('shows another one each time and survives nonsense in storage', () => {
    expect(nextMotifIndex('2', 12, 0.9)).toBe(3);
    expect(nextMotifIndex('11', 12, 0)).toBe(0);
    expect(nextMotifIndex(null, 12, 0.5)).toBe(6);
    expect(nextMotifIndex('abc', 12, 0)).toBe(0);
  });
});
