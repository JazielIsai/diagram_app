import { useEffect, useRef } from 'react';
import { MarkerType } from '@xyflow/react';
import { COLORS, EDGE_COLOR, SHAPES } from '../helpers/shapes';
import { Link } from '../router';
import { IS_TOUCH } from '../hooks/useDoubleTap';
import { GuideLink } from './SaveNotice';

const EDGE_TYPES = {
    smoothstep: 'Escalonada',
    default: 'Curva',
    straight: 'Recta',
};

const TouchShortcuts = () => (
    <div className="panel__section">
        <h2 className="panel__title">Cómo usar</h2>
        <ul className="panel__help">
            <li><b>Toca dos veces</b> el lienzo para crear un nodo, o un nodo para editar su texto</li>
            <li>Toca un nodo y <b>arrastra desde un punto azul</b> para conectar (o toca un punto y luego otro)</li>
            <li>Toca un nodo y usa los botones <b>＋</b> para crear otro ya conectado</li>
            <li><b>✎ Escribir</b>: escribe una lista y se convierte en diagrama</li>
            <li>Toca un nodo o una conexión para cambiar color, texto o borrarlo</li>
        </ul>
        <p className="panel__muted">
            Se guarda solo en este celular. Usa <b>Guardar archivo</b> para no perderlo.{' '}
            <GuideLink className="link">Ver guía</GuideLink>
        </p>
    </div>
);

const Shortcuts = () => IS_TOUCH ? <TouchShortcuts /> : (
    <div className="panel__section">
        <h2 className="panel__title">Cómo usar</h2>
        <ul className="panel__help">
            <li><b>✎ Escribir</b>: escribe una lista o un flujo y se arma solo</li>
            <li>Botones <b>＋</b> del nodo seleccionado: nodo conectado</li>
            <li><kbd>Tab</kbd> hijo · <kbd>Enter</kbd> hermano · <kbd>F2</kbd> editar</li>
            <li><b>⇣ Ordenar</b>: acomoda todo automáticamente</li>
            <li><b>Doble clic</b> en el lienzo: crear nodo</li>
            <li><b>Doble clic</b> en un nodo: editar texto</li>
            <li>Arrastra desde un <b>punto</b> del borde para conectar</li>
            <li><b>Doble clic</b> en una conexión: ponerle texto</li>
            <li><b>Shift + arrastrar</b>: seleccionar varios</li>
            <li><kbd>Supr</kbd> / <kbd>⌫</kbd>: borrar</li>
            <li><kbd>Ctrl</kbd>+<kbd>Z</kbd> deshacer · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> rehacer</li>
            <li><kbd>Ctrl</kbd>+<kbd>D</kbd>: duplicar selección</li>
            <li><kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>X</kbd> / <kbd>V</kbd>: copiar, cortar y pegar (también entre pestañas)</li>
        </ul>
        <p className="panel__muted">
            Se guarda solo en este navegador. Para seguir en otro momento o en otra computadora, usa{' '}
            <b>Guardar archivo</b> y después <b>Abrir archivo</b>.{' '}
            <GuideLink className="link">Ver guía</GuideLink> · <Link to="/privacidad">Privacidad</Link>
        </p>
    </div>
);

const ColorPicker = ({ value, onChange }) => (
    <div className="swatches">
        {Object.entries(COLORS).map(([key, c]) => (
            <button
                key={key}
                className={`swatch ${value === key ? 'swatch--active' : ''}`}
                style={{ background: c.fill, borderColor: c.stroke }}
                onClick={() => onChange(key)}
                title={key}
                aria-label={`Color ${key}`}
            />
        ))}
    </div>
);

