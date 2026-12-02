import { afterEach, describe, expect, it, vi } from 'vitest';
import { convertDiagramToPythonDetailed } from '../engine/pythonExport.ts';
import { doc, seq } from '../engine/testUtils/pythonFuzz.ts';
import { createDefaultStyle } from '../model/defaults.ts';
import { parseProject } from '../model/serializer.ts';
import { buildTranslationAttachment, submitTranslationReport, type TranslationReport } from './translationReport.ts';

const diagram = { ...doc('rechne', [seq('Das ist unklar'), seq('Ausgabe: "ä ✓"')]), filePath: '/Users/geheim/a.stgr' };
const converted = convertDiagramToPythonDetailed(diagram, {});
const report: TranslationReport = {
  diagrams: [diagram],
  activeDiagramId: diagram.id,
  style: createDefaultStyle(),
  python: converted.code,
  warnings: converted.warnings,
  options: { scope: 'diagram', asFunction: false, switchStyle: 'if' },
};
const diagnostics = { version: '1', platform: 'Web' as const, userAgent: 'ua', language: 'de', examMode: false, screen: 's' };
const input = { description: ' falsch ', expected: '', contact: '', honeypot: '', lang: 'de' as const };

describe('translation report', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('attaches an openable project and the code, but no file paths', () => {
    const attachment = buildTranslationAttachment(report);
    expect(attachment).not.toContain('geheim');
    const data = JSON.parse(attachment) as { python: string; warnings: unknown[]; project: unknown };
    expect(data.python).toBe(converted.code);
    expect(data.warnings).toHaveLength(1);
    const reopened = parseProject(JSON.stringify(data.project));
    expect(convertDiagramToPythonDetailed(reopened.diagrams[0], {}).code).toBe(converted.code);
  });

  it('posts a report of type "translation"', async () => {
    const fetchMock = vi.fn(async (_url: string, _init: { body: string }) => ({ ok: true, status: 201, json: async () => ({ id: 9 }) }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(submitTranslationReport(report, input, diagnostics)).resolves.toEqual({ id: 9 });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body) as Record<string, string>;
    expect(body).toMatchObject({ app: 'strukto', type: 'translation', description: 'falsch', title: 'Python-Übersetzung: rechne' });
    expect(body.attachment).toBe(buildTranslationAttachment(report));
  });

  it('refuses oversized attachments without sending', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(submitTranslationReport({ ...report, python: 'x'.repeat(200_001) }, input, diagnostics)).rejects.toThrow('zu groß');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
