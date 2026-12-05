import { describe, expect, it } from 'vitest';
import { createNode, createProject } from '../model/defaults';
import { isPristineProject } from './pristineProject';

describe('pristine project', () => {
  const fresh = createProject();
  it('is a freshly created one', () => {
    expect(isPristineProject(fresh)).toBe(true);
  });
  it.each([
    ['changed', { dirty: true }],
    ['opened from a file', { filePath: '/x.stgp' }],
    ['holding Python code', { pythonCode: 'print(1)' }],
    ['containing an element', { diagrams: [{ ...fresh.diagrams[0], nodes: [createNode('sequence')] }] }],
  ])('is not one that is %s', (_name, patch) => {
    expect(isPristineProject({ ...fresh, ...patch })).toBe(false);
  });
});
