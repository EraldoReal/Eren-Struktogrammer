/** Where the symbol bar of the text field goes without hiding the structogram being edited. */
export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type SymbolBarSpot = 'right' | 'left' | 'above' | 'below' | 'field';

const GAP = 10;

/**
 * Preference: beside the diagram window next to the field, else above or below the window.
 * Only when the diagram fills the whole canvas does the bar sit directly at the field.
 * All rectangles and the result are in viewport coordinates.
 */
export function placeSymbolBar(
  field: Rect,
  diagram: Rect,
  canvas: Rect,
  size: { width: number; height: number },
): { spot: SymbolBarSpot; x: number; y: number } {
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
  const besideY = clamp((field.top + field.bottom - size.height) / 2, canvas.top + 4, canvas.bottom - size.height - 4);
  const alongX = clamp(field.left, canvas.left + 4, canvas.right - size.width - 4);
  const fieldVisible = field.bottom > canvas.top && field.top < canvas.bottom;

  if (fieldVisible && diagram.right + GAP + size.width <= canvas.right) {
    return { spot: 'right', x: diagram.right + GAP, y: besideY };
  }
  if (fieldVisible && diagram.left - GAP - size.width >= canvas.left) {
    return { spot: 'left', x: diagram.left - GAP - size.width, y: besideY };
  }
  if (diagram.top - GAP - size.height >= canvas.top) {
    return { spot: 'above', x: alongX, y: diagram.top - GAP - size.height };
  }
  if (diagram.bottom + GAP + size.height <= canvas.bottom) {
    return { spot: 'below', x: alongX, y: diagram.bottom + GAP };
  }
  const aboveField = field.top - 6 - size.height;
  return { spot: 'field', x: alongX, y: aboveField >= canvas.top ? aboveField : field.bottom + 6 };
}
