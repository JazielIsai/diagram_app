import { DEFAULT_EDGE_OPTIONS, SHAPES } from './shapes';

// ---------- Utilidades para armar plantillas ----------

// Crea un nodo. `size` permite cambiar el tamaño por defecto de la forma.
const node = (id, shape, label, x, y, color, size = {}) => ({
    id,
    type: 'shape',
    position: { x, y },
    width: size.w ?? SHAPES[shape].width,
    height: size.h ?? SHAPES[shape].height,
    data: { label, shape, color: color ?? SHAPES[shape].color },
});

// Crea un nodo a partir de su CENTRO (más cómodo para layouts calculados).
const centered = (id, shape, label, cx, cy, color, size = {}) => {
    const w = size.w ?? SHAPES[shape].width;
    const h = size.h ?? SHAPES[shape].height;
    return node(id, shape, label, cx - w / 2, cy - h / 2, color, { w, h });
};

const edge = (source, target, extra = {}) => ({
    id: `e_${source}_${target}`,
    source,
    target,
    sourceHandle: 'b',
    targetHandle: 't',
    ...DEFAULT_EDGE_OPTIONS,
    ...extra,
});

const noArrow = { markerEnd: undefined };
const dashed = { style: { ...DEFAULT_EDGE_OPTIONS.style, strokeDasharray: '6 4' } };

// Elige los puntos de conexión según la dirección entre dos nodos.
const handlesFor = (dx, dy) =>
    Math.abs(dx) > Math.abs(dy)
        ? dx > 0
            ? { sourceHandle: 'r', targetHandle: 'l' }
            : { sourceHandle: 'l', targetHandle: 'r' }
        : dy > 0
            ? { sourceHandle: 'b', targetHandle: 't' }
            : { sourceHandle: 't', targetHandle: 'b' };

// ---------- 1. Flujo de trabajo ----------
const workflow = {
    nodes: [
        node('start', 'terminal', 'Inicio', 230, 0),
        node('receive', 'process', 'Recibir solicitud', 220, 100),
        node('check', 'decision', '¿Aprobada?', 225, 210),
        node('process', 'process', 'Procesar pedido', 40, 370),
        node('reject', 'process', 'Notificar rechazo', 400, 370, 'red'),
        node('end', 'terminal', 'Fin', 230, 490, 'gray'),
    ],
    edges: [
        edge('start', 'receive'),
        edge('receive', 'check'),
        edge('check', 'process', { sourceHandle: 'l', label: 'Sí' }),
        edge('check', 'reject', { sourceHandle: 'r', label: 'No' }),
        edge('process', 'end', { targetHandle: 'l' }),
        edge('reject', 'end', { targetHandle: 'r' }),
    ],
};

// ---------- 2. Mapa conceptual ----------
const straight = { type: 'straight' };

const conceptMap = {
    nodes: [
        node('eco', 'concept', 'Ecosistema', 300, 0, 'blue'),
        node('bio', 'concept', 'Factores bióticos', 100, 180),
        node('abio', 'concept', 'Factores abióticos', 500, 180),
        node('plants', 'concept', 'Plantas', 0, 360, 'green'),
        node('animals', 'concept', 'Animales', 200, 360, 'green'),
        node('water', 'concept', 'Agua', 420, 360, 'yellow'),
        node('sun', 'concept', 'Luz solar', 620, 360, 'yellow'),
    ],
    edges: [
        edge('eco', 'bio', { ...straight, label: 'formado por' }),
        edge('eco', 'abio', { ...straight, label: 'formado por' }),
        edge('bio', 'plants', { ...straight, label: 'como' }),
        edge('bio', 'animals', { ...straight, label: 'como' }),
        edge('abio', 'water', { ...straight, label: 'como' }),
        edge('abio', 'sun', { ...straight, label: 'como' }),
        edge('sun', 'plants', { ...dashed, label: 'alimenta a', targetHandle: 'b', type: 'smoothstep' }),
    ],
};

