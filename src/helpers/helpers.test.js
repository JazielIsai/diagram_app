import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNode, SHAPES, uid } from './shapes';
import { findFreeSpot } from './layout';
import { loadSaved, readJsonFile, saveLocal, serialize } from './storage';
import { isTrackingDisabled, setTrackingDisabled, track } from './analytics';

describe('shapes', () => {
    it('uid genera IDs únicos', () => {
        const ids = new Set(Array.from({ length: 1000 }, () => uid()));
        expect(ids.size).toBe(1000);
    });

    it('createNode usa el tamaño y texto de la forma', () => {
        const n = createNode('decision', { x: 10, y: 20 });
        expect(n).toMatchObject({ type: 'shape', position: { x: 10, y: 20 }, width: SHAPES.decision.width });
        expect(n.data).toMatchObject({ shape: 'decision', label: '¿Decisión?' });
    });

    it('createNode con una forma desconocida usa «proceso»', () => {
        expect(createNode('nope', { x: 0, y: 0 }).width).toBe(SHAPES.process.width);
    });
});

describe('findFreeSpot', () => {
    const size = { width: 160, height: 60 };
    const nodeAt = (cx, cy) => ({ position: { x: cx - 80, y: cy - 30 }, width: 160, height: 60 });

    it('usa el centro si está libre', () => {
        expect(findFreeSpot({ x: 0, y: 0 }, size, [])).toEqual({ x: 0, y: 0 });
    });

    it('evita encimarse con nodos existentes', () => {
        const nodes = [nodeAt(0, 0)];
        const spot = findFreeSpot({ x: 0, y: 0 }, size, nodes);
        expect(spot).not.toEqual({ x: 0, y: 0 });
        // No se superpone con el nodo existente
        const dx = Math.abs(spot.x - 0);
        const dy = Math.abs(spot.y - 0);
        expect(dx >= 160 || dy >= 60).toBe(true);
    });

    it('cinco nodos seguidos no se enciman entre sí', () => {
        const nodes = [];
        for (let i = 0; i < 5; i++) {
            const s = findFreeSpot({ x: 0, y: 0 }, size, nodes);
            nodes.push(nodeAt(s.x, s.y));
        }
        const centers = nodes.map((n) => `${n.position.x},${n.position.y}`);
        expect(new Set(centers).size).toBe(5);
    });
});

describe('storage', () => {
    beforeEach(() => localStorage.clear());

    it('serialize quita selección y estado temporal', () => {
        const out = serialize(
            [{ id: 'a', selected: true, dragging: false, measured: { width: 1 }, position: { x: 0, y: 0 } }],
            [{ id: 'e', selected: true, source: 'a', target: 'a' }],
        );
        expect(out.nodes[0]).toEqual({ id: 'a', position: { x: 0, y: 0 } });
        expect(out.edges[0]).toEqual({ id: 'e', source: 'a', target: 'a' });
    });

    it('guarda y recupera el diagrama del navegador', () => {
        saveLocal([{ id: 'a', position: { x: 1, y: 2 } }], []);
        expect(loadSaved().nodes[0].id).toBe('a');
    });

    it('si los datos guardados están dañados, empieza vacío', () => {
        localStorage.setItem('diagram-app:v1', '{no es json');
        expect(loadSaved()).toEqual({ nodes: [], edges: [] });
    });

    it('readJsonFile acepta un diagrama válido', async () => {
        const file = new File([JSON.stringify({ nodes: [], edges: [] })], 'd.json');
        await expect(readJsonFile(file)).resolves.toEqual({ nodes: [], edges: [] });
    });

    it('readJsonFile rechaza archivos que no son diagramas', async () => {
        await expect(readJsonFile(new File(['{"hola":1}'], 'x.json'))).rejects.toThrow('no es un diagrama');
        await expect(readJsonFile(new File(['{roto'], 'x.json'))).rejects.toBeInstanceOf(SyntaxError);
    });
});

