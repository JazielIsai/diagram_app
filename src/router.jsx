import { useEffect, useState } from 'react';

// Enrutador mínimo basado en la History API (no necesitamos más de dos páginas).
export const navigate = (to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo(0, 0);
};

export const usePath = () => {
    const [path, setPath] = useState(window.location.pathname);
    useEffect(() => {
        const onChange = () => setPath(window.location.pathname);
        window.addEventListener('popstate', onChange);
        return () => window.removeEventListener('popstate', onChange);
    }, []);
    return path;
};

/** <a> que navega sin recargar la página (y respeta Ctrl/Cmd+clic para abrir en otra pestaña). */
export const Link = ({ to, onClick, children, ...props }) => (
    <a
        href={to}
        onClick={(e) => {
            onClick?.(e);
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            if (props.target === '_blank') return; // se abre en otra pestaña como un enlace normal
            e.preventDefault();
            navigate(to);
        }}
        {...props}
    >
        {children}
    </a>
);
