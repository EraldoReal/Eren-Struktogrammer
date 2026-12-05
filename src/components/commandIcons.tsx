import React from 'react';
import {
  BookOpen, Bug, ClipboardCopy, Code2, FileCode2, FilePlus2, FolderOpen, HelpCircle, Image, LayoutGrid, Link2,
  ListChecks, Maximize, PlusSquare, Printer, Redo2, Save, SaveAll, Settings, SquareTerminal, SunMoon, Undo2,
  ZoomIn, ZoomOut, Star, type LucideIcon,
} from 'lucide-react';
import type { NodeType } from '../model/types.ts';
import { DinNodeIcon } from './Toolbar.tsx';

const ICONS: Record<string, LucideIcon> = {
  'new-project': FilePlus2, 'new-diagram': PlusSquare, open: FolderOpen, save: Save, 'save-as': SaveAll,
  undo: Undo2, redo: Redo2, arrange: LayoutGrid, 'zoom-in': ZoomIn, 'zoom-out': ZoomOut, 'zoom-reset': Maximize,
  png: Image, svg: FileCode2, screenshot: ClipboardCopy, print: Printer, operators: BookOpen, theme: SunMoon,
  settings: Settings, shortcuts: HelpCircle, check: ListChecks, 'python-editor': SquareTerminal, python: Code2,
  share: Link2, 'share-open': Link2, bug: Bug,
};

export const CommandIcon: React.FC<{ id: string }> = ({ id }) => {
  if (id.startsWith('insert-')) return <DinNodeIcon type={id.slice(7) as NodeType} className="w-5 h-4" />;
  const Icon = ICONS[id] ?? Star;
  return <Icon className="w-4 h-4" />;
};