// ---------- 3. Mapa mental (calculado en forma radial) ----------
const mindMap = (() => {
    const branches = [
        { label: 'Temas', color: 'blue', ideas: ['Tecnología', 'Viajes'] },
        { label: 'Público', color: 'green', ideas: ['Estudiantes', 'Profesionales'] },
        { label: 'Contenido', color: 'yellow', ideas: ['Artículos', 'Videos'] },
        { label: 'Promoción', color: 'red', ideas: ['Redes sociales', 'Newsletter'] },
        { label: 'Plataforma', color: 'gray', ideas: ['WordPress', 'Dominio propio'] },
        { label: 'Metas', color: 'purple', ideas: ['Publicar semanal', '1000 visitas/mes'] },
    ];
    const nodes = [centered('center', 'concept', 'Lanzar un blog', 0, 0, 'blue', { w: 200, h: 96 })];
    const edges = [];
    const curve = { type: 'default', ...noArrow, style: { ...DEFAULT_EDGE_OPTIONS.style, strokeWidth: 2 } };

    branches.forEach((b, i) => {
        const angle = ((-60 + i * 60) * Math.PI) / 180;
        const bx = Math.cos(angle) * 300;
        const by = Math.sin(angle) * 200;
        const id = `b${i}`;
        nodes.push(centered(id, 'terminal', b.label, bx, by, b.color, { w: 150, h: 50 }));
        edges.push(edge('center', id, { ...curve, ...handlesFor(bx, by) }));

        b.ideas.forEach((idea, j) => {
            const a = angle + ((j === 0 ? -17 : 17) * Math.PI) / 180;
            const ix = Math.cos(a) * 560;
            const iy = Math.sin(a) * 340;
            const iid = `${id}_${j}`;
            nodes.push(centered(iid, 'process', idea, ix, iy, 'white', { w: 150, h: 44 }));
            edges.push(edge(id, iid, { ...curve, ...handlesFor(ix - bx, iy - by), style: DEFAULT_EDGE_OPTIONS.style }));
        });
    });
    return { nodes, edges };
})();

// ---------- 4. Organigrama ----------
const orgChart = (() => {
    const leafW = 160;
    const gap = 30;
    const teams = [
        { id: 'ops', label: 'Gerencia de\nOperaciones', children: ['Logística', 'Producción'] },
        { id: 'fin', label: 'Gerencia de\nFinanzas', children: ['Contabilidad', 'Tesorería'] },
        { id: 'mkt', label: 'Gerencia de\nMarketing', children: ['Publicidad', 'Ventas'] },
    ];
    const line = { ...noArrow, type: 'smoothstep' };
    const nodes = [];
    const edges = [];
    let leafIndex = 0;
    const managerCenters = [];

    teams.forEach((t) => {
        const centers = t.children.map((label) => {
            const cx = leafIndex * (leafW + gap) + leafW / 2;
            const id = `${t.id}_${leafIndex++}`;
            nodes.push(centered(id, 'process', label, cx, 330, 'white', { w: leafW, h: 52 }));
            edges.push(edge(t.id, id, line));
            return cx;
        });
        const mx = (centers[0] + centers[centers.length - 1]) / 2;
        managerCenters.push(mx);
        nodes.push(centered(t.id, 'process', t.label, mx, 180, 'blue', { w: 170, h: 64 }));
        edges.push(edge('ceo', t.id, line));
    });

    const ceoX = (managerCenters[0] + managerCenters[managerCenters.length - 1]) / 2;
    nodes.unshift(centered('ceo', 'process', 'Dirección General', ceoX, 30, 'purple', { w: 190, h: 60 }));
    return { nodes, edges };
})();

// ---------- 5. Ciclo de mejora continua (PDCA) ----------
const pdca = (() => {
    const size = { w: 200, h: 96 };
    const arc = { type: 'default', style: { ...DEFAULT_EDGE_OPTIONS.style, strokeWidth: 2 } };
    return {
        nodes: [
            centered('plan', 'concept', 'Planificar\nDefinir objetivos', 300, 0, 'blue', size),
            centered('do', 'concept', 'Hacer\nEjecutar el plan', 580, 220, 'green', size),
            centered('check', 'concept', 'Verificar\nMedir resultados', 300, 440, 'yellow', size),
            centered('act', 'concept', 'Actuar\nAjustar y mejorar', 20, 220, 'red', size),
            centered('core', 'terminal', 'Mejora continua', 300, 220, 'gray', { w: 170, h: 54 }),
        ],
        edges: [
            edge('plan', 'do', { ...arc, sourceHandle: 'r', targetHandle: 't' }),
            edge('do', 'check', { ...arc, sourceHandle: 'b', targetHandle: 'r' }),
            edge('check', 'act', { ...arc, sourceHandle: 'l', targetHandle: 'b' }),
            edge('act', 'plan', { ...arc, sourceHandle: 't', targetHandle: 'l' }),
        ],
    };
})();

