import { operatorsOf } from '../engine/operatorLists';
import { activeCustomOperators } from '../engine/customOperators';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  layoutDiagram,
  type LayoutNode,
  type LayoutTextBlock,
  type Rect,
} from '../engine/layout';
import type { StruktogrammDocument } from '../model/types';
import {
  buildAutocompleteSuggestions,
  type AutocompleteSuggestion,
  type SuggestionKind,
} from '../engine/autocomplete';
import {
  applySmartLowercaseOnDelimiter,
  applySmartLowercaseToText,
  type LowercaseCorrection,
} from '../engine/smartLowercase';
import {
  collectVariablesInScope,
  extractVariablesFromNode,
} from '../engine/variableContext';
import {
  checkNodeHints,
  collectDiagramHints,
  type StructogramHint,
} from '../engine/structogramCheck';
import { structogramCheckMode } from '../store/checkMode';
import { useEditorStore } from '../store/editorStore';
import { getTranslations } from '../store/i18n';
import { HintMarks } from './HintMarks';
import { useArrivals } from './useArrivals';
import { placeSymbolBar } from '../utils/placeSymbolBar';
import { HintBubble } from './HintViews';
import { SymbolPicker } from './SymbolPicker';

/**
 * Words the user chose to keep capitalized ("Groß behalten"). Shared by all
 * diagrams for the whole session instead of being forgotten per edit.
 */
const sessionIgnoredUppercase = new Set<string>();

export interface DiagramRendererProps {
  doc: StruktogrammDocument;
  zoom?: number;
  onContextMenuNode?: (e: React.MouseEvent, diagramId: string, nodeId: string) => void;
}

type EditTarget =
  | { kind: 'nodeText'; nodeId: string; rect: Rect; fontSize: number; fontFamily: string; align: 'left' | 'center' | 'right' }
  | { kind: 'ifLabel'; nodeId: string; side: 'true' | 'false'; rect: Rect; fontSize: number; fontFamily: string; align: 'left' | 'center' | 'right' }
  | { kind: 'switchCase'; nodeId: string; caseKey: string; rect: Rect; fontSize: number; fontFamily: string; align: 'left' | 'center' | 'right' }
  | { kind: 'diagramTitle'; rect: Rect; fontSize: number; fontFamily: string; align: 'left' | 'center' | 'right' };

function SvgTextBlock({ block, ownerId }: { block: LayoutTextBlock; ownerId?: string }) {
  const lineH = Math.ceil(block.fontSize * 1.35);
  const totalTextH = block.lines.length * lineH;

  let textX = block.x;
  let anchor: 'start' | 'middle' | 'end' = 'start';
  if (block.align === 'center') {
    textX = block.x + block.width / 2;
    anchor = 'middle';
  } else if (block.align === 'right') {
    textX = block.x + block.width;
    anchor = 'end';
  }

  let startY = block.y + lineH / 2;
  if (block.verticalAlign === 'middle') {
    startY = block.y + (block.height - totalTextH) / 2 + lineH / 2;
  } else if (block.verticalAlign === 'bottom') {
    startY = block.y + block.height - totalTextH + lineH / 2;
  }

  return (
    <text
      data-text-of={ownerId}
      x={textX}
      y={startY}
      textAnchor={anchor}
      dominantBaseline="central"
      fontFamily={block.fontFamily}
      fontSize={block.fontSize}
      fontWeight={block.fontWeight ?? 'normal'}
      fontStyle={block.fontStyle ?? 'normal'}
      fill={block.color}
      style={{ userSelect: 'none', pointerEvents: 'none' }}
    >
      {block.lines.map((line, idx) => (
        <tspan key={idx} x={textX} y={startY + idx * lineH}>
          {line.length > 0 ? line : '\u00A0'}
        </tspan>
      ))}
    </text>
  );
}

function getNodeEditorRect(ln: LayoutNode): {
  rect: Rect;
  fontSize: number;
  fontFamily: string;
  align: 'left' | 'center' | 'right';
} {
  const tb = ln.textBlocks[0];
  if (ln.type === 'if' && ln.headerRect) {
    return {
      rect: {
        x: ln.headerRect.x + ln.headerRect.width * 0.15,
        y: ln.headerRect.y + 2,
        width: Math.max(80, ln.headerRect.width * 0.7),
        height: Math.max(24, ln.headerRect.height * 0.62),
      },
      fontSize: tb?.fontSize ?? ln.style.fontSize,
      fontFamily: tb?.fontFamily ?? ln.style.fontFamily,
      align: 'center',
    };
  }
  if (ln.type === 'switch' && ln.headerRect && tb) {
    return {
      rect: {
        x: ln.headerRect.x + 4,
        y: ln.headerRect.y + 2,
        width: Math.max(80, ln.headerRect.width - 8),
        height: Math.max(24, tb.height + 6),
      },
      fontSize: tb.fontSize,
      fontFamily: tb.fontFamily,
      align: 'center',
    };
  }
  if (ln.type === 'while' || ln.type === 'for') {
    const r = ln.headerRect ?? { x: ln.x, y: ln.y, width: ln.width, height: 28 };
    return {
      rect: r,
      fontSize: tb?.fontSize ?? ln.style.fontSize,
      fontFamily: tb?.fontFamily ?? ln.style.fontFamily,
      align: 'left',
    };
  }
  if (ln.type === 'doWhile') {
    const r = ln.footerRect ?? { x: ln.x, y: ln.y + ln.height - 28, width: ln.width, height: 28 };
    return {
      rect: r,
      fontSize: tb?.fontSize ?? ln.style.fontSize,
      fontFamily: tb?.fontFamily ?? ln.style.fontFamily,
      align: 'left',
    };
  }
  return {
    rect: { x: ln.x, y: ln.y, width: ln.width, height: ln.height },
    fontSize: tb?.fontSize ?? ln.style.fontSize,
    fontFamily: tb?.fontFamily ?? ln.style.fontFamily,
    align: ln.type === 'subroutine' ? 'center' : 'left',
  };
}

