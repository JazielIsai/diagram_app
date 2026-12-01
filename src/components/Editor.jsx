import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    addEdge,
    Background,
    ConnectionMode,
    Controls,
    MiniMap,
    reconnectEdge,
    ReactFlow,
    useEdgesState,
    useNodesState,
    useReactFlow,
} from '@xyflow/react';

import ShapeNode from './ShapeNode';
import { Toolbar } from './Toolbar';
import { PropertiesPanel } from './PropertiesPanel';
import { TemplateGallery } from './TemplateGallery';
import { EditorContext } from './EditorContext';
import { useHistory } from '../hooks/useHistory';
import { IS_TOUCH, useDoubleTap, wasRecentDoubleTap } from '../hooks/useDoubleTap';
import { COLORS, createNode, DEFAULT_EDGE_OPTIONS, SHAPES, uid } from '../helpers/shapes';
import { TEMPLATES } from '../helpers/templates';
import { confirmDialog, errorDialog, toast } from '../helpers/dialogs';
import { track } from '../helpers/analytics';
import { exportJson, exportPng, loadSaved, readJsonFile, saveLocal } from '../helpers/storage';

const nodeTypes = { shape: ShapeNode };
const SHAPE_MIME = 'application/x-diagram-shape';

const isTyping = (el) =>
    el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

