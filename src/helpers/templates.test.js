import { describe, expect, it } from 'vitest';
import { TEMPLATE_NICHES, TEMPLATES } from './templates';
import { COLORS, SHAPES } from './shapes';

const HANDLE_IDS = ['t', 'r', 'b', 'l'];

describe.each(Object.entries(TEMPLATES))('plantilla %s', (key, t) => {
    it('tiene nombre y descripción para la galería', () => {
        expect(t.label).toBeTruthy();
        expect(t.description).toBeTruthy();
        expect(TEMPLATE_NICHES.some((niche) => niche.id === t.niche)).toBe(true);
        expect(t.nodes.length).toBeGreaterThan(0);
    });

    it('no repite IDs de nodos ni de conexiones', () => {
        const nodeIds = t.nodes.map((n) => n.id);
        const edgeIds = t.edges.map((e) => e.id);
        expect(new Set(nodeIds).size).toBe(nodeIds.length);
        expect(new Set(edgeIds).size).toBe(edgeIds.length);
    });

    it('usa formas, colores y tamaños válidos', () => {
        for (const n of t.nodes) {
            expect(n.type).toBe('shape');
            expect(SHAPES).toHaveProperty(n.data.shape);
            expect(COLORS).toHaveProperty(n.data.color);
            expect(n.width).toBeGreaterThan(0);
            expect(n.height).toBeGreaterThan(0);
            expect(Number.isFinite(n.position.x) && Number.isFinite(n.position.y)).toBe(true);
        }
    });

    it('cada conexión une nodos existentes por puntos válidos', () => {
        const ids = new Set(t.nodes.map((n) => n.id));
        for (const e of t.edges) {
            expect(ids.has(e.source)).toBe(true);
            expect(ids.has(e.target)).toBe(true);
            expect(HANDLE_IDS).toContain(e.sourceHandle);
            expect(HANDLE_IDS).toContain(e.targetHandle);
        }
    });

    it('sobrevive a guardarse en JSON (como el autoguardado)', () => {
        const copy = JSON.parse(JSON.stringify({ nodes: t.nodes, edges: t.edges }));
        expect(copy.nodes).toHaveLength(t.nodes.length);
        expect(copy.edges).toHaveLength(t.edges.length);
    });
});

it('las plantillas sin flecha no la recuperan al pasar por JSON', () => {
    // Regresión: antes el editor volvía a poner la flecha por defecto en el organigrama.
    const org = JSON.parse(JSON.stringify(TEMPLATES.orgChart.edges));
    expect(org.every((e) => e.markerEnd === undefined)).toBe(true);
});
