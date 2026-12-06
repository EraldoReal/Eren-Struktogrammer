import { beforeEach, describe, expect, it } from 'vitest';
import { createProject, createStruktogramm } from '../model/defaults';
import { findNodeById } from '../model/operations';
import { serializeProject, serializeStruktogramm } from '../model/serializer';
import type { IfNode, SwitchNode } from '../model/types';
import { useEditorStore } from './editorStore';
import { getTranslations } from './i18n';
import { parseShareInput } from '../utils/shareLink';

function resetStore() {
  const fresh = createProject('Testprojekt');
  useEditorStore.setState({
    projects: [fresh],
    activeProjectId: fresh.id,
    historyByProject: { [fresh.id]: { past: [], future: [] } },
    activeInsertTool: null,
    selectedNodeId: null,
    selectedDiagramId: fresh.activeDiagramId,
    editingNodeId: null,
    clipboardNode: null,
    lastError: null,
  });
}

describe('i18n', () => {
  it('provides German HuS Struktogrammer terminology and English translations', () => {
    const de = getTranslations('de');
    const en = getTranslations('en');

    expect(de.tools.sequence).toBe('Sequenz');
    expect(de.tools.subroutine).toBe('Unterprogramm');
    expect(de.tools.if).toBe('Verzweigung');
    expect(de.tools.switch).toBe('Fallunterscheidung');
    expect(de.tools.while).toBe('Kopfgesteuerte Schleife');
    expect(de.tools.doWhile).toBe('Fußgesteuerte Schleife');
    expect(de.tools.for).toBe('Zählschleife');

    expect(en.tools.sequence).toBe('Sequence');
    expect(en.tools.while).toBe('While Loop');
    expect(en.tools.doWhile).toBe('Do-While Loop');
    expect(en.tools.for).toBe('For Loop');
  });
});

describe('editorStore - multi-project tabs', () => {
  beforeEach(resetStore);

  it('creates, switches, and closes project tabs, keeping at least one project', () => {
    const store = useEditorStore.getState();
    const firstId = store.activeProjectId;

    const secondId = store.newProject('Projekt B');
    expect(useEditorStore.getState().projects).toHaveLength(2);
    expect(useEditorStore.getState().activeProjectId).toBe(secondId);

    useEditorStore.getState().setActiveProject(firstId);
    expect(useEditorStore.getState().activeProjectId).toBe(firstId);

    useEditorStore.getState().closeProject(firstId);
    expect(useEditorStore.getState().projects).toHaveLength(1);
    expect(useEditorStore.getState().activeProjectId).toBe(secondId);

    // Closing the last project creates a fresh fallback project
    useEditorStore.getState().closeProject(secondId);
    expect(useEditorStore.getState().projects).toHaveLength(1);
    expect(useEditorStore.getState().activeProjectId).not.toBe(secondId);
  });

  it('replaces an unused project tab on open, and opens a new tab when the current tab has changes', () => {
    const external = createProject('Externes Projekt');
    const json = serializeProject(external);

    // Unused initial tab gets replaced
    const opened = useEditorStore.getState().openProjectFromContent(json, '/tmp/extern.stgp');
    expect(opened.name).toBe('extern');
    expect(useEditorStore.getState().projects).toHaveLength(1);
    expect(useEditorStore.getState().activeProjectId).toBe(opened.id);
    expect(useEditorStore.getState().appSettings.recentFiles).toContain('/tmp/extern.stgp');

    // Modify current tab, then open another project -> opens into a second tab
    const diagId = useEditorStore.getState().getActiveProject().diagrams[0].id;
    useEditorStore.getState().insertNode({ diagramId: diagId, parentId: null, index: 0 }, 'sequence');
    const secondJson = serializeProject(createProject('Zweites Projekt'));
    const second = useEditorStore.getState().openProjectFromContent(secondJson, '/tmp/second.stgp');
    expect(useEditorStore.getState().projects).toHaveLength(2);
    expect(useEditorStore.getState().activeProjectId).toBe(second.id);
  });

  it('replaces the empty placeholder diagram when opening a diagram in an unused tab', () => {
    const doc = createStruktogramm('Sortieren');
    const raw = serializeStruktogramm(doc);
    const opened = useEditorStore.getState().openDiagramFromContent(raw, '/tmp/sortieren.stgr');
    const project = useEditorStore.getState().getActiveProject();
    expect(project.diagrams).toHaveLength(1);
    expect(project.diagrams[0].id).toBe(opened.id);
    expect(project.dirty).toBe(false);
  });
});