// ---------- 6. Flujo de inicio de sesión ----------
const login = {
    nodes: [
        centered('start', 'terminal', 'Inicio', 300, 25),
        centered('form', 'process', 'Ingresar correo\ny contraseña', 300, 130, 'blue', { w: 180, h: 64 }),
        centered('valid', 'decision', '¿Datos válidos?', 300, 260, 'yellow', { w: 170, h: 100 }),
        centered('error', 'process', 'Mostrar error', 580, 260, 'red'),
        centered('twofa', 'decision', '¿Verificación\nen 2 pasos?', 300, 410, 'yellow', { w: 180, h: 110 }),
        centered('code', 'process', 'Enviar código\ny validarlo', 580, 410, 'purple', { w: 170, h: 64 }),
        centered('panel', 'process', 'Acceder al panel', 300, 550, 'green', { w: 180, h: 60 }),
        centered('end', 'terminal', 'Fin', 300, 650, 'gray'),
    ],
    edges: [
        edge('start', 'form'),
        edge('form', 'valid'),
        edge('valid', 'error', { sourceHandle: 'r', targetHandle: 'l', label: 'No' }),
        edge('error', 'form', { sourceHandle: 't', targetHandle: 'r', label: 'Reintentar' }),
        edge('valid', 'twofa', { label: 'Sí' }),
        edge('twofa', 'code', { sourceHandle: 'r', targetHandle: 'l', label: 'Sí' }),
        edge('code', 'panel', { targetHandle: 'r' }),
        edge('twofa', 'panel', { label: 'No' }),
        edge('panel', 'end'),
    ],
};

// ---------- 7. Etapas de un proyecto ----------
const project = (() => {
    const phases = [
        { label: '1. Investigación', color: 'blue', note: '• Entrevistas\n• Análisis de la\n  competencia' },
        { label: '2. Diseño', color: 'purple', note: '• Bocetos\n• Prototipo\n• Validación' },
        { label: '3. Desarrollo', color: 'yellow', note: '• Construcción\n• Revisiones\n  semanales' },
        { label: '4. Pruebas', color: 'red', note: '• Pruebas con\n  usuarios\n• Corrección' },
        { label: '5. Lanzamiento', color: 'green', note: '• Publicación\n• Difusión\n• Seguimiento' },
    ];
    const nodes = [];
    const edges = [];
    phases.forEach((p, i) => {
        const x = i * 210;
        const shape = i === phases.length - 1 ? 'terminal' : 'process';
        nodes.push(node(`p${i}`, shape, p.label, x, 0, p.color, { w: 160, h: 56 }));
        nodes.push(node(`n${i}`, 'note', p.note, x, 110, 'note', { w: 160, h: 110 }));
        edges.push(edge(`p${i}`, `n${i}`, { ...dashed, ...noArrow, type: 'straight' }));
        if (i > 0) edges.push(edge(`p${i - 1}`, `p${i}`, { sourceHandle: 'r', targetHandle: 'l' }));
    });
    return { nodes, edges };
})();

// ---------- 8. Análisis FODA ----------
const foda = (() => {
    const size = { w: 270, h: 170 };
    return {
        nodes: [
            node('title', 'terminal', 'Análisis FODA · Mi negocio', 135, 0, 'gray', { w: 300, h: 50 }),
            node('f', 'note', 'FORTALEZAS\n• Atención personalizada\n• Equipo con experiencia\n• Buena ubicación', 0, 80, 'green', size),
            node('o', 'note', 'OPORTUNIDADES\n• Venta en línea\n• Nuevos clientes jóvenes\n• Alianzas locales', 290, 80, 'blue', size),
            node('d', 'note', 'DEBILIDADES\n• Poca presencia digital\n• Presupuesto limitado\n• Procesos manuales', 0, 270, 'yellow', size),
            node('a', 'note', 'AMENAZAS\n• Competencia con\n  precios bajos\n• Cambios en la demanda', 290, 270, 'red', size),
        ],
        edges: [],
    };
})();

// Ejemplos adicionales por nicho. Todos se pueden editar y guardar como los anteriores.
const waterCycle = {
    nodes: [
        centered('sun', 'concept', 'Energía del sol', 300, 20, 'yellow', { w: 190, h: 70 }),
        centered('evaporation', 'process', 'Evaporación', 580, 170, 'blue'),
        centered('condensation', 'process', 'Condensación', 580, 360, 'purple'),
        centered('rain', 'process', 'Precipitación', 300, 480, 'blue'),
        centered('collection', 'process', 'Ríos, lagos y mares', 20, 360, 'green', { w: 190, h: 60 }),
    ],
    edges: [
        edge('sun', 'evaporation', { sourceHandle: 'r', targetHandle: 't', label: 'calienta el agua' }),
        edge('evaporation', 'condensation', { label: 'vapor se enfría' }),
        edge('condensation', 'rain', { sourceHandle: 'l', targetHandle: 'r', label: 'forma nubes' }),
        edge('rain', 'collection', { sourceHandle: 'l', targetHandle: 'b', label: 'regresa a' }),
        edge('collection', 'evaporation', { sourceHandle: 't', targetHandle: 'l', label: 'se evapora' }),
    ],
};