// Busca un lugar libre cerca de `center` (en espiral) para que el nodo nuevo no tape a otro.
const SPIRAL = [[0, 0], [0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2], [2, 0], [0, -2], [-2, 0]];
const findFreeSpot = (center, size, nodes) => {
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

export const Editor = () => {
    const initial = useMemo(loadSaved, []);
    const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
    const [focusEdgeLabel, setFocusEdgeLabel] = useState(0);
    const [galleryOpen, setGalleryOpen] = useState(false);
    const closeGallery = useCallback(() => setGalleryOpen(false), []);
    const wrapperRef = useRef(null);
    const rf = useReactFlow();

    // ---------- Historial ----------
    const getState = useCallback(() => ({ nodes: rf.getNodes(), edges: rf.getEdges() }), [rf]);
    const applyState = useCallback(
        (state) => {
            setNodes(state.nodes);
            setEdges(state.edges);
        },
        [setNodes, setEdges],
    );
    const { snapshot, undo, redo, canUndo, canRedo } = useHistory(getState, applyState);
    const editorContext = useMemo(() => ({ snapshot }), [snapshot]);

    // ---------- Autoguardado ----------
    useEffect(() => {
        const t = setTimeout(() => saveLocal(nodes, edges), 400);
        return () => clearTimeout(t);
    }, [nodes, edges]);

    // ---------- Crear nodos ----------
    const addNodeAt = useCallback(
        (shape, center) => {
            const def = SHAPES[shape] ?? SHAPES.process;
            const position = { x: center.x - def.width / 2, y: center.y - def.height / 2 };
            snapshot();
            setNodes((ns) => [
                ...ns.map((n) => (n.selected ? { ...n, selected: false } : n)),
                { ...createNode(shape, position), selected: true },
            ]);
        },
        [setNodes, snapshot],
    );

    const addNodeInView = useCallback(
        (shape) => {
            const rect = wrapperRef.current.getBoundingClientRect();
            const center = rf.screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
            addNodeAt(shape, findFreeSpot(center, SHAPES[shape] ?? SHAPES.process, rf.getNodes()));
        },
        [rf, addNodeAt],
    );

    const addNodeAtPointer = (e) => {
        if (!e.target.classList?.contains('react-flow__pane')) return;
        addNodeAt('process', rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }));
    };
    const onPaneDoubleClick = (e) => {
        if (!wasRecentDoubleTap()) addNodeAtPointer(e);
    };
    const onPaneDoubleTap = useDoubleTap(addNodeAtPointer);

    const onDragOver = (e) => {
        if (e.dataTransfer.types.includes(SHAPE_MIME)) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        }
    };

    const onDrop = (e) => {
        const shape = e.dataTransfer.getData(SHAPE_MIME);
        if (!shape) return;
        e.preventDefault();
        addNodeAt(shape, rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }));
    };

    // ---------- Conexiones ----------
    const onConnect = useCallback(
        (params) => {
            snapshot();
            setEdges((es) => addEdge({ ...params, ...DEFAULT_EDGE_OPTIONS, id: uid('e') }, es));
        },
        [setEdges, snapshot],
    );

    const onReconnect = useCallback(
        (oldEdge, connection) => {
            snapshot();
            setEdges((es) => reconnectEdge(oldEdge, connection, es));
        },
        [setEdges, snapshot],
    );

    const onEdgeDoubleClick = useCallback(
        (_, edge) => {
            setNodes((ns) => ns.map((n) => (n.selected ? { ...n, selected: false } : n)));
            setEdges((es) => es.map((e) => ({ ...e, selected: e.id === edge.id })));
            setFocusEdgeLabel((x) => x + 1);
        },
        [setNodes, setEdges],
    );

    const onBeforeDelete = useCallback(
        async ({ nodes: n, edges: e }) => {
            if (n.length || e.length) snapshot();
            return true;
        },
        [snapshot],
    );

    // ---------- Edición desde el panel ----------
    const updateNodesData = useCallback(
        (ids, patch) => {
            const set = new Set(ids);
            setNodes((ns) => ns.map((n) => (set.has(n.id) ? { ...n, data: { ...n.data, ...patch } } : n)));
        },
        [setNodes],
    );

    const updateEdges = useCallback(
        (ids, fn) => {
            const set = new Set(ids);
            setEdges((es) => es.map((e) => (set.has(e.id) ? fn(e) : e)));
        },
        [setEdges],
    );

    const deleteSelected = useCallback(() => {
        rf.deleteElements({
            nodes: rf.getNodes().filter((n) => n.selected),
            edges: rf.getEdges().filter((e) => e.selected),
        });
    }, [rf]);

    const duplicateSelected = useCallback(() => {
        const selected = rf.getNodes().filter((n) => n.selected);
        if (selected.length === 0) return;
        snapshot();
        const idMap = new Map(selected.map((n) => [n.id, uid('n')]));
        const copies = selected.map((n) => ({
            ...n,
            id: idMap.get(n.id),
            position: { x: n.position.x + 30, y: n.position.y + 30 },
            data: { ...n.data },
            selected: true,
        }));
        // Duplica también las conexiones que había entre los nodos copiados.
        const edgeCopies = rf
            .getEdges()
            .filter((e) => idMap.has(e.source) && idMap.has(e.target))
            .map((e) => ({ ...e, id: uid('e'), source: idMap.get(e.source), target: idMap.get(e.target), selected: false }));
        setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), ...copies]);
        setEdges((es) => [...es.map((e) => ({ ...e, selected: false })), ...edgeCopies]);
    }, [rf, setNodes, setEdges, snapshot]);

    // ---------- Archivo / plantillas ----------
    const replaceDiagram = useCallback(
        (data) => {
            snapshot();
            setNodes(data.nodes);
            setEdges(data.edges);
            setTimeout(() => rf.fitView({ padding: 0.2, duration: 300 }), 50);
        },
        [rf, setNodes, setEdges, snapshot],
    );

    const confirmReplace = async (title) =>
        rf.getNodes().length === 0 ||
        confirmDialog({
            title,
            text: 'Esto reemplazará el diagrama actual. Podrás recuperarlo con Deshacer (Ctrl+Z).',
            confirmText: 'Sí, reemplazar',
        });

    const onTemplate = async (key) => {
        setGalleryOpen(false);
        const t = TEMPLATES[key] ?? { label: 'En blanco', nodes: [], edges: [] };
        if (!(await confirmReplace(`¿Usar la plantilla «${t.label}»?`))) return;
        replaceDiagram(JSON.parse(JSON.stringify({ nodes: t.nodes, edges: t.edges })));
        track('template', TEMPLATES[key] ? key : 'blank');
    };

    // Si llegamos desde la página de inicio con ?plantilla=..., la abrimos una sola vez.
    const templateFromUrl = useRef(false);
    useEffect(() => {
        if (templateFromUrl.current) return;
        templateFromUrl.current = true;
        const key = new URLSearchParams(window.location.search).get('plantilla');
        if (!key || !TEMPLATES[key]) return;
        window.history.replaceState({}, '', '/editor');
        onTemplate(key);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onClear = async () => {
        if (await confirmReplace('¿Empezar un diagrama nuevo?')) {
            replaceDiagram({ nodes: [], edges: [] });
            track('new_diagram');
        }
    };

    const onImport = async (file) => {
        let data;
        try {
            data = await readJsonFile(file);
        } catch (err) {
            const reason = err instanceof SyntaxError ? 'El archivo no tiene un formato JSON válido.' : err.message;
            errorDialog('No se pudo abrir el archivo', reason);
            return;
        }
        if (await confirmReplace(`¿Abrir «${file.name}»?`)) {
            replaceDiagram(data);
            toast('Diagrama abierto');
            track('import_json');
        }
    };

    const onExportPng = async () => {
        const current = rf.getNodes();
        if (current.length === 0) {
            errorDialog('No hay nada que exportar', 'Agrega al menos un nodo al diagrama.');
            return;
        }
        try {
            await exportPng(current);
            toast('Imagen descargada');
            track('export_png');
        } catch (err) {
            errorDialog('No se pudo exportar la imagen', err.message);
        }
    };

    const onExportJson = () => {
        exportJson(rf.getNodes(), rf.getEdges());
        toast('Diagrama guardado como .json');
        track('export_json');
    };

    // ---------- Atajos de teclado ----------
    useEffect(() => {
        const onKeyDown = (e) => {
            if (isTyping(e.target)) return;
            const mod = e.metaKey || e.ctrlKey;
            if (!mod) return;
            const key = e.key.toLowerCase();
            if (key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
            } else if ((key === 'z' && e.shiftKey) || key === 'y') {
                e.preventDefault();
                redo();
            } else if (key === 'd') {
                e.preventDefault();
                duplicateSelected();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [undo, redo, duplicateSelected]);

    const selectedNodes = nodes.filter((n) => n.selected);
    const selectedEdges = edges.filter((e) => e.selected);

    return (
        <EditorContext.Provider value={editorContext}>
            <div className="app">
                <Toolbar
                    onAdd={addNodeInView}
                    onUndo={undo}
                    onRedo={redo}
                    canUndo={canUndo}
                    canRedo={canRedo}
                    onOpenTemplates={() => setGalleryOpen(true)}
                    onClear={onClear}
                    onExportPng={onExportPng}
                    onExportJson={onExportJson}
                    onImport={onImport}
                />
                <div className="workspace">
                    <div
                        className="canvas"
                        ref={wrapperRef}
                        onDoubleClick={onPaneDoubleClick}
                        onPointerUp={onPaneDoubleTap}
                        onDragOver={onDragOver}
                        onDrop={onDrop}
                    >
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            nodeTypes={nodeTypes}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            onConnect={onConnect}
                            onReconnect={onReconnect}
                            onEdgeDoubleClick={onEdgeDoubleClick}
                            onNodeDragStart={snapshot}
                            onSelectionDragStart={snapshot}
                            onBeforeDelete={onBeforeDelete}
                            connectionMode={ConnectionMode.Loose}
                            deleteKeyCode={['Backspace', 'Delete']}
                            zoomOnDoubleClick={false}
                            snapToGrid
                            snapGrid={[10, 10]}
                            fitView
                            fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
                        >
                            <Background gap={20} />
                            <Controls />
                            <MiniMap
                                pannable
                                zoomable
                                nodeColor={(n) => (COLORS[n.data?.color] ?? COLORS.blue).stroke}
                            />
                        </ReactFlow>

                        {nodes.length === 0 && (
                            <div className="empty">
                                {IS_TOUCH ? (
                                    <p>
                                        <b>Toca dos veces</b> el lienzo o usa los botones de arriba para crear un
                                        nodo, o empieza con una plantilla.
                                    </p>
                                ) : (
                                    <>
                                        <p><b>Haz doble clic</b> en cualquier lugar para crear tu primer nodo,</p>
                                        <p>arrastra una forma desde la barra superior, o empieza con una plantilla.</p>
                                    </>
                                )}
                                <div className="empty__actions">
                                    <button className="btn btn--primary" onClick={() => setGalleryOpen(true)}>
                                        Ver plantillas
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <PropertiesPanel
                        selectedNodes={selectedNodes}
                        selectedEdges={selectedEdges}
                        updateNodesData={updateNodesData}
                        updateEdges={updateEdges}
                        snapshot={snapshot}
                        onDelete={deleteSelected}
                        onDuplicate={duplicateSelected}
                        focusEdgeLabel={focusEdgeLabel}
                    />
                </div>
                <TemplateGallery open={galleryOpen} onClose={closeGallery} onSelect={onTemplate} />
            </div>
        </EditorContext.Provider>
    );
};
