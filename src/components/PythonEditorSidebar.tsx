import { languageLabel } from '../engine/javaRun/availability.ts';
import React, { useState } from 'react';
import { ArrowLeftRight, ExternalLink, Maximize2, Minimize2, X } from 'lucide-react';
import { getPlatformAdapter } from '../platform/adapter.ts';
import { useEditorStore } from '../store/editorStore.ts';
import { usePythonEditorStore } from '../store/pythonEditorStore.ts';
import { PythonWorkspace, iconButton, startDrag } from './PythonWorkspace.tsx';
import { usePythonDocument } from './usePythonDocument.ts';

export interface PythonEditorSidebarProps {
  isOpen: boolean;
  onClose(): void;
  /** Moves the editor into its own window (desktop app). */
  onPopOut(): void;
  /** True when the operators sidebar is open too (then the two can swap places). */
  canSwap: boolean;
  isDark: boolean;
}

const OpenSidebar: React.FC<PythonEditorSidebarProps> = ({ onClose, onPopOut, canSwap, isDark }) => {
  const isDe = useEditorStore((s) => s.appSettings.language === 'de');
  const setPythonCode = useEditorStore((s) => s.setPythonCode);
  const setJavaCode = useEditorStore((s) => s.setJavaCode);
  const setJavaScriptCode = useEditorStore((s) => s.setJavaScriptCode);
  const setCSharpCode = useEditorStore((s) => s.setCSharpCode);
  const saveProjectFile = useEditorStore((s) => s.saveProjectFile);
  const width = usePythonEditorStore((s) => s.width);
  const consoleHeight = usePythonEditorStore((s) => s.consoleHeight);
  const pythonFirst = usePythonEditorStore((s) => s.pythonFirst);
  const { setWidth, setConsoleHeight, swapSides } = usePythonEditorStore.getState();
  const [maximized, setMaximized] = useState(false);
  const doc = usePythonDocument();
  const isDesktop = getPlatformAdapter().isDesktop;
  const label = (de: string, en: string) => ({ title: isDe ? de : en, 'aria-label': isDe ? de : en });

  return (
    <aside
      aria-label={isDe ? `${languageLabel(doc.codeLanguage ?? 'python')}-Editor` : `${languageLabel(doc.codeLanguage ?? 'python')} editor`}
      data-testid="python-editor"
      style={maximized ? undefined : { width, order: pythonFirst ? 1 : 3 }}
      className={`no-print flex flex-col border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 ${
        maximized ? 'absolute inset-0 z-40' : 'relative shrink-0 max-w-[85%] h-full border-l z-30'
      }`}
    >
      {!maximized && (
        <div
          onPointerDown={(e) => {
            // the sidebar grows to the left; measure its real width (it may be capped by max-width)
            const origin = e.currentTarget.parentElement!.getBoundingClientRect().width;
            startDrag(e, (dx) => setWidth(origin - dx));
          }}
          title={isDe ? 'Breite anpassen' : 'Resize width'}
          className="absolute left-0 top-0 bottom-0 w-2 -translate-x-1 touch-none cursor-ew-resize hover:bg-blue-500/50 active:bg-blue-500 z-40"
        />
      )}
      <PythonWorkspace
        doc={doc}
        isDe={isDe}
        isDark={isDark}
        consoleHeight={consoleHeight}
        onConsoleHeight={setConsoleHeight}
        onChange={doc.codeLanguage === 'java' ? setJavaCode : doc.codeLanguage === 'javascript' ? setJavaScriptCode : doc.codeLanguage === 'csharp' ? setCSharpCode : setPythonCode}
        onShowExamWork={doc.setShowExamWork}
        onSaveProject={() => void saveProjectFile(false)}
        actions={
          <>
            {canSwap && !maximized && (
              <button type="button" className={iconButton} onClick={swapSides} {...label('Seiten tauschen', 'Swap sides')}>
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button type="button" className={iconButton} onClick={() => setMaximized((v) => !v)} {...(maximized ? label('Verkleinern', 'Restore size') : label('Vergrößern', 'Maximise'))}>
              {maximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            {isDesktop && (
              <button type="button" className={iconButton} onClick={onPopOut} {...label('In eigenem Fenster öffnen', 'Open in separate window')}>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
            <button type="button" className={iconButton} onClick={onClose} {...label(`${languageLabel(doc.codeLanguage ?? 'python')}-Editor schließen`, `Close ${languageLabel(doc.codeLanguage ?? 'python')} editor`)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </>
        }
      />
    </aside>
  );
};

export const PythonEditorSidebar: React.FC<PythonEditorSidebarProps> = (props) =>
  props.isOpen ? <OpenSidebar {...props} /> : null;