describe('editorStore - 2D canvas diagrams & z-order', () => {
  beforeEach(resetStore);

  it('adds, focuses (zIndex), moves, resizes, renames, minimizes, and arranges diagrams', () => {
    const initialDiagId = useEditorStore.getState().getActiveProject().diagrams[0].id;
    const secondDiagId = useEditorStore.getState().addDiagram('Hilfsfunktion', 300, 120);

    let project = useEditorStore.getState().getActiveProject();
    expect(project.diagrams).toHaveLength(2);

    const firstDiag = project.diagrams.find((d) => d.id === initialDiagId)!;
    const secondDiag = project.diagrams.find((d) => d.id === secondDiagId)!;
    expect(secondDiag.zIndex).toBeGreaterThan(firstDiag.zIndex);

    // Focus first diagram -> brings its zIndex to front
    useEditorStore.getState().focusDiagram(initialDiagId);
    project = useEditorStore.getState().getActiveProject();
    const focusedFirst = project.diagrams.find((d) => d.id === initialDiagId)!;
    expect(focusedFirst.zIndex).toBeGreaterThan(secondDiag.zIndex);
    expect(project.activeDiagramId).toBe(initialDiagId);

    // Move & resize & rename & minimize
    useEditorStore.getState().moveDiagram(initialDiagId, 180, 240);
    useEditorStore.getState().resizeDiagram(initialDiagId, 520);
    useEditorStore.getState().renameDiagram(initialDiagId, 'Berechne', 'n: integer');
    useEditorStore.getState().toggleMinimizeDiagram(initialDiagId);

    project = useEditorStore.getState().getActiveProject();
    const updated = project.diagrams.find((d) => d.id === initialDiagId)!;
    expect(updated.x).toBe(180);
    expect(updated.y).toBe(240);
    expect(updated.width).toBe(520);
    expect(updated.name).toBe('Berechne');
    expect(updated.parameterList).toBe('n: integer');
    expect(updated.minimized).toBe(true);

    // Arrange grid
    useEditorStore.getState().arrangeDiagramsGrid(2);
    project = useEditorStore.getState().getActiveProject();
    expect(project.diagrams[0].x).toBe(40);
    expect(project.diagrams[1].x).toBeGreaterThan(project.diagrams[0].x);

    // Remove diagram
    useEditorStore.getState().removeDiagram(secondDiagId);
    expect(useEditorStore.getState().getActiveProject().diagrams).toHaveLength(1);
  });

  it('opens a serialized diagram onto the active project 2D canvas when project already has content', () => {
    const initialDiagId = useEditorStore.getState().getActiveProject().diagrams[0].id;
    useEditorStore.getState().insertNode({ diagramId: initialDiagId, parentId: null, index: 0 }, 'sequence');

    const extDiag = createStruktogramm('Importiert');
    const raw = serializeStruktogramm(extDiag);

    const doc = useEditorStore.getState().openDiagramFromContent(raw, '/tmp/imp.stgr');
    expect(doc.name).toBe('Importiert');
    expect(useEditorStore.getState().getActiveProject().diagrams).toHaveLength(2);
  });
});

