/**
 * Marks an element that has hints: an amber stripe at its left edge and a wavy line under the
 * wrong text. The text positions are measured in the rendered SVG, so wrapping and fonts do not
 * have to be recomputed here.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import type { LayoutNode } from '../engine/layout.ts';
import type { StructogramHint } from '../engine/structogramCheck.ts';
import { findToken } from '../utils/findToken.ts';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const wave = ({ x, y, width, height }: Box): string => {
  const base = y + height - 1;
  let d = `M${x} ${base}`;
  for (let at = 0, i = 0; at < width; at += 3, i += 1) {
    const step = Math.min(3, width - at);
    d += ` q${step / 2} ${i % 2 ? -2.4 : 2.4} ${step} 0`;
  }
  return d;
};

export const HintMarks: React.FC<{
  node: LayoutNode;
  hints: readonly StructogramHint[];
  onEnter: () => void;
  onLeave: () => void;
}> = ({ node, hints, onEnter, onLeave }) => {
  const ref = useRef<SVGGElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);

  useLayoutEffect(() => {
    // only the element's own text blocks (marked with its id), not those of nested elements
    const texts = ref.current?.ownerSVGElement?.querySelectorAll<SVGTSpanElement>(
      `[data-text-of="${CSS.escape(node.id)}"] tspan`,
    );
    const found: Box[] = [];
    for (const token of new Set(hints.map((h) => h.token))) {
      for (const span of texts ?? []) {
        const at = findToken(span.textContent ?? '', token);
        if (at === -1) continue;
        try {
          const first = span.getExtentOfChar(at);
          const last = span.getExtentOfChar(at + token.length - 1);
          found.push({ x: first.x, y: first.y, width: last.x + last.width - first.x, height: first.height });
        } catch {
          // text not rendered (hidden window): the stripe alone marks the element
        }
        break;
      }
    }
    setBoxes((old) => (JSON.stringify(old) === JSON.stringify(found) ? old : found));
  });

  const header = node.type === 'doWhile' ? node.footerRect : node.headerRect;
  const stripe = header
    ? { x: header.x, y: header.y, height: header.height }
    : { x: node.x, y: node.y, height: node.height };
  const handlers = { onPointerEnter: onEnter, onPointerLeave: onLeave };

  return (
    <g ref={ref} data-hint-badge={node.id} aria-label={hints.map((h) => h.message).join(' ')} style={{ cursor: 'help' }}>
      <rect x={stripe.x + 1} y={stripe.y + 1} width={4} height={Math.max(0, stripe.height - 2)} fill="#f59e0b" pointerEvents="none" />
      <rect x={stripe.x} y={stripe.y} width={12} height={stripe.height} fill="transparent" {...handlers} />
      {boxes.map((box, i) => (
        <g key={i} data-hint-underline>
          <path d={wave(box)} fill="none" stroke="#d97706" strokeWidth={1.2} pointerEvents="none" />
          <rect x={box.x} y={box.y} width={box.width} height={box.height + 3} fill="transparent" {...handlers} />
        </g>
      ))}
    </g>
  );
};
