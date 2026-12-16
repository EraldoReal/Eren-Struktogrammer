/** CodeMirror wrapper for the built-in Python editor (loaded lazily with the sidebar). */
import React, { useEffect, useRef } from 'react';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab, redo, undo } from '@codemirror/commands';
import { java } from '@codemirror/lang-java';
import { csharp } from '@replit/codemirror-lang-csharp';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  placeholder,
  type DecorationSet,
} from '@codemirror/view';
import { tags as t } from '@lezer/highlight';

export interface PythonCodeEditorProps {
  value: string;
  onChange(value: string): void;
  isDark: boolean;
  /** Suggestions for keywords, built-ins and own names – off in Exam Mode. */
  completion: boolean;
  readOnly: boolean;
  errorLine: number | null;
  placeholderText: string;
  /** Language of the text (missing = Python). */
  language?: 'python' | 'java' | 'javascript' | 'csharp';
  onRun(): void;
  onSave(): void;
}

const setErrorLine = StateEffect.define<number | null>();

const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, tr) {
    let next = tr.docChanged ? Decoration.none : marks;
    for (const effect of tr.effects) {
      if (!effect.is(setErrorLine)) continue;
      const builder = new RangeSetBuilder<Decoration>();
      if (effect.value !== null && effect.value >= 1 && effect.value <= tr.state.doc.lines) {
        const { from } = tr.state.doc.line(effect.value);
        builder.add(from, from, Decoration.line({ class: 'cm-errorLine' }));
      }
      next = builder.finish();
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

function look(isDark: boolean) {
  const c = isDark
    ? { bg: '#020617', fg: '#f1f5f9', gutter: '#475569', active: '#0f172a', sel: '#1e3a8a', err: '#450a0a',
        kw: '#a78bfa', str: '#34d399', num: '#fbbf24', com: '#64748b', fn: '#38bdf8', panel: '#0f172a', border: '#334155' }
    : { bg: '#ffffff', fg: '#0f172a', gutter: '#94a3b8', active: '#f1f5f9', sel: '#bfdbfe', err: '#fee2e2',
        kw: '#6d28d9', str: '#047857', num: '#b45309', com: '#94a3b8', fn: '#0369a1', panel: '#ffffff', border: '#cbd5e1' };
  return [
    EditorView.theme(
      {
        '&': { height: '100%', backgroundColor: c.bg, color: c.fg, fontSize: '0.875rem' },
        '&.cm-focused': { outline: 'none' },
        '.cm-scroller': { fontFamily: "'JetBrains Mono', ui-monospace, monospace", lineHeight: '1.6', overflow: 'auto' },
        '.cm-content': { caretColor: c.fg },
        '.cm-cursor': { borderLeftColor: c.fg },
        '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: c.sel },
        '.cm-gutters': { backgroundColor: c.bg, color: c.gutter, border: 'none' },
        '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: `${c.active}aa` },
        '.cm-errorLine': { backgroundColor: `${c.err} !important` },
        '.cm-tooltip': { backgroundColor: c.panel, border: `1px solid ${c.border}`, color: c.fg },
        '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#2563eb', color: '#ffffff' },
      },
      { dark: isDark },
    ),
    syntaxHighlighting(
      HighlightStyle.define([
        { tag: [t.keyword, t.bool, t.null], color: c.kw },
        { tag: t.string, color: c.str },
        { tag: t.number, color: c.num },
        { tag: t.comment, color: c.com, fontStyle: 'italic' },
        { tag: [t.function(t.variableName), t.function(t.definition(t.variableName))], color: c.fn },
      ]),
    ),
  ];
}

/**
 * Remount (React `key`) when the edited document changes, so that undo can never reach into
 * the code of another project or of Exam Mode.
 */
const PythonCodeEditor: React.FC<PythonCodeEditorProps> = (props) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const compartments = useRef({ look: new Compartment(), completion: new Compartment(), readOnly: new Compartment() });

  useEffect(() => {
    const { look: lookC, completion, readOnly } = compartments.current;
    const initial = latest.current;
    const run = () => {
      latest.current.onRun();
      return true;
    };
    const save = () => {
      latest.current.onSave();
      return true;
    };
    const view = new EditorView({
      parent: hostRef.current!,
      state: EditorState.create({
        doc: initial.value,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          drawSelection(),
          history(),
          indentUnit.of('    '),
          EditorState.tabSize.of(4),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          initial.language === 'java' ? java() : initial.language === 'javascript' ? javascript() : initial.language === 'csharp' ? csharp() : python(),
          errorLineField,
          placeholder(initial.placeholderText),
          keymap.of([
            { key: 'Mod-Enter', run },
            { key: 'F5', run },
            { key: 'Mod-s', run: save },
            ...closeBracketsKeymap,
            ...completionKeymap,
            ...historyKeymap,
            indentWithTab,
            ...defaultKeymap,
          ]),
          lookC.of(look(initial.isDark)),
          completion.of(initial.completion ? autocompletion() : []),
          readOnly.of(EditorState.readOnly.of(initial.readOnly)),
          EditorView.contentAttributes.of({ 'aria-label': initial.language === 'java' ? 'Java' : initial.language === 'javascript' ? 'JavaScript' : initial.language === 'csharp' ? 'C#' : 'Python', spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off' }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) latest.current.onChange(update.state.doc.toString());
          }),
        ],
      }),
    });
    viewRef.current = view;
    // The native macOS menu swallows ⌘Z/⇧⌘Z; App forwards them to the focused editor.
    const onUndo = () => void undo(view);
    const onRedo = () => void redo(view);
    view.dom.addEventListener('strukto:undo', onUndo);
    view.dom.addEventListener('strukto:redo', onRedo);
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: compartments.current.look.reconfigure(look(props.isDark)) });
  }, [props.isDark]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: compartments.current.completion.reconfigure(props.completion ? autocompletion() : []),
    });
  }, [props.completion]);

  useEffect(() => {
    const view = viewRef.current;
    if (view && view.state.doc.toString() !== props.value) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: props.value } });
    }
  }, [props.value]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: setErrorLine.of(props.errorLine) });
  }, [props.errorLine]);

  return <div ref={hostRef} className="h-full min-h-0 overflow-hidden select-text" />;
};

export default PythonCodeEditor;