const studyPlan = {
    nodes: [
        node('goal', 'terminal', 'Preparar examen', 240, 0, 'purple', { w: 180, h: 56 }),
        node('topics', 'process', 'Listar temas', 250, 110, 'blue'),
        node('schedule', 'process', 'Organizar sesiones', 250, 220, 'yellow'),
        node('practice', 'process', 'Practicar ejercicios', 250, 330, 'green'),
        node('review', 'decision', '¿Qué falta repasar?', 255, 440, 'yellow'),
        node('repeat', 'process', 'Repasar errores', 20, 580, 'red'),
        node('ready', 'terminal', 'Listo para el examen', 440, 600, 'green', { w: 190, h: 56 }),
    ],
    edges: [
        edge('goal', 'topics'), edge('topics', 'schedule'), edge('schedule', 'practice'), edge('practice', 'review'),
        edge('review', 'repeat', { sourceHandle: 'l', targetHandle: 't', label: 'Hay dudas' }),
        edge('repeat', 'practice', { sourceHandle: 't', targetHandle: 'l', label: 'Practicar otra vez' }),
        edge('review', 'ready', { sourceHandle: 'r', targetHandle: 't', label: 'Nada' }),
    ],
};

const projectDecision = {
    nodes: [
        centered('idea', 'terminal', 'Nueva idea', 320, 0),
        centered('goal', 'decision', '¿Aporta al objetivo?', 320, 150),
        centered('resources', 'decision', '¿Hay recursos?', 320, 330),
        centered('later', 'process', 'Guardar para después', 20, 330, 'gray', { w: 190, h: 60 }),
        centered('scope', 'process', 'Definir alcance', 320, 500, 'blue'),
        centered('test', 'process', 'Probar versión pequeña', 320, 620, 'green', { w: 190, h: 60 }),
        centered('discard', 'terminal', 'Descartar', 620, 150, 'red'),
    ],
    edges: [
        edge('idea', 'goal'),
        edge('goal', 'discard', { sourceHandle: 'r', targetHandle: 'l', label: 'No' }),
        edge('goal', 'resources', { label: 'Sí' }),
        edge('resources', 'later', { sourceHandle: 'l', targetHandle: 'r', label: 'No' }),
        edge('resources', 'scope', { label: 'Sí' }),
        edge('scope', 'test'),
    ],
};

const projectRisks = {
    nodes: [
        node('title', 'terminal', 'Riesgos del proyecto', 210, 0, 'purple', { w: 240, h: 54 }),
        node('risk1', 'note', 'RIESGO: retraso\nProbabilidad: alta\nImpacto: medio', 0, 100, 'yellow', { w: 200, h: 120 }),
        node('risk2', 'note', 'RIESGO: costo extra\nProbabilidad: media\nImpacto: alto', 230, 100, 'red', { w: 200, h: 120 }),
        node('risk3', 'note', 'RIESGO: baja adopción\nProbabilidad: media\nImpacto: alto', 460, 100, 'blue', { w: 200, h: 120 }),
        node('action1', 'process', 'Agregar margen\nal calendario', 20, 300, 'green', { w: 180, h: 70 }),
        node('action2', 'process', 'Reservar presupuesto', 250, 300, 'green', { w: 180, h: 70 }),
        node('action3', 'process', 'Probar con usuarios', 480, 300, 'green', { w: 180, h: 70 }),
    ],
    edges: [
        edge('risk1', 'action1', { label: 'Mitigar' }),
        edge('risk2', 'action2', { label: 'Mitigar' }),
        edge('risk3', 'action3', { label: 'Mitigar' }),
    ],
};

