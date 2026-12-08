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
import { TextDiagramDialog } from './TextDiagramDialog';
import { GuideLink, SaveNotice } from './SaveNotice';
import { EditorContext } from './EditorContext';
import { useHistory } from '../hooks/useHistory';
import { IS_TOUCH, useDoubleTap, wasRecentDoubleTap } from '../hooks/useDoubleTap';
import { useTheme, withLightTheme } from '../hooks/useTheme';
import { COLORS, createNode, DEFAULT_EDGE_OPTIONS, SHAPES, uid } from '../helpers/shapes';
import { TEMPLATES } from '../helpers/templates';
import { findFreeSpot, placeConnected, SIDES, sideFromHandle, sizeOf } from '../helpers/layout';
import { autoLayout } from '../helpers/autoLayout';
import { buildClip, clipToText, instantiateClip, parseClip, PASTE_OFFSET } from '../helpers/clipboard';
import { parseDiagramText } from '../helpers/textToDiagram';
import { exportSvg } from '../helpers/svgExport';
import { buildShareUrl, decodeDiagram, sharedFromHash } from '../helpers/share';
import { showShareDialog } from './shareDialog';
import { confirmDialog, errorDialog, toast } from '../helpers/dialogs';
import { track } from '../helpers/analytics';
import {
    diagramHash,
    exportJson,
    exportPdf,
    exportPng,
    fileNameFor,
    getFileHash,
    loadSaved,
    readJsonFile,
    saveLocal,
    setFileHash,
} from '../helpers/storage';

const nodeTypes = { shape: ShapeNode };
const SHAPE_MIME = 'application/x-diagram-shape';
// Ventanas que deben bloquear los atajos del lienzo (las notificaciones pequeñas no cuentan).
const BLOCKING_DIALOG = '.modal, .swal2-popup:not(.swal2-toast)';

