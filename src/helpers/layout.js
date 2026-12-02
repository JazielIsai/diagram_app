// Busca un lugar libre cerca de `center` (en espiral) para que el nodo nuevo no tape a otro.
const SPIRAL = [[0, 0], [0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2], [2, 0], [0, -2], [-2, 0]];
export const findFreeSpot = (center, size, nodes) => {
    const gap = 30;
    const overlaps = (cx, cy) =>
        nodes.some((n) => {
            const w = n.measured?.width ?? n.width ?? 150;
            const h = n.measured?.height ?? n.height ?? 60;
            return (
                Math.abs(cx - (n.position.x + w / 2)) < (w + size.width) / 2 + gap / 2 &&
                Math.abs(cy - (n.position.y + h / 2)) < (h + size.height) / 2 + gap / 2
            );
        });
    for (const [dx, dy] of SPIRAL) {
        const cx = center.x + dx * (size.width + gap);
        const cy = center.y + dy * (size.height + gap);
        if (!overlaps(cx, cy)) return { x: cx, y: cy };
    }
    return { x: center.x + 24, y: center.y + 24 };
};
