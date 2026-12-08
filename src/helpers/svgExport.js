// Exporta el diagrama como SVG vectorial "limpio": figuras, líneas y textos editables
// (abre bien en Figma, Illustrator, Inkscape, Canva, Word…). No usa HTML incrustado.
import { COLORS, EDGE_COLOR } from './shapes';
import { sizeOf } from './layout';

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const NODE_FONT_SIZE = 14;
const LINE_HEIGHT = 18;
const LABEL_FONT_SIZE = 12;

const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n) => Math.round(n * 100) / 100;

/** Parte un texto en líneas que quepan en `maxWidth` (respeta los saltos de línea del usuario). */
export const wrapText = (text, maxWidth, measure) => {
    const lines = [];
    for (const para of String(text ?? '').split('\n')) {
        const words = para.split(/\s+/).filter(Boolean);
        if (words.length === 0) {
            lines.push('');
            continue;
        }
        let line = words[0];
        for (const word of words.slice(1)) {
            const candidate = `${line} ${word}`;
            if (measure(candidate) <= maxWidth) line = candidate;
            else {
                lines.push(line);
                line = word;
            }
        }
        lines.push(line);
    }
    return lines;
};

// Ancho disponible para el texto dentro de cada forma.
const textWidthFor = (shape, w) => {
    if (shape === 'decision') return w * 0.55;
    if (shape === 'concept') return w * 0.72;
    return w - 24;
};

const shapeSvg = (n) => {
    const { width: w, height: h } = sizeOf(n);
    const { x, y } = n.position;
    const c = COLORS[n.data?.color] ?? COLORS.blue;
    const paint = `fill="${c.fill}" stroke="${c.stroke}" stroke-width="2"`;
    switch (n.data?.shape) {
        case 'decision':
            return `<polygon points="${num(x + w / 2)},${num(y)} ${num(x + w)},${num(y + h / 2)} ${num(x + w / 2)},${num(y + h)} ${num(x)},${num(y + h / 2)}" ${paint} stroke-linejoin="round"/>`;
        case 'concept':
            return `<ellipse cx="${num(x + w / 2)}" cy="${num(y + h / 2)}" rx="${num(w / 2)}" ry="${num(h / 2)}" ${paint}/>`;
        case 'terminal':
            return `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="${num(h / 2)}" ${paint}/>`;
        case 'note':
            return `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="2" fill="${c.fill}"/>`;
        default:
            return `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="6" ${paint}/>`;
    }
};

const nodeTextSvg = (n, measure) => {
    const label = n.data?.label ?? '';
    if (!label.trim()) return '';
    const { width: w, height: h } = sizeOf(n);
    const { x, y } = n.position;
    const shape = n.data?.shape;
    const lines = wrapText(label, textWidthFor(shape, w), measure);
    const isNote = shape === 'note';
    const tx = isNote ? x + 12 : x + w / 2;
    const anchor = isNote ? 'start' : 'middle';
    const blockHeight = lines.length * LINE_HEIGHT;
    const firstY = isNote ? y + 10 + LINE_HEIGHT / 2 : y + h / 2 - blockHeight / 2 + LINE_HEIGHT / 2;
    const tspans = lines
        .map((line, i) => `<tspan x="${num(tx)}" y="${num(firstY + i * LINE_HEIGHT)}">${esc(line)}</tspan>`)
        .join('');
    return `<text text-anchor="${anchor}" dominant-baseline="central" font-family="${esc(FONT)}" font-size="${NODE_FONT_SIZE}" fill="#1e293b">${tspans}</text>`;
};

/**
 * Arma el SVG. `edgeShapes`: [{ d, stroke, strokeWidth, dash, arrow, label: { text, x, y } }]
 * (coordenadas del diagrama). `measure(texto, tamaño)` devuelve el ancho en px.
 */