const isTyping = (el) =>
    el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export const Editor = () => {
    const initial = useMemo(loadSaved, []);
    const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
    const [focusEdgeLabel, setFocusEdgeLabel] = useState(0);
    const [galleryOpen, setGalleryOpen] = useState(false);
    const closeGallery = useCallback(() => setGalleryOpen(false), []);
    const [textOpen, setTextOpen] = useState(false);
    // ¿Hay cambios que todavía no están guardados en un archivo .json?
    const [unsaved, setUnsaved] = useState(false);
    const closeText = useCallback(() => setTextOpen(false), []);
    const wrapperRef = useRef(null);
    const rf = useReactFlow();
    const { theme, toggle: toggleTheme } = useTheme();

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

    // ---------- Nodo conectado en un toque (botones ＋, Tab y Enter) ----------
    const addConnected = useCallback(
        (sourceId, side = 'right') => {
            const all = rf.getNodes();
            const source = all.find((n) => n.id === sourceId);
            if (!source) return;
            const srcShape = source.data.shape;
            // Si el nodo ya tiene hijos, el nuevo copia el estilo de un hermano (mismo look en mapas mentales).
            const childIds = new Set(rf.getEdges().filter((e) => e.source === sourceId).map((e) => e.target));
            const sibling = [...all].reverse().find((n) => childIds.has(n.id));
            let shape;
            let color;
            let size;
            if (sibling) {
                shape = sibling.data.shape;
                color = sibling.data.color;
                size = sizeOf(sibling);
            } else {
                // Conceptos y notas se continúan con la misma forma; lo demás, con un "proceso".
                shape = srcShape === 'concept' || srcShape === 'note' ? srcShape : 'process';
                const def = SHAPES[shape];
                color = shape === srcShape ? source.data.color : def.color;
                size = { width: def.width, height: def.height };
            }
            const center = placeConnected(source, side, size, all);
            const node = {
                ...createNode(shape, { x: center.x - size.width / 2, y: center.y - size.height / 2 }),
                width: size.width,
                height: size.height,
                selected: true,
            };
            node.data = { ...node.data, label: '', color, editRequest: Date.now() };

            // La conexión copia el estilo de otra conexión del nodo (p. ej. sin flecha en mapas mentales).
            const sample = rf.getEdges().find((e) => e.source === sourceId || e.target === sourceId);
            const style = sample
                ? { type: sample.type, markerEnd: sample.markerEnd, style: sample.style, animated: sample.animated }
                : DEFAULT_EDGE_OPTIONS;
            const edge = {
                id: uid('e'),
                source: sourceId,
                target: node.id,
                sourceHandle: SIDES[side].handle,
                targetHandle: SIDES[side].opposite,
                ...style,
            };

            snapshot();
            setNodes((ns) => [...ns.map((n) => (n.selected ? { ...n, selected: false } : n)), node]);
            setEdges((es) => [...es.map((e) => (e.selected ? { ...e, selected: false } : e)), edge]);
        },
        [rf, setNodes, setEdges, snapshot],
    );

    // Enter: un "hermano" (conectado al mismo nodo padre). Si no tiene padre, un nodo debajo.
    const addSibling = useCallback(
        (nodeId) => {
            const parentEdge = rf.getEdges().find((e) => e.target === nodeId);
            if (parentEdge) addConnected(parentEdge.source, sideFromHandle(parentEdge.sourceHandle));
            else addConnected(nodeId, 'bottom');
        },
        [rf, addConnected],
    );

    const editorContext = useMemo(() => ({ snapshot, addConnected }), [snapshot, addConnected]);

    // ---------- Autoguardado ----------
    useEffect(() => {
        const t = setTimeout(() => {
            saveLocal(nodes, edges);
            setUnsaved(nodes.length > 0 && diagramHash(nodes, edges) !== getFileHash());
        }, 400);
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

    // ---------- Copiar, cortar y pegar ----------
    // Copia interna de respaldo (por si el navegador no deja leer el portapapeles) y cuántas veces se pegó.
    const clipRef = useRef({ text: null, pastes: 0 });
    const pasteHandledAt = useRef(0);

    const copySelected = useCallback(
        (cut = false) => {
            const selected = rf.getNodes().filter((n) => n.selected);
            if (selected.length === 0) return false;
            const text = clipToText(buildClip(selected, rf.getEdges()));
            clipRef.current = { text, pastes: 0 };
            navigator.clipboard?.writeText(text).catch(() => {});
            if (cut) {
                rf.deleteElements({ nodes: selected });
                toast(selected.length === 1 ? 'Nodo cortado' : `${selected.length} nodos cortados`);
            } else {
                toast(selected.length === 1 ? 'Nodo copiado' : `${selected.length} nodos copiados`);
            }
            return true;
        },
        [rf],
    );

    const pasteClip = useCallback(
        (text) => {
            const clip = parseClip(text);
            if (!clip || clip.nodes.length === 0) return false;
            // Pegar varias veces lo mismo va desplazando cada copia un poco más.
            if (clipRef.current.text !== text) clipRef.current = { text, pastes: 0 };
            clipRef.current.pastes += 1;
            const { nodes: newNodes, edges: newEdges } = instantiateClip(clip, PASTE_OFFSET * clipRef.current.pastes);
            snapshot();
            setNodes((ns) => [...ns.map((n) => (n.selected ? { ...n, selected: false } : n)), ...newNodes]);
            setEdges((es) => [...es.map((e) => (e.selected ? { ...e, selected: false } : e)), ...newEdges]);
            return true;
        },
        [setNodes, setEdges, snapshot],
    );

    // Texto normal pegado en el lienzo: una línea = un nodo; varias líneas = diagrama (como «Escribir como lista»).
    const pastePlainText = async (text) => {
        const clean = text.trim();
        if (!clean) return;
        if (!clean.includes('\n')) {
            const label = clean.slice(0, 200);
            const rect = wrapperRef.current.getBoundingClientRect();
            const center = rf.screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
            const def = SHAPES.process;
            const spot = findFreeSpot(center, def, rf.getNodes());
            const node = { ...createNode('process', { x: spot.x - def.width / 2, y: spot.y - def.height / 2 }), selected: true };
            node.data = { ...node.data, label };
            snapshot();
            setNodes((ns) => [...ns.map((n) => (n.selected ? { ...n, selected: false } : n)), node]);
            return;
        }
        const parsed = parseDiagramText(clean);
        if (parsed.nodes.length === 0) return;
        const laid = await autoLayout(parsed.nodes, parsed.edges, parsed.direction);
        if (rf.getNodes().length === 0) replaceDiagram(laid);
        else onTextApply(laid, 'append');
        toast(`Se crearon ${laid.nodes.length} nodos desde el texto pegado`);
    };

    useEffect(() => {
        const onPaste = (e) => {
            if (isTyping(e.target) || document.querySelector(BLOCKING_DIALOG)) return;
            pasteHandledAt.current = Date.now();
            const text = e.clipboardData?.getData('text/plain') ?? '';
            e.preventDefault();
            if (pasteClip(text)) return;
            if (!text && clipRef.current.text) {
                pasteClip(clipRef.current.text);
                return;
            }
            pastePlainText(text);
        };
        window.addEventListener('paste', onPaste);
        return () => window.removeEventListener('paste', onPaste);
    });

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
            setFileHash(diagramHash(data.nodes, data.edges)); // lo abierto ya coincide con un archivo
            toast('Diagrama abierto');
            track('import_json');
        }
    };

    // PNG y PDF: se quita la selección antes de dibujar para que el contorno azul no salga en el archivo.
    const exportAs = async (format) => {
        const current = rf.getNodes();
        if (current.length === 0) {
            errorDialog('No hay nada que exportar', 'Agrega al menos un nodo al diagrama.');
            return;
        }
        if (current.some((n) => n.selected) || rf.getEdges().some((e) => e.selected)) {
            setNodes((ns) => ns.map((n) => (n.selected ? { ...n, selected: false } : n)));
            setEdges((es) => es.map((e) => (e.selected ? { ...e, selected: false } : e)));
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        }
        try {
            // Siempre con fondo blanco, aunque el editor esté en modo oscuro.
            await withLightTheme(async () => {
                if (format === 'pdf') await exportPdf(rf.getNodes());
                else if (format === 'svg') exportSvg(rf.getNodes(), rf.getEdges(), fileNameFor(rf.getNodes()).replace(/\.json$/, '.svg'));
                else await exportPng(rf.getNodes());
            });
            toast({ pdf: 'PDF descargado', svg: 'SVG descargado', png: 'Imagen descargada' }[format]);
            track(`export_${format}`);
        } catch (err) {
            errorDialog(`No se pudo exportar el ${format.toUpperCase()}`, err.message);
        }
    };
    // ---------- Compartir por enlace ----------
    const onShare = async () => {
        const current = rf.getNodes();
        if (current.length === 0) {
            errorDialog('No hay nada que compartir', 'Agrega al menos un nodo al diagrama.');
            return;
        }
        const url = await buildShareUrl(current, rf.getEdges());
        track('share_link');
        const result = await showShareDialog(url);
        if (result.isConfirmed) toast('Enlace copiado. Pégalo en WhatsApp, correo o donde quieras.');
    };

    // Abrir un diagrama que llegó por enlace (al cargar la página o si cambia el # con el editor abierto).
    const openShared = async () => {
        const encoded = sharedFromHash();
        if (!encoded) return;
        window.history.replaceState({}, '', '/editor');
        let data;
        try {
            data = await decodeDiagram(encoded);
        } catch (err) {
            errorDialog('No se pudo abrir el enlace', `${err.message} Pide a quien te lo envió que lo comparta de nuevo.`);
            return;
        }
        if (!(await confirmReplace('¿Abrir el diagrama que te compartieron?'))) return;
        replaceDiagram(data);
        toast('Diagrama compartido abierto. Usa «Guardar archivo» para conservarlo.');
        track('share_open');
    };
    const sharedChecked = useRef(false);
    useEffect(() => {
        if (!sharedChecked.current) {
            sharedChecked.current = true;
            openShared();
        }
        const onHash = () => openShared();
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onExportJson = () => {
        if (rf.getNodes().length === 0) {
            errorDialog('No hay nada que guardar', 'Agrega al menos un nodo al diagrama.');
            return;
        }
        const name = exportJson(rf.getNodes(), rf.getEdges());
        setUnsaved(false);
        toast(`Guardado como ${name}. Para seguir después, usa «Abrir archivo».`);
        track('export_json');
    };

    // ---------- Ordenar automáticamente ----------
    const onAutoLayout = async (direction) => {
        const current = rf.getNodes();
        if (current.length === 0) return;
        const laid = await autoLayout(current, rf.getEdges(), direction);
        snapshot();
        setNodes(laid.nodes);
        setEdges(laid.edges);
        setTimeout(() => rf.fitView({ padding: 0.2, duration: 300 }), 50);
        track('auto_layout');
    };

    // ---------- Escribir como lista ----------
    const onTextApply = async (data, mode) => {
        if (mode === 'append') {
            const current = rf.getNodes();
            const maxX = Math.max(...current.map((n) => n.position.x + sizeOf(n).width));
            const minY = Math.min(...current.map((n) => n.position.y));
            const minNewX = Math.min(...data.nodes.map((n) => n.position.x));
            const minNewY = Math.min(...data.nodes.map((n) => n.position.y));
            const dx = maxX + 120 - minNewX;
            const dy = minY - minNewY;
            const moved = data.nodes.map((n) => ({ ...n, position: { x: n.position.x + dx, y: n.position.y + dy } }));
            setTextOpen(false);
            snapshot();
            setNodes((ns) => [...ns.map((n) => (n.selected ? { ...n, selected: false } : n)), ...moved]);
            setEdges((es) => [...es, ...data.edges]);
            setTimeout(() => rf.fitView({ padding: 0.2, duration: 300 }), 50);
        } else {
            setTextOpen(false);
            if (!(await confirmReplace('¿Crear el diagrama desde tu texto?'))) {
                setTextOpen(true);
                return;
            }
            replaceDiagram(data);
        }
        track('text_diagram');
    };

    // ---------- Atajos de teclado ----------
    useEffect(() => {
        const onKeyDown = (e) => {
            if (isTyping(e.target)) return;
            const mod = e.metaKey || e.ctrlKey;

            // Con un solo nodo seleccionado: Tab = hijo, Enter = hermano, F2 = editar texto.
            const onCanvas = e.target === document.body || e.target.closest?.('.react-flow');
            if (!mod && !e.altKey && onCanvas && ['Tab', 'Enter', 'F2'].includes(e.key)) {
                const selected = rf.getNodes().filter((n) => n.selected);
                if (selected.length === 1 && !document.querySelector(BLOCKING_DIALOG)) {
                    e.preventDefault();
                    const id = selected[0].id;
                    if (e.key === 'Tab') addConnected(id, e.shiftKey ? 'left' : 'right');
                    else if (e.key === 'Enter') addSibling(id);
                    else rf.updateNodeData(id, { editRequest: Date.now() });
                    return;
                }
            }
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
            } else if (key === 'c' || key === 'x') {
                // Solo si no hay texto seleccionado en la página (para no romper copiar texto normal).
                if (!window.getSelection()?.toString() && copySelected(key === 'x')) e.preventDefault();
            } else if (key === 'v') {
                const pressedAt = Date.now();
                setTimeout(() => {
                    if (pasteHandledAt.current < pressedAt && clipRef.current.text) pasteClip(clipRef.current.text);
                }, 150);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [undo, redo, duplicateSelected, rf, addConnected, addSibling, copySelected, pasteClip]);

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
                    onOpenText={() => setTextOpen(true)}
                    onAutoLayout={onAutoLayout}
                    hasNodes={nodes.length > 0}
                    onExport={exportAs}
                    onShare={onShare}
                    onExportJson={onExportJson}
                    unsaved={unsaved}
                    theme={theme}
                    onToggleTheme={toggleTheme}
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
                            colorMode={theme}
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

                        <SaveNotice nodeCount={nodes.length} unsaved={unsaved} onSaveFile={onExportJson} />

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
                                    <button className="btn btn--primary" onClick={() => setTextOpen(true)}>
                                        ✎ Escribir como lista
                                    </button>
                                    <button className="btn" onClick={() => setGalleryOpen(true)}>
                                        Ver plantillas
                                    </button>
                                </div>
                                <p className="empty__guide">
                                    ¿Primera vez? <GuideLink className="link">Lee la guía paso a paso</GuideLink>
                                </p>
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
                <TextDiagramDialog
                    open={textOpen}
                    onClose={closeText}
                    onApply={onTextApply}
                    canAppend={nodes.length > 0}
                />
            </div>
        </EditorContext.Provider>
    );
};
