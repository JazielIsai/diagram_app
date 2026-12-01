import { MarkerType } from '@xyflow/react';

// Formas disponibles. Cada una tiene un tamaño inicial y un texto por defecto.
export const SHAPES = {
    process: { label: 'Proceso', defaultText: 'Proceso', width: 160, height: 60, color: 'blue' },
    decision: { label: 'Decisión', defaultText: '¿Decisión?', width: 150, height: 100, color: 'yellow' },
    terminal: { label: 'Inicio / Fin', defaultText: 'Inicio', width: 140, height: 50, color: 'green' },
    concept: { label: 'Concepto', defaultText: 'Concepto', width: 150, height: 70, color: 'purple' },
    note: { label: 'Nota', defaultText: 'Nota', width: 160, height: 110, color: 'note' },
};

export const COLORS = {
    blue: { fill: '#dbeafe', stroke: '#3b82f6' },
    green: { fill: '#dcfce7', stroke: '#22c55e' },
    yellow: { fill: '#fef9c3', stroke: '#eab308' },
    red: { fill: '#fee2e2', stroke: '#ef4444' },
    purple: { fill: '#ede9fe', stroke: '#8b5cf6' },
    gray: { fill: '#f1f5f9', stroke: '#64748b' },
    note: { fill: '#fef08a', stroke: '#fde047' },
    white: { fill: '#ffffff', stroke: '#334155' },
};

export const EDGE_COLOR = '#64748b';

export const DEFAULT_EDGE_OPTIONS = {
    type: 'smoothstep',
    markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR },
    style: { stroke: EDGE_COLOR, strokeWidth: 1.5 },
};

let counter = 0;
export const uid = (prefix = 'n') =>
    `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const createNode = (shape, position, overrides = {}) => {
    const def = SHAPES[shape] ?? SHAPES.process;
    return {
        id: uid('n'),
        type: 'shape',
        position,
        width: def.width,
        height: def.height,
        data: { label: def.defaultText, shape, color: def.color },
        ...overrides,
    };
};