const customerService = {
    nodes: [
        centered('request', 'terminal', 'Consulta del cliente', 300, 0),
        centered('record', 'process', 'Registrar solicitud', 300, 120, 'blue'),
        centered('simple', 'decision', '¿Se resuelve ahora?', 300, 270),
        centered('answer', 'process', 'Responder al cliente', 20, 430, 'green'),
        centered('escalate', 'process', 'Asignar especialista', 580, 430, 'purple'),
        centered('follow', 'process', 'Dar seguimiento', 580, 550, 'yellow'),
        centered('close', 'terminal', 'Confirmar solución', 300, 680, 'green', { w: 180, h: 55 }),
    ],
    edges: [
        edge('request', 'record'), edge('record', 'simple'),
        edge('simple', 'answer', { sourceHandle: 'l', targetHandle: 't', label: 'Sí' }),
        edge('simple', 'escalate', { sourceHandle: 'r', targetHandle: 't', label: 'No' }),
        edge('escalate', 'follow'),
        edge('answer', 'close', { sourceHandle: 'b', targetHandle: 'l' }),
        edge('follow', 'close', { sourceHandle: 'b', targetHandle: 'r' }),
    ],
};

const salesProcess = {
    nodes: [
        centered('lead', 'terminal', 'Cliente interesado', 300, 0),
        centered('need', 'process', 'Entender necesidad', 300, 120, 'blue'),
        centered('quote', 'process', 'Enviar propuesta', 300, 240, 'purple'),
        centered('accepted', 'decision', '¿Acepta la propuesta?', 300, 390),
        centered('adjust', 'process', 'Resolver dudas\ny ajustar', 20, 540, 'yellow', { w: 170, h: 72 }),
        centered('sale', 'process', 'Confirmar venta', 580, 540, 'green'),
        centered('follow', 'terminal', 'Seguimiento', 580, 660, 'gray'),
    ],
    edges: [
        edge('lead', 'need'), edge('need', 'quote'), edge('quote', 'accepted'),
        edge('accepted', 'adjust', { sourceHandle: 'l', targetHandle: 't', label: 'Aún no' }),
        edge('adjust', 'quote', { sourceHandle: 't', targetHandle: 'l' }),
        edge('accepted', 'sale', { sourceHandle: 'r', targetHandle: 't', label: 'Sí' }),
        edge('sale', 'follow'),
    ],
};

const bugReport = {
    nodes: [
        centered('report', 'terminal', 'Reporte de error', 300, 0, 'red'),
        centered('reproduce', 'process', 'Reproducir el problema', 300, 120, 'blue', { w: 190, h: 60 }),
        centered('confirmed', 'decision', '¿Se reproduce?', 300, 270),
        centered('details', 'process', 'Pedir más datos', 20, 430, 'yellow'),
        centered('fix', 'process', 'Corregir código', 580, 430, 'purple'),
        centered('test', 'process', 'Probar corrección', 580, 550, 'blue'),
        centered('done', 'terminal', 'Publicar solución', 580, 670, 'green'),
    ],
    edges: [
        edge('report', 'reproduce'), edge('reproduce', 'confirmed'),
        edge('confirmed', 'details', { sourceHandle: 'l', targetHandle: 't', label: 'No' }),
        edge('details', 'reproduce', { sourceHandle: 't', targetHandle: 'l' }),
        edge('confirmed', 'fix', { sourceHandle: 'r', targetHandle: 't', label: 'Sí' }),
        edge('fix', 'test'), edge('test', 'done'),
    ],
};

const appOnboarding = {
    nodes: [
        centered('start', 'terminal', 'Primer ingreso', 300, 0),
        centered('welcome', 'process', 'Mostrar bienvenida', 300, 120, 'blue'),
        centered('tour', 'decision', '¿Quiere ver la guía?', 300, 270),
        centered('show', 'process', 'Mostrar pasos básicos', 20, 430, 'purple', { w: 190, h: 60 }),
        centered('skip', 'process', 'Ir al panel', 580, 430, 'gray'),
        centered('first', 'process', 'Crear primer proyecto', 300, 580, 'green', { w: 190, h: 60 }),
        centered('end', 'terminal', 'Empezar a usar la app', 300, 700, 'green', { w: 210, h: 55 }),
    ],
    edges: [
        edge('start', 'welcome'), edge('welcome', 'tour'),
        edge('tour', 'show', { sourceHandle: 'l', targetHandle: 't', label: 'Sí' }),
        edge('tour', 'skip', { sourceHandle: 'r', targetHandle: 't', label: 'No' }),
        edge('show', 'first', { sourceHandle: 'b', targetHandle: 'l' }),
        edge('skip', 'first', { sourceHandle: 'b', targetHandle: 'r' }),
        edge('first', 'end'),
    ],
};

