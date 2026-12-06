import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  CornerDownLeft,
  HelpCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { OPERATOR_CATEGORIES, OPERATORS_LIST } from '../data/operators';
import {
  MAX_CUSTOM_OPERATORS,
  OPERATOR_ROLES,
  findSameTemplate,
  PLACEHOLDERS,
  ROLE_SLOTS,
  compileOperator,
  matchLine,
  placeholderWords,
  sampleLine,
  toGerman,
  validateOperator,
  type Placeholder,
  type TemplateProblem,
} from '../engine/customOperators';
import { findList, operatorsOf, operatorsPatch } from '../engine/operatorLists';
import { translateSequenceLine } from '../engine/pythonExport';
import { OperatorListPicker } from './OperatorListPicker';
import { generateId } from '../model/defaults';
import type { CustomOperatorEntry, OperatorRole } from '../model/types';
import { useEditorStore } from '../store/editorStore';

export interface OperatorsSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

type OperatorFilter = 'all' | 'standard' | 'custom';

const ROLE_LABEL: Record<OperatorRole, { de: string; en: string }> = {
  declaration: { de: 'Variable anlegen', en: 'Create a variable' },
  init: { de: 'Variable mit Startwert setzen', en: 'Give a variable a start value' },
  declinit: { de: 'Anlegen und Startwert', en: 'Create with a start value' },
  assignment: { de: 'Wert zuweisen', en: 'Assign a value' },
  input: { de: 'Wert einlesen', en: 'Read a value' },
  output: { de: 'Ausgeben', en: 'Output' },
  outputln: { de: 'Ausgeben mit Zeilenumbruch', en: 'Output with a line break' },
  return: { de: 'Wert zurückgeben', en: 'Return a value' },
  call: { de: 'Struktogramm aufrufen', en: 'Call a structogram' },
};

const PLACEHOLDER_LABEL: Record<Placeholder, { de: string; en: string }> = {
  name: { de: 'Variable', en: 'Name' },
  type: { de: 'Datentyp', en: 'Type' },
  value: { de: 'Wert', en: 'Value' },
  function: { de: 'Funktion', en: 'Function' },
  arguments: { de: 'Argumente', en: 'Arguments' },
};

function describeProblem(problem: TemplateProblem, isDe: boolean): string {
  switch (problem.code) {
    case 'empty':
      return isDe ? 'Bitte einen Befehl eingeben.' : 'Please enter a command.';
    case 'unclosed':
      return isDe ? 'Eine geschweifte Klammer { ist nicht geschlossen.' : 'A curly bracket { is not closed.';
    case 'unknown':
      return isDe
        ? `Unbekannter Platzhalter {${problem.name}}. Erlaubt: {name}, {type}, {value}, {function}, {arguments}.`
        : `Unknown placeholder {${problem.name}}. Allowed: {name}, {type}, {value}, {function}, {arguments}.`;
    case 'duplicate':
      return isDe ? `{${problem.name}} kommt mehrmals vor.` : `{${problem.name}} appears more than once.`;
    case 'adjacent':
      return isDe ? 'Zwischen zwei Platzhaltern muss ein Wort oder Zeichen stehen.' : 'Two placeholders need a word or character between them.';
    case 'noKeyword':
      return isDe ? 'Der Befehl braucht mindestens ein festes Wort, zum Beispiel „Setze“.' : 'The command needs at least one fixed word, for example “Set”.';
    case 'missing':
      return isDe ? `Für diese Bedeutung fehlt {${problem.name}}.` : `This meaning needs {${problem.name}}.`;
    case 'notAllowed':
      return isDe ? `{${problem.name}} passt nicht zu dieser Bedeutung.` : `{${problem.name}} does not fit this meaning.`;
  }
}

/** What the converter makes of a sample line of the operator (null when it understands nothing). */
function previewOf(syntax: string, role: OperatorRole, lang: 'de' | 'en'): { sample: string; german: string; python: string } | null {
  const sample = sampleLine(syntax, lang);
  const compiled = compileOperator({ id: 'preview', title: 'preview', syntax, role });
  const match = compiled ? matchLine(sample, [compiled]) : null;
  if (!match) return null;
  const german = toGerman(match.op.role, match.slots);
  const python = translateSequenceLine(german)
    .filter((line) => line.trim())
    .join('  ');
  return { sample, german, python };
}

