/** Export actions on the active structogram, shared by the toolbar menu and the command search. */
import { layoutDiagram } from '../engine/layout.ts';
import { renderDiagramToSvgString } from '../engine/svgExport.ts';
import { exportPngFile, exportProjectScreenshotToClipboard, exportSvgFile } from '../export/exporter.ts';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { useEditorStore } from '../store/editorStore.ts';

function activeDiagram() {
  const state = useEditorStore.getState();
  const project = state.getActiveProject();
  const diagram =
    project.diagrams.find((d) => d.id === (state.selectedDiagramId ?? project.activeDiagramId)) ??
    project.diagrams[0];
  return { project, diagram };
}

export async function exportActiveSvg(): Promise<void> {
  const { project, diagram } = activeDiagram();
  if (!diagram) return;
  await exportSvgFile(renderDiagramToSvgString(diagram, project.globalStyle), diagram.name, getPlatformAdapter());
}

export async function exportActivePng(scale: 1 | 2 | 3 = 2): Promise<void> {
  const { project, diagram } = activeDiagram();
  if (!diagram) return;
  const padding = 16;
  const layout = layoutDiagram(diagram, project.globalStyle);
  const svg = renderDiagramToSvgString(diagram, project.globalStyle, { padding });
  await exportPngFile(svg, layout.width + padding * 2, layout.height + padding * 2, scale, false, diagram.name, getPlatformAdapter());
}

export async function screenshotProject(notify?: (message: string) => void): Promise<void> {
  const state = useEditorStore.getState();
  const isDe = state.appSettings.language === 'de';
  const result = await exportProjectScreenshotToClipboard(state.getActiveProject(), getPlatformAdapter());
  if (result === 'clipboard') {
    notify?.(isDe ? 'Bild aller Struktogramme in die Zwischenablage kopiert!' : 'Image of all structograms copied!');
  } else if (result === 'downloaded') {
    notify?.(isDe ? 'Bild als PNG-Datei gespeichert!' : 'Image saved as a PNG file!');
  }
}
