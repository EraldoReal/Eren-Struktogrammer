/**
 * Desk check ("Schreibtischtest"): turns the steps recorded by runner.py into the rows of a
 * classic trace table. Each row is one executed element together with the values *after* it.
 */
import type { DiagramNode, ProjectDocument } from '../model/types.ts';
import { convertProjectToPythonDetailed, type PythonExportWarning } from './pythonExport.ts';
import type { TraceStep } from './pythonRun/protocol.ts';

export const DESK_CHECK_MAX_STEPS = 10_000;

export interface DeskCheckProgram {
  code: string;
  warnings: PythonExportWarning[];
}

/** The project as Python with a step marker before every element. */
export function buildDeskCheckProgram(
  project: ProjectDocument,
  activeDiagramId: string | null,
  lang: 'de' | 'en',
): DeskCheckProgram {
  const { code, warnings } = convertProjectToPythonDetailed(project, activeDiagramId, {
    includeMainCall: true,
    trace: true,
    lang,
  });
  return { code, warnings };
}

export interface NodeInfo {
  diagramId: string;
  diagramName: string;
  type: DiagramNode['type'];
  text: string;
  trueLabel?: string;
  falseLabel?: string;
}

export function indexNodes(project: ProjectDocument): Map<string, NodeInfo> {
  const map = new Map<string, NodeInfo>();
  for (const diagram of project.diagrams) {
    const visit = (nodes: readonly DiagramNode[]) => {
      for (const node of nodes) {
        map.set(node.id, {
          diagramId: diagram.id,
          diagramName: diagram.name,
          type: node.type,
          text: node.text.replace(/\s+/g, ' ').trim(),
          ...(node.type === 'if' ? { trueLabel: node.trueLabel, falseLabel: node.falseLabel } : {}),
        });
        if (node.type === 'if') {
          visit(node.thenBranch);
          visit(node.elseBranch);
        } else if (node.type === 'switch') {
          node.cases.forEach((c) => visit(c.body));
          visit(node.defaultBranch);
        } else if (node.type === 'while' || node.type === 'doWhile' || node.type === 'for') {
          visit(node.body);
        }
      }
    };
    visit(diagram.nodes);
  }
  return map;
}

export interface DeskCheckRow {
  /** index into the raw steps */
  step: number;
  diagramId: string;
  nodeId: string;
  /** what happened, e.g. "x > 0 → wahr" or "Durchlauf 3" */
  label: string;
  /** function the row belongs to ('' for the main program) */
  scope: string;
  depth: number;
  /** variable values after the element */
  values: Record<string, string>;
  /** variables that got a new value in this row */
  changed: string[];
  /** characters of program output visible after this row */
  out: number;
}

export interface DeskCheckTable {
  rows: DeskCheckRow[];
  /** variable names in order of first appearance */
  columns: string[];
  /** final values of the main program ('' row) or null when the program stopped early */
  final: Record<string, string> | null;
}

const isLoop = (type: NodeInfo['type'] | undefined) => type === 'while' || type === 'doWhile' || type === 'for';

/** Values right after step i: the next step in the same call, or unchanged when the call returns. */
function valuesAfter(steps: readonly TraceStep[], i: number): { values: Record<string, string>; out: number } {
  const current = steps[i];
  for (let j = i + 1; j < steps.length; j++) {
    const next = steps[j];
    if (next.depth > current.depth) continue; // inside a call made by this element
    if (next.depth === current.depth && next.f === current.f) return { values: next.vars, out: next.out };
    return { values: current.vars, out: next.out }; // the call returned
  }
  return { values: current.vars, out: current.out };
}

export function buildDeskCheckTable(
  steps: readonly TraceStep[],
  nodes: ReadonlyMap<string, NodeInfo>,
  lang: 'de' | 'en',
): DeskCheckTable {
  const de = lang === 'de';
  const rows: DeskCheckRow[] = [];
  const columns: string[] = [];
  const seen = new Set<string>();
  const passes = new Map<string, number>();
  const lastByCall = new Map<string, Record<string, string>>(); // values of the previous row in the same call
  let final: Record<string, string> | null = null;

  steps.forEach((step, i) => {
    if (step.n === '') {
      final = step.vars;
      return;
    }
    if (step.b === 'end') return; // only used for the values after the previous element
    const info = nodes.get(step.n);
    const next = steps[i + 1];
    // the plain step of an if / loop is followed directly by its branch / pass marker: show only that one
    if (!step.b && next && next.n === step.n && next.depth === step.depth && (next.b === 'then' || next.b === 'else')) return;
    if (!step.b && isLoop(info?.type)) passes.set(`${step.depth}:${step.n}`, 0);
    if (!step.b && isLoop(info?.type) && next && next.n === step.n && next.b === 'loop' && next.depth === step.depth) return;

    let label = info?.text || '…';
    if (step.b === 'then' || step.b === 'else') {
      const word = step.b === 'then' ? info?.trueLabel || (de ? 'wahr' : 'true') : info?.falseLabel || (de ? 'falsch' : 'false');
      label = `${info?.text ?? ''} → ${word}`;
    } else if (step.b === 'loop') {
      const key = `${step.depth}:${step.n}`;
      const pass = (passes.get(key) ?? 0) + 1;
      passes.set(key, pass);
      label = `${info?.text ?? ''} · ${de ? 'Durchlauf' : 'pass'} ${pass}`;
    } else if (isLoop(info?.type)) {
      label = `${info?.text ?? ''} · ${de ? 'kein Durchlauf' : 'no pass'}`;
    }

    const after = valuesAfter(steps, i);
    // compared with the previous row of the same call, so a loop counter changes on its loop row
    const call = `${step.depth}:${step.f}`;
    const before = lastByCall.get(call) ?? step.vars;
    const changed = Object.keys(after.values).filter((name) => after.values[name] !== before[name]);
    lastByCall.set(call, after.values);
    for (const name of [...Object.keys(step.vars), ...Object.keys(after.values)]) {
      if (!seen.has(name)) {
        seen.add(name);
        columns.push(name);
      }
    }
    rows.push({
      step: i,
      diagramId: step.d,
      nodeId: step.n,
      label,
      scope: step.f === '<module>' ? '' : step.f,
      depth: step.depth,
      values: after.values,
      changed,
      out: after.out,
    });
  });
  return { rows, columns, final };
}

const csvCell = (value: string) => (/[;"\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/** Semicolon-separated (opens directly in German Excel / LibreOffice). */
export function deskCheckToCsv(table: DeskCheckTable, lang: 'de' | 'en'): string {
  const de = lang === 'de';
  const head = [de ? 'Schritt' : 'Step', de ? 'Element' : 'Element', de ? 'Unterprogramm' : 'Function', ...table.columns];
  const lines = [head.map(csvCell).join(';')];
  table.rows.forEach((row, i) => {
    lines.push(
      [String(i + 1), row.label, row.scope, ...table.columns.map((c) => row.values[c] ?? '')].map(csvCell).join(';'),
    );
  });
  return `${lines.join('\n')}\n`;
}
