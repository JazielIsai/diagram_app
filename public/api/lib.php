<?php
// Utilidades compartidas por track.php y stats.php.

declare(strict_types=1);

const EVENTS = [
    'page_view'    => 'Páginas vistas',
    'template'     => 'Plantillas usadas',
    'new_diagram'  => 'Diagramas nuevos',
    'export_png'   => 'Imágenes PNG descargadas',
    'export_pdf'   => 'PDF descargados',
    'export_svg'   => 'SVG descargados',
    'share_link'   => 'Enlaces para compartir creados',
    'share_open'   => 'Diagramas abiertos desde un enlace',
    'export_json'  => 'Diagramas guardados (.json)',
    'import_json'  => 'Diagramas abiertos (.json)',
    'donate_click' => 'Clics en donar',
    'text_diagram' => 'Diagramas desde texto',
    'auto_layout'  => 'Usos de «Ordenar»',
];

// Valores aceptados en "detail" para cada evento (lo demás se descarta).
const DETAILS = [
    'template' => [
        'blank', 'workflow', 'conceptMap', 'mindMap', 'orgChart', 'pdca', 'login', 'project', 'foda',
        'waterCycle', 'studyPlan', 'projectDecision', 'projectRisks', 'customerService', 'salesProcess',
        'bugReport', 'appOnboarding', 'patientJourney', 'architectureProject', 'drawingProcess',
        'historyTimeline', 'leadershipFeedback', 'schedule', 'taskDashboard',
    ],
    'donate_click' => ['paypal', 'mercadopago'],
];

function app_config(): ?array
{
    $file = __DIR__ . '/config.php';
    if (!is_file($file)) {
        return null;
    }
    $config = require $file;
    date_default_timezone_set($config['timezone'] ?? 'America/Mexico_City');
    return $config;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) {
        return $pdo;
    }

    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }

    $pdo = new PDO('sqlite:' . $dir . '/analytics.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    // Si dos visitas escriben a la vez, la segunda espera (hasta 5 s) en lugar de fallar.
    $pdo->exec('PRAGMA busy_timeout = 5000');
    // Modo de diario clásico (no WAL): WAL usa memoria compartida y falla en
    // sistemas de archivos de red como los de algunos hostings compartidos.
    $pdo->exec('PRAGMA journal_mode = DELETE');
    $pdo->exec('
        CREATE TABLE IF NOT EXISTS events (
            id       INTEGER PRIMARY KEY,
            ts       INTEGER NOT NULL,
            day      TEXT    NOT NULL,
            event    TEXT    NOT NULL,
            detail   TEXT,
            path     TEXT,
            visitor  TEXT    NOT NULL,
            referrer TEXT,
            device   TEXT
        )
    ');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_events_day ON events (day, event)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_events_visitor ON events (visitor, ts)');
    return $pdo;
}

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}
