import { useEffect } from 'react';
import { COLORS, EDGE_COLOR } from '../helpers/shapes';
import { TEMPLATE_NICHES, TEMPLATES } from '../helpers/templates';

// Dibuja una vista previa simplificada de la plantilla en SVG.
export const Thumbnail = ({ nodes, edges, showLabels = false }) => {
    const sw = showLabels ? 2 : 4;
    if (nodes.length === 0) {
        return (
            <svg className="gallery__thumb" viewBox="0 0 160 100" aria-hidden>
                <text x="80" y="55" textAnchor="middle" fontSize="28" fill={EDGE_COLOR}>+</text>
            </svg>
        );
    }

    const pad = 30;
    const xs = nodes.flatMap((n) => [n.position.x, n.position.x + n.width]);
    const ys = nodes.flatMap((n) => [n.position.y, n.position.y + n.height]);
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    const w = Math.max(...xs) + pad - minX;
    const h = Math.max(...ys) + pad - minY;
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const center = (n) => [n.position.x + n.width / 2, n.position.y + n.height / 2];

    return (
        <svg className="gallery__thumb" viewBox={`${minX} ${minY} ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
            {edges.map((e) => {
                const s = byId.get(e.source);
                const t = byId.get(e.target);
                if (!s || !t) return null;
                const [x1, y1] = center(s);
                const [x2, y2] = center(t);
                return <line key={e.id} x1={x1} y1={y1} x2={x2} y2={y2} stroke={EDGE_COLOR} strokeWidth={sw} />;
            })}
            {nodes.map((n) => {
                const { x, y } = n.position;
                const c = COLORS[n.data.color] ?? COLORS.blue;
                const props = { fill: c.fill, stroke: c.stroke, strokeWidth: sw };
                switch (n.data.shape) {
                    case 'decision':
                        return (
                            <polygon
                                key={n.id}
                                points={`${x + n.width / 2},${y} ${x + n.width},${y + n.height / 2} ${x + n.width / 2},${y + n.height} ${x},${y + n.height / 2}`}
                                {...props}
                            />
                        );
                    case 'concept':
                        return <ellipse key={n.id} cx={x + n.width / 2} cy={y + n.height / 2} rx={n.width / 2} ry={n.height / 2} {...props} />;
                    case 'terminal':
                        return <rect key={n.id} x={x} y={y} width={n.width} height={n.height} rx={n.height / 2} {...props} />;
                    case 'note':
                        return <rect key={n.id} x={x} y={y} width={n.width} height={n.height} rx={4} fill={c.fill} />;
                    default:
                        return <rect key={n.id} x={x} y={y} width={n.width} height={n.height} rx={8} {...props} />;
                }
            })}
            {showLabels &&
                nodes.map((n) => (
                    <text
                        key={`t_${n.id}`}
                        x={n.position.x + n.width / 2}
                        y={n.position.y + n.height / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={14}
                        fill="#1e293b"
                    >
                        {n.data.label.split('\n')[0]}
                    </text>
                ))}
        </svg>
    );
};

export const TemplateGallery = ({ open, onClose, onSelect }) => {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="gallery-title">
                <div className="modal__header">
                    <h2 id="gallery-title">Elige una plantilla</h2>
                    <button className="btn" onClick={onClose} aria-label="Cerrar">✕</button>
                </div>
                <div className="gallery-sections">
                    <nav className="gallery-niches" aria-label="Ir a un nicho">
                        {TEMPLATE_NICHES.map((niche) => (
                            <a key={niche.id} href={`#gallery-${niche.id}`}>{niche.label}</a>
                        ))}
                    </nav>
                    <div className="gallery">
                        <button className="gallery__card" onClick={() => onSelect('blank')}>
                            <Thumbnail nodes={[]} edges={[]} />
                            <span className="gallery__name">En blanco</span>
                            <span className="gallery__desc">Empieza desde cero.</span>
                        </button>
                    </div>
                    {TEMPLATE_NICHES.map((niche) => (
                        <section className="gallery-section" key={niche.id} aria-labelledby={`gallery-${niche.id}`}>
                            <h3 id={`gallery-${niche.id}`}>{niche.label}</h3>
                            <div className="gallery">
                                {Object.entries(TEMPLATES).filter(([, t]) => t.niche === niche.id).map(([key, t]) => (
                                    <button key={key} className="gallery__card" onClick={() => onSelect(key)}>
                                        <Thumbnail nodes={t.nodes} edges={t.edges} />
                                        <span className="gallery__name">{t.label}</span>
                                        <span className="gallery__desc">{t.description}</span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
};
