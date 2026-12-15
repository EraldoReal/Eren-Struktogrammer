import { beforeEach, describe, expect, it } from 'vitest';
import { effectiveCodeLanguage, javaFeatureState, languageLabel } from '../engine/javaRun/availability.ts';
import { createProject } from '../model/defaults.ts';
import { parseProject, serializeProject } from '../model/serializer.ts';
import { isPristineProject } from '../utils/pristineProject.ts';
import { useEditorStore } from './editorStore.ts';
import { usePythonEditorStore } from './pythonEditorStore.ts';

const editor = () => useEditorStore.getState();

describe('java editor – code storage', () => {
  beforeEach(() => {
    editor().updateAppSettings({ examMode: false });
    editor().newProject(`j${Math.random()}`);
  });

  it('is saved inside the project file next to the Python code', () => {
    editor().setPythonCode('print(1)');
    editor().setJavaCode('public class Main { /* ä */ }');
    const project = editor().getActiveProject();
    expect(project.dirty).toBe(true);
    const back = parseProject(serializeProject(project));
    expect(back.javaCode).toBe('public class Main { /* ä */ }');
    expect(back.pythonCode).toBe('print(1)');
    expect(parseProject(serializeProject(createProject('leer')))).not.toHaveProperty('javaCode');
  });

  it('old project files without javaCode still open', () => {
    const old = JSON.parse(serializeProject(createProject('alt')));
    expect(old.project ?? old).toBeTruthy();
    expect(parseProject(JSON.stringify(old)).javaCode).toBeUndefined();
  });

  it('is not touched by undo and redo of the structogram', () => {
    editor().addDiagram();
    editor().setJavaCode('class Main {}');
    editor().undo();
    expect(editor().getActiveProject().javaCode).toBe('class Main {}');
  });

  it('counts as work: a project with Java code is not pristine', () => {
    const project = editor().getActiveProject();
    expect(isPristineProject(project)).toBe(true);
    editor().setJavaCode('class Main {}');
    expect(isPristineProject(editor().getActiveProject())).toBe(false);
  });

  it('exam mode: one separate buffer for both languages, the normal Java code stays', () => {
    editor().setJavaCode('class Main { int loesung; }');
    editor().updateAppSettings({ examMode: true });
    expect(usePythonEditorStore.getState().exam.code).toBe('');
    editor().setJavaCode('class Main { int pruefung; }');
    expect(usePythonEditorStore.getState().exam.code).toBe('class Main { int pruefung; }');
    expect(editor().getActiveProject().javaCode).toBe('class Main { int loesung; }');
  });
});

describe('java availability', () => {
  it('Java only exists in the desktop app, Python is the default', () => {
    expect(effectiveCodeLanguage({}, true)).toBe('python');
    expect(effectiveCodeLanguage({ codeLanguage: 'python' }, true)).toBe('python');
    expect(effectiveCodeLanguage({ codeLanguage: 'java' }, true)).toBe('java');
    expect(effectiveCodeLanguage({ codeLanguage: 'java' }, false)).toBe('python');
  });

  it('follows the Python rules for exam mode and exam edition', () => {
    expect(javaFeatureState(false, false)).toBe('available');
    expect(javaFeatureState(true, false)).toBe('locked');
    expect(javaFeatureState(false, true)).toBe('absent');
    expect(javaFeatureState(true, true)).toBe('absent');
  });

  it('names the languages', () => {
    expect(languageLabel('java')).toBe('Java');
    expect(languageLabel('python')).toBe('Python');
  });
});
