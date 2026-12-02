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

// Dibuja todo el diagrama (no solo lo visible) como imagen PNG.
// pixelRatio alto = más nitidez; se limita para que diagramas enormes no agoten la memoria.
const renderDiagram = async (nodes, maxPixelRatio) => {
    // Margen amplio: algunas conexiones salen por fuera de los nodos.
    const padding = 60;
    const bounds = getNodesBounds(nodes);
    const width = Math.ceil(bounds.width + padding * 2);
    const height = Math.ceil(bounds.height + padding * 2);
    const pixelRatio = Math.max(1, Math.min(maxPixelRatio, 8000 / Math.max(width, height)));

    const dataUrl = await toPng(document.querySelector('.react-flow__viewport'), {
        backgroundColor: '#ffffff',
        width,
        height,
        pixelRatio,
        style: {
            width: `${width}px`,
            height: `${height}px`,
            transform: `translate(${padding - bounds.x}px, ${padding - bounds.y}px) scale(1)`,
        },
        filter: (el) =>
            !el.classList?.contains('react-flow__handle') &&
            !el.classList?.contains('react-flow__resize-control') &&
            !el.classList?.contains('react-flow__node-toolbar'),
    });
    return { dataUrl, width, height };
};

export const exportPng = async (nodes) => {
    if (nodes.length === 0) return;
    const { dataUrl } = await renderDiagram(nodes, 2);
    download(dataUrl, 'diagrama.png');
};

// Tamaño Carta (el más usado en México y Latinoamérica), en puntos: 8.5 × 11 pulgadas.
const LETTER = { width: 612, height: 792 };
const MARGIN = 36; // media pulgada

/** Calcula orientación y tamaño para que la imagen quepa centrada en la hoja. */
export const fitToPage = (imgWidth, imgHeight, page = LETTER, margin = MARGIN, footer = 18) => {
    const landscape = imgWidth > imgHeight;
    const pageW = landscape ? page.height : page.width;
    const pageH = landscape ? page.width : page.height;
    const availW = pageW - margin * 2;
    const availH = pageH - margin * 2 - footer;
    // No agranda diagramas pequeños más de 1.5× (se verían borrosos).
    const scale = Math.min(availW / imgWidth, availH / imgHeight, 1.5);
    const w = imgWidth * scale;
    const h = imgHeight * scale;
    return {
        orientation: landscape ? 'landscape' : 'portrait',
        pageW,
        pageH,
        x: (pageW - w) / 2,
        y: margin + (availH - h) / 2,
        w,
        h,
    };
};

/** Exporta el diagrama en un PDF tamaño Carta, centrado y en la orientación que mejor le queda. */
export const exportPdf = async (nodes) => {
    if (nodes.length === 0) return;
    // Alta resolución para que se vea nítido al imprimir. jsPDF se carga solo al usarlo.
    const [{ dataUrl, width, height }, { jsPDF }] = await Promise.all([renderDiagram(nodes, 3), import('jspdf')]);
    const fit = fitToPage(width, height);

    const pdf = new jsPDF({ orientation: fit.orientation, unit: 'pt', format: 'letter', compress: true });
    pdf.setProperties({ title: 'Diagrama', creator: 'Diagramas · diagrama.isai-dev.com' });
    pdf.addImage(dataUrl, 'PNG', fit.x, fit.y, fit.w, fit.h, undefined, 'FAST');

    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Hecho con diagrama.isai-dev.com', fit.pageW / 2, fit.pageH - MARGIN / 2, { align: 'center' });

    pdf.save('diagrama.pdf');
};
