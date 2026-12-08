import { useEffect, useRef, useState } from 'react';

const OPTIONS = [
    { format: 'png', title: 'Imagen PNG', hint: 'Para presentaciones, documentos o WhatsApp' },
    { format: 'pdf', title: 'PDF tamaño carta', hint: 'Listo para imprimir o entregar' },
    { format: 'svg', title: 'SVG vectorial', hint: 'Para editar en Figma, Illustrator, Inkscape o Canva' },
];

/**
 * Botón "⤓ Descargar" con un menú de formatos.
 * El menú usa posición fija para no quedar recortado en la barra deslizable del celular.
 */
export const DownloadMenu = ({ onExport }) => {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => {
            if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setOpen(false);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setOpen(false);
                btnRef.current?.focus();
            }
        };
        const close = () => setOpen(false);
        document.addEventListener('pointerdown', onDown);
        document.addEventListener('keydown', onKey);
        window.addEventListener('resize', close);
        menuRef.current?.querySelector('button')?.focus();
        return () => {
            document.removeEventListener('pointerdown', onDown);
            document.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', close);
        };
    }, [open]);

    const toggle = () => {
        if (!open) {
            const r = btnRef.current.getBoundingClientRect();
            const width = 290;
            setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8)), width });
        }
        setOpen((o) => !o);
    };

    const choose = (format) => {
        setOpen(false);
        onExport(format);
    };

    return (
        <>
            <button
                ref={btnRef}
                className="btn btn--primary"
                onClick={toggle}
                aria-haspopup="menu"
                aria-expanded={open}
                title="Descargar como imagen, PDF o SVG"
            >
                ⤓ Descargar <span aria-hidden>▾</span>
            </button>
            {open && pos && (
                <div ref={menuRef} className="menu" role="menu" style={{ top: pos.top, left: pos.left, width: pos.width }}>
                    {OPTIONS.map((o) => (
                        <button key={o.format} type="button" role="menuitem" className="menu__item" onClick={() => choose(o.format)}>
                            <span className="menu__badge">{o.format.toUpperCase()}</span>
                            <span>
                                <b>{o.title}</b>
                                <small>{o.hint}</small>
                            </span>
                        </button>
                    ))}
                    <p className="menu__note">Para seguir editando después, usa <b>Guardar archivo</b>.</p>
                </div>
            )}
        </>
    );
};
