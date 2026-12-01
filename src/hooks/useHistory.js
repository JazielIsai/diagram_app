import { useCallback, useReducer, useRef } from 'react';

const clone = (value) => JSON.parse(JSON.stringify(value));

/**
 * Deshacer / rehacer basado en instantáneas.
 * Llama a `snapshot()` justo ANTES de cada cambio que el usuario querría poder deshacer.
 */
export const useHistory = (getState, setState, limit = 100) => {
    const past = useRef([]);
    const future = useRef([]);
    const [, rerender] = useReducer((x) => x + 1, 0);

    const snapshot = useCallback(() => {
        past.current.push(clone(getState()));
        if (past.current.length > limit) past.current.shift();
        future.current = [];
        rerender();
    }, [getState, limit]);

    const undo = useCallback(() => {
        const previous = past.current.pop();
        if (!previous) return;
        future.current.push(clone(getState()));
        setState(previous);
        rerender();
    }, [getState, setState]);

    const redo = useCallback(() => {
        const next = future.current.pop();
        if (!next) return;
        past.current.push(clone(getState()));
        setState(next);
        rerender();
    }, [getState, setState]);

    return {
        snapshot,
        undo,
        redo,
        canUndo: past.current.length > 0,
        canRedo: future.current.length > 0,
    };
};
