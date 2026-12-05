import { useLayoutEffect, useRef, useState } from 'react';
import type { DiagramNode } from '../model/types.ts';
import { collectNodeIds } from '../utils/newNodes.ts';

const NONE: ReadonlySet<string> = new Set();

/** The boxes that appeared with the latest change – not those that were there when the diagram was opened. */
export function useArrivals(nodes: readonly DiagramNode[]): ReadonlySet<string> {
  const known = useRef<Set<string> | null>(null);
  const [arrived, setArrived] = useState(NONE);
  useLayoutEffect(() => {
    const now = collectNodeIds(nodes);
    const before = known.current;
    known.current = now;
    if (!before) return;
    const fresh = [...now].filter((id) => !before.has(id));
    if (fresh.length) setArrived(new Set(fresh));
  }, [nodes]);
  return arrived;
}
