// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildSvg, wrapText } from './svgExport';
import { decodeDiagram, encodeDiagram, sharedFromHash } from './share';
import { TEMPLATES } from './templates';

const measure = (text, size = 14) => text.length * size * 0.55; // ancho aproximado, determinista

describe('SVG vectorial', () => {
    it('parte el texto en líneas que caben y respeta saltos de línea', () => {
        expect(wrapText('uno dos tres cuatro', 60, (t) => t.length * 8)).toEqual(['uno dos', 'tres', 'cuatro']);
        expect(wrapText('A\nB', 500, measure)).toEqual(['A', 'B']);
    });

    it('dibuja cada forma con su figura SVG y escapa el texto', () => {
        const nodes = [
            { id: 'p', position: { x: 0, y: 0 }, width: 160, height: 60, data: { label: 'Proceso <1> & "2"', shape: 'process', color: 'blue' } },
            { id: 'd', position: { x: 0, y: 100 }, width: 150, height: 100, data: { label: '¿Sí?', shape: 'decision', color: 'yellow' } },
            { id: 'c', position: { x: 200, y: 0 }, width: 150, height: 70, data: { label: 'Concepto', shape: 'concept', color: 'purple' } },
            { id: 't', position: { x: 200, y: 100 }, width: 140, height: 50, data: { label: 'Fin', shape: 'terminal', color: 'gray' } },
        ];
        const svg = buildSvg({ nodes, edgeShapes: [], measure });
        expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
        expect(svg).toContain('<polygon');
        expect(svg).toContain('<ellipse');
        expect(svg).toContain('rx="25"'); // inicio/fin redondeado
        expect(svg).toContain('Proceso &lt;1&gt; &amp; &quot;2&quot;');
        expect(svg).not.toContain('<foreignObject');
    });

    it('incluye conexiones con flecha, punteado y etiqueta', () => {
        const nodes = TEMPLATES.workflow.nodes;
        const edgeShapes = [{ d: 'M0,0 L100,100', stroke: '#64748b', strokeWidth: 1.5, dash: '6 4', arrow: true, label: { text: 'Sí', x: 50, y: 50 } }];
        const svg = buildSvg({ nodes, edgeShapes, measure });
        expect(svg).toContain('d="M0,0 L100,100"');
        expect(svg).toContain('marker-end="url(#flecha)"');
        expect(svg).toContain('stroke-dasharray="6 4"');
        expect(svg).toContain('>Sí</text>');
    });

    it('sin nodos no genera nada', () => {
        expect(buildSvg({ nodes: [], edgeShapes: [], measure })).toBeNull();
    });
});

describe('compartir por enlace', () => {
    it('ida y vuelta: el diagrama se recupera igual', async () => {
        const { nodes, edges } = TEMPLATES.mindMap;
        const encoded = await encodeDiagram(nodes, edges);
        expect(encoded[0]).toBe('z'); // comprimido
        expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/); // seguro para un enlace
        const back = await decodeDiagram(encoded);
        expect(back.nodes.map((n) => n.data.label)).toEqual(nodes.map((n) => n.data.label));
        expect(back.edges).toHaveLength(edges.length);
    });

    it('comprime bastante: un mapa mental cabe en un enlace corto', async () => {
        const { nodes, edges } = TEMPLATES.mindMap;
        const encoded = await encodeDiagram(nodes, edges);
        expect(encoded.length).toBeLessThan(JSON.stringify({ nodes, edges }).length / 3);
    });

    it('rechaza enlaces dañados', async () => {
        await expect(decodeDiagram('zno-es-valido')).rejects.toThrow();
        await expect(decodeDiagram('xabc')).rejects.toThrow('formato');
    });

    it('reconoce el diagrama en la dirección', () => {
        expect(sharedFromHash('#d=zABC')).toBe('zABC');
        expect(sharedFromHash('#funciones')).toBeNull();
        expect(sharedFromHash('#d=')).toBeNull();
    });
});
