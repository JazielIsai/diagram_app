// Convierte texto sencillo en un diagrama.
//
//   Sangría (espacios o tab)  → jerarquía: mapa mental, organigrama, esquema.
//   A -> B -> C               → flujo con flechas.
//   A -> B : Sí               → la última conexión de la línea lleva el texto "Sí".
//   Termina en "?"            → rombo de decisión.
//   Empieza con Inicio / Fin  → forma de inicio/fin.
//
// En los flujos, el mismo texto en varias líneas es el mismo nodo (así se unen ramas).
// En las listas con sangría cada línea es un nodo nuevo (pueden repetirse nombres).

import { DEFAULT_EDGE_OPTIONS, EDGE_COLOR, SHAPES, uid } from './shapes';

const ARROW = /\s*(?:->|→|=>)\s*/;
const BULLET = /^(?:[-*•·]|\d+[.)])\s+/;
const TERMINAL = /^(inicio|fin|final|comienzo|empezar|terminar|start|end)\b/i;
const BRANCH_COLORS = ['blue', 'green', 'yellow', 'red', 'purple', 'gray'];
export const MAX_NODES = 150;

const isDecision = (label) => /\?\s*$/.test(label) || label.startsWith('¿');

// Tamaño aproximado según el largo del texto (el usuario puede ajustarlo después).
const sizeFor = (shape, label) => {
    const def = SHAPES[shape];
    const longest = Math.max(...label.split('\n').map((l) => l.length));
    const width = Math.min(260, Math.max(def.width - 20, longest * 8 + (shape === 'decision' ? 80 : 44)));
    const perLine = Math.max(8, Math.floor((width - (shape === 'decision' ? 70 : 30)) / 8));
    const lines = label.split('\n').reduce((sum, l) => sum + Math.max(1, Math.ceil(l.length / perLine)), 0);
    const height = def.height + Math.max(0, lines - 1) * 18;
    return { width: Math.round(width), height: Math.round(height) };
};

export const parseDiagramText = (text) => {
    const lines = text.replace(/\r/g, '').split('\n');
    const isFlow = lines.some((l) => ARROW.test(l));

    const items = []; // { id, label, depth }
    const lastByLabel = new Map();
    const rawEdges = [];
    const edgeKeys = new Set();
    const stack = []; // { indent, id, depth }
    let truncated = false;

    const create = (label, depth) => {
        if (items.length >= MAX_NODES) {
            truncated = true;
            return null;
        }
        const item = { id: uid('n'), label, depth };
        items.push(item);
        lastByLabel.set(label.toLowerCase(), item);
        return item;
    };
    const ref = (label) => lastByLabel.get(label.toLowerCase()) ?? create(label, 1);
    const link = (s, t, label) => {
        if (!s || !t || s.id === t.id) return;
        const key = `${s.id}>${t.id}`;
        if (edgeKeys.has(key)) return;
        edgeKeys.add(key);
        rawEdges.push({ source: s.id, target: t.id, label });
    };

    for (const raw of lines) {
        const expanded = raw.replace(/\t/g, '    ');
        let content = expanded.trim().replace(BULLET, '');
        if (!content || content.startsWith('#') || content.startsWith('//')) continue;

        if (ARROW.test(content)) {
            let label;
            const lastArrow = Math.max(content.lastIndexOf('->'), content.lastIndexOf('→'), content.lastIndexOf('=>'));
            const colon = content.lastIndexOf(':');
            if (colon > lastArrow) {
                label = content.slice(colon + 1).trim() || undefined;
                content = content.slice(0, colon);
            }
            const parts = content.split(ARROW).map((p) => p.trim()).filter(Boolean);
            const chain = parts.map(ref);
            chain.forEach((node, i) => i > 0 && link(chain[i - 1], node, i === chain.length - 1 ? label : undefined));
            continue;
        }

        const indent = expanded.match(/^\s*/)[0].length;
        while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
        const parent = stack[stack.length - 1];
        const item = create(content, parent ? parent.depth + 1 : 0);
        if (!item) continue;
        if (parent) link(parent, item);
        stack.push({ indent, id: item.id, depth: item.depth, label: item.label });
    }

    // Formas y colores
    let branch = -1;
    const branchOf = new Map();
    const nodes = items.map((it) => {
        let shape;
        let color;
        if (isDecision(it.label)) {
            shape = 'decision';
            color = 'yellow';
        } else if (isFlow) {
            if (TERMINAL.test(it.label)) {
                shape = 'terminal';
                color = /^(fin|final|terminar|end)\b/i.test(it.label) ? 'gray' : 'green';
            } else {
                shape = 'process';
                color = 'blue';
            }
        } else if (it.depth === 0) {
            shape = 'concept';
            color = 'blue';
        } else if (it.depth === 1) {
            branch += 1;
            branchOf.set(it.id, BRANCH_COLORS[branch % BRANCH_COLORS.length]);
            shape = 'terminal';
            color = branchOf.get(it.id);
        } else {
            shape = 'process';
            color = 'white';
        }
        const size = sizeFor(shape, it.label);
        return {
            id: it.id,
            type: 'shape',
            position: { x: 0, y: 0 },
            ...size,
            data: { label: it.label, shape, color },
        };
    });

    const treeEdge = { type: 'default', style: { stroke: EDGE_COLOR, strokeWidth: 1.5 } };
    const edges = rawEdges.map((e) => ({
        id: uid('e'),
        source: e.source,
        target: e.target,
        ...(isFlow ? DEFAULT_EDGE_OPTIONS : treeEdge),
        ...(e.label ? { label: e.label } : {}),
    }));

    return { nodes, edges, direction: isFlow ? 'TB' : 'LR', isFlow, truncated };
};

export const TEXT_EXAMPLES = {
    mindMap: {
        label: 'Mapa mental',
        text: `Lanzar un blog
  Temas
    Tecnología
    Viajes
  Público
    Estudiantes
    Profesionales
  Promoción
    Redes sociales
    Newsletter`,
    },
    flow: {
        label: 'Flujo',
        text: `Inicio -> Recibir solicitud -> ¿Datos completos?
¿Datos completos? -> Revisar solicitud : Sí
¿Datos completos? -> Pedir información : No
Pedir información -> Recibir solicitud
Revisar solicitud -> Aprobar -> Fin`,
    },
    org: {
        label: 'Organigrama',
        text: `Dirección General
  Operaciones
    Logística
    Producción
  Finanzas
    Contabilidad
  Marketing
    Ventas`,
    },
};
