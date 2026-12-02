import { describe, expect, it } from 'vitest';
import dagre from '@dagrejs/dagre';
import { MAX_NODES, parseDiagramText, TEXT_EXAMPLES } from './textToDiagram';
import { layoutWith } from './autoLayout';
import { placeConnected, sizeOf } from './layout';

const labels = (r) => r.nodes.map((n) => n.data.label);
const edgeBetween = (r, a, b) => {
    const id = (l) => r.nodes.find((n) => n.data.label === l)?.id;
    return r.edges.find((e) => e.source === id(a) && e.target === id(b));
};

describe('texto → diagrama: listas con sangría', () => {
    const r = parseDiagramText(TEXT_EXAMPLES.mindMap.text);

    it('crea un nodo por línea y conecta cada idea con su padre', () => {
        expect(r.nodes).toHaveLength(10);
        expect(r.edges).toHaveLength(9);
        expect(edgeBetween(r, 'Lanzar un blog', 'Temas')).toBeTruthy();
        expect(edgeBetween(r, 'Temas', 'Tecnología')).toBeTruthy();
        expect(edgeBetween(r, 'Promoción', 'Newsletter')).toBeTruthy();
    });

    it('se dibuja como mapa mental de izquierda a derecha y sin flechas', () => {
        expect(r.isFlow).toBe(false);
        expect(r.direction).toBe('LR');
        expect(r.edges.every((e) => !e.markerEnd)).toBe(true);
        expect(r.nodes[0].data.shape).toBe('concept');
        expect(r.nodes[1].data.shape).toBe('terminal');
    });

    it('cada rama principal tiene su propio color', () => {
        const ramas = r.nodes.filter((n) => n.data.shape === 'terminal').map((n) => n.data.color);
        expect(new Set(ramas).size).toBe(ramas.length);
    });

    it('acepta viñetas, tabs, líneas vacías y comentarios', () => {
        const t = parseDiagramText('# mi lista\n- Raíz\n\t- Hijo A\n\t* Hijo B\n\n\t\t1. Nieto');
        expect(labels(t)).toEqual(['Raíz', 'Hijo A', 'Hijo B', 'Nieto']);
        expect(edgeBetween(t, 'Hijo B', 'Nieto')).toBeTruthy();
    });

    it('nombres repetidos en ramas distintas son nodos distintos', () => {
        const t = parseDiagramText('Empresa\n  Norte\n    Ventas\n  Sur\n    Ventas');
        expect(t.nodes.filter((n) => n.data.label === 'Ventas')).toHaveLength(2);
    });
});

describe('texto → diagrama: flujos con flechas', () => {
    const r = parseDiagramText(TEXT_EXAMPLES.flow.text);

    it('reconoce flechas y une nodos con el mismo texto', () => {
        expect(r.isFlow).toBe(true);
        expect(r.direction).toBe('TB');
        expect(labels(r).filter((l) => l === 'Recibir solicitud')).toHaveLength(1);
        expect(edgeBetween(r, 'Pedir información', 'Recibir solicitud')).toBeTruthy();
    });

    it('pone el texto de la conexión después de los dos puntos', () => {
        expect(edgeBetween(r, '¿Datos completos?', 'Revisar solicitud').label).toBe('Sí');
        expect(edgeBetween(r, '¿Datos completos?', 'Pedir información').label).toBe('No');
    });

    it('elige formas: decisión, inicio y fin', () => {
        const shape = (l) => r.nodes.find((n) => n.data.label === l).data.shape;
        expect(shape('¿Datos completos?')).toBe('decision');
        expect(shape('Inicio')).toBe('terminal');
        expect(shape('Fin')).toBe('terminal');
        expect(shape('Aprobar')).toBe('process');
        expect(r.edges.every((e) => e.markerEnd)).toBe(true);
    });

    it('acepta → y => como flechas, y no duplica conexiones', () => {
        const t = parseDiagramText('A → B\nA => B\nB -> C');
        expect(t.nodes).toHaveLength(3);
        expect(t.edges).toHaveLength(2);
    });
});