describe('analytics', () => {
    beforeEach(() => localStorage.clear());

    it('se puede desactivar y reactivar en este navegador', () => {
        expect(isTrackingDisabled()).toBe(false);
        setTrackingDisabled(true);
        expect(isTrackingDisabled()).toBe(true);
        setTrackingDisabled(false);
        expect(isTrackingDisabled()).toBe(false);
    });

    it('en desarrollo/pruebas no envía nada', () => {
        const beacon = vi.fn(() => true);
        navigator.sendBeacon = beacon;
        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response());
        track('page_view');
        expect(beacon).not.toHaveBeenCalled();
        expect(fetchSpy).not.toHaveBeenCalled();
        fetchSpy.mockRestore();
    });
});

import { diagramHash, fileNameFor } from './storage';

describe('guardar archivo', () => {
    it('el nombre del archivo sale del primer nodo, sin acentos, con fecha', () => {
        const nodes = [{ data: { label: 'Proyecto Escolar: Ciencias\nsegunda línea' } }];
        expect(fileNameFor(nodes, new Date(2026, 11, 1))).toBe('proyecto-escolar-ciencias-2026-12-01.json');
    });

    it('si no hay texto, usa «diagrama»', () => {
        expect(fileNameFor([{ data: { label: '' } }], new Date(2026, 0, 5))).toBe('diagrama-2026-01-05.json');
        expect(fileNameFor([], new Date(2026, 0, 5))).toBe('diagrama-2026-01-05.json');
    });

    it('la huella ignora la selección pero detecta cambios reales', () => {
        const a = [{ id: 'n', position: { x: 0, y: 0 }, data: { label: 'A' } }];
        const selected = [{ ...a[0], selected: true }];
        const moved = [{ ...a[0], position: { x: 10, y: 0 } }];
        expect(diagramHash(a, [])).toBe(diagramHash(selected, []));
        expect(diagramHash(a, [])).not.toBe(diagramHash(moved, []));
    });
});

import { buildClip, clipToText, instantiateClip, parseClip } from './clipboard';

describe('copiar y pegar', () => {
    const nodes = [
        { id: 'a', position: { x: 0, y: 0 }, data: { label: 'A', color: 'red' }, selected: true },
        { id: 'b', position: { x: 200, y: 0 }, data: { label: 'B' }, selected: true },
    ];
    const edges = [
        { id: 'e1', source: 'a', target: 'b', label: 'sí', selected: true },
        { id: 'e2', source: 'b', target: 'z' }, // va a un nodo que no se copió
    ];

    it('copia los nodos y solo las conexiones entre ellos', () => {
        const clip = buildClip(nodes, edges);
        expect(clip.nodes).toHaveLength(2);
        expect(clip.edges.map((e) => e.id)).toEqual(['e1']);
        expect(clip.nodes[0].selected).toBeUndefined();
    });

    it('el texto copiado se reconoce; el texto normal no', () => {
        const text = clipToText(buildClip(nodes, edges));
        expect(parseClip(text)).not.toBeNull();
        expect(parseClip('Hola mundo')).toBeNull();
        expect(parseClip('{"otra":"cosa"}')).toBeNull();
        expect(parseClip('{roto')).toBeNull();
    });

    it('al pegar crea IDs nuevos, desplaza y conserva estilos y conexiones', () => {
        const pasted = instantiateClip(buildClip(nodes, edges), 40);
        const ids = pasted.nodes.map((n) => n.id);
        expect(ids).not.toContain('a');
        expect(pasted.nodes[0].position).toEqual({ x: 40, y: 40 });
        expect(pasted.nodes[0].data.color).toBe('red');
        expect(pasted.edges[0].source).toBe(ids[0]);
        expect(pasted.edges[0].target).toBe(ids[1]);
        expect(pasted.edges[0].label).toBe('sí');
    });
});