export const DiagramRenderer: React.FC<DiagramRendererProps> = ({
  doc,
  zoom = 1,
  onContextMenuNode,
}) => {
  const globalStyle = useEditorStore(
    (s) => (s.projects.find((p) => p.id === s.activeProjectId) ?? s.projects[0]).globalStyle,
  );
  const projectDiagrams = useEditorStore(
    (s) => (s.projects.find((p) => p.id === s.activeProjectId) ?? s.projects[0]).diagrams,
  );
  const activeInsertTool = useEditorStore((s) => s.activeInsertTool);
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const selectedDiagramId = useEditorStore((s) => s.selectedDiagramId);
  const editingNodeId = useEditorStore((s) => s.editingNodeId);
  const showInsertionHints = useEditorStore((s) => s.appSettings.showInsertionHints);
  const enableSuggestions = useEditorStore((s) => s.appSettings.enableSuggestions ?? true);
  // own operators change what is suggested (the engine itself is updated from the store)
  const customOperators = useEditorStore((s) => operatorsOf(s.appSettings));
  const acceptSuggestionsWithEnter = useEditorStore(
    (s) => s.appSettings.acceptSuggestionsWithEnter ?? false,
  );
  const checkMode = useEditorStore((s) => structogramCheckMode(s.appSettings));
  const enableVariableCheck = checkMode === 'on';
  const examMode = useEditorStore((s) => s.appSettings.examMode ?? false);
  const language = useEditorStore((s) => s.appSettings.language);

  const selectNode = useEditorStore((s) => s.selectNode);
  const setEditingNode = useEditorStore((s) => s.setEditingNode);
  const setActiveInsertTool = useEditorStore((s) => s.setActiveInsertTool);
  const insertNode = useEditorStore((s) => s.insertNode);
  const updateNodeText = useEditorStore((s) => s.updateNodeText);
  const updateIfLabels = useEditorStore((s) => s.updateIfLabels);
  const updateSwitchCaseLabel = useEditorStore((s) => s.updateSwitchCaseLabel);
  const renameDiagram = useEditorStore((s) => s.renameDiagram);
  const focusDiagram = useEditorStore((s) => s.focusDiagram);

  const t = getTranslations(language);

  const layout = useMemo(() => layoutDiagram(doc, globalStyle), [doc, globalStyle]);
  const arrived = useArrivals(doc.nodes);

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredZoneIdx, setHoveredZoneIdx] = useState<number | null>(null);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [editValue, setEditValue] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [autocompleteDismissed, setAutocompleteDismissed] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(0);
  const [lowercaseNotice, setLowercaseNotice] = useState<LowercaseCorrection | null>(null);
  const [autocompleteAbove, setAutocompleteAbove] = useState(false);
  /** Position of the symbol bar relative to the text field. */
  const [barOffset, setBarOffset] = useState<{ x: number; y: number } | null>(null);
  const symbolBarRef = useRef<HTMLDivElement>(null);
  // panning or zooming while editing changes where there is room
  const view = useEditorStore((s) => {
    const p = s.getActiveProject();
    return `${p.panX}|${p.panY}|${p.zoom}`;
  });
  const ignoredUppercaseRef = useRef<Set<string>>(sessionIgnoredUppercase);
  const [hasSelection, setHasSelection] = useState(false);
  const initialEditValueRef = useRef<string>('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  /**
   * Caret position to restore after the next render. Applied in a layout effect,
   * i.e. before the browser handles the next key press; with requestAnimationFrame
   * fast typing right after Tab could land before the reset and the caret jumped
   * back ("Ausgabe: su" became "Ausgabe: ssu").
   */
  const pendingCaretRef = useRef<number | null>(null);
  const editStateRef = useRef<{ target: EditTarget; value: string } | null>(null);
  editStateRef.current = editTarget ? { target: editTarget, value: editValue } : null;

  const editingNodeType = useMemo(() => {
    if (!editTarget || editTarget.kind !== 'nodeText') return null;
    return layout.flatNodes.find((n) => n.id === editTarget.nodeId)?.type ?? null;
  }, [editTarget, layout.flatNodes]);

  const suggestions = useMemo<AutocompleteSuggestion[]>(() => {
    // Suggestions are only shown when enabled in settings, outside Exam Mode, and language is German.
    // Also no popup while text is selected (e.g. right after opening the editor, where
    // all text is selected): typing replaces the selection anyway.
    if (
      examMode ||
      !enableSuggestions ||
      (language !== 'de' && activeCustomOperators().length === 0) ||
      autocompleteDismissed ||
      hasSelection ||
      !editTarget ||
      editTarget.kind !== 'nodeText'
    ) {
      return [];
    }
    return buildAutocompleteSuggestions({
      doc,
      nodeId: editTarget.nodeId,
      nodeType: editingNodeType,
      projectDiagrams,
      textValue: editValue,
      cursorPos,
      language,
    }).suggestions;
  }, [
    examMode,
    enableSuggestions,
    autocompleteDismissed,
    hasSelection,
    editTarget,
    doc,
    editingNodeType,
    projectDiagrams,
    editValue,
    cursorPos,
    language,
    customOperators,
  ]);

  const nodeHints = useMemo(() => {
    if (examMode || !enableVariableCheck) {
      return new Map<string, StructogramHint[]>();
    }
    return collectDiagramHints(doc, projectDiagrams, language);
  }, [examMode, enableVariableCheck, language, doc, projectDiagrams, customOperators]);

  const liveEditHints = useMemo(() => {
    if (
      examMode ||
      !enableVariableCheck ||
      !editTarget ||
      editTarget.kind !== 'nodeText' ||
      !editingNodeType
    ) {
      return [];
    }
    return checkNodeHints(doc, editTarget.nodeId, editingNodeType, editValue, projectDiagrams, language);
  }, [examMode, enableVariableCheck, language, editTarget, editingNodeType, doc, editValue, projectDiagrams, customOperators]);

  /** Element whose hint badge is hovered (or tapped); 'edit' is the badge of the open text field. */
  const [openHint, setOpenHint] = useState<string | null>(null);
  const hintedNode = openHint ? layout.flatNodes.find((n) => n.id === openHint) : undefined;
  // a mark that disappears under the pointer (editing starts) never reports "pointer left"
  useEffect(() => setOpenHint(null), [editTarget]);

  // Element that was jumped to from the check list or a TODO line
  const reveal = useEditorStore((s) => (s.reveal?.diagramId === doc.id ? s.reveal : null));
  const clearReveal = useEditorStore((s) => s.clearReveal);
  const revealedNode = reveal ? layout.flatNodes.find((n) => n.id === reveal.nodeId) : undefined;
  const revealedHints = useMemo(() => {
    if (!reveal || examMode || checkMode === 'off') return [];
    return collectDiagramHints(doc, projectDiagrams, language).get(reveal.nodeId) ?? [];
  }, [reveal, examMode, language, checkMode, doc, projectDiagrams, customOperators]);

  useEffect(() => {
    if (!reveal) return;
    const dismiss = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      clearReveal();
    };
    window.addEventListener('pointerdown', dismiss, true);
    window.addEventListener('keydown', dismiss, true);
    return () => {
      window.removeEventListener('pointerdown', dismiss, true);
      window.removeEventListener('keydown', dismiss, true);
    };
  }, [reveal?.seq, clearReveal]);

  // Sync external editingNodeId (e.g. from context menu "Edit Text" or Enter key)
  useEffect(() => {
    if (!editingNodeId || selectedDiagramId !== doc.id) {
      if (editTarget && editTarget.kind === 'nodeText' && editingNodeId === null) {
        commitEdit();
      }
      return;
    }
    if (editTarget && editTarget.kind === 'nodeText' && editTarget.nodeId === editingNodeId) {
      return;
    }
    const ln = layout.flatNodes.find((n) => n.id === editingNodeId);
    if (!ln) return;
    const editorInfo = getNodeEditorRect(ln);
    setEditTarget({
      kind: 'nodeText',
      nodeId: ln.id,
      ...editorInfo,
    });
    setEditValue(ln.node.text);
    initialEditValueRef.current = ln.node.text;
    setCursorPos(ln.node.text.length);
  }, [editingNodeId, selectedDiagramId, doc.id, layout.flatNodes, editTarget]);

  // Focus and select textarea when editTarget opens
  useEffect(() => {
    if (!editTarget) return;
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    el.select();
  }, [editTarget]);

  useLayoutEffect(() => {
    const pos = pendingCaretRef.current;
    const el = textareaRef.current;
    if (pos === null || !el) return;
    pendingCaretRef.current = null;
    el.focus();
    el.setSelectionRange(pos, pos);
  });

  // Autocomplete stays inside the visible window; the symbol bar goes where it hides nothing
  useLayoutEffect(() => {
    const field = textareaRef.current;
    if (!editTarget || !field) {
      setBarOffset(null);
      return;
    }
    const rect = field.getBoundingClientRect();
    const spaceAbove = rect.top - 116;
    const spaceBelow = window.innerHeight - rect.bottom - 28;
    setAutocompleteAbove(spaceBelow < 220 && spaceAbove > spaceBelow && spaceAbove >= 140);

    const bar = symbolBarRef.current;
    const diagram = field.closest('[data-diagram-window]');
    const canvas = field.closest('[data-canvas]');
    if (!bar || !diagram || !canvas) return;
    const spot = placeSymbolBar(rect, diagram.getBoundingClientRect(), canvas.getBoundingClientRect(), {
      width: bar.offsetWidth,
      height: bar.offsetHeight,
    });
    const next = { x: Math.round(spot.x - rect.left), y: Math.round(spot.y - rect.top) };
    setBarOffset((old) => (old && old.x === next.x && old.y === next.y ? old : next));
  }, [editTarget, editValue, suggestions.length, view, doc.x, doc.y, doc.width, layout.width, layout.height]);

  // Press Enter on selected node to start inline editing
  useEffect(() => {
    if (selectedDiagramId !== doc.id || !selectedNodeId || editTarget || editingNodeId) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.defaultPrevented) return;
      const active = document.activeElement;
      if (
        (active instanceof HTMLElement && (active.isContentEditable || active.closest('.cm-editor'))) ||
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement
      ) {
        return;
      }
      e.preventDefault();
      setEditingNode(selectedNodeId);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDiagramId, selectedNodeId, doc.id, editTarget, editingNodeId, setEditingNode]);

  /** Known variables + whether definitions are allowed, for the smart lower-casing. */
  const lowercaseOptionsFor = (nodeId: string, text: string) => {
    const node = layout.flatNodes.find((n) => n.id === nodeId)?.node;
    const known = new Set(collectVariablesInScope(doc, nodeId).map((v) => v.name.toLowerCase()));
    if (node) {
      for (const v of extractVariablesFromNode({ ...node, text })) known.add(v.name.toLowerCase());
    }
    const isStatement = !node || node.type === 'sequence' || node.type === 'subroutine';
    return { knownVariables: known, allowDefinitions: isStatement };
  };

  const commitEdit = () => {
    const current = editStateRef.current;
    if (!current) return;
    editStateRef.current = null;
    const { target: activeTarget, value: activeValue } = current;

    if (activeTarget.kind === 'nodeText') {
      // Detect if the user intentionally re-capitalized a previously lowercase identifier
      const prevText = initialEditValueRef.current;
      const upperWords = activeValue.match(/\b[A-ZÄÖÜ][A-Za-zäöüÄÖÜ0-9_]*[a-zäöüß][A-Za-zäöüÄÖÜ0-9_]*\b/g) ?? [];
      for (const uw of upperWords) {
        const lc = uw[0].toLowerCase() + uw.slice(1);
        const lcEscaped = lc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const uwEscaped = uw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (
          new RegExp(`\\b${lcEscaped}\\b`).test(prevText) &&
          !new RegExp(`\\b${uwEscaped}\\b`).test(prevText)
        ) {
          ignoredUppercaseRef.current.add(uw);
        }
      }
      // Only normalize text the user actually changed, and never in Exam Mode.
      const nextText =
        examMode || activeValue === prevText
          ? activeValue
          : applySmartLowercaseToText(
              activeValue,
              ignoredUppercaseRef.current,
              lowercaseOptionsFor(activeTarget.nodeId, activeValue),
            ).nextText;
      updateNodeText(doc.id, activeTarget.nodeId, nextText);
    } else if (activeTarget.kind === 'ifLabel') {
      const ln = layout.flatNodes.find((n) => n.id === activeTarget.nodeId);
      if (ln && ln.node.type === 'if') {
        const nextTrue = activeTarget.side === 'true' ? activeValue : ln.node.trueLabel;
        const nextFalse = activeTarget.side === 'false' ? activeValue : ln.node.falseLabel;
        updateIfLabels(doc.id, activeTarget.nodeId, nextTrue, nextFalse);
      }
    } else if (activeTarget.kind === 'switchCase') {
      updateSwitchCaseLabel(doc.id, activeTarget.nodeId, activeTarget.caseKey, activeValue);
    } else if (activeTarget.kind === 'diagramTitle') {
      const trimmed = activeValue.trim();
      if (trimmed) {
        const fnMatch = trimmed.match(/^([^()]+?)\s*\(([^()]*)\)$/);
        if (fnMatch && fnMatch[1].trim()) {
          renameDiagram(doc.id, fnMatch[1].trim(), fnMatch[2].trim());
        } else {
          renameDiagram(doc.id, trimmed, '');
        }
      }
    }

    setEditTarget(null);
    setEditingNode(null);
    setLowercaseNotice(null);
    setAutocompleteDismissed(false);
  };

  const cancelEdit = () => {
    editStateRef.current = null;
    setEditTarget(null);
    setEditingNode(null);
    setLowercaseNotice(null);
    setAutocompleteDismissed(false);
  };

  const applySuggestion = (item: AutocompleteSuggestion) => {
    const start = item.replaceStart;
    const safeEnd = Math.max(start, Math.min(cursorPos, editValue.length));
    const next = editValue.slice(0, start) + item.insertText + editValue.slice(safeEnd);
    const nextPos = start + (item.cursorOffset ?? item.insertText.length);
    setEditValue(next);
    setCursorPos(nextPos);
    setActiveSuggestionIdx(0);
    setAutocompleteDismissed(!item.keepOpenAfterInsert);
    pendingCaretRef.current = nextPos;
  };

  const handleRevertLowercase = () => {
    if (!lowercaseNotice) return;
    const { original, corrected, start } = lowercaseNotice;
    ignoredUppercaseRef.current.add(original);
    if (editValue.slice(start, start + corrected.length) === corrected) {
      const next =
        editValue.slice(0, start) + original + editValue.slice(start + corrected.length);
      setEditValue(next);
    }
    setLowercaseNotice(null);
    // Same-length replacement: keep the caret where it was (a new value would move it to the end).
    pendingCaretRef.current = textareaRef.current?.selectionStart ?? cursorPos;
  };

  const handleInsertSymbol = (symbol: string) => {
    const el = textareaRef.current;
    if (!el) {
      setEditValue((prev) => prev + symbol);
      return;
    }
    const start = el.selectionStart ?? editValue.length;
    const end = el.selectionEnd ?? editValue.length;
    const next = editValue.slice(0, start) + symbol + editValue.slice(end);
    setEditValue(next);
    pendingCaretRef.current = start + symbol.length;
    setCursorPos(start + symbol.length);
  };

  const startNodeTextEdit = (ln: LayoutNode) => {
    const editorInfo = getNodeEditorRect(ln);
    setEditTarget({
      kind: 'nodeText',
      nodeId: ln.id,
      ...editorInfo,
    });
    setEditValue(ln.node.text);
    initialEditValueRef.current = ln.node.text;
    setCursorPos(ln.node.text.length);
    setEditingNode(ln.id);
  };

  const startIfLabelEdit = (ln: LayoutNode, side: 'true' | 'false') => {
    if (ln.node.type !== 'if') return;
    const block = side === 'true' ? ln.textBlocks[1] : ln.textBlocks[2];
    if (!block) return;
    setEditTarget({
      kind: 'ifLabel',
      nodeId: ln.id,
      side,
      rect: {
        x: block.x - 2,
        y: block.y - 2,
        width: Math.max(48, block.width + 4),
        height: Math.max(22, block.height + 4),
      },
      fontSize: block.fontSize,
      fontFamily: block.fontFamily,
      align: block.align,
    });
    setEditValue(side === 'true' ? ln.node.trueLabel : ln.node.falseLabel);
  };

  const startSwitchCaseEdit = (ln: LayoutNode, branchIdx: number) => {
    if (ln.node.type !== 'switch') return;
    const branch = ln.branches[branchIdx];
    const block = ln.textBlocks[branchIdx + 1];
    if (!branch || !block) return;
    setEditTarget({
      kind: 'switchCase',
      nodeId: ln.id,
      caseKey: branch.key,
      rect: {
        x: block.x - 2,
        y: block.y - 2,
        width: Math.max(48, block.width + 4),
        height: Math.max(22, block.height + 4),
      },
      fontSize: block.fontSize,
      fontFamily: block.fontFamily,
      align: 'center',
    });
    setEditValue(branch.label ?? '');
  };

  const startDiagramTitleEdit = () => {
    const hb = layout.header;
    const tb = hb.textBlock;
    const currentTitle = doc.parameterList?.trim()
      ? `${doc.name}(${doc.parameterList.trim()})`
      : doc.name;
    setEditTarget({
      kind: 'diagramTitle',
      rect: {
        x: hb.x + 2,
        y: hb.y + 2,
        width: Math.max(80, hb.width - 4),
        height: Math.max(26, hb.height - 4),
      },
      fontSize: tb.fontSize,
      fontFamily: tb.fontFamily,
      align: tb.align,
    });
    setEditValue(currentTitle);
    initialEditValueRef.current = currentTitle;
    setCursorPos(currentTitle.length);
  };

  const renderNode = (ln: LayoutNode): React.ReactNode => {
    const isSelected = selectedDiagramId === doc.id && selectedNodeId === ln.id;
    const isHovered = !activeInsertTool && hoveredNodeId === ln.id;
    const hints = nodeHints.get(ln.id);
    const { style } = ln;

    return (
      <g
        key={ln.id}
        data-node-id={ln.id}
        data-node-type={ln.type}
        onMouseOver={(e) => {
          e.stopPropagation();
          setHoveredNodeId(ln.id);
        }}
        onMouseOut={(e) => {
          e.stopPropagation();
          setHoveredNodeId((prev) => (prev === ln.id ? null : prev));
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (activeInsertTool) return;
          focusDiagram(doc.id);
          selectNode(ln.id, doc.id);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (activeInsertTool) return;
          focusDiagram(doc.id);
          selectNode(ln.id, doc.id);
          startNodeTextEdit(ln);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          focusDiagram(doc.id);
          selectNode(ln.id, doc.id);
          onContextMenuNode?.(e, doc.id, ln.id);
        }}
        style={{ cursor: activeInsertTool ? 'crosshair' : 'pointer' }}
      >
        {ln.lFramePath ? (
          <>
            {ln.bodyRect && (
              <rect
                x={ln.bodyRect.x}
                y={ln.bodyRect.y}
                width={ln.bodyRect.width}
                height={ln.bodyRect.height}
                fill={style.backgroundColor}
                stroke={style.borderColor}
                strokeWidth={style.lineWidth}
              />
            )}
            <path
              d={ln.lFramePath}
              fill={style.backgroundColor}
              stroke={style.borderColor}
              strokeWidth={style.lineWidth}
              strokeLinejoin="miter"
            />
          </>
        ) : (
          <rect
            x={ln.x}
            y={ln.y}
            width={ln.width}
            height={ln.height}
            fill={style.backgroundColor}
            stroke={style.borderColor}
            strokeWidth={style.lineWidth}
          />
        )}

        {/* Child branches */}
        {ln.branches.map((branch) => {
          if (branch.isEmpty && branch.emptyBox) {
            const eb = branch.emptyBox;
            return (
              <g key={branch.key}>
                <rect
                  x={eb.x}
                  y={eb.y}
                  width={eb.width}
                  height={eb.height}
                  fill={style.backgroundColor}
                  stroke={style.borderColor}
                  strokeWidth={style.lineWidth}
                />
                <text
                  x={eb.x + eb.width / 2}
                  y={eb.y + eb.height / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={11}
                  fontStyle="italic"
                  fill="#94a3b8"
                  style={{ userSelect: 'none', pointerEvents: 'none' }}
                >
                  {t.placeholders.emptyBranch}
                </text>
              </g>
            );
          }
          return branch.nodes.map((child) => renderNode(child));
        })}

        {/* Structural DIN 66261 lines */}
        {ln.lines.map((line, idx) => (
          <line
            key={idx}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={style.borderColor}
            strokeWidth={line.strokeWidth ?? style.lineWidth}
            strokeDasharray={line.dashed ? '4 3' : undefined}
            pointerEvents="none"
          />
        ))}

        {/* Text blocks */}
        {ln.textBlocks.map((tb, idx) => (
          <SvgTextBlock key={idx} block={tb} ownerId={ln.id} />
        ))}

        {/* Interactive double-click targets for IF true/false labels */}
        {ln.type === 'if' && !activeInsertTool && (
          <>
            {ln.textBlocks[1] && (
              <rect
                x={ln.textBlocks[1].x}
                y={ln.textBlocks[1].y - 2}
                width={ln.textBlocks[1].width}
                height={ln.textBlocks[1].height + 4}
                fill="transparent"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  selectNode(ln.id, doc.id);
                  startIfLabelEdit(ln, 'true');
                }}
              />
            )}
            {ln.textBlocks[2] && (
              <rect
                x={ln.textBlocks[2].x}
                y={ln.textBlocks[2].y - 2}
                width={ln.textBlocks[2].width}
                height={ln.textBlocks[2].height + 4}
                fill="transparent"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  selectNode(ln.id, doc.id);
                  startIfLabelEdit(ln, 'false');
                }}
              />
            )}
          </>
        )}

        {/* Interactive double-click targets for SWITCH case labels */}
        {ln.type === 'switch' &&
          !activeInsertTool &&
          ln.branches.map((branch, idx) => {
            const block = ln.textBlocks[idx + 1];
            if (!block) return null;
            return (
              <rect
                key={`lbl-${branch.key}`}
                x={block.x}
                y={block.y - 2}
                width={block.width}
                height={block.height + 4}
                fill="transparent"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  selectNode(ln.id, doc.id);
                  startSwitchCaseEdit(ln, idx);
                }}
              />
            );
          })}

        {/* Hover / Selection overlay */}
        {isSelected && (
          <rect
            x={ln.x + 1}
            y={ln.y + 1}
            width={Math.max(0, ln.width - 2)}
            height={Math.max(0, ln.height - 2)}
            fill="rgba(37, 99, 235, 0.08)"
            stroke="#2563eb"
            strokeWidth={2}
            pointerEvents="none"
          />
        )}
        {!isSelected && isHovered && (
          <rect
            x={ln.x + 0.5}
            y={ln.y + 0.5}
            width={Math.max(0, ln.width - 1)}
            height={Math.max(0, ln.height - 1)}
            fill="rgba(59, 130, 246, 0.05)"
            stroke="#60a5fa"
            strokeWidth={1.5}
            pointerEvents="none"
          />
        )}
        {hints && !(editTarget?.kind === 'nodeText' && editTarget.nodeId === ln.id) && (
          <HintMarks
            node={ln}
            hints={hints}
            onEnter={() => setOpenHint(ln.id)}
            onLeave={() => setOpenHint((id) => (id === ln.id ? null : id))}
          />
        )}
        {arrived.has(ln.id) && (
          <rect
            className="node-arrive"
            x={ln.x}
            y={ln.y}
            width={ln.width}
            height={ln.height}
            fill="#3b82f6"
            pointerEvents="none"
          />
        )}
      </g>
    );
  };

  const editHeightPx = editTarget ? editTarget.rect.height * zoom : 0;
  const autocompleteTopOffset = editTarget ? editHeightPx + 6 : 0;
  const autocompleteBottomOffset = editTarget ? editHeightPx + 6 : 0;

  return (
    <div className="relative inline-block select-none">
      <svg
        width={Math.round(layout.width * zoom)}
        height={Math.round(layout.height * zoom)}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="block overflow-visible"
      >
        {/* Diagram Header */}
        <g
          style={{ cursor: activeInsertTool ? undefined : 'text' }}
          onDoubleClick={(e) => {
            if (activeInsertTool) return;
            e.stopPropagation();
            focusDiagram(doc.id);
            selectNode(null, doc.id);
            startDiagramTitleEdit();
          }}
        >
          <rect
            x={layout.header.x}
            y={layout.header.y}
            width={layout.header.width}
            height={layout.header.height}
            fill={layout.style.backgroundColor}
            stroke={layout.style.borderColor}
            strokeWidth={layout.style.lineWidth}
            pointerEvents="all"
          />
          <SvgTextBlock block={layout.header.textBlock} />
        </g>

        {/* Body */}
        {layout.nodes.length === 0 ? (
          layout.emptyBranches[0] ? (
            <g>
              <rect
                x={layout.emptyBranches[0].x}
                y={layout.emptyBranches[0].y}
                width={layout.emptyBranches[0].width}
                height={layout.emptyBranches[0].height}
                fill={layout.style.backgroundColor}
                stroke={layout.style.borderColor}
                strokeWidth={layout.style.lineWidth}
              />
              <text
                x={layout.emptyBranches[0].x + layout.emptyBranches[0].width / 2}
                y={layout.emptyBranches[0].y + layout.emptyBranches[0].height / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={11}
                fontStyle="italic"
                fill="#94a3b8"
                style={{ userSelect: 'none', pointerEvents: 'none' }}
              >
                {activeInsertTool ? '' : t.placeholders.emptyDiagram}
              </text>
            </g>
          ) : null
        ) : (
          layout.nodes.map((n) => renderNode(n))
        )}

        {/* Outer crisp frame */}
        <rect
          x={0}
          y={0}
          width={layout.width}
          height={layout.height}
          fill="none"
          stroke={layout.style.borderColor}
          strokeWidth={layout.style.lineWidth}
          pointerEvents="none"
        />

        {/* Insertion Zones when an insert tool is active */}
        {activeInsertTool &&
          layout.insertionZones.map((zone, idx) => {
            const isZoneHovered = hoveredZoneIdx === idx;
            const hitHeight = 18;
            return (
              <g
                key={idx}
                onMouseEnter={(e) => {
                  e.stopPropagation();
                  setHoveredZoneIdx(idx);
                }}
                onMouseLeave={(e) => {
                  e.stopPropagation();
                  setHoveredZoneIdx((prev) => (prev === idx ? null : prev));
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  focusDiagram(doc.id);
                  insertNode(zone.target, activeInsertTool);
                  setActiveInsertTool(null);
                  setHoveredZoneIdx(null);
                }}
                style={{ cursor: 'copy' }}
              >
                <rect
                  x={zone.x}
                  y={zone.y - hitHeight / 2}
                  width={zone.width}
                  height={hitHeight}
                  fill="transparent"
                />
                {showInsertionHints && !isZoneHovered && (
                  <line
                    x1={zone.x + 6}
                    y1={zone.y}
                    x2={zone.x + zone.width - 6}
                    y2={zone.y}
                    stroke="#93c5fd"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    pointerEvents="none"
                  />
                )}
                {isZoneHovered && (
                  <g pointerEvents="none">
                    <line
                      x1={zone.x + 2}
                      y1={zone.y}
                      x2={zone.x + zone.width - 2}
                      y2={zone.y}
                      stroke="#2563eb"
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={zone.x + zone.width / 2}
                      cy={zone.y}
                      r={9}
                      fill="#2563eb"
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                    <text
                      x={zone.x + zone.width / 2}
                      y={zone.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#ffffff"
                      fontSize={13}
                      fontWeight="bold"
                    >
                      +
                    </text>
                  </g>
                )}
              </g>
            );
          })}
      </svg>

      {hintedNode && nodeHints.has(hintedNode.id) && (
        <div
          className="pointer-events-none absolute z-[75]"
          style={{
            left: (hintedNode.x + 8) * zoom,
            top: (hintedNode.y + Math.min(hintedNode.height, hintedNode.headerRect?.height ?? hintedNode.height)) * zoom + 4,
          }}
        >
          <HintBubble hints={nodeHints.get(hintedNode.id)!} />
        </div>
      )}

      {reveal && revealedNode && (
        <>
          <div
            data-reveal-frame
            className="pointer-events-none absolute z-[55] rounded border-[3px] border-amber-500 animate-pulse"
            style={{
              left: revealedNode.x * zoom - 2,
              top: revealedNode.y * zoom - 2,
              width: revealedNode.width * zoom + 4,
              height: revealedNode.height * zoom + 4,
            }}
          />
          {(reveal.note || revealedHints.length > 0) && (
            <div
              className="pointer-events-none absolute z-[74]"
              style={{
                left: revealedNode.x * zoom,
                top: (revealedNode.y + Math.min(revealedNode.height, revealedNode.headerRect?.height ?? revealedNode.height)) * zoom + 6,
              }}
            >
              <HintBubble note={reveal.note} hints={revealedHints} />
            </div>
          )}
        </>
      )}

      {/* Inline Textarea Editor + Floating SymbolPicker */}
      {editTarget && (
        <div
          style={{
            position: 'absolute',
            left: editTarget.rect.x * zoom,
            top: editTarget.rect.y * zoom,
            width: editTarget.rect.width * zoom,
            height: editHeightPx,
            zIndex: 50,
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          {editTarget.kind !== 'diagramTitle' && (
            <div
              ref={symbolBarRef}
              data-symbol-bar
              style={{
                position: 'absolute',
                left: barOffset?.x ?? 0,
                top: barOffset?.y ?? -40,
                width: 'max-content',
                visibility: barOffset ? 'visible' : 'hidden',
                zIndex: 60,
              }}
            >
              <SymbolPicker onInsert={handleInsertSymbol} />
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={editValue}
            // Pseudocode, not prose: no spell-check underlines, no auto-capitalization
            // or auto-correction (tablets would otherwise capitalize variable names).
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(e) => {
              const rawNext = e.target.value;
              const rawPos = e.target.selectionStart ?? rawNext.length;
              setAutocompleteDismissed(false);
              setActiveSuggestionIdx(0);

              if (editTarget.kind === 'nodeText' && !examMode) {
                // If user manually re-capitalized a word that was previously auto-lowercased,
                // remember it in ignoredUppercaseRef so it stays uppercase.
                if (
                  lowercaseNotice &&
                  rawNext.slice(
                    lowercaseNotice.start,
                    lowercaseNotice.start + lowercaseNotice.original.length,
                  ) === lowercaseNotice.original
                ) {
                  ignoredUppercaseRef.current.add(lowercaseNotice.original);
                  setLowercaseNotice(null);
                }

                const smart = applySmartLowercaseOnDelimiter(
                  rawNext,
                  rawPos,
                  ignoredUppercaseRef.current,
                  lowercaseOptionsFor(editTarget.nodeId, rawNext),
                );
                setEditValue(smart.nextText);
                setCursorPos(smart.nextCursorPos);
                if (smart.correction) {
                  setLowercaseNotice(smart.correction);
                }
                if (smart.nextText !== rawNext) {
                  pendingCaretRef.current = smart.nextCursorPos;
                }
              } else {
                setEditValue(rawNext);
                setCursorPos(rawPos);
              }
            }}
            onSelect={(e) => {
              // Fires for every caret/selection change (arrows incl. up/down, mouse, typing),
              // so suggestions always refer to the real cursor position.
              const el = e.target as HTMLTextAreaElement;
              setCursorPos(el.selectionEnd ?? el.value.length);
              setHasSelection((el.selectionStart ?? 0) !== (el.selectionEnd ?? 0));
            }}
            onBlur={commitEdit}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (!examMode && e.ctrlKey && !e.metaKey && !e.altKey && e.key === ' ') {
                e.preventDefault();
                setAutocompleteDismissed(false);
                setHasSelection(false);
                return;
              }
              if (suggestions.length > 0) {
                if (
                  e.key === 'Tab' ||
                  (acceptSuggestionsWithEnter && e.key === 'Enter' && !e.shiftKey)
                ) {
                  e.preventDefault();
                  const chosen = suggestions[activeSuggestionIdx] ?? suggestions[0];
                  if (chosen) applySuggestion(chosen);
                  return;
                }
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActiveSuggestionIdx((i) => (i + 1) % suggestions.length);
                  return;
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveSuggestionIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
                  return;
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setAutocompleteDismissed(true);
                  return;
                }
              }

              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                commitEdit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEdit();
              }
            }}
            style={{
              width: '100%',
              height: '100%',
              fontSize: editTarget.fontSize * zoom,
              fontFamily: editTarget.fontFamily,
              fontWeight: editTarget.kind === 'diagramTitle' ? 700 : undefined,
              textAlign: editTarget.align,
              lineHeight: 1.35,
            }}
            className="w-full h-full resize-none rounded border-2 border-blue-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-1.5 py-1 shadow-md outline-none"
          />

          {liveEditHints.length > 0 && (
            <div
              data-hint-badge="edit"
              onMouseDown={(e) => e.preventDefault()}
              onPointerEnter={() => setOpenHint('edit')}
              onPointerLeave={() => setOpenHint((id) => (id === 'edit' ? null : id))}
              style={{ position: 'absolute', right: 5, bottom: 4, zIndex: openHint === 'edit' ? 80 : 62, cursor: 'help' }}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100/95 dark:bg-amber-950/90 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[0.625rem] font-medium shadow-xs"
            >
              <span>⚠</span>
              <span className="max-w-[180px] truncate font-mono">
                {liveEditHints.map((h) => h.label).join(', ')}
              </span>
              {openHint === 'edit' && (
                <div className="absolute right-0 bottom-full pb-1">
                  <HintBubble hints={liveEditHints} />
                </div>
              )}
            </div>
          )}

          {/* VS-Code-style Variable Autocomplete Popup */}
          {suggestions.length > 0 && (
            <div
              data-testid="autocomplete"
              onMouseDown={(e) => e.preventDefault()}
              style={{
                position: 'absolute',
                left: 0,
                ...(autocompleteAbove
                  ? { bottom: autocompleteBottomOffset }
                  : { top: autocompleteTopOffset }),
                zIndex: 70,
              }}
              className="min-w-[360px] w-max max-w-[min(740px,92vw)] max-h-[260px] overflow-y-auto overflow-x-auto rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 text-xs"
            >
              {suggestions.map((item, idx) => {
                const isActiveItem = idx === activeSuggestionIdx;
                const badgeMeta: Record<SuggestionKind, { label: string; cls: string }> = {
                  operator: {
                    label: 'Op',
                    cls: 'bg-indigo-100 text-indigo-800 border border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700',
                  },
                  keyword: {
                    label: 'Syntax',
                    cls: 'bg-slate-200 text-slate-800 border border-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600',
                  },
                  type: {
                    label: language === 'de' ? 'Typ' : 'Type',
                    cls: 'bg-cyan-100 text-cyan-800 border border-cyan-300 dark:bg-cyan-950/70 dark:text-cyan-200 dark:border-cyan-700',
                  },
                  parameter: {
                    label: 'Param',
                    cls: 'bg-orange-100 text-orange-800 border border-orange-300 dark:bg-orange-950/70 dark:text-orange-200 dark:border-orange-700',
                  },
                  variable: {
                    label: 'Var',
                    cls: 'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700',
                  },
                  loop: {
                    label: language === 'de' ? 'Schleife' : 'Loop',
                    cls: 'bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700',
                  },
                  function: {
                    label: language === 'de' ? 'Funktion' : 'Func',
                    cls: 'bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-300 dark:bg-fuchsia-950/70 dark:text-fuchsia-200 dark:border-fuchsia-700',
                  },
                };
                const badge = badgeMeta[item.kind];
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={item.detail ? `${item.label} — ${item.detail}` : item.label}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applySuggestion(item);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-2.5 py-1.5 text-left cursor-pointer ${
                      isActiveItem
                        ? 'bg-blue-50 dark:bg-slate-800 ring-1 ring-inset ring-blue-500 text-slate-900 dark:text-white'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[0.625rem] font-mono font-semibold shrink-0 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-mono font-semibold whitespace-nowrap shrink-0">
                        {item.label}
                      </span>
                      {item.detail && (
                        <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {item.detail}
                        </span>
                      )}
                    </span>
                    {isActiveItem && (
                      <span className="text-[0.625rem] font-mono font-semibold text-blue-700 dark:text-blue-300 bg-blue-100/80 dark:bg-blue-900/50 px-1.5 py-0.5 rounded shrink-0">
                        {acceptSuggestionsWithEnter ? 'Tab / ↵' : 'Tab ↹'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Word-style Smart-Lowercase Indicator */}
          {lowercaseNotice && (
            <div
              onMouseDown={(e) => e.preventDefault()}
              style={{
                position: 'absolute',
                left: 0,
                top:
                  suggestions.length > 0 && !autocompleteAbove
                    ? autocompleteTopOffset + Math.min(suggestions.length * 32 + 12, 268)
                    : editHeightPx + 6,
                zIndex: 65,
              }}
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-slate-800 text-[0.6875rem] text-slate-700 dark:text-slate-200 shadow-sm whitespace-nowrap"
            >
              <span>
                <span className="underline decoration-blue-500 decoration-dashed underline-offset-2 font-mono font-semibold">
                  {lowercaseNotice.corrected}
                </span>{' '}
                ← <span className="font-mono text-slate-500">{lowercaseNotice.original}</span>
              </span>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleRevertLowercase();
                }}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
              >
                {language === 'de' ? 'Groß behalten' : 'Keep uppercase'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
