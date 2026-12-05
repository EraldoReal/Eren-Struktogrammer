import { describe, expect, it } from 'vitest';
import { createNode } from '../model/defaults';
import { collectNodeIds } from './newNodes';

describe('new boxes', () => {
  it('finds boxes in every kind of branch', () => {
    const inner = createNode('sequence');
    const deeper = createNode('sequence');
    const choice = createNode('switch', { defaultSwitchCases: 1 });
    const loop = createNode('while');
    if (choice.type !== 'switch' || loop.type !== 'while') throw new Error('type');
    choice.cases[0].body.push(inner);
    choice.defaultBranch.push(loop);
    loop.body.push(deeper);
    expect(collectNodeIds([choice])).toEqual(new Set([choice.id, inner.id, loop.id, deeper.id]));
  });
});
