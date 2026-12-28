import { useCallback, useMemo, useState } from 'react';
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
  const coreRef = useMemo<{ core: HistoryCore<T> }>(() => ({ core: createHistory(initial) }), []);
  const [, setVersion] = useState(0);

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const set = useCallback(
    (updater: T | ((prev: T) => T)) => {
      const { core } = coreRef;
      const next = typeof updater === 'function' ? (updater as (p: T) => T)(core.present) : updater;
      historyPush(core, next, limit);
      bump();
    },
    [coreRef, limit, bump],
  );

  const reset = useCallback(
    (value: T) => {
      historyReset(coreRef.core, value);
      bump();
    },
    [coreRef, bump],
  );

  const undo = useCallback(() => {
    if (historyUndo(coreRef.core)) bump();
  }, [coreRef, bump]);

  const redo = useCallback(() => {
    if (historyRedo(coreRef.core)) bump();
  }, [coreRef, bump]);

  const { core } = coreRef;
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
