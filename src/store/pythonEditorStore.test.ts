import { beforeEach, describe, expect, it } from 'vitest';
import { pythonEditorAvailable } from '../engine/pythonRun/availability.ts';
import { createProject } from '../model/defaults.ts';
import { parseProject, serializeProject } from '../model/serializer.ts';
import { useEditorStore } from './editorStore.ts';
import { readPersisted, usePythonEditorStore, withExamCode } from './pythonEditorStore.ts';

const editor = () => useEditorStore.getState();
const python = () => usePythonEditorStore.getState();

describe('python editor – code storage', () => {
  beforeEach(() => {
    editor().updateAppSettings({ examMode: false });
    editor().newProject(`p${Math.random()}`);
  });

  it('is saved inside the project file and read back', () => {
    editor().setPythonCode('print("ä")\n');
    const project = editor().getActiveProject();
    expect(project.dirty).toBe(true);
    expect(parseProject(serializeProject(project)).pythonCode).toBe('print("ä")\n');
    expect(parseProject(serializeProject(createProject('leer')))).not.toHaveProperty('pythonCode');
  });

  it('is not touched by undo and redo of the structogram', () => {
    editor().addDiagram();
    editor().setPythonCode('x = 1');
    editor().undo();
    expect(editor().getActiveProject().pythonCode).toBe('x = 1');
    editor().redo();
    expect(editor().getActiveProject().pythonCode).toBe('x = 1');
  });

  it('uses an empty, separate buffer in exam mode and keeps the normal code', () => {
    editor().setPythonCode('loesung = 42');
    editor().updateAppSettings({ examMode: true });
    expect(python().exam.code).toBe('');
    expect(python().exam.startedAt).not.toBeNull();
    editor().setPythonCode('pruefung = 1');
    expect(python().exam.code).toBe('pruefung = 1');
    expect(editor().getActiveProject().pythonCode).toBe('loesung = 42');
    // other settings do not restart the exam
    editor().updateAppSettings({ examMode: true, theme: 'dark' });
    expect(python().exam.code).toBe('pruefung = 1');
  });

  it('never fills the exam buffer from a file, and empties it for every new exam', () => {
    editor().updateAppSettings({ examMode: true });
    const prepared = { ...createProject('mitgebracht'), pythonCode: 'spick = 1', examPythonCode: 'spick = 2' };
    editor().openProjectFromContent(serializeProject(prepared));
    expect(python().exam.code).toBe('');
    // the file keeps what it brought along
    expect(editor().getActiveProject()).toMatchObject({ pythonCode: 'spick = 1', examPythonCode: 'spick = 2' });
    editor().setPythonCode('meins');
    editor().updateAppSettings({ examMode: false });
    editor().updateAppSettings({ examMode: true });
    expect(python().exam.code).toBe('');
  });

  it('keeps exam code when Exam Mode is switched off before saving', () => {
    editor().updateAppSettings({ examMode: true });
    editor().setPythonCode('abgabe = 1');
    editor().updateAppSettings({ examMode: false });
    expect(editor().getActiveProject()).toMatchObject({ examPythonCode: 'abgabe = 1', dirty: true });
    editor().updateAppSettings({ examMode: true });
    expect(parseProject(serializeProject(editor().getActiveProject())).examPythonCode).toBe('abgabe = 1');
  });

  it('never overwrites the exam code of a project that was not worked on, and forgets deleted code', () => {
    const older = { ...createProject('alt'), examPythonCode: 'frueher' };
    editor().updateAppSettings({ examMode: true });
    const mine = editor().activeProjectId;
    editor().setPythonCode('neu');
    editor().openProjectFromContent(serializeProject(older));
    const other = editor().activeProjectId;
    expect(withExamCode(editor().getActiveProject(), python().exam).examPythonCode).toBe('frueher');
    useEditorStore.setState({ activeProjectId: mine });
    editor().setPythonCode('');
    expect(editor().getActiveProject()).not.toHaveProperty('examPythonCode');
    editor().updateAppSettings({ examMode: false });
    expect(editor().projects.find((p) => p.id === other)?.examPythonCode).toBe('frueher');
    expect(editor().projects.find((p) => p.id === mine)).not.toHaveProperty('examPythonCode');
  });

  it('restores layout and exam buffer defensively', () => {
    expect(readPersisted('kaputt').exam).toEqual({ code: '', startedAt: null, projects: [] });
    expect(readPersisted('null').width).toBe(560);
    expect(readPersisted('{"width": 99999, "consoleHeight": "x", "exam": {"code": 5}}')).toMatchObject({
      width: 2000,
      consoleHeight: 240,
      exam: { code: '' },
    });
    expect(readPersisted('{"exam": {"code": "a", "startedAt": 7}, "pythonFirst": true}')).toMatchObject({
      pythonFirst: true,
      exam: { code: 'a', startedAt: 7 },
    });
  });

  it('exists in the standard edition only', () => {
    expect(pythonEditorAvailable(false)).toBe(true);
    expect(pythonEditorAvailable(true)).toBe(false);
  });
});