const patientJourney = {
    nodes: [
        centered('arrival', 'terminal', 'Llegada al centro', 300, 0, 'blue'),
        centered('reception', 'process', 'Registro en recepción', 300, 120, 'blue', { w: 190, h: 60 }),
        centered('appointment', 'decision', '¿Tiene cita?', 300, 270),
        centered('schedule', 'process', 'Informar disponibilidad', 20, 430, 'yellow', { w: 190, h: 60 }),
        centered('checkin', 'process', 'Confirmar turno', 580, 430, 'green'),
        centered('consultation', 'process', 'Pasar a consulta', 580, 550, 'purple'),
        centered('exit', 'terminal', 'Salida', 300, 680, 'gray'),
    ],
    edges: [
        edge('arrival', 'reception'), edge('reception', 'appointment'),
        edge('appointment', 'schedule', { sourceHandle: 'l', targetHandle: 't', label: 'No' }),
        edge('appointment', 'checkin', { sourceHandle: 'r', targetHandle: 't', label: 'Sí' }),
        edge('checkin', 'consultation'),
        edge('schedule', 'exit', { sourceHandle: 'b', targetHandle: 'l' }),
        edge('consultation', 'exit', { sourceHandle: 'b', targetHandle: 'r' }),
    ],
};

const architectureProject = {
    nodes: [
        node('brief', 'terminal', 'Necesidades del proyecto', 0, 80, 'purple', { w: 200, h: 60 }),
        node('site', 'process', 'Analizar el sitio', 240, 80, 'blue'),
        node('concept', 'process', 'Definir concepto', 440, 80, 'yellow'),
        node('layout', 'process', 'Boceto de espacios', 640, 80, 'blue'),
        node('review', 'decision', '¿Cumple necesidades?', 840, 60, 'yellow', { w: 180, h: 100 }),
        node('deliver', 'terminal', 'Presentar propuesta', 1080, 80, 'green', { w: 190, h: 60 }),
        node('adjust', 'process', 'Ajustar propuesta', 850, 260, 'red', { w: 180, h: 60 }),
    ],
    edges: [
        edge('brief', 'site', { sourceHandle: 'r', targetHandle: 'l' }),
        edge('site', 'concept', { sourceHandle: 'r', targetHandle: 'l' }),
        edge('concept', 'layout', { sourceHandle: 'r', targetHandle: 'l' }),
        edge('layout', 'review', { sourceHandle: 'r', targetHandle: 'l' }),
        edge('review', 'deliver', { sourceHandle: 'r', targetHandle: 'l', label: 'Sí' }),
        edge('review', 'adjust', { label: 'No' }),
        edge('adjust', 'layout', { sourceHandle: 'l', targetHandle: 'b' }),
    ],
};

const drawingProcess = {
    nodes: [
        centered('idea', 'terminal', 'Idea para el dibujo', 300, 0, 'purple'),
        centered('references', 'process', 'Reunir referencias', 300, 120, 'blue'),
        centered('sketch', 'process', 'Hacer boceto', 300, 240, 'yellow'),
        centered('composition', 'decision', '¿Funciona la composición?', 300, 390, 'yellow'),
        centered('adjust', 'process', 'Cambiar encuadre', 20, 540, 'red'),
        centered('details', 'process', 'Agregar color y detalles', 580, 540, 'green', { w: 190, h: 60 }),
        centered('finish', 'terminal', 'Dibujo terminado', 580, 660, 'purple'),
    ],
    edges: [
        edge('idea', 'references'), edge('references', 'sketch'), edge('sketch', 'composition'),
        edge('composition', 'adjust', { sourceHandle: 'l', targetHandle: 't', label: 'No' }),
        edge('adjust', 'sketch', { sourceHandle: 't', targetHandle: 'l' }),
        edge('composition', 'details', { sourceHandle: 'r', targetHandle: 't', label: 'Sí' }),
        edge('details', 'finish'),
    ],
};

const historyTimeline = (() => {
    const events = [
        ['Antecedentes', '¿Qué ocurría antes?'],
        ['Inicio', '¿Qué hecho inició el proceso?'],
        ['Cambio clave', '¿Qué cambió y por qué?'],
        ['Desenlace', '¿Cómo terminó?'],
        ['Consecuencias', '¿Qué ocurrió después?'],
    ];
    const nodes = [];
    const edges = [];
    events.forEach(([title, prompt], i) => {
        const x = i * 220;
        nodes.push(node(`event${i}`, 'process', title, x, 0, i === 4 ? 'green' : 'blue', { w: 175, h: 56 }));
        nodes.push(node(`note${i}`, 'note', `Fecha: ____\n${prompt}`, x, 95, 'note', { w: 175, h: 105 }));
        edges.push(edge(`event${i}`, `note${i}`, { ...dashed, ...noArrow, type: 'straight' }));
        if (i) edges.push(edge(`event${i - 1}`, `event${i}`, { sourceHandle: 'r', targetHandle: 'l' }));
    });
    return { nodes, edges };
})();

