/**
 * Pure undo/redo history logic, extracted from React so rapid sequential
 * updates (multiple edits before a render) can be tested and guaranteed.
 * All state transitions happen synchronously through a mutable core object.
 */
export interface HistoryCore<T> {
  present: T;
  past: readonly T[];
  future: readonly T[];
}

export function createHistory<T>(initial: T): HistoryCore<T> {
  return { present: initial, past: [], future: [] };
}

export function historyPush<T>(core: HistoryCore<T>, next: T, limit: number): void {
  if (next === core.present) return;
  const safeLimit = Math.max(0, Math.floor(limit));
  if (safeLimit === 0) {
    core.past = [];
    core.future = [];
    core.present = next;
    return;
  }
  const past =
    core.past.length >= safeLimit
      ? [...core.past.slice(core.past.length - safeLimit + 1), core.present]
      : [...core.past, core.present];
  core.past = past;
  core.future = [];
  core.present = next;
}

export function historyReset<T>(core: HistoryCore<T>, value: T): void {
  core.past = [];
  core.future = [];
  core.present = value;
}

export function historyUndo<T>(core: HistoryCore<T>): boolean {
  if (core.past.length === 0) return false;
  const previous = core.past[core.past.length - 1];
  core.past = core.past.slice(0, -1);
  core.future = [core.present, ...core.future];
  core.present = previous;
  return true;
}

export function historyRedo<T>(core: HistoryCore<T>): boolean {
  if (core.future.length === 0) return false;
  const [next, ...rest] = core.future;
  core.past = [...core.past, core.present];
  core.future = rest;
  core.present = next;
  return true;
}