describe('editorStore - node mutations & switch/if operations', () => {
  beforeEach(resetStore);

  it('inserts, edits, styles, reorders, duplicates, and deletes nodes', () => {
    const diagId = useEditorStore.getState().getActiveProject().diagrams[0].id;

    const seq1Id = useEditorStore.getState().insertNode(
      { diagramId: diagId, parentId: null, index: 0 },
      'sequence'
    );
    const seq2Id = useEditorStore.getState().insertNode(
      { diagramId: diagId, parentId: null, index: 1 },
      'sequence'
    );

    useEditorStore.getState().updateNodeText(diagId, seq1Id, 'x := 1');
    useEditorStore.getState().updateNodeText(diagId, seq2Id, 'y := 2');
    useEditorStore.getState().updateNodeStyle(diagId, seq1Id, { backgroundColor: '#fef08a' });

    // Move seq2 up
    useEditorStore.getState().moveNodeUp(diagId, seq2Id);
    let nodes = useEditorStore.getState().getActiveProject().diagrams[0].nodes;
    expect(nodes[0].id).toBe(seq2Id);
    expect(nodes[1].id).toBe(seq1Id);
    expect(nodes[1].style?.backgroundColor).toBe('#fef08a');

    // Move seq2 down
    useEditorStore.getState().moveNodeDown(diagId, seq2Id);
    nodes = useEditorStore.getState().getActiveProject().diagrams[0].nodes;
    expect(nodes[0].id).toBe(seq1Id);

    // Duplicate seq1 right after seq1
    const dupId = useEditorStore.getState().duplicateNode(diagId, seq1Id);
    expect(dupId).toBeTruthy();
    nodes = useEditorStore.getState().getActiveProject().diagrams[0].nodes;
    expect(nodes).toHaveLength(3);
    expect(nodes[1].id).toBe(dupId);
    expect(nodes[1].text).toBe('x := 1');

    // Delete duplicated node
    useEditorStore.getState().deleteNode(diagId, dupId!);
    nodes = useEditorStore.getState().getActiveProject().diagrams[0].nodes;
    expect(nodes).toHaveLength(2);
  });

  it('updates IfNode labels and SwitchNode cases/default', () => {
    const diagId = useEditorStore.getState().getActiveProject().diagrams[0].id;

    const ifId = useEditorStore.getState().insertNode(
      { diagramId: diagId, parentId: null, index: 0 },
      'if'
    );
    useEditorStore.getState().updateIfLabels(diagId, ifId, 'Ja', 'Nein');

    const switchId = useEditorStore.getState().insertNode(
      { diagramId: diagId, parentId: null, index: 1 },
      'switch'
    );
    useEditorStore.getState().addSwitchCase(diagId, switchId, 'Fall 3');
    useEditorStore.getState().toggleSwitchDefault(diagId, switchId);

    const diag = useEditorStore.getState().getActiveProject().diagrams[0];
    const ifNode = findNodeById(diag.nodes, ifId) as IfNode;
    expect(ifNode.trueLabel).toBe('Ja');
    expect(ifNode.falseLabel).toBe('Nein');

    const switchNode = findNodeById(diag.nodes, switchId) as SwitchNode;
    expect(switchNode.cases).toHaveLength(3);
    expect(switchNode.cases[2].label).toBe('Fall 3');
    expect(switchNode.hasDefault).toBe(false);

    const caseToRemove = switchNode.cases[0].id;
    useEditorStore.getState().removeSwitchCase(diagId, switchId, caseToRemove);
    const updatedSwitch = findNodeById(
      useEditorStore.getState().getActiveProject().diagrams[0].nodes,
      switchId
    ) as SwitchNode;
    expect(updatedSwitch.cases).toHaveLength(2);
  });
});

