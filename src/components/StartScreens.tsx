/** What a user sees in a project in which nothing has happened yet. */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Cloud, FileText, FilePlus2, FolderOpen, Lightbulb } from 'lucide-react';
import { START_TIPS } from '../data/startTips.ts';
import { fileName, RECENT_ON_START } from '../utils/fileName.ts';
import { pickForThisStart } from '../utils/motifRotation.ts';
import { startZoom } from '../utils/startZoom.ts';
import { StartMotif } from './StartMotif.tsx';

const CHOICE =
  'flex w-48 flex-col items-start gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3.5 text-left shadow-sm cursor-pointer transition-colors duration-150 hover:border-blue-500';

/** Lies over the canvas of a project in which nothing has happened yet. */
export const EmptyProject: React.FC<{
  isDe: boolean;
  /** during exams: no jokes and no tips */
  exam: boolean;
  /** off in exam mode of the standard app, whose earlier files are not from the exam */
  showRecent: boolean;
  motifs: boolean;
  recentFiles: readonly string[];
  /** ⌘ or Ctrl+ */
  mod: string;
  shortcutOpen: string;
  onStart: () => void;
  onOpen: () => void;
  onOpenRecent: (path: string) => void;
  /** only while signed in to the optional cloud */
  onOpenCloud?: () => void;
  /** last cloud files of the signed-in account */
  cloudRecent?: readonly { itemId: string; name: string }[];
  onOpenCloudItem?: (itemId: string) => void;
}> = ({ isDe, exam, showRecent, motifs, recentFiles, mod, shortcutOpen, onStart, onOpen, onOpenRecent, onOpenCloud, cloudRecent = [], onOpenCloudItem }) => {
  const tip = START_TIPS[pickForThisStart('strukto.tip', START_TIPS.length)];
  const recent = showRecent ? recentFiles.slice(0, RECENT_ON_START) : [];
  const root = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setZoom(startZoom(el.clientWidth, el.clientHeight, parseFloat(getComputedStyle(document.documentElement).fontSize)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const withMotif = motifs && !exam;
  // with a motif: [motif | question | files and tip] – the question sits exactly in the middle;
  // narrower windows put files and tip below the question, the narrowest drop the motif
  const layout = withMotif
    ? 'grid grid-cols-1 justify-items-center gap-x-14 gap-y-5 @min-[58rem]:grid-cols-[24rem_25.5rem] @min-[86rem]:grid-cols-[24rem_25.5rem_24rem]'
    : 'flex flex-col items-center gap-5';
  return (
  <div
    ref={root}
    data-testid="empty-project"
    className="no-print start-grid @container absolute inset-0 z-40 flex overflow-auto bg-slate-100 dark:bg-slate-950 p-6 text-slate-900 dark:text-slate-100"
  >
    <div className={`m-auto items-center ${layout}`} style={{ zoom }}>
      {withMotif && <StartMotif isDe={isDe} className="hidden @min-[58rem]:flex w-full @min-[58rem]:row-span-2 @min-[86rem]:row-span-1" />}
      <div className="anim-rise flex flex-col items-center gap-3 text-center">
        {exam && (
          <p data-testid="start-exam" className="mb-3 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-[0.8125rem] text-red-800 dark:text-red-200">
            <strong className="font-semibold">{isDe ? 'Viel Glück!' : 'Good luck!'}</strong>{' '}
            {isDe ? 'Alles, was Spaß macht, ist hier deaktiviert.' : 'Everything fun is switched off here.'}
          </p>
        )}
        <h2 className="text-xl font-semibold">{isDe ? 'Womit fängst du an?' : 'How do you want to start?'}</h2>
        <p className="text-[0.8125rem] text-slate-500 dark:text-slate-400">
          {isDe ? 'Wähle oben einen Baustein oder:' : 'Pick an element above, or:'}
        </p>
        <div className="mt-1 flex flex-wrap justify-center gap-3">
          <button type="button" className={CHOICE} onClick={onStart}>
            <FilePlus2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span className="text-[0.8125rem] font-semibold">{isDe ? 'Leeres Struktogramm' : 'Empty structogram'}</span>
          </button>
          <button type="button" className={CHOICE} onClick={onOpen}>
            <FolderOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span className="text-[0.8125rem] font-semibold">{isDe ? 'Datei öffnen' : 'Open a file'}</span>
            <span className="text-xs text-slate-400">{shortcutOpen}</span>
          </button>
          {onOpenCloud && !exam && (
            <button type="button" className={CHOICE} onClick={onOpenCloud} data-testid="start-cloud">
              <Cloud className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span className="text-[0.8125rem] font-semibold">{isDe ? 'Aus Cloud laden' : 'Load from cloud'}</span>
              <span className="text-xs text-slate-400">Best-Tools Cloud</span>
            </button>
          )}
        </div>
      </div>
      {(!exam || recent.length > 0 || cloudRecent.length > 0) && (
        <div className={`anim-rise flex w-[24.75rem] max-w-full flex-col gap-3 ${withMotif ? '@min-[86rem]:w-full' : ''}`}>
        {recent.length > 0 && (
          <div data-testid="start-recent" className="text-left">
            <h3 className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{isDe ? 'Zuletzt geöffnet' : 'Recently opened'}</h3>
            {recent.map((path) => (
              <button
                key={path}
                type="button"
                title={path}
                onClick={() => onOpenRecent(path)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[0.8125rem] cursor-pointer transition-colors duration-150 hover:bg-white dark:hover:bg-slate-900"
              >
                <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">{fileName(path)}</span>
              </button>
            ))}
          </div>
        )}
        {!exam && cloudRecent.length > 0 && onOpenCloudItem && (
          <div data-testid="start-cloud-recent" className="text-left">
            <h3 className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{isDe ? 'Zuletzt in der Cloud' : 'Recent in the cloud'}</h3>
            {cloudRecent.map((file) => (
              <button
                key={file.itemId}
                type="button"
                onClick={() => onOpenCloudItem(file.itemId)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[0.8125rem] cursor-pointer transition-colors duration-150 hover:bg-white dark:hover:bg-slate-900"
              >
                <Cloud className="h-4 w-4 shrink-0 text-blue-500" />
                <span className="truncate">{file.name}</span>
              </button>
            ))}
          </div>
        )}
        {!exam && (
          <p data-testid="start-tip" className="flex items-start gap-2 px-3 text-left text-xs text-slate-500 dark:text-slate-400">
            <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            {(isDe ? tip.de : tip.en).replace(/\{mod\}/g, mod)}
          </p>
        )}
        </div>
      )}
    </div>
  </div>
  );
};
