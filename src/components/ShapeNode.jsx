import { memo, useEffect, useRef, useState } from 'react';
import { Handle, NodeResizer, NodeToolbar, Position, useReactFlow } from '@xyflow/react';
import { COLORS } from '../helpers/shapes';
import { useEditor } from './EditorContext';
import { useDoubleTap, wasRecentDoubleTap } from '../hooks/useDoubleTap';

// Botones ＋ para crear un nodo conectado en cada dirección.
const QUICK_ADD = [
    { side: 'right', position: Position.Right, label: 'a la derecha' },
    { side: 'bottom', position: Position.Bottom, label: 'abajo' },
    { side: 'left', position: Position.Left, label: 'a la izquierda' },
    { side: 'top', position: Position.Top, label: 'arriba' },
];

const HANDLES = [
    { id: 't', position: Position.Top },
    { id: 'r', position: Position.Right },
    { id: 'b', position: Position.Bottom },
    { id: 'l', position: Position.Left },
];

function ShapeNode({ id, data, selected, dragging }) {
    const { updateNodeData } = useReactFlow();
    const { snapshot, addConnected } = useEditor();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(data.label);
    const inputRef = useRef(null);

    const shape = data.shape ?? 'process';
    const color = COLORS[data.color] ?? COLORS.blue;

    useEffect(() => {
        if (editing) inputRef.current?.select();
    }, [editing]);

    const startEditing = () => {
        setDraft(data.label);
        setEditing(true);
    };
    const onDoubleTap = useDoubleTap(() => !editing && startEditing());

    // Pedido de edición desde fuera (nodo recién creado con ＋/Tab/Enter, o la tecla F2).
    useEffect(() => {
        if (!data.editRequest) return;
        setDraft(data.label);
        setEditing(true);
        updateNodeData(id, { editRequest: undefined });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.editRequest]);

    const commit = () => {
        setEditing(false);
        if (draft !== data.label) {
            snapshot();
            updateNodeData(id, { label: draft });
        }
    };

    const onKeyDown = (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            commit();
        } else if (e.key === 'Tab') {
            // Tab mientras escribes: guarda y crea un nodo conectado (como en un mapa mental).
            e.preventDefault();
            commit();
            setTimeout(() => addConnected(id, e.shiftKey ? 'left' : 'right'), 0);
        } else if (e.key === 'Escape') {
            setEditing(false);
        }
    };

    return (
        <div
            className={`shape shape--${shape}`}
            style={{ '--fill': color.fill, '--stroke': color.stroke }}
            onDoubleClick={() => !wasRecentDoubleTap() && startEditing()}
            onPointerUp={onDoubleTap}
        >
            <NodeResizer isVisible={Boolean(selected)} minWidth={60} minHeight={36} onResizeStart={snapshot} />

            {shape === 'decision' && (
                <svg className="shape__bg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                    <polygon points="50,1 99,50 50,99 1,50" vectorEffect="non-scaling-stroke" />
                </svg>
            )}

            {editing ? (
                <textarea
                    ref={inputRef}
                    className="shape__input nodrag nowheel"
                    value={draft}
                    autoFocus
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={commit}
                    onKeyDown={onKeyDown}
                />
            ) : (
                <div className="shape__label">
                    {data.label || <span className="shape__placeholder">Doble clic para escribir</span>}
                </div>
            )}

            {!editing &&
                !dragging &&
                QUICK_ADD.map((q) => (
                    <NodeToolbar key={q.side} position={q.position} offset={16}>
                        <button
                            type="button"
                            className="quick-add nodrag"
                            onClick={() => addConnected(id, q.side)}
                            title={`Agregar un nodo conectado ${q.label}`}
                            aria-label={`Agregar un nodo conectado ${q.label}`}
                        >
                            +
                        </button>
                    </NodeToolbar>
                ))}

            {HANDLES.map((h) => (
                <Handle key={h.id} id={h.id} type="source" position={h.position} />
            ))}
        </div>
    );
}

export default memo(ShapeNode);
