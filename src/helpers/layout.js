// Utilidades de posición: encontrar lugares libres y acomodar nodos conectados.

const GAP = 30;

export const sizeOf = (n) => ({
    width: n.measured?.width ?? n.width ?? 150,
    height: n.measured?.height ?? n.height ?? 60,
});

/** ¿Un nodo de tamaño `size` centrado en (cx, cy) chocaría con alguno de `nodes`? */
export const overlapsAny = (cx, cy, size, nodes, gap = GAP) =>
    nodes.some((n) => {
        const { width: w, height: h } = sizeOf(n);
        return (
            Math.abs(cx - (n.position.x + w / 2)) < (w + size.width) / 2 + gap / 2 &&
            Math.abs(cy - (n.position.y + h / 2)) < (h + size.height) / 2 + gap / 2
        );
    });

// Busca un lugar libre cerca de `center` (en espiral) para que el nodo nuevo no tape a otro.
const SPIRAL = [[0, 0], [0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2], [2, 0], [0, -2], [-2, 0]];
export const findFreeSpot = (center, size, nodes) => {
    for (const [dx, dy] of SPIRAL) {
        const cx = center.x + dx * (size.width + GAP);
        const cy = center.y + dy * (size.height + GAP);
        if (!overlapsAny(cx, cy, size, nodes)) return { x: cx, y: cy };
    }
    return { x: center.x + 24, y: center.y + 24 };
};

export const SIDES = {
    right: { handle: 'r', opposite: 'l' },
    left: { handle: 'l', opposite: 'r' },
    bottom: { handle: 'b', opposite: 't' },
    top: { handle: 't', opposite: 'b' },
};

export const sideFromHandle = (handle) =>
    Object.keys(SIDES).find((s) => SIDES[s].handle === handle) ?? 'right';

/**
 * Centro para un nodo nuevo conectado a `source` por el lado `side`.
 * Si ese lugar está ocupado (por ejemplo, por un hermano), se recorre hacia los lados.
 */
export const placeConnected = (source, side, size, nodes) => {
    const s = sizeOf(source);
    const sx = source.position.x + s.width / 2;
    const sy = source.position.y + s.height / 2;
    const horizontal = side === 'right' || side === 'left';
    const dir = side === 'right' || side === 'bottom' ? 1 : -1;

    const base = horizontal
        ? { x: sx + dir * (s.width / 2 + 70 + size.width / 2), y: sy }
        : { x: sx, y: sy + dir * (s.height / 2 + 60 + size.height / 2) };

    const step = horizontal ? size.height + GAP : size.width + GAP;
    const others = nodes.filter((n) => n.id !== source.id);
    // 0, +1, -1, +2, -2 … (primero hacia abajo/derecha, como una lista de hermanos)
    for (let k = 0; k < 12; k++) {
        const offset = (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2) * step;
        const c = horizontal ? { x: base.x, y: base.y + offset } : { x: base.x + offset, y: base.y };
        if (!overlapsAny(c.x, c.y, size, others)) return c;
    }
    return base;
};
