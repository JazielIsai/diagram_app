import { toPng } from 'html-to-image';
import { getNodesBounds } from '@xyflow/react';

const STORAGE_KEY = 'diagram-app:v1';

// Quita el estado temporal (selección, arrastre) antes de guardar.
export const serialize = (nodes, edges) => ({
    version: 1,
    nodes: nodes.map(({ selected, dragging, measured, resizing, ...n }) => n),
    edges: edges.map(({ selected, ...e }) => e),
});

const isValid = (d) => d && Array.isArray(d.nodes) && Array.isArray(d.edges);

export const loadSaved = () => {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (isValid(data)) return data;
    } catch {
        // localStorage no disponible o datos corruptos: empezamos vacío.
    }
    return { nodes: [], edges: [] };
};

export const saveLocal = (nodes, edges) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize(nodes, edges)));
    } catch {
        // Sin espacio o modo privado: el diagrama sigue en memoria.
    }
};

const download = (href, filename) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    a.click();
};

export const exportJson = (nodes, edges) => {
    const blob = new Blob([JSON.stringify(serialize(nodes, edges), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    download(url, 'diagrama.json');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// FileReader en lugar de file.text(): funciona también en Safari antiguos.
const readText = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer el archivo.'));
        reader.readAsText(file);
    });

export const readJsonFile = (file) =>
    readText(file).then((text) => {
        const data = JSON.parse(text);
        if (!isValid(data)) throw new Error('El archivo no es un diagrama válido.');
        return data;
    });

// Exporta todo el diagrama (no solo lo visible) como PNG.
export const exportPng = async (nodes) => {
    if (nodes.length === 0) return;
    // Margen amplio: algunas conexiones salen por fuera de los nodos.
    const padding = 60;
    const bounds = getNodesBounds(nodes);
    const width = Math.ceil(bounds.width + padding * 2);
    const height = Math.ceil(bounds.height + padding * 2);
    const viewport = { x: padding - bounds.x, y: padding - bounds.y, zoom: 1 };

    const dataUrl = await toPng(document.querySelector('.react-flow__viewport'), {
        backgroundColor: '#ffffff',
        width,
        height,
        pixelRatio: 2,
        style: {
            width: `${width}px`,
            height: `${height}px`,
            transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
        filter: (el) =>
            !el.classList?.contains('react-flow__handle') &&
            !el.classList?.contains('react-flow__resize-control') &&
            !el.classList?.contains('react-flow__node-toolbar'),
    });
    download(dataUrl, 'diagrama.png');
};