const leadershipFeedback = {
    nodes: [
        centered('goal', 'terminal', 'Objetivo del equipo', 300, 0, 'purple'),
        centered('listen', 'process', 'Escuchar al equipo', 300, 120, 'blue'),
        centered('block', 'decision', '¿Hay un obstáculo?', 300, 270),
        centered('support', 'process', 'Acordar apoyo', 20, 430, 'yellow'),
        centered('delegate', 'process', 'Definir responsables', 580, 430, 'green'),
        centered('follow', 'process', 'Revisar avances', 300, 580, 'blue'),
        centered('feedback', 'terminal', 'Dar retroalimentación', 300, 700, 'green', { w: 200, h: 55 }),
    ],
    edges: [
        edge('goal', 'listen'), edge('listen', 'block'),
        edge('block', 'support', { sourceHandle: 'l', targetHandle: 't', label: 'Sí' }),
        edge('block', 'delegate', { sourceHandle: 'r', targetHandle: 't', label: 'No' }),
        edge('support', 'follow', { sourceHandle: 'b', targetHandle: 'l' }),
        edge('delegate', 'follow', { sourceHandle: 'b', targetHandle: 'r' }),
        edge('follow', 'feedback'),
    ],
};

const schedule = (() => {
    const phases = [
        ['1. Preparación', 'Inicio: ____\nFin: ____\nResponsable: ____'],
        ['2. Investigación', 'Inicio: ____\nFin: ____\nResponsable: ____'],
        ['3. Producción', 'Inicio: ____\nFin: ____\nResponsable: ____'],
        ['4. Revisión', 'Inicio: ____\nFin: ____\nResponsable: ____'],
        ['5. Entrega', 'Fecha: ____\nResponsable: ____'],
    ];
    const nodes = [];
    const edges = [];
    phases.forEach(([title, details], i) => {
        const x = i * 220;
        nodes.push(node(`phase${i}`, i === 4 ? 'terminal' : 'process', title, x, 0, i === 4 ? 'green' : 'blue', { w: 175, h: 56 }));
        nodes.push(node(`details${i}`, 'note', details, x, 100, 'note', { w: 175, h: 120 }));
        edges.push(edge(`phase${i}`, `details${i}`, { ...dashed, ...noArrow, type: 'straight' }));
        if (i) edges.push(edge(`phase${i - 1}`, `phase${i}`, { sourceHandle: 'r', targetHandle: 'l' }));
    });
    return { nodes, edges };
})();

const taskDashboard = {
    nodes: [
        node('title', 'terminal', 'Panel visual de procesos y tareas', 280, 0, 'purple', { w: 320, h: 56 }),
        node('todo', 'process', 'POR HACER', 0, 110, 'gray', { w: 250, h: 55 }),
        node('doing', 'process', 'EN CURSO', 315, 110, 'blue', { w: 250, h: 55 }),
        node('done', 'process', 'TERMINADO', 630, 110, 'green', { w: 250, h: 55 }),
        node('todo1', 'note', 'Tarea: definir alcance\nResponsable: ____\nFecha: ____', 0, 190, 'note', { w: 250, h: 130 }),
        node('todo2', 'note', 'Tarea: revisar recursos\nResponsable: ____\nFecha: ____', 0, 340, 'note', { w: 250, h: 130 }),
        node('doing1', 'note', 'Tarea: preparar entrega\nResponsable: ____\nFecha: ____', 315, 190, 'yellow', { w: 250, h: 130 }),
        node('done1', 'note', 'Tarea: reunión inicial\nResponsable: ____\nFecha: ____', 630, 190, 'green', { w: 250, h: 130 }),
        node('process', 'process', 'Proceso: planificar → ejecutar → revisar', 190, 530, 'purple', { w: 500, h: 60 }),
    ],
    edges: [],
};