describe('texto → diagrama: límites', () => {
    it('texto vacío no crea nada', () => {
        expect(parseDiagramText('   \n\n').nodes).toHaveLength(0);
    });

    it(`no crea más de ${MAX_NODES} nodos`, () => {
        const big = Array.from({ length: 400 }, (_, i) => `Idea ${i}`).join('\n');
        const t = parseDiagramText(big);
        expect(t.nodes).toHaveLength(MAX_NODES);
        expect(t.truncated).toBe(true);
    });

    it('los textos largos hacen nodos más altos', () => {
        const t = parseDiagramText('Corto\nUn texto bastante más largo que necesita varias líneas para caber completo');
        expect(t.nodes[1].height).toBeGreaterThan(t.nodes[0].height);
    });
});

describe('Ordenar (dagre)', () => {
    const overlaps = (nodes) => {
        for (let i = 0; i < nodes.length; i++)
            for (let j = i + 1; j < nodes.length; j++) {
                const a = nodes[i];
                const b = nodes[j];
                const A = sizeOf(a);
                const B = sizeOf(b);
                if (
                    a.position.x < b.position.x + B.width && b.position.x < a.position.x + A.width &&
                    a.position.y < b.position.y + B.height && b.position.y < a.position.y + A.height
                ) return true;
            }
        return false;
    };

    it.each(Object.keys(TEXT_EXAMPLES))('el ejemplo «%s» queda sin nodos encimados', (key) => {
        const parsed = parseDiagramText(TEXT_EXAMPLES[key].text);
        const laid = layoutWith(dagre, parsed.nodes, parsed.edges, parsed.direction);
        expect(overlaps(laid.nodes)).toBe(false);
    });

    it('en vertical, los hijos quedan debajo y se conectan de abajo hacia arriba', () => {
        const parsed = parseDiagramText('A -> B');
        const { nodes, edges } = layoutWith(dagre, parsed.nodes, parsed.edges, 'TB');
        expect(nodes[1].position.y).toBeGreaterThan(nodes[0].position.y);
        expect(edges[0]).toMatchObject({ sourceHandle: 'b', targetHandle: 't' });
    });

    it('en horizontal, los hijos quedan a la derecha', () => {
        const parsed = parseDiagramText('A\n  B');
        const { nodes, edges } = layoutWith(dagre, parsed.nodes, parsed.edges, 'LR');
        expect(nodes[1].position.x).toBeGreaterThan(nodes[0].position.x);
        expect(edges[0]).toMatchObject({ sourceHandle: 'r', targetHandle: 'l' });
    });
});

describe('nodo conectado (botón ＋, Tab, Enter)', () => {
    const src = { id: 's', position: { x: 0, y: 0 }, width: 160, height: 60 };
    const size = { width: 160, height: 60 };

    it('a la derecha queda a la derecha y alineado', () => {
        const c = placeConnected(src, 'right', size, [src]);
        expect(c.x).toBeGreaterThan(160 + 80);
        expect(c.y).toBe(30);
    });

    it('abajo queda debajo y centrado', () => {
        const c = placeConnected(src, 'bottom', size, [src]);
        expect(c.x).toBe(80);
        expect(c.y).toBeGreaterThan(60 + 30);
    });

    it('varios hijos seguidos no se enciman (se apilan como hermanos)', () => {
        const nodes = [src];
        const centers = [];
        for (let i = 0; i < 4; i++) {
            const c = placeConnected(src, 'right', size, nodes);
            centers.push(c);
            nodes.push({ id: `n${i}`, position: { x: c.x - 80, y: c.y - 30 }, width: 160, height: 60 });
        }
        expect(new Set(centers.map((c) => c.y)).size).toBe(4);
        expect(new Set(centers.map((c) => c.x)).size).toBe(1);
    });
});
