import { useEffect, useRef, useState } from 'react';
import { autoLayout } from '../helpers/autoLayout';
import { parseDiagramText, TEXT_EXAMPLES } from '../helpers/textToDiagram';
import { Thumbnail } from './TemplateGallery';

const DRAFT_KEY = 'diagram-app:text-draft';
const DIRECTIONS = { auto: 'Automática', TB: 'De arriba hacia abajo', LR: 'De izquierda a derecha' };

const readDraft = () => {
    try {
        return localStorage.getItem(DRAFT_KEY) ?? '';
    } catch {
        return '';
    }
};
const saveDraft = (text) => {
    try {
        localStorage.setItem(DRAFT_KEY, text);
    } catch {
        // sin almacenamiento: el borrador solo vive mientras la ventana está abierta
    }
};

/**
 * Ventana "Escribir como lista": el usuario escribe texto y ve el diagrama al instante.
 * onApply({ nodes, edges }, 'replace' | 'append')
 */
export const TextDiagramDialog = ({ open, onClose, onApply, canAppend }) => {
    const [text, setText] = useState(readDraft);
    const [direction, setDirection] = useState('auto');
    const [preview, setPreview] = useState(null);
    const textRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        textRef.current?.focus();
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    // Vista previa con un pequeño retraso para no recalcular en cada tecla.
    useEffect(() => {
        if (!open) return;
        saveDraft(text);
        let cancelled = false;
        const t = setTimeout(async () => {
            const parsed = parseDiagramText(text);
            if (parsed.nodes.length === 0) {
                if (!cancelled) setPreview(null);
                return;
            }
            const dir = direction === 'auto' ? parsed.direction : direction;
            const laid = await autoLayout(parsed.nodes, parsed.edges, dir);
            if (!cancelled) setPreview({ ...laid, truncated: parsed.truncated, isFlow: parsed.isFlow });
        }, 200);
        return () => {
            cancelled = true;
            clearTimeout(t);
        };
    }, [text, direction, open]);

    if (!open) return null;

    const loadExample = (ex) => {
        setText(TEXT_EXAMPLES[ex].text);
        setDirection(ex === 'org' ? 'TB' : 'auto');
    };

    const apply = (mode) => preview && onApply({ nodes: preview.nodes, edges: preview.edges }, mode);

    const onKeyDown = (e) => {
        // Tab inserta sangría en lugar de salir del cuadro de texto
        if (e.key === 'Tab') {
            e.preventDefault();
            const el = e.target;
            const { selectionStart: s, selectionEnd: end, value } = el;
            const lineStart = value.lastIndexOf('\n', s - 1) + 1;
            if (e.shiftKey) {
                if (value.slice(lineStart, lineStart + 2) === '  ') {
                    const next = value.slice(0, lineStart) + value.slice(lineStart + 2);
                    setText(next);
                    requestAnimationFrame(() => el.setSelectionRange(Math.max(lineStart, s - 2), Math.max(lineStart, end - 2)));
                }
            } else {
                const next = `${value.slice(0, s)}  ${value.slice(end)}`;
                setText(next);
                requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
            }
        } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            apply('replace');
        }
    };

    return (
        <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal__dialog textdlg" role="dialog" aria-modal="true" aria-labelledby="textdlg-title">
                <div className="modal__header">
                    <h2 id="textdlg-title">Escribir como lista</h2>
                    <button className="btn" onClick={onClose} aria-label="Cerrar">✕</button>
                </div>

                <div className="textdlg__body">
                    <div className="textdlg__editor">
                        <div className="textdlg__examples">
                            <span>Ejemplos:</span>
                            {Object.entries(TEXT_EXAMPLES).map(([key, ex]) => (
                                <button key={key} type="button" className="btn btn--sm" onClick={() => loadExample(key)}>
                                    {ex.label}
                                </button>
                            ))}
                        </div>
                        <textarea
                            ref={textRef}
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            onKeyDown={onKeyDown}
                            spellCheck
                            placeholder={'Escribe una idea por línea…\n\nTema principal\n  Idea 1\n    Detalle\n  Idea 2\n\no usa flechas para un flujo:\nInicio -> Paso 1 -> ¿Listo?'}
                            aria-label="Texto del diagrama"
                        />
                        <details className="textdlg__help">
                            <summary>¿Cómo se escribe?</summary>
                            <ul>
                                <li><b>Sangría</b> (espacios o Tab) = una idea dentro de otra → mapa mental u organigrama.</li>
                                <li><code>A -&gt; B -&gt; C</code> = flujo con flechas.</li>
                                <li><code>¿Aprobado? -&gt; Enviar : Sí</code> = texto en la conexión.</li>
                                <li>Termina en <b>?</b> = rombo de decisión. Empieza con <b>Inicio</b> o <b>Fin</b> = forma de inicio/fin.</li>
                                <li>En los flujos, repetir un texto conecta con el mismo nodo (para unir ramas).</li>
                            </ul>
                        </details>
                    </div>

                    <div className="textdlg__preview">
                        <div className="textdlg__previewbar">
                            <span>Vista previa</span>
                            <label>
                                Dirección{' '}
                                <select value={direction} onChange={(e) => setDirection(e.target.value)}>
                                    {Object.entries(DIRECTIONS).map(([k, l]) => (
                                        <option key={k} value={k}>{l}</option>
                                    ))}
                                </select>
                            </label>
                        </div>
                        {preview ? (
                            <Thumbnail nodes={preview.nodes} edges={preview.edges} showLabels />
                        ) : (
                            <p className="textdlg__empty">Escribe algo o elige un ejemplo para ver tu diagrama aquí.</p>
                        )}
                        {preview && (
                            <p className="textdlg__stats">
                                {preview.nodes.length} nodos · {preview.edges.length} conexiones
                                {preview.truncated && ' · se usaron solo los primeros 150 nodos'}
                            </p>
                        )}
                    </div>
                </div>

                <div className="textdlg__actions">
                    <span className="textdlg__hint">Podrás editar todo después.</span>
                    {canAppend && (
                        <button className="btn" disabled={!preview} onClick={() => apply('append')}>
                            Agregar al diagrama
                        </button>
                    )}
                    <button className="btn btn--primary" disabled={!preview} onClick={() => apply('replace')} title="Ctrl+Enter">
                        Crear diagrama
                    </button>
                </div>
            </div>
        </div>
    );
};
