/** Small builders so the articles can define structograms compactly and readably. */
import type { DiagramNode, StruktogrammDocument } from '../../model/types';

let counter = 0;
const nid = (prefix: string) => `${prefix}-${(counter++).toString(36)}`;

export const anw = (text: string): DiagramNode => ({ id: nid('a'), type: 'sequence', text });
export const auf = (text: string): DiagramNode => ({ id: nid('u'), type: 'subroutine', text });
export const wenn = (
  text: string,
  dann: DiagramNode[],
  sonst: DiagramNode[] = [],
  labels: [string, string] = ['wahr', 'falsch'],
): DiagramNode => ({ id: nid('w'), type: 'if', text, trueLabel: labels[0], falseLabel: labels[1], thenBranch: dann, elseBranch: sonst });
export const solange = (text: string, body: DiagramNode[]): DiagramNode => ({ id: nid('s'), type: 'while', text, body });
export const wiederhole = (text: string, body: DiagramNode[]): DiagramNode => ({ id: nid('d'), type: 'doWhile', text, body });
export const zaehle = (text: string, body: DiagramNode[]): DiagramNode => ({ id: nid('z'), type: 'for', text, body });
export const fall = (
  text: string,
  cases: [string, DiagramNode[]][],
  sonst: DiagramNode[] = [],
  defaultLabel = 'Sonst',
): DiagramNode => ({
  id: nid('f'),
  type: 'switch',
  text,
  cases: cases.map(([label, body]) => ({ id: nid('c'), label, body })),
  hasDefault: sonst.length > 0,
  defaultLabel,
  defaultBranch: sonst,
});

/** A structogram; `name` may include parameters: `fak(n als Ganzzahl)`. */
export function sg(id: string, name: string, nodes: DiagramNode[], width = 560): StruktogrammDocument {
  const m = /^([^(]+)\((.*)\)$/.exec(name);
  return {
    id: `wiki-${id}`,
    name: m ? m[1].trim() : name,
    ...(m ? { parameterList: m[2] } : {}),
    x: 0,
    y: 0,
    width,
    zIndex: 1,
    nodes,
  };
}
