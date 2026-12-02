/** "Report a wrong translation": the structograms and the generated Python go to the feedback API. */
import { createDefaultPrintSettings } from '../model/defaults.ts';
import { serializeProject } from '../model/serializer.ts';
import type { DiagramStyle, StruktogrammDocument } from '../model/types.ts';
import type { PythonExportWarning } from '../engine/pythonExport.ts';
import { postFeedback, type BugReportDiagnostics } from './bugReport.ts';

/** The server rejects larger attachments. */
export const MAX_ATTACHMENT_CHARS = 200_000;

export interface TranslationReport {
  /** Exactly the structograms that were converted. */
  diagrams: readonly StruktogrammDocument[];
  activeDiagramId: string;
  style: DiagramStyle;
  python: string;
  warnings: readonly PythonExportWarning[];
  options: { scope: 'diagram' | 'project'; asFunction: boolean; switchStyle: string };
}

/**
 * JSON attachment with an openable `.stgp` project. Only what the translation depends on is
 * included – no file paths, project name or code from the Python editor.
 */
export function buildTranslationAttachment(report: TranslationReport): string {
  const project = JSON.parse(
    serializeProject({
      id: 'meldung',
      name: 'Gemeldete Übersetzung',
      diagrams: report.diagrams.map(({ filePath: _path, ...diagram }) => diagram),
      activeDiagramId: report.activeDiagramId,
      zoom: 1,
      panX: 0,
      panY: 0,
      globalStyle: report.style,
      printSettings: createDefaultPrintSettings(),
    }),
  ) as unknown;
  return JSON.stringify({
    python: report.python,
    options: report.options,
    warnings: report.warnings.slice(0, 100),
    project,
  });
}

export function submitTranslationReport(
  report: TranslationReport,
  input: { description: string; expected: string; contact: string; honeypot: string; lang: 'de' | 'en' },
  diagnostics: BugReportDiagnostics,
): Promise<{ id: number }> {
  const attachment = buildTranslationAttachment(report);
  if (attachment.length > MAX_ATTACHMENT_CHARS) {
    return Promise.reject(
      new Error(
        input.lang === 'de'
          ? 'Das Struktogramm ist zu groß zum Mitschicken. Wähle „Aktuelles Diagramm“ oder melde dich per E-Mail.'
          : 'The structogram is too large to attach. Choose “Active Diagram” or get in touch by email.',
      ),
    );
  }
  const active = report.diagrams.find((d) => d.id === report.activeDiagramId) ?? report.diagrams[0];
  return postFeedback(
    {
      app: 'strukto',
      type: 'translation',
      title: `Python-Übersetzung: ${active?.name ?? ''}`.slice(0, 120),
      description: input.description.trim(),
      expected: input.expected.trim(),
      steps: '',
      contact: input.contact.trim(),
      website: input.honeypot,
      diagnostics,
      attachment,
    },
    input.lang,
  );
}