describe('editorStore - undo/redo & copy/cut/paste', () => {
  beforeEach(resetStore);

  it('undoes and redoes mutations independently per project', () => {
    const projAId = useEditorStore.getState().activeProjectId;
    const diagAId = useEditorStore.getState().getActiveProject().diagrams[0].id;

    const nodeAId = useEditorStore.getState().insertNode(
      { diagramId: diagAId, parentId: null, index: 0 },
      'sequence'
    );
    useEditorStore.getState().updateNodeText(diagAId, nodeAId, 'Step 1');
    expect(useEditorStore.getState().canUndo()).toBe(true);

    // Switch to Project B and verify its undo stack is empty
    const projBId = useEditorStore.getState().newProject('Projekt B');
    expect(useEditorStore.getState().canUndo()).toBe(false);

    // Switch back to Project A and undo twice
    useEditorStore.getState().setActiveProject(projAId);
    expect(useEditorStore.getState().canUndo()).toBe(true);

    useEditorStore.getState().undo();
    let diagA = useEditorStore.getState().getActiveProject().diagrams[0];
    expect(diagA.nodes[0].text).toBe('Anweisung');
    expect(useEditorStore.getState().canRedo()).toBe(true);

    useEditorStore.getState().undo();
    diagA = useEditorStore.getState().getActiveProject().diagrams[0];
    expect(diagA.nodes).toHaveLength(0);

    // Redo both
    useEditorStore.getState().redo();
    useEditorStore.getState().redo();
    diagA = useEditorStore.getState().getActiveProject().diagrams[0];
    expect(diagA.nodes).toHaveLength(1);
    expect(diagA.nodes[0].text).toBe('Step 1');

    // Clean up Project B reference check
    expect(projBId).not.toBe(projAId);
  });

  it('copies, cuts, and pastes nodes with fresh unique IDs', () => {
    const diagId = useEditorStore.getState().getActiveProject().diagrams[0].id;
    const ifId = useEditorStore.getState().insertNode(
      { diagramId: diagId, parentId: null, index: 0 },
      'if'
    );
    const childId = useEditorStore.getState().insertNode(
      { diagramId: diagId, parentId: ifId, branchKey: 'then', index: 0 },
      'sequence'
    );
    useEditorStore.getState().updateNodeText(diagId, childId, 'inside then');

    // Copy IfNode and paste twice
    useEditorStore.getState().copyNode(diagId, ifId);
    const pasted1Id = useEditorStore.getState().pasteNode({
      diagramId: diagId,
      parentId: null,
      index: 1,
    });
    const pasted2Id = useEditorStore.getState().pasteNode({
      diagramId: diagId,
      parentId: null,
      index: 2,
    });

    expect(pasted1Id).toBeTruthy();
    expect(pasted2Id).toBeTruthy();
    expect(pasted1Id).not.toBe(ifId);
    expect(pasted1Id).not.toBe(pasted2Id);

    const nodesAfterPaste = useEditorStore.getState().getActiveProject().diagrams[0].nodes;
    expect(nodesAfterPaste).toHaveLength(3);
    const pastedIf = nodesAfterPaste[1] as IfNode;
    expect(pastedIf.thenBranch[0].text).toBe('inside then');
    expect(pastedIf.thenBranch[0].id).not.toBe(childId);

    // Cut original IfNode
    useEditorStore.getState().cutNode(diagId, ifId);
    expect(useEditorStore.getState().getActiveProject().diagrams[0].nodes).toHaveLength(2);
    expect(useEditorStore.getState().clipboardNode?.type).toBe('if');
  });
});

describe('editorStore - canvas view & settings', () => {
  beforeEach(resetStore);

  it('updates zoom, pan, resetView, and project/app settings', () => {
    useEditorStore.getState().setZoom(10); // clamped to 2.5
    expect(useEditorStore.getState().getActiveProject().zoom).toBe(2.5);

    useEditorStore.getState().setPan(120, -80);
    expect(useEditorStore.getState().getActiveProject().panX).toBe(120);
    expect(useEditorStore.getState().getActiveProject().panY).toBe(-80);

    useEditorStore.getState().resetView();
    expect(useEditorStore.getState().getActiveProject().zoom).toBe(1);
    expect(useEditorStore.getState().getActiveProject().panX).toBe(0);

    useEditorStore.getState().updateAppSettings({ language: 'en', theme: 'dark' });
    expect(useEditorStore.getState().appSettings.language).toBe('en');
    expect(useEditorStore.getState().appSettings.theme).toBe('dark');
    expect(useEditorStore.getState().appSettings.enableSuggestions).toBe(true);
    expect(useEditorStore.getState().appSettings.acceptSuggestionsWithEnter).toBe(false);
    expect(useEditorStore.getState().appSettings.enableVariableCheck).toBe(true);
    expect(useEditorStore.getState().appSettings.examMode).toBe(false);

    useEditorStore.getState().updateAppSettings({
      enableSuggestions: false,
      acceptSuggestionsWithEnter: true,
      enableVariableCheck: false,
      examMode: true,
    });
    expect(useEditorStore.getState().appSettings.enableSuggestions).toBe(false);
    expect(useEditorStore.getState().appSettings.acceptSuggestionsWithEnter).toBe(true);
    expect(useEditorStore.getState().appSettings.enableVariableCheck).toBe(false);
    expect(useEditorStore.getState().appSettings.examMode).toBe(true);

    useEditorStore.getState().updateProjectStyle({ fontSize: 16 });
    expect(useEditorStore.getState().getActiveProject().globalStyle.fontSize).toBe(16);

    useEditorStore.getState().updatePrintSettings({ orientation: 'landscape' });
    expect(useEditorStore.getState().getActiveProject().printSettings.orientation).toBe(
      'landscape'
    );
  });

  it('tracks and clears recentFiles', () => {
    const proj = createProject('Recent Test');
    const json = serializeProject(proj);
    useEditorStore.getState().openProjectFromContent(json, '/tmp/recent-test.stgp');
    expect(useEditorStore.getState().appSettings.recentFiles).toContain('/tmp/recent-test.stgp');

    useEditorStore.getState().clearRecentFiles();
    expect(useEditorStore.getState().appSettings.recentFiles).toHaveLength(0);
  });

  it('persists customOperators in appSettings', () => {
    useEditorStore.getState().updateAppSettings({
      customOperators: [
        { id: 'c1', title: 'Modulo', syntax: 'rest = a MOD b', description: 'Divisionsrest' },
      ],
    });
    expect(useEditorStore.getState().appSettings.customOperators).toHaveLength(1);
    expect(useEditorStore.getState().appSettings.customOperators?.[0]?.title).toBe('Modulo');
  });
});

