const MAX = 1.65;

/** How much the start screen may grow in a large window (width and height of the free area in px). */
export function startZoom(width: number, height: number, rootFontSize = 16): number {
  const unit = rootFontSize / 16;
  const fits = Math.min(width / (1400 * unit), height / (500 * unit));
  return Number.isFinite(fits) ? Math.min(MAX, Math.max(1, fits)) : 1;
}
