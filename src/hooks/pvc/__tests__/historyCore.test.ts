import { describe, expect, it } from 'vitest';
import { createHistory, historyPush, historyRedo, historyReset, historyUndo } from '@/hooks/pvc/historyCore';

function rapidEdits(limit: number, edits: number) {
  const core = createHistory(0);
  for (let i = 1; i <= edits; i += 1) historyPush(core, i * 10, limit);
  return core;
}

describe('history core', () => {
  it('pushes sequential edits onto the undo stack', () => {
    const core = createHistory('a');
    historyPush(core, 'b', 50);
    historyPush(core, 'c', 50);
    expect(core.present).toBe('c');
    expect(core.past).toEqual(['a', 'b']);
    expect(core.future).toEqual([]);
  });

  it('undo restores the immediately previous state', () => {
    const core = createHistory('a');
    historyPush(core, 'b', 50);
    historyPush(core, 'c', 50);
    historyUndo(core);
    expect(core.present).toBe('b');
    historyUndo(core);
    expect(core.present).toBe('a');
    expect(core.past).toEqual([]);
  });

  it('redo restores the next state in order', () => {
    const core = createHistory('a');
    historyPush(core, 'b', 50);
    historyPush(core, 'c', 50);
    historyUndo(core);
    historyUndo(core);
    historyRedo(core);
    expect(core.present).toBe('b');
    historyRedo(core);
    expect(core.present).toBe('c');
    expect(core.future).toEqual([]);
  });

  it('a new edit after undo clears the redo stack', () => {
    const core = createHistory('a');
    historyPush(core, 'b', 50);
    historyPush(core, 'c', 50);
    historyUndo(core);
    historyPush(core, 'd', 50);
    expect(core.future).toEqual([]);
    expect(core.present).toBe('d');
    expect(core.past).toEqual(['a', 'b']);
  });

  it('handles many edits before any render', () => {
    const core = rapidEdits(50, 100);
    expect(core.present).toBe(1000);
    expect(core.past.length).toBe(50);
    let steps = 0;
    while (historyUndo(core)) steps += 1;
    expect(steps).toBe(50);
    expect(core.present).toBe(500);
  });

  it('caps the undo stack at the limit', () => {
    const core = rapidEdits(10, 40);
    expect(core.past.length).toBe(10);
    let steps = 0;
    while (historyUndo(core)) steps += 1;
    expect(steps).toBe(10);
    expect(core.present).toBe(300);
  });

  it('supports a zero limit without retaining undo entries', () => {
    const core = rapidEdits(0, 5);
    expect(core.present).toBe(50);
    expect(core.past).toEqual([]);
    expect(historyUndo(core)).toBe(false);
  });

  it('reset clears both stacks and replaces the present', () => {
    const core = createHistory('a');
    historyPush(core, 'b', 50);
    historyReset(core, 'clean');
    expect(core.present).toBe('clean');
    expect(core.past).toEqual([]);
    expect(core.future).toEqual([]);
    expect(historyUndo(core)).toBe(false);
    expect(historyRedo(core)).toBe(false);
  });

  it('ignores no-op pushes', () => {
    const core = createHistory('a');
    historyPush(core, 'a', 50);
    expect(core.past).toEqual([]);
  });
});
