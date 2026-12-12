/**
 * The last desk-check result, kept outside the panel so it survives closing the sidebar and moving the
 * desk check between the sidebar and its own window.
 */
import type { TraceStep } from '../engine/pythonRun/protocol.ts';
import type { RunOutcome } from '../engine/pythonRun/runSession.ts';
import type { ProjectDocument } from '../model/types.ts';

export interface DeskResult {
  steps: TraceStep[];
  output: string;
  outcome: RunOutcome | null;
  warnings: number;
  current: number;
  /** The project as it was when the run started (labels of the rows come from it). */
  runProject: ProjectDocument;
  runContent: string;
  /** Name of the structogram that was run. */
  runLabel: string;
  runDiagramId: string | null;
}

let saved: DeskResult | null = null;

export const getDeskResult = (): DeskResult | null => saved;
export const setDeskResult = (result: DeskResult | null): void => {
  saved = result;
};
export const setDeskPosition = (current: number): void => {
  if (saved) saved = { ...saved, current };
};
