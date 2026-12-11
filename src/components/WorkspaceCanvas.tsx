import React, { useEffect, useRef, useState } from 'react';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
  useEditorStore,
} from '../store/editorStore';
import { DiagramWindow } from './DiagramWindow';

export interface WorkspaceCanvasProps {
  onContextMenuNode: (e: React.MouseEvent, diagramId: string, nodeId: string) => void;
  onContextMenuCanvas: (e: React.MouseEvent) => void;
}

export const WorkspaceCanvas: React.FC<WorkspaceCanvasProps> = ({
  onContextMenuNode,
  onContextMenuCanvas,
}) => {
  const project = useEditorStore(
    (s) => s.projects.find((p) => p.id === s.activeProjectId) ?? s.projects[0],
  );
  const isDe = useEditorStore((s) => s.appSettings.language) === 'de';
  const selectedDiagramId = useEditorStore((s) => s.selectedDiagramId);
  const activeInsertTool = useEditorStore((s) => s.activeInsertTool);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);
  const selectNode = useEditorStore((s) => s.selectNode);
  const setEditingNode = useEditorStore((s) => s.setEditingNode);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);

  const reveal = useEditorStore((s) => s.reveal);
  const [spacePressed, setSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);

  // Scroll to a revealed element (measured in the DOM, so window chrome and zoom need no maths)
  useEffect(() => {
    if (!reveal) return;
    const timer = window.setTimeout(() => {
      const container = containerRef.current;
      const node = container?.querySelector(`[data-node-id="${CSS.escape(reveal.nodeId)}"]`);
      if (!container || !node) return;
      const view = container.getBoundingClientRect();
      const box = node.getBoundingClientRect();
      // already fully in view: leave the canvas where it is (the desk check reveals every step)
      const m = 16;
      if (box.left >= view.left + m && box.right <= view.right - m && box.top >= view.top + m && box.bottom <= view.bottom - m) return;
      const left = box.width > view.width - 48 ? view.left + 24 : view.left + (view.width - box.width) / 2;
      const top = view.top + Math.max(24, (view.height - Math.min(box.height, view.height)) * 0.35);
      const state = useEditorStore.getState();
      const proj = state.getActiveProject();
      setPan(proj.panX + left - box.left, proj.panY + top - box.top);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [reveal?.seq, setPan]);

  // Track Space key for Space+drag panning
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      const active = document.activeElement;
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement
      ) {
        return;
      }
      setSpacePressed(true);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };

    const handleBlur = () => setSpacePressed(false);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Non-passive wheel listener for Ctrl/Meta zoom around cursor and scroll pan
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const state = useEditorStore.getState();
      const proj =
        state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0];
      const currentZoom = proj.zoom;
      const currentPanX = proj.panX;
      const currentPanY = proj.panY;

      if (e.ctrlKey || e.metaKey) {
        const rect = container.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const factor = Math.exp(-e.deltaY * 0.0025);
        const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, currentZoom * factor));

        const worldX = (mouseX - currentPanX) / currentZoom;
        const worldY = (mouseY - currentPanY) / currentZoom;
        const nextPanX = mouseX - worldX * nextZoom;
        const nextPanY = mouseY - worldY * nextZoom;

        setZoom(nextZoom);
        setPan(nextPanX, nextPanY);
      } else {
        setPan(currentPanX - e.deltaX, currentPanY - e.deltaY);
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [setZoom, setPan]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const isMiddleButton = e.button === 1;
    const isBackgroundTarget =
      e.target === containerRef.current || e.target === worldRef.current;
    const shouldPan =
      isMiddleButton ||
      (e.button === 0 && (spacePressed || isBackgroundTarget));

    if (!shouldPan) return;

    e.preventDefault();
    setIsPanning(true);

    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    const origPanX = project.panX;
    const origPanY = project.panY;
    let moved = false;

    const handlePointerMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        moved = true;
      }
      setPan(origPanX + dx, origPanY + dy);
    };

    const handlePointerUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setIsPanning(false);
      if (!moved && isBackgroundTarget && e.button === 0) {
        selectNode(null);
        setEditingNode(null);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    const isBackgroundTarget =
      e.target === containerRef.current || e.target === worldRef.current;
    if (isBackgroundTarget) {
      e.preventDefault();
      onContextMenuCanvas(e);
    }
  };

  const activeDiagId = selectedDiagramId ?? project.activeDiagramId;
  const resetView = useEditorStore((s) => s.resetView);

  const cursorClass = isPanning
    ? 'cursor-grabbing'
    : spacePressed
      ? 'cursor-grab'
      : activeInsertTool
        ? 'cursor-crosshair'
        : 'cursor-default';

  const isViewMoved =
    Math.abs(project.panX) > 20 ||
    Math.abs(project.panY) > 20 ||
    Math.abs(project.zoom - 1) > 0.05;

  const renderPanX = Math.round(project.panX);
  const renderPanY = Math.round(project.panY);
  const dotStep = 24 * project.zoom;

  return (
    <div
      ref={containerRef}
      data-canvas
      onPointerDown={handlePointerDown}
      onContextMenu={handleContextMenu}
      className={`relative w-full h-full overflow-hidden touch-none bg-slate-200 dark:bg-slate-950 select-none ${cursorClass}`}
    >
      {/* Backdrop board: no CSS transform at any zoom level so WebKit/WKWebView never rasterizes blurry bitmaps */}
      <div
        ref={worldRef}
        style={{
          left: renderPanX,
          top: renderPanY,
          width: `${Math.round(BOARD_WIDTH * project.zoom)}px`,
          height: `${Math.round(BOARD_HEIGHT * project.zoom)}px`,
          backgroundImage:
            'radial-gradient(circle, rgba(148, 163, 184, 0.4) 1px, transparent 1px)',
          backgroundSize: `${dotStep}px ${dotStep}px`,
        }}
        className="absolute bg-slate-50 dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 rounded-lg shadow-xl"
      />

      {/* Diagrams layer positioned at true zoomed coordinates without CSS transform scaling */}
      <div
        style={{
          left: renderPanX,
          top: renderPanY,
          width: 0,
          height: 0,
        }}
        className="absolute pointer-events-none"
      >
        {project.diagrams.map((doc) => (
          <DiagramWindow
            key={doc.id}
            doc={doc}
            zoom={project.zoom}
            isActive={doc.id === activeDiagId}
            onContextMenuNode={onContextMenuNode}
          />
        ))}
      </div>

      {isViewMoved && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            resetView();
          }}
          className="no-print absolute bottom-3 right-3 z-50 px-2.5 py-1.5 text-xs font-medium rounded-md bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 shadow-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          title={isDe ? 'Ansicht zurücksetzen (100 %)' : 'Reset view (100%)'}
        >
          {isDe ? '100 % / Zentrieren' : '100% / Center'}
        </button>
      )}
    </div>
  );
};