export const buildSvg = ({ nodes, edgeShapes, measure, padding = 40 }) => {
    const measureNode = (t) => measure(t, NODE_FONT_SIZE);
    const measureLabel = (t) => measure(t, LABEL_FONT_SIZE);

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const grow = (x1, y1, x2, y2) => {
        minX = Math.min(minX, x1);
        minY = Math.min(minY, y1);
        maxX = Math.max(maxX, x2);
        maxY = Math.max(maxY, y2);
    };
    nodes.forEach((n) => {
        const { width, height } = sizeOf(n);
        grow(n.position.x, n.position.y, n.position.x + width, n.position.y + height);
    });
    edgeShapes.forEach((e) => {
        if (e.label) grow(e.label.x - 60, e.label.y - 12, e.label.x + 60, e.label.y + 12);
    });
    if (!Number.isFinite(minX)) return null;

    const x0 = minX - padding;
    const y0 = minY - padding;
    const width = maxX - minX + padding * 2;
    const height = maxY - minY + padding * 2;

    const edgesSvg = edgeShapes
        .map((e) => {
            const dash = e.dash && e.dash !== 'none' ? ` stroke-dasharray="${esc(e.dash)}"` : '';
            const arrow = e.arrow ? ' marker-end="url(#flecha)"' : '';
            return `<path d="${esc(e.d)}" fill="none" stroke="${esc(e.stroke || EDGE_COLOR)}" stroke-width="${num(e.strokeWidth || 1.5)}"${dash}${arrow}/>`;
        })
        .join('\n    ');

    const labelsSvg = edgeShapes
        .filter((e) => e.label?.text)
        .map(({ label }) => {
            const w = measureLabel(label.text) + 10;
            const h = 18;
            return (
                `<rect x="${num(label.x - w / 2)}" y="${num(label.y - h / 2)}" width="${num(w)}" height="${h}" rx="3" fill="#ffffff"/>` +
                `<text x="${num(label.x)}" y="${num(label.y)}" text-anchor="middle" dominant-baseline="central" font-family="${esc(FONT)}" font-size="${LABEL_FONT_SIZE}" fill="#334155">${esc(label.text)}</text>`
            );
        })
        .join('\n    ');

    const nodesSvg = nodes.map((n) => `<g>${shapeSvg(n)}${nodeTextSvg(n, measureNode)}</g>`).join('\n    ');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${num(width)}" height="${num(height)}" viewBox="${num(x0)} ${num(y0)} ${num(width)} ${num(height)}">
  <title>Diagrama</title>
  <desc>Hecho con diagrama.isai-dev.com</desc>
  <defs>
    <marker id="flecha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="${EDGE_COLOR}"/>
    </marker>
  </defs>
  <rect x="${num(x0)}" y="${num(y0)}" width="${num(width)}" height="${num(height)}" fill="#ffffff"/>
  <g id="conexiones">
    ${edgesSvg}
  </g>
  <g id="nodos">
    ${nodesSvg}
  </g>
  <g id="etiquetas">
    ${labelsSvg}
  </g>
</svg>
`;
};

// ---------- Lectura del lienzo (solo navegador) ----------

const parseTranslate = (t) => {
    const m = /translate\(\s*([-\d.e]+)[ ,]+([-\d.e]+)\s*\)/.exec(t || '');
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [0, 0];
};

/** Lee del lienzo el trazo real de cada conexión (las curvas ya calculadas por React Flow). */
export const collectEdgeShapes = (edges) =>
    edges
        .map((e) => {
            const g = document.querySelector(`.react-flow__edge[data-id="${CSS.escape(e.id)}"]`);
            const path = g?.querySelector('path.react-flow__edge-path');
            if (!path) return null;
            const cs = getComputedStyle(path);
            let label = null;
            const wrapper = g.querySelector('.react-flow__edge-textwrapper');
            const textEl = wrapper?.querySelector('text');
            if (e.label && wrapper && textEl) {
                const [tx, ty] = parseTranslate(wrapper.getAttribute('transform'));
                const box = textEl.getBBox();
                label = { text: String(e.label), x: tx + box.x + box.width / 2, y: ty + box.y + box.height / 2 };
            }
            return {
                d: path.getAttribute('d'),
                stroke: e.style?.stroke || cs.stroke,
                strokeWidth: parseFloat(e.style?.strokeWidth || cs.strokeWidth) || 1.5,
                dash: e.style?.strokeDasharray || (cs.strokeDasharray !== 'none' ? cs.strokeDasharray : ''),
                arrow: Boolean(e.markerEnd),
                label,
            };
        })
        .filter(Boolean);

let canvasCtx = null;
const measureText = (text, size) => {
    canvasCtx ??= document.createElement('canvas').getContext('2d');
    canvasCtx.font = `${size}px ${FONT}`;
    return canvasCtx.measureText(text).width;
};

/** Genera y descarga el SVG del diagrama. */
export const exportSvg = (nodes, edges, filename = 'diagrama.svg') => {
    const svg = buildSvg({ nodes, edgeShapes: collectEdgeShapes(edges), measure: measureText });
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