export const OperatorsSidebar: React.FC<OperatorsSidebarProps> = ({ isOpen, onClose }) => {
  const [width, setWidth] = useState(300);
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<OperatorFilter>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openInfoId, setOpenInfoId] = useState<string | null>(null);

  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSyntax, setNewSyntax] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newRole, setNewRole] = useState<OperatorRole | ''>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const syntaxInputRef = React.useRef<HTMLInputElement>(null);

  const language = useEditorStore((s) => s.appSettings.language);
  const appSettings = useEditorStore((s) => s.appSettings);
  const customOperators = operatorsOf(appSettings);
  const updateAppSettings = useEditorStore((s) => s.updateAppSettings);
  const selectedDiagramId = useEditorStore((s) => s.selectedDiagramId);
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const updateNodeText = useEditorStore((s) => s.updateNodeText);

  const isDe = language === 'de';

  const filteredStandard = useMemo(() => {
    // the standard list is the Baden-Württemberg Abitur list: German only
    if (!isDe || filterMode === 'custom') return [];
    const q = query.trim().toLowerCase();
    if (!q) return OPERATORS_LIST;
    return OPERATORS_LIST.filter(
      (op) =>
        op.title.toLowerCase().includes(q) ||
        op.syntax.toLowerCase().includes(q) ||
        op.example.toLowerCase().includes(q) ||
        op.description.toLowerCase().includes(q)
    );
  }, [query, filterMode, isDe]);

  const filteredCustom = useMemo(() => {
    if (isDe && filterMode === 'standard') return [];
    const q = query.trim().toLowerCase();
    if (!q) return customOperators;
    return customOperators.filter(
      (op) =>
        op.title.toLowerCase().includes(q) ||
        op.syntax.toLowerCase().includes(q) ||
        (op.description ?? '').toLowerCase().includes(q)
    );
  }, [query, filterMode, customOperators, isDe]);

  const problems = useMemo(
    () => validateOperator(newSyntax, newRole || undefined),
    [newSyntax, newRole],
  );
  const sameAs = useMemo(
    () => (newRole && newSyntax.trim() ? findSameTemplate(newSyntax, customOperators, editingId ?? undefined) : undefined),
    [newRole, newSyntax, customOperators, editingId],
  );
  const listFull = !editingId && customOperators.length >= MAX_CUSTOM_OPERATORS;
  const preview = useMemo(
    () => (newRole && problems.length === 0 && newSyntax.trim() ? previewOf(newSyntax, newRole, language) : null),
    [newRole, problems, newSyntax, language],
  );
  const allowedPlaceholders = newRole
    ? PLACEHOLDERS.filter((p) => ROLE_SLOTS[newRole].required.includes(p) || ROLE_SLOTS[newRole].optional.includes(p))
    : PLACEHOLDERS;

  if (!isOpen) return null;

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const origWidth = width;

    const onMove = (ev: MouseEvent) => {
      const dx = startX - ev.clientX;
      setWidth(Math.max(240, Math.min(620, origWidth + dx)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1300);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleInsertIntoSelected = (text: string) => {
    if (!selectedDiagramId || !selectedNodeId) return;
    updateNodeText(selectedDiagramId, selectedNodeId, text);
  };

  const resetForm = () => {
    setNewTitle('');
    setNewSyntax('');
    setNewDesc('');
    setNewRole('');
    setEditingId(null);
    setIsAdding(false);
  };

  const insertPlaceholder = (name: Placeholder) => {
    const input = syntaxInputRef.current;
    const start = input?.selectionStart ?? newSyntax.length;
    const end = input?.selectionEnd ?? newSyntax.length;
    const token = `{${name}}`;
    setNewSyntax(newSyntax.slice(0, start) + token + newSyntax.slice(end));
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const syntax = newSyntax.trim();
    const description = newDesc.trim();
    if (!title || !syntax || problems.length > 0 || sameAs || listFull) return;

    const entry: CustomOperatorEntry = {
      id: editingId ?? generateId(),
      title,
      syntax,
      ...(description ? { description } : {}),
      ...(newRole ? { role: newRole } : {}),
    };
    updateAppSettings(
      operatorsPatch(
        appSettings,
        editingId ? customOperators.map((op) => (op.id === editingId ? entry : op)) : [entry, ...customOperators],
      ),
    );
    resetForm();
  };

  const handleEditCustom = (op: CustomOperatorEntry) => {
    setEditingId(op.id);
    setNewTitle(op.title);
    setNewSyntax(op.syntax);
    setNewDesc(op.description ?? '');
    setNewRole(op.role ?? '');
    setIsAdding(true);
  };

  const handleDeleteCustom = (id: string) => {
    updateAppSettings(operatorsPatch(appSettings, customOperators.filter((op) => op.id !== id)));
    if (editingId === id) resetForm();
  };

  const canInsert = Boolean(selectedDiagramId && selectedNodeId);

  return (
    <aside
      style={{ width, order: 2 }}
      className="no-print relative shrink-0 h-full flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 select-text z-30"
    >
      {/* Left resize handle */}
      <div
        onMouseDown={handleResizeMouseDown}
        title={isDe ? 'Breite anpassen' : 'Resize width'}
        className="absolute left-0 top-0 bottom-0 w-1.5 -translate-x-0.5 cursor-ew-resize hover:bg-blue-500/50 active:bg-blue-500 transition-colors z-40"
      />

      {/* Compact Header */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 px-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <h2 className="text-[0.8125rem] font-semibold text-slate-800 dark:text-slate-100 truncate">
            {isDe ? 'Operatoren (BW v2.2)' : 'Operators'}
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => (isAdding ? resetForm() : setIsAdding(true))}
            title={isDe ? 'Eigenen Operator hinzufügen' : 'Add custom operator'}
            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[0.6875rem] font-medium transition-colors cursor-pointer ${
              isAdding
                ? 'bg-blue-600 text-white'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60'
            }`}
          >
            <Plus className="w-3 h-3" />
            <span>{isDe ? 'Neu' : 'New'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            title={isDe ? 'Schließen' : 'Close'}
            className="p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Add / edit own operator */}
      {isAdding && (
        <form
          onSubmit={handleSaveCustom}
          data-testid="operator-form"
          className="p-2 border-b border-slate-200 dark:border-slate-800 bg-blue-50/40 dark:bg-slate-950/60 space-y-1.5"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={isDe ? 'Titel (z. B. Setzen)' : 'Title (e.g. Set a value)'}
            required
            data-field="title"
            className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as OperatorRole | '')}
            aria-label={isDe ? 'Bedeutung' : 'Meaning'}
            data-field="role"
            className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">{isDe ? 'Bedeutung: nur Text (wie bisher)' : 'Meaning: plain text only'}</option>
            {OPERATOR_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABEL[role][language]}
              </option>
            ))}
          </select>
          <input
            ref={syntaxInputRef}
            type="text"
            value={newSyntax}
            onChange={(e) => setNewSyntax(e.target.value)}
            placeholder={
              newRole
                ? isDe
                  ? 'Befehl mit Platzhaltern, z. B. Setze {name} auf {value}'
                  : 'Command with placeholders, e.g. Set {name} to {value}'
                : isDe
                  ? 'Befehl (z. B. rest = a MOD b)'
                  : 'Command (e.g. rest = a MOD b)'
            }
            required
            data-field="syntax"
            className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="flex flex-wrap items-center gap-1" aria-label={isDe ? 'Platzhalter einfügen' : 'Insert placeholder'}>
            <span className="text-[0.625rem] text-slate-500 dark:text-slate-400">{isDe ? 'Platzhalter:' : 'Placeholders:'}</span>
            {allowedPlaceholders.map((name) => (
              <button
                key={name}
                type="button"
                data-placeholder={name}
                onClick={() => insertPlaceholder(name)}
                title={`{${name}}`}
                className="px-1.5 py-0.5 text-[0.625rem] font-medium rounded border border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
              >
                {PLACEHOLDER_LABEL[name][language]}
              </button>
            ))}
          </div>
          {newRole && (
            <p className="text-[0.625rem] text-slate-500 dark:text-slate-400">
              {isDe
                ? 'Der Platzhalter zeigt dem Programm, was gemeint ist: Aus {name} wird eine Variable, aus {type} ihr Datentyp.'
                : 'Placeholders tell the program what you mean: {name} becomes a variable, {type} its data type.'}
            </p>
          )}
          {problems.length > 0 && newSyntax.trim() !== '' && (
            <ul data-testid="operator-problems" className="text-[0.625rem] text-red-600 dark:text-red-400 space-y-0.5">
              {problems.map((problem, i) => (
                <li key={i}>{describeProblem(problem, isDe)}</li>
              ))}
            </ul>
          )}
          {sameAs && (
            <p data-testid="operator-same" className="text-[0.625rem] text-red-600 dark:text-red-400">
              {isDe
                ? `Diesen Befehl gibt es schon („${sameAs.title}“). Nur der erste würde verwendet.`
                : `This command already exists (“${sameAs.title}”). Only the first one would be used.`}
            </p>
          )}
          {listFull && (
            <p data-testid="operator-full" className="text-[0.625rem] text-red-600 dark:text-red-400">
              {isDe
                ? `Es sind höchstens ${MAX_CUSTOM_OPERATORS} eigene Operatoren möglich. Lösche zuerst einen.`
                : `You can have at most ${MAX_CUSTOM_OPERATORS} own operators. Delete one first.`}
            </p>
          )}
          {preview && (
            <div data-testid="operator-preview" className="rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-1 text-[0.625rem] space-y-0.5">
              <p className="font-mono text-slate-800 dark:text-slate-100 break-all">{preview.sample}</p>
              {isDe && (
                <p className="text-slate-600 dark:text-slate-300">
                  wird gelesen als: <span className="font-mono">{preview.german}</span>
                </p>
              )}
              <p className="text-slate-600 dark:text-slate-300">
                Python: <span className="font-mono">{preview.python || '—'}</span>
              </p>
            </div>
          )}
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder={isDe ? 'Notiz / Erklärung (optional)' : 'Note / description (optional)'}
            className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="flex justify-end gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={resetForm}
              className="px-2 py-1 text-[0.6875rem] rounded border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isDe ? 'Abbrechen' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={problems.length > 0 || Boolean(sameAs) || listFull}
              data-field="save"
              className="px-2.5 py-1 text-[0.6875rem] font-medium rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isDe ? 'Speichern' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {/* Search + Filter Pills */}
      <div className="px-2 py-1.5 border-b border-slate-200 dark:border-slate-800 space-y-1.5">
        <div className="relative">
          <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isDe ? 'Suchen…' : 'Search…'}
            className="w-full pl-6 pr-6 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {isDe ? (
        <div className="flex items-center gap-1 text-[0.625rem] font-medium">
          {(
            [
              { id: 'all', label: isDe ? 'Alle' : 'All' },
              { id: 'standard', label: isDe ? 'Standard (BW)' : 'Standard' },
              { id: 'custom', label: `${isDe ? 'Eigene' : 'Custom'} (${customOperators.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        ) : (
          <p className="text-[0.625rem] font-medium text-slate-500 dark:text-slate-400">
            {`My operators (${customOperators.length})`}
          </p>
        )}
      </div>

      {/* Operator List */}
      <div className="flex-1 overflow-y-auto px-2 py-1.5 space-y-2.5">
        {/* Custom Operators Section */}
        {filteredCustom.length > 0 && (
          <div className="space-y-1">
            <h3 className="text-[0.625rem] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 px-0.5">
              {isDe ? 'Eigene Operatoren' : 'Custom Operators'}
            </h3>
            {filteredCustom.map((op) => {
              const key = `custom-${op.id}`;
              const infoOpen = openInfoId === key;
              return (
                <div
                  key={op.id}
                  className="rounded border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 px-2 py-1 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex min-w-0 items-center gap-1">
                      <span className="text-[0.6875rem] font-medium text-slate-800 dark:text-slate-100 truncate">{op.title}</span>
                      {op.listId && findList(op.listId) && (
                        <span className="shrink-0 rounded bg-slate-200 dark:bg-slate-700 px-1 text-[0.5625rem] text-slate-600 dark:text-slate-300">
                          {findList(op.listId)?.name}
                        </span>
                      )}
                      {op.role && (
                        <span className="shrink-0 rounded bg-blue-100 dark:bg-blue-900/50 px-1 text-[0.5625rem] text-blue-700 dark:text-blue-300">
                          {ROLE_LABEL[op.role][language]}
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {op.description && (
                        <button
                          type="button"
                          onClick={() => setOpenInfoId(infoOpen ? null : key)}
                          title={isDe ? 'Erklärung anzeigen' : 'Show note'}
                          className={`p-0.5 rounded transition-colors cursor-pointer ${
                            infoOpen
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                          }`}
                        >
                          <HelpCircle className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleEditCustom(op)}
                        title={isDe ? 'Bearbeiten' : 'Edit'}
                        data-action="edit"
                        className="p-0.5 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustom(op.id)}
                        title={isDe ? 'Löschen' : 'Delete'}
                        className="p-0.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 py-0.5">
                    <code
                      onClick={() => handleCopy(key, op.role ? placeholderWords(op.syntax, language) : op.syntax)}
                      title={isDe ? 'Klicken zum Kopieren' : 'Click to copy'}
                      className="flex-1 text-[0.6875rem] font-mono text-slate-800 dark:text-slate-100 truncate cursor-pointer"
                    >
                      {op.syntax}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(key, op.role ? placeholderWords(op.syntax, language) : op.syntax)}
                      title={isDe ? 'In Zwischenablage kopieren' : 'Copy'}
                      className="p-0.5 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedKey === key ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                    {canInsert && (
                      <button
                        type="button"
                        onClick={() => handleInsertIntoSelected(op.role ? placeholderWords(op.syntax, language) : op.syntax)}
                        title={isDe ? 'In ausgewähltes Element einfügen' : 'Insert into selected node'}
                        className="p-0.5 rounded text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                      >
                        <CornerDownLeft className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {infoOpen && op.description && (
                    <p className="pt-0.5 text-[0.625rem] text-slate-600 dark:text-slate-300 border-t border-blue-200/60 dark:border-blue-900/40">
                      {op.description}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {(isDe ? filterMode === 'custom' : true) && filteredCustom.length === 0 && !isAdding && (
          <div data-testid="operators-empty" className="py-6 text-center text-xs text-slate-400 dark:text-slate-500 space-y-2">
            <p>
              {query.trim()
                ? isDe
                  ? 'Keine eigenen Operatoren gefunden.'
                  : 'No operators found.'
                : isDe
                  ? 'Noch keine eigenen Operatoren angelegt.'
                  : 'No operators yet. Create your own: the placeholders tell the program what you mean.'}
            </p>
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsAdding(true)}
                className="px-2.5 py-1 rounded bg-blue-600 text-white text-[0.6875rem] font-medium hover:bg-blue-700 cursor-pointer"
              >
                + {isDe ? 'Ersten Operator anlegen' : 'Create first operator'}
              </button>
            </div>
          </div>
        )}

        {!isDe && (
          <details data-testid="operator-lists-panel" className="rounded border border-slate-200 dark:border-slate-800 px-2 py-1.5 text-xs" open={filteredCustom.length === 0}>
            <summary className="cursor-pointer select-none font-medium text-slate-600 dark:text-slate-300">Operator lists</summary>
            <div className="pt-2">
              <OperatorListPicker />
            </div>
          </details>
        )}

        {/* Standard Categories */}
        {OPERATOR_CATEGORIES.map((cat) => {
          const items = filteredStandard.filter((op) => op.category === cat.id);
          if (items.length === 0) return null;

          return (
            <div key={cat.id} className="space-y-1">
              <h3 className="text-[0.625rem] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-0.5">
                {cat.label}
              </h3>

              {items.map((op) => {
                const syntaxKey = `${op.id}-syntax`;
                const infoOpen = openInfoId === op.id;

                return (
                  <div
                    key={op.id}
                    className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-2 py-1 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[0.6875rem] font-medium text-slate-700 dark:text-slate-200 truncate">
                        {op.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenInfoId(infoOpen ? null : op.id)}
                        title={isDe ? 'Erklärung & Beispiel anzeigen' : 'Show description & example'}
                        className={`p-0.5 rounded transition-colors cursor-pointer shrink-0 ${
                          infoOpen
                            ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <HelpCircle className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 py-0.5">
                      <code
                        onClick={() => handleCopy(syntaxKey, op.syntax)}
                        title={isDe ? 'Klicken zum Kopieren' : 'Click to copy'}
                        className="flex-1 text-[0.6875rem] font-mono text-slate-800 dark:text-slate-100 truncate cursor-pointer"
                      >
                        {op.syntax}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(syntaxKey, op.syntax)}
                        title={isDe ? 'In Zwischenablage kopieren' : 'Copy'}
                        className="p-0.5 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer shrink-0"
                      >
                        {copiedKey === syntaxKey ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                      {canInsert && (
                        <button
                          type="button"
                          onClick={() => handleInsertIntoSelected(op.syntax)}
                          title={isDe ? 'Direkt in ausgewähltes Element einfügen' : 'Insert into selected node'}
                          className="p-0.5 rounded text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                        >
                          <CornerDownLeft className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {infoOpen && (
                      <div className="pt-0.5 text-[0.625rem] text-slate-600 dark:text-slate-300 space-y-0.5 border-t border-slate-200/70 dark:border-slate-800/70">
                        <p className="leading-snug">{op.description}</p>
                        <p className="font-mono text-slate-500 dark:text-slate-400 break-all">
                          Bsp: {op.example}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
