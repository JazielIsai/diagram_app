import { useCallback, useEffect, useState } from 'react';

// Tema del editor: 'light' | 'dark'. Sin elección guardada, sigue al sistema operativo.
const KEY = 'diagram-app:theme';

const systemTheme = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

const readSaved = () => {
    try {
        const v = localStorage.getItem(KEY);
        return v === 'light' || v === 'dark' ? v : null;
    } catch {
        return null;
    }
};

export const useTheme = () => {
    const [saved, setSaved] = useState(readSaved);
    const [system, setSystem] = useState(systemTheme);
    const theme = saved ?? system;

    // Si no hay elección guardada, seguir los cambios del sistema (p. ej. modo oscuro automático de noche).
    useEffect(() => {
        const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
        if (!mq) return undefined;
        const onChange = () => setSystem(mq.matches ? 'dark' : 'light');
        mq.addEventListener?.('change', onChange);
        return () => mq.removeEventListener?.('change', onChange);
    }, []);

    // El atributo vive mientras el editor está abierto; las otras páginas del sitio quedan en claro.
    useEffect(() => {
        const root = document.documentElement;
        root.dataset.theme = theme;
        return () => {
            delete root.dataset.theme;
        };
    }, [theme]);

    const toggle = useCallback(() => {
        const next = theme === 'dark' ? 'light' : 'dark';
        try {
            localStorage.setItem(KEY, next);
        } catch {
            // sin almacenamiento: el cambio dura mientras la página esté abierta
        }
        setSaved(next);
    }, [theme]);

    return { theme, toggle };
};

/**
 * Ejecuta `fn` con el tema claro activo (para exportar siempre con fondo blanco)
 * y luego restaura el tema anterior.
 */
export const withLightTheme = async (fn) => {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    if (previous !== 'dark') return fn();
    root.dataset.theme = 'light';
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
        return await fn();
    } finally {
        root.dataset.theme = previous;
    }
};
