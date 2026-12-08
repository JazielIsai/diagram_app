// Copiar y pegar nodos. El contenido viaja como texto JSON con una marca propia,
// así funciona entre pestañas (portapapeles del sistema) y no se confunde con texto normal.
import { serialize } from './storage';
import { uid } from './shapes';

export const CLIP_TYPE = 'diagramas/portapapeles@1';
export const PASTE_OFFSET = 40;

/** Arma el contenido a copiar: los nodos dados y solo las conexiones entre ellos. */
export const buildClip = (nodes, edges) => {
    const ids = new Set(nodes.map((n) => n.id));
    const inner = edges.filter((e) => ids.has(e.source) && ids.has(e.target));
    const clean = serialize(nodes, inner);
    return { type: CLIP_TYPE, nodes: clean.nodes, edges: clean.edges };
};

export const clipToText = (clip) => JSON.stringify(clip);

/** Devuelve el contenido copiado si el texto viene de esta app; si no, null. */
export const parseClip = (text) => {
    if (!text || text[0] !== '{') return null;
    try {
        const data = JSON.parse(text);
        if (data?.type === CLIP_TYPE && Array.isArray(data.nodes) && Array.isArray(data.edges)) return data;
    } catch {
        // no es nuestro formato
    }
    return null;
};

/** Crea copias con IDs nuevos, desplazadas `offset` px, listas para agregarse al diagrama. */
export const instantiateClip = (clip, offset) => {
    const idMap = new Map(clip.nodes.map((n) => [n.id, uid('n')]));
    const nodes = clip.nodes.map((n) => ({
        ...n,
        id: idMap.get(n.id),
        position: { x: n.position.x + offset, y: n.position.y + offset },
        data: { ...n.data },
        selected: true,
    }));
    const edges = clip.edges
        .filter((e) => idMap.has(e.source) && idMap.has(e.target))
        .map((e) => ({ ...e, id: uid('e'), source: idMap.get(e.source), target: idMap.get(e.target), selected: false }));
    return { nodes, edges };
};