describe('editorStore - review regressions', () => {
  beforeEach(resetStore);

  it('assigns a fresh id when the same diagram file is opened twice', () => {
    const doc = createStruktogramm('Doppelt');
    const raw = serializeStruktogramm(doc);
    const a = useEditorStore.getState().openDiagramFromContent(raw, 'a.stgr');
    const b = useEditorStore.getState().openDiagramFromContent(raw, 'a.stgr');
    expect(a.id).not.toBe(b.id);
    const ids = useEditorStore.getState().getActiveProject().diagrams.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps a diagram file path across undo', () => {
    const store = useEditorStore.getState();
    const diagId = store.getActiveProject().diagrams[0].id;
    useEditorStore.getState().insertNode(
      { diagramId: diagId, parentId: null, index: 0 },
      'sequence',
    );
    // Simulate a save that assigned a path after the edit.
    useEditorStore.setState((s) => ({
      projects: s.projects.map((p) => ({
        ...p,
        diagrams: p.diagrams.map((d) => ({ ...d, filePath: 'x.stgr', dirty: false })),
      })),
    }));
    useEditorStore.getState().undo();
    const d = useEditorStore.getState().getActiveProject().diagrams[0];
    expect(d.filePath).toBe('x.stgr');
    expect(d.dirty).toBe(true);
  });

  it('parses full share URLs, hash fragments, and short ID.KEY codes', () => {
    expect(parseShareInput('https://strukto.best-tools.app/#s=A7K9M2.AbCdEfGhIjKlMnOpQrStUv')).toEqual({
      id: 'A7K9M2',
      key: 'AbCdEfGhIjKlMnOpQrStUv',
    });
    expect(parseShareInput('#s=a7k9m2.AbCdEfGhIjKlMnOpQrStUv')).toEqual({
      id: 'A7K9M2',
      key: 'AbCdEfGhIjKlMnOpQrStUv',
    });
    expect(parseShareInput('A7K9M2.AbCdEfGhIjKlMnOpQrStUv')).toEqual({
      id: 'A7K9M2',
      key: 'AbCdEfGhIjKlMnOpQrStUv',
    });
    expect(parseShareInput('invalid')).toBeNull();
  });
});

describe('editorStore - share link content', () => {
  beforeEach(resetStore);

  it('drops stored file paths when opening content without a file of its own', () => {
    const p = createProject('Geteilt');
    const payload = serializeProject({
      ...p,
      filePath: '/Users/absender/Schule/projekt.stgp',
      diagrams: p.diagrams.map((d) => ({ ...d, filePath: '/Users/absender/a.stgr' })),
    });
    const opened = useEditorStore.getState().openProjectFromContent(payload);
    expect(opened.filePath).toBeUndefined();
    expect(opened.diagrams.every((d) => d.filePath === undefined)).toBe(true);
  });
});