export const TEMPLATE_NICHES = [
    { id: 'educacion', label: 'Educación', description: 'Mapas y planes para clases y estudio.' },
    { id: 'proyectos', label: 'Proyectos', description: 'Decisiones, etapas y riesgos de trabajo.' },
    { id: 'negocios', label: 'Negocios', description: 'Procesos, equipos y atención al cliente.' },
    { id: 'tecnologia', label: 'Tecnología', description: 'Flujos de aplicaciones y desarrollo.' },
    { id: 'medicina', label: 'Medicina', description: 'Recorridos administrativos de atención.' },
    { id: 'arquitectura', label: 'Arquitectura', description: 'Etapas de diseño y revisión de proyectos.' },
    { id: 'dibujo', label: 'Dibujo', description: 'Ideas, bocetos y proceso creativo.' },
    { id: 'historia', label: 'Historia', description: 'Líneas del tiempo para completar con fuentes.' },
    { id: 'liderazgo', label: 'Liderazgo', description: 'Conversaciones, acuerdos y seguimiento de equipos.' },
    { id: 'cronogramas', label: 'Cronogramas', description: 'Fases con fechas y responsables editables.' },
    { id: 'tareas', label: 'Procesos y tareas', description: 'Tableros visuales para organizar trabajo.' },
];

export const TEMPLATES = {
    conceptMap: { niche: 'educacion', label: 'Mapa conceptual', description: 'Conceptos unidos por frases de enlace.', ...conceptMap },
    mindMap: { niche: 'educacion', label: 'Mapa mental', description: 'Lluvia de ideas alrededor de un tema central.', ...mindMap },
    waterCycle: { niche: 'educacion', label: 'Ciclo del agua', description: 'Etapas del ciclo natural con frases de enlace.', ...waterCycle },
    studyPlan: { niche: 'educacion', label: 'Plan de estudio', description: 'Organiza temas, práctica y repaso para un examen.', ...studyPlan },
    workflow: { niche: 'proyectos', label: 'Flujo de trabajo', description: 'Proceso con una decisión Sí / No.', ...workflow },
    project: { niche: 'proyectos', label: 'Etapas de proyecto', description: 'Fases en línea de tiempo con notas.', ...project },
    projectDecision: { niche: 'proyectos', label: 'Evaluar una idea', description: 'Decide si iniciar, posponer o descartar una idea.', ...projectDecision },
    projectRisks: { niche: 'proyectos', label: 'Riesgos del proyecto', description: 'Riesgos, impacto y acciones para mitigarlos.', ...projectRisks },
    orgChart: { niche: 'negocios', label: 'Organigrama', description: 'Estructura jerárquica de un equipo o empresa.', ...orgChart },
    pdca: { niche: 'negocios', label: 'Ciclo PDCA', description: 'Ciclo de mejora continua en 4 pasos.', ...pdca },
    foda: { niche: 'negocios', label: 'Análisis FODA', description: 'Fortalezas, oportunidades, debilidades y amenazas.', ...foda },
    customerService: { niche: 'negocios', label: 'Atención al cliente', description: 'Registra, resuelve y da seguimiento a consultas.', ...customerService },
    salesProcess: { niche: 'negocios', label: 'Proceso de ventas', description: 'De la primera consulta al cierre de la venta.', ...salesProcess },
    login: { niche: 'tecnologia', label: 'Inicio de sesión', description: 'Flujo de una app con validación y 2 pasos.', ...login },
    bugReport: { niche: 'tecnologia', label: 'Reporte de error', description: 'Reproduce, corrige y publica una solución.', ...bugReport },
    appOnboarding: { niche: 'tecnologia', label: 'Bienvenida de una app', description: 'Guía al usuario durante su primer ingreso.', ...appOnboarding },
    patientJourney: { niche: 'medicina', label: 'Recorrido del paciente', description: 'De recepción a consulta, sin datos personales.', ...patientJourney },
    architectureProject: { niche: 'arquitectura', label: 'Proyecto arquitectónico', description: 'De las necesidades a la propuesta revisada.', ...architectureProject },
    drawingProcess: { niche: 'dibujo', label: 'Proceso de dibujo', description: 'De la idea al boceto y los detalles finales.', ...drawingProcess },
    historyTimeline: { niche: 'historia', label: 'Línea del tiempo histórica', description: 'Completa fechas, hechos y consecuencias.', ...historyTimeline },
    leadershipFeedback: { niche: 'liderazgo', label: 'Seguimiento del equipo', description: 'Escucha, acuerda apoyos y revisa avances.', ...leadershipFeedback },
    schedule: { niche: 'cronogramas', label: 'Cronograma de proyecto', description: 'Cinco fases con fechas y responsables.', ...schedule },
    taskDashboard: { niche: 'tareas', label: 'Panel de procesos y tareas', description: 'Tablero visual para mover y editar tareas.', ...taskDashboard },
};
