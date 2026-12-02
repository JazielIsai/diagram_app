import { act, renderHook } from '@testing-library/react';
import { useCallback, useRef } from 'react';
import { describe, expect, it } from 'vitest';
import { useHistory } from './useHistory';

// Simula el estado del editor con una ref y devuelve el historial.
const setup = () =>
    renderHook(() => {
        const state = useRef({ nodes: [], edges: [] });
        const getState = useCallback(() => state.current, []);
        const setState = useCallback((s) => {
            state.current = s;
        }, []);
        const history = useHistory(getState, setState, 3);
        const change = (nodes) => {
            history.snapshot();
            state.current = { nodes, edges: [] };
        };
        return { history, change, state };
    });

describe('useHistory', () => {
    it('deshace y rehace cambios en orden', () => {
        const { result } = setup();
        act(() => result.current.change(['a']));
        act(() => result.current.change(['a', 'b']));
        expect(result.current.state.current.nodes).toEqual(['a', 'b']);

        act(() => result.current.history.undo());
        expect(result.current.state.current.nodes).toEqual(['a']);
        act(() => result.current.history.undo());
        expect(result.current.state.current.nodes).toEqual([]);
        expect(result.current.history.canUndo).toBe(false);

        act(() => result.current.history.redo());
        act(() => result.current.history.redo());
        expect(result.current.state.current.nodes).toEqual(['a', 'b']);
        expect(result.current.history.canRedo).toBe(false);
    });

    it('un cambio nuevo borra lo que se podía rehacer', () => {
        const { result } = setup();
        act(() => result.current.change(['a']));
        act(() => result.current.history.undo());
        expect(result.current.history.canRedo).toBe(true);
        act(() => result.current.change(['z']));
        expect(result.current.history.canRedo).toBe(false);
    });

    it('respeta el límite de pasos guardados', () => {
        const { result } = setup(); // límite = 3
        for (const n of ['a', 'b', 'c', 'd', 'e']) act(() => result.current.change([n]));
        let undos = 0;
        while (result.current.history.canUndo) {
            act(() => result.current.history.undo());
            undos++;
        }
        expect(undos).toBe(3);
    });

    it('las instantáneas son copias: cambiar el estado después no las altera', () => {
        const { result } = setup();
        act(() => result.current.change([{ label: 'original' }]));
        act(() => result.current.history.snapshot());
        result.current.state.current.nodes[0].label = 'mutado';
        act(() => result.current.history.undo());
        expect(result.current.state.current.nodes[0].label).toBe('original');
    });
});