describe('default names follow the language', () => {
  it('renames an untouched project when the language changes, and only then', () => {
    const store = useEditorStore;
    store.setState({ projects: [createProject()], appSettings: { ...store.getState().appSettings, language: 'de' } });
    store.getState().updateAppSettings({ language: 'en' });
    expect(store.getState().projects[0].name).toBe('Untitled Project');
    expect(store.getState().projects[0].diagrams[0].name).toBe('Main Program');
    store.getState().updateAppSettings({ language: 'de' });
    expect(store.getState().projects[0].name).toBe('Unbenanntes Projekt');
    expect(store.getState().projects[0].diagrams[0].name).toBe('Hauptprogramm');
  });

  it('leaves projects alone that were renamed or worked on', () => {
    const store = useEditorStore;
    const renamed = createProject('Meine Aufgabe');
    const worked = createProject();
    worked.diagrams[0].nodes.push({ id: 'x', type: 'sequence', text: 'Ausgabe: 1' });
    store.setState({ projects: [renamed, worked], appSettings: { ...store.getState().appSettings, language: 'de' } });
    store.getState().updateAppSettings({ language: 'en' });
    expect(store.getState().projects.map((p) => p.name)).toEqual(['Meine Aufgabe', 'Unbenanntes Projekt']);
    store.getState().updateAppSettings({ language: 'de' });
  });

  it('names new projects in the current language', () => {
    const store = useEditorStore;
    store.getState().updateAppSettings({ language: 'en' });
    const id = store.getState().newProject();
    const created = store.getState().projects.find((p) => p.id === id)!;
    expect(created.name).toBe('Untitled Project');
    expect(created.diagrams[0].name).toBe('Main Program');
    store.getState().updateAppSettings({ language: 'de' });
    const germanId = store.getState().newProject();
    const german = store.getState().projects.find((p) => p.id === germanId)!;
    expect(german.name).toBe('Unbenanntes Projekt');
    expect(german.diagrams[0].name).toBe('Hauptprogramm');
  });
});

describe('the first project after loading the settings', () => {
  it('gets English names when English is the language from the start', () => {
    const store = useEditorStore;
    store.setState({ projects: [createProject()], appSettings: { ...store.getState().appSettings, language: 'en' } });
    store.getState().updateAppSettings({ theme: 'light' });
    expect(store.getState().projects[0].name).toBe('Untitled Project');
    expect(store.getState().projects[0].diagrams[0].name).toBe('Main Program');
    store.getState().updateAppSettings({ language: 'de' });
  });
});

describe('projects without a structogram', () => {
  it('survive a change of the language', () => {
    const store = useEditorStore;
    const empty = { ...createProject('Leer'), diagrams: [], activeDiagramId: null };
    store.setState({ projects: [empty], activeProjectId: empty.id, appSettings: { ...store.getState().appSettings, language: 'de' } });
    expect(() => store.getState().updateAppSettings({ language: 'en' })).not.toThrow();
    expect(store.getState().appSettings.language).toBe('en');
    expect(store.getState().projects[0].name).toBe('Leer');
    store.getState().updateAppSettings({ language: 'de' });
  });
});

describe('settings loaded at start-up', () => {
  it('give the untouched first project English names and English its default list', async () => {
    const { getPlatformAdapter } = await import('../platform/adapter');
    const { vi } = await import('vitest');
    const store = useEditorStore;
    store.setState({ projects: [createProject()], appSettings: { ...store.getState().appSettings, language: 'de', customOperators: [], operatorsByLanguage: undefined } });
    const spy = vi.spyOn(getPlatformAdapter(), 'loadSettings').mockResolvedValue({ language: 'en', theme: 'light' } as never);
    await store.getState().loadAppSettings();
    spy.mockRestore();
    expect(store.getState().projects[0].name).toBe('Untitled Project');
    expect(store.getState().projects[0].diagrams[0].name).toBe('Main Program');
    expect(store.getState().appSettings.operatorsByLanguage?.en?.length).toBeGreaterThan(0);
    store.getState().updateAppSettings({ language: 'de' });
  });

  it('name new structograms in the language, too', () => {
    const store = useEditorStore;
    const project = createProject('Namen');
    store.setState({ projects: [project], activeProjectId: project.id });
    const names = () => store.getState().getActiveProject().diagrams.map((d) => d.name);
    store.getState().updateAppSettings({ language: 'en' });
    store.getState().addDiagram();
    expect(names()).toContain('New Structogram');
    store.getState().updateAppSettings({ language: 'de' });
    store.getState().addDiagram();
    expect(names()).toContain('Neues Struktogramm');
  });
});