export const PropertiesPanel = ({
    selectedNodes,
    selectedEdges,
    updateNodesData,
    updateEdges,
    snapshot,
    onDelete,
    onDuplicate,
    focusEdgeLabel,
}) => {
    const edgeLabelRef = useRef(null);

    useEffect(() => {
        if (focusEdgeLabel) edgeLabelRef.current?.select();
    }, [focusEdgeLabel]);

    const total = selectedNodes.length + selectedEdges.length;
    if (total === 0) {
        return (
            <aside className="panel panel--empty">
                <Shortcuts />
            </aside>
        );
    }

    const node = selectedNodes.length === 1 && selectedEdges.length === 0 ? selectedNodes[0] : null;
    const edge = selectedEdges.length === 1 && selectedNodes.length === 0 ? selectedEdges[0] : null;
    const nodeIds = selectedNodes.map((n) => n.id);
    const edgeIds = selectedEdges.map((e) => e.id);

    const setNodeData = (patch) => {
        snapshot();
        updateNodesData(nodeIds, patch);
    };
    const setEdge = (fn) => {
        snapshot();
        updateEdges(edgeIds, fn);
    };

    return (
        <aside className="panel">
            {node && (
                <div className="panel__section">
                    <h2 className="panel__title">Nodo</h2>
                    <label className="field">
                        <span>Texto</span>
                        <textarea
                            rows={3}
                            value={node.data.label}
                            onFocus={snapshot}
                            onChange={(e) => updateNodesData(nodeIds, { label: e.target.value })}
                        />
                    </label>
                    <label className="field">
                        <span>Forma</span>
                        <select value={node.data.shape} onChange={(e) => setNodeData({ shape: e.target.value })}>
                            {Object.entries(SHAPES).map(([key, s]) => (
                                <option key={key} value={key}>{s.label}</option>
                            ))}
                        </select>
                    </label>
                </div>
            )}

            {selectedNodes.length > 0 && (
                <div className="panel__section">
                    <h2 className="panel__title">
                        {selectedNodes.length > 1 ? `${selectedNodes.length} nodos` : 'Color'}
                    </h2>
                    <ColorPicker
                        value={node?.data.color}
                        onChange={(color) => setNodeData({ color })}
                    />
                </div>
            )}

            {edge && (
                <div className="panel__section">
                    <h2 className="panel__title">Conexión</h2>
                    <label className="field">
                        <span>Texto</span>
                        <input
                            ref={edgeLabelRef}
                            value={edge.label ?? ''}
                            placeholder="p. ej. «es parte de», «Sí», «No»"
                            onFocus={snapshot}
                            onChange={(e) => updateEdges(edgeIds, (ed) => ({ ...ed, label: e.target.value }))}
                        />
                    </label>
                    <label className="field">
                        <span>Tipo de línea</span>
                        <select
                            value={edge.type ?? 'default'}
                            onChange={(e) => setEdge((ed) => ({ ...ed, type: e.target.value }))}
                        >
                            {Object.entries(EDGE_TYPES).map(([key, label]) => (
                                <option key={key} value={key}>{label}</option>
                            ))}
                        </select>
                    </label>
                    <label className="check">
                        <input
                            type="checkbox"
                            checked={Boolean(edge.markerEnd)}
                            onChange={(e) =>
                                setEdge((ed) => ({
                                    ...ed,
                                    markerEnd: e.target.checked
                                        ? { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
                                        : undefined,
                                }))
                            }
                        />
                        Flecha al final
                    </label>
                    <label className="check">
                        <input
                            type="checkbox"
                            checked={Boolean(edge.style?.strokeDasharray)}
                            onChange={(e) =>
                                setEdge((ed) => ({
                                    ...ed,
                                    style: { ...ed.style, strokeDasharray: e.target.checked ? '6 4' : undefined },
                                }))
                            }
                        />
                        Punteada
                    </label>
                    <label className="check">
                        <input
                            type="checkbox"
                            checked={Boolean(edge.animated)}
                            onChange={(e) => setEdge((ed) => ({ ...ed, animated: e.target.checked }))}
                        />
                        Animada
                    </label>
                </div>
            )}

            <div className="panel__section panel__actions">
                {selectedNodes.length > 0 && (
                    <button className="btn" onClick={onDuplicate}>Duplicar</button>
                )}
                <button className="btn btn--danger" onClick={onDelete}>
                    Borrar{total > 1 ? ` (${total})` : ''}
                </button>
            </div>
        </aside>
    );
};
