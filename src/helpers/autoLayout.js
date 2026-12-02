// Acomodo automático con dagre (se carga solo cuando se usa, para no hacer más lenta la primera carga).
import { sizeOf } from './layout';

let dagrePromise = null;
const loadDagre = () => (dagrePromise ??= import('@dagrejs/dagre').then((m) => m.default ?? m));

const SPACING = {
    TB: { nodesep: 50, ranksep: 70 },
    LR: { nodesep: 24, ranksep: 90 },
};

// Elige los puntos de conexión según dónde quedó cada nodo.
const handlesBetween = (s, t, direction) => {
    if (!s || !t) return {};
    const a = sizeOf(s);
    const b = sizeOf(t);
    const dx = t.position.x + b.width / 2 - (s.position.x + a.width / 2);
    const dy = t.position.y + b.height / 2 - (s.position.y + a.height / 2);

    if (direction === 'TB') {
        if (dy > a.height / 2) return { sourceHandle: 'b', targetHandle: 't' };
        if (dy < -a.height / 2) return { sourceHandle: 'r', targetHandle: 'r' }; // regreso: rodea por un lado
        return dx >= 0 ? { sourceHandle: 'r', targetHandle: 'l' } : { sourceHandle: 'l', targetHandle: 'r' };
    }
    if (dx > a.width / 2) return { sourceHandle: 'r', targetHandle: 'l' };
    if (dx < -a.width / 2) return { sourceHandle: 'b', targetHandle: 'b' };
    return dy >= 0 ? { sourceHandle: 'b', targetHandle: 't' } : { sourceHandle: 't', targetHandle: 'b' };
};

/** Versión síncrona (recibe dagre ya cargado). Útil para pruebas. */
export const layoutWith = (dagre, nodes, edges, direction = 'TB') => {
    const g = new dagre.graphlib.Graph();
    g.setGraph({ rankdir: direction, ...SPACING[direction], marginx: 20, marginy: 20 });
    g.setDefaultEdgeLabel(() => ({}));

    nodes.forEach((n) => g.setNode(n.id, sizeOf(n)));
    edges.forEach((e) => {
        if (e.source !== e.target && g.hasNode(e.source) && g.hasNode(e.target)) g.setEdge(e.source, e.target);
    });
    dagre.layout(g);

    const laidNodes = nodes.map((n) => {
        const p = g.node(n.id);
        const { width, height } = sizeOf(n);
        return { ...n, position: { x: Math.round(p.x - width / 2), y: Math.round(p.y - height / 2) } };
    });
    const byId = new Map(laidNodes.map((n) => [n.id, n]));
    const laidEdges = edges.map((e) => ({ ...e, ...handlesBetween(byId.get(e.source), byId.get(e.target), direction) }));
    return { nodes: laidNodes, edges: laidEdges };
};

/** Acomoda el diagrama. `direction`: 'TB' (de arriba hacia abajo) o 'LR' (de izquierda a derecha). */
export const autoLayout = async (nodes, edges, direction = 'TB') =>
    layoutWith(await loadDagre(), nodes, edges, direction);