describe('own operators follow the settings', () => {
  it('reach the engine, and leave it again in exam mode', async () => {
    const { activeCustomOperators } = await import('../engine/customOperators');
    const store = useEditorStore;
    const op = { id: 'o', title: 'Set', syntax: 'Set {name} to {value}', role: 'assignment' as const };
    store.getState().updateAppSettings({ language: 'de', customOperators: [op], examMode: false });
    expect(activeCustomOperators()).toHaveLength(1);
    store.getState().updateAppSettings({ examMode: true });
    expect(activeCustomOperators()).toHaveLength(0);
    store.getState().updateAppSettings({ examMode: false, customOperators: [] });
    expect(activeCustomOperators()).toHaveLength(0);
  });
});

describe('every language has its own operator lists', () => {
  const store = useEditorStore;
  const reset = (patch: object = {}) =>
    store.setState({ appSettings: { ...store.getState().appSettings, language: 'de', customOperators: [], operatorsByLanguage: undefined, examMode: false, ...patch } });
  const german = { id: 'g', title: 'Setzen', syntax: 'Setze {name} auf {value}', role: 'assignment' as const };

  it('gives English the default list when the language becomes English', async () => {
    reset();
    store.getState().updateAppSettings({ language: 'en' });
    const en = store.getState().appSettings.operatorsByLanguage?.en ?? [];
    expect(en.map((o) => o.listId)).toContain('plain-en');
    expect(en.map((o) => o.syntax)).toContain('Declare {name} as {type}');
    expect(store.getState().appSettings.customOperators).toEqual([]);
    const { activeCustomOperators } = await import('../engine/customOperators');
    expect(activeCustomOperators().length).toBeGreaterThanOrEqual(8);
  });

  it('switches the active list with the language and keeps both', async () => {
    reset({ customOperators: [german] });
    const { activeCustomOperators } = await import('../engine/customOperators');
    store.getState().updateAppSettings({ language: 'en' });
    expect(activeCustomOperators().map((o) => o.def.id)).not.toContain('g');
    store.getState().updateAppSettings({ language: 'de' });
    expect(activeCustomOperators().map((o) => o.def.id)).toEqual(['g']);
    expect(store.getState().appSettings.operatorsByLanguage?.en?.length).toBeGreaterThan(0);
    store.getState().updateAppSettings({ language: 'en' });
    expect(activeCustomOperators().map((o) => o.def.id)).not.toContain('g');
    expect(store.getState().appSettings.customOperators).toEqual([german]);
  });

  it('does not bring the default list back after the user removed everything', () => {
    reset();
    store.getState().updateAppSettings({ language: 'en' });
    store.getState().updateAppSettings({ operatorsByLanguage: { en: [] } });
    store.getState().updateAppSettings({ language: 'de' });
    store.getState().updateAppSettings({ language: 'en' });
    expect(store.getState().appSettings.operatorsByLanguage?.en).toEqual([]);
  });

  it('leaves the own English operators of a user alone', () => {
    const own = { id: 'mine', title: 'Mine', syntax: 'Do {name}', role: 'declaration' as const };
    reset({ operatorsByLanguage: { en: [own] } });
    store.getState().updateAppSettings({ language: 'en' });
    expect(store.getState().appSettings.operatorsByLanguage?.en).toEqual([own]);
  });

  it('stays out of German', () => {
    reset();
    store.getState().updateAppSettings({ theme: 'dark' });
    expect(store.getState().appSettings.customOperators).toEqual([]);
    expect(store.getState().appSettings.operatorsByLanguage).toBeUndefined();
  });
});
