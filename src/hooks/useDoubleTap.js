import { useRef } from 'react';

// ¿El dispositivo usa pantalla táctil como entrada principal?
export const IS_TOUCH = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

let lastHandled = 0;

/**
 * Algunos navegadores móviles (sobre todo Safari en iPhone) no disparan `dblclick`
 * con un doble toque. Esto lo detecta a mano. Si el navegador SÍ dispara `dblclick`,
 * `wasRecentDoubleTap()` permite ignorarlo para no hacer la acción dos veces.
 */
export const wasRecentDoubleTap = () => Date.now() - lastHandled < 600;

export const useDoubleTap = (onDoubleTap, delay = 320) => {
    const last = useRef({ t: 0, x: 0, y: 0 });

    return (e) => {
        if (e.pointerType !== 'touch') return;
        const now = Date.now();
        const prev = last.current;
        const close = Math.abs(e.clientX - prev.x) < 30 && Math.abs(e.clientY - prev.y) < 30;

        if (now - prev.t < delay && close) {
            last.current = { t: 0, x: 0, y: 0 };
            lastHandled = now;
            onDoubleTap(e);
        } else {
            last.current = { t: now, x: e.clientX, y: e.clientY };
        }
    };
};
