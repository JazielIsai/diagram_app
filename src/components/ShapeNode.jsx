import { memo, useEffect, useRef, useState } from 'react';
import { Handle, NodeResizer, Position, useReactFlow } from '@xyflow/react';
import { COLORS } from '../helpers/shapes';
import { useEditor } from './EditorContext';
import { useDoubleTap, wasRecentDoubleTap } from '../hooks/useDoubleTap';

const HANDLES = [
    { id: 't', position: Position.Top },
    { id: 'r', position: Position.Right },
    { id: 'b', position: Position.Bottom },
    { id: 'l', position: Position.Left },
];

function ShapeNode({ id, data, selected }) {
    const { updateNodeData } = useReactFlow();
    const { snapshot } = useEditor();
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

            {HANDLES.map((h) => (
                <Handle key={h.id} id={h.id} type="source" position={h.position} />
            ))}
        </div>
    );
}

export default memo(ShapeNode);
