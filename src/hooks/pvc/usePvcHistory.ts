import { useCallback, useRef, useState } from 'react';
import { createHistory, historyPush, historyRedo, historyReset, historyUndo, type HistoryCore } from './historyCore';

export interface HistoryApi<T> {
  state: T;
  set: (updater: T | ((prev: T) => T)) => void;
  reset: (value: T) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

/**
 * Undo/redo history with a capped stack. The core is held in a ref and
 * mutated synchronously, so multiple edits between renders each land in
 * history. A version counter re-renders consumers after each mutation.
 */
export function usePvcHistory<T>(initial: T, limit = 50): HistoryApi<T> {
  const coreRef = useRef<HistoryCore<T> | null>(null);
  if (coreRef.current === null) {
    coreRef.current = createHistory(initial);
  }
  const [, setVersion] = useState(0);

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const set = useCallback(
    (updater: T | ((prev: T) => T)) => {
      const core = coreRef.current;
      if (!core) return;
      const prev = core.present;
      const next = typeof updater === 'function' ? (updater as (p: T) => T)(prev) : updater;
      historyPush(core, next, limit);
      if (core.present !== prev) bump();
    },
    [limit, bump],
  );

  const reset = useCallback(
    (value: T) => {
      const core = coreRef.current;
      if (!core) return;
      historyReset(core, value);
      bump();
    },
    [bump],
  );

  const undo = useCallback(() => {
    const core = coreRef.current;
    if (core && historyUndo(core)) bump();
  }, [bump]);

  const redo = useCallback(() => {
    const core = coreRef.current;
    if (core && historyRedo(core)) bump();
  }, [bump]);

  const core = coreRef.current;
  return {
    state: core.present,
    set,
    reset,
    undo,
    redo,
    canUndo: core.past.length > 0,
    canRedo: core.future.length > 0,
  };
}
