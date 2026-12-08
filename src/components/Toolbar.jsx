import { useRef } from 'react';
import { SHAPES } from '../helpers/shapes';
import { Link } from '../router';
import { DonateButton } from './DonateButton';
import { GuideLink } from './SaveNotice';

const ShapeIcon = ({ shape }) => {
    const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 };
    return (
        <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden>
            {shape === 'process' && <rect x="2" y="3" width="18" height="10" rx="1.5" {...common} />}
            {shape === 'decision' && <polygon points="11,1 21,8 11,15 1,8" {...common} />}
            {shape === 'terminal' && <rect x="2" y="3" width="18" height="10" rx="5" {...common} />}
            {shape === 'concept' && <ellipse cx="11" cy="8" rx="9.5" ry="6" {...common} />}
            {shape === 'note' && <path d="M3 2h12l4 4v8H3z M15 2v4h4" {...common} />}
        </svg>
    );
};

export const Toolbar = ({
    onAdd,
    onUndo,
    onRedo,
    canUndo,
    canRedo,
    onOpenTemplates,
    onOpenText,
    onAutoLayout,
    hasNodes,
    onClear,
    onExportPng,
    onExportPdf,
    onExportJson,
    onImport,
    unsaved,
    theme,
    onToggleTheme,
}) => {
    const fileRef = useRef(null);

    const onDragStart = (e, shape) => {
        e.dataTransfer.setData('application/x-diagram-shape', shape);
        e.dataTransfer.effectAllowed = 'move';
    };

    return (
        <header className="toolbar">
            <h1 className="toolbar__title">
                <Link to="/" title="Ir a la página de inicio"><img src="/favicon.svg" alt="" width="24" height="24" /><span className="btn__text">Diagramas</span></Link>
            </h1>

            <div className="toolbar__group" role="group" aria-label="Formas">
                {Object.entries(SHAPES).map(([key, def]) => (
                    <button
                        key={key}
                        className="btn"
                        draggable
                        onDragStart={(e) => onDragStart(e, key)}
                        onClick={() => onAdd(key)}
                        title={`Agregar ${def.label} (o arrástralo al lienzo)`}
                    >
                        <ShapeIcon shape={key} />
                        <span className="btn__text btn__text--shape">{def.label}</span>
                    </button>
                ))}
            </div>

            <div className="toolbar__group">
                <button className="btn btn--accent" onClick={onOpenText} title="Escribe una lista o un flujo y se convierte en diagrama">
                    ✎ <span className="btn__text">Escribir</span>
                </button>
                <button
                    className="btn"
                    onClick={() => onAutoLayout('TB')}
                    disabled={!hasNodes}
                    title="Ordenar automáticamente de arriba hacia abajo"
                    aria-label="Ordenar de arriba hacia abajo"
                >
                    ⇣ <span className="btn__text btn__text--compact">Ordenar</span>
                </button>
                <button
                    className="btn"
                    onClick={() => onAutoLayout('LR')}
                    disabled={!hasNodes}
                    title="Ordenar automáticamente de izquierda a derecha"
                    aria-label="Ordenar de izquierda a derecha"
                >
                    ⇢
                </button>
            </div>

            <div className="toolbar__group">
                <button className="btn" onClick={onUndo} disabled={!canUndo} title="Deshacer (Ctrl+Z)" aria-label="Deshacer">↶</button>
                <button className="btn" onClick={onRedo} disabled={!canRedo} title="Rehacer (Ctrl+Shift+Z)" aria-label="Rehacer">↷</button>
            </div>

            <div className="toolbar__group toolbar__group--end">
                <button className="btn" onClick={onOpenTemplates} title="Empezar desde una plantilla">
                    Plantillas
                </button>
                <button className="btn" onClick={onClear} title="Empezar un diagrama vacío">Nuevo</button>
                <button className="btn" onClick={() => fileRef.current?.click()} title="Abrir un diagrama que guardaste antes (.json)">
                    Abrir archivo
                </button>
                <button
                    className={`btn btn--save ${unsaved ? 'btn--save-pending' : ''}`}
                    onClick={onExportJson}
                    title={unsaved ? 'Tienes cambios que solo están en este navegador. Guárdalos en un archivo .json para seguir después.' : 'Guardar en un archivo .json para seguir después'}
                >
                    {unsaved && <span className="btn__dot" aria-hidden />}
                    Guardar archivo
                </button>
                <button className="btn btn--primary" onClick={onExportPng} title="Descargar imagen PNG">⤓ PNG</button>
                <button className="btn btn--primary-outline" onClick={onExportPdf} title="Descargar PDF tamaño carta, listo para imprimir">⤓ PDF</button>
                <button
                    className="btn btn--icon"
                    onClick={onToggleTheme}
                    title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                    aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                >
                    {theme === 'dark' ? '☀' : '☾'}
                </button>
                <GuideLink />
                <DonateButton />
                <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    hidden
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImport(file);
                        e.target.value = '';
                    }}
                />
            </div>
        </header>
    );
};
