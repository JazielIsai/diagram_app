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

// ---------- Respaldos ----------
// Cada mes se guarda sola una copia de la base de datos en data/backups (se conservan las últimas 12).
// data/.htaccess impide descargarlas desde el navegador; solo se bajan desde el panel con contraseña.
const BACKUP_KEEP = 12;

function backups_dir(): string
{
    $dir = __DIR__ . '/data/backups';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    return $dir;
}

/** Crea la copia del mes en curso si todavía no existe. Devuelve la ruta creada o null. */
function ensure_monthly_backup(): ?string
{
    $dir = backups_dir();
    $file = $dir . '/estadisticas-' . date('Y-m') . '.sqlite';
    if (is_file($file)) {
        return null;
    }
    $lock = fopen($dir . '/.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        return null; // otra visita ya la está creando
    }
    try {
        if (is_file($file)) {
            return null;
        }
        db()->exec('VACUUM INTO ' . db()->quote($file)); // copia consistente aunque haya visitas escribiendo
        $all = glob($dir . '/estadisticas-*.sqlite') ?: [];
        sort($all);
        foreach (array_slice($all, 0, max(0, count($all) - BACKUP_KEEP)) as $old) {
            @unlink($old);
        }
        return $file;
    } catch (Throwable $err) {
        error_log('respaldo mensual: ' . $err->getMessage());
        return null;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/** Copias mensuales disponibles, de la más reciente a la más antigua. */
function list_backups(): array
{
    $files = glob(backups_dir() . '/estadisticas-*.sqlite') ?: [];
    rsort($files);
    return array_map(static fn ($f) => [
        'month' => substr(basename($f, '.sqlite'), strlen('estadisticas-')),
        'size' => filesize($f),
        'path' => $f,
    ], $files);
}

/** Recuerda cuándo se descargó un respaldo por última vez (para el recordatorio del panel). */
function mark_backup_downloaded(): void
{
    @file_put_contents(__DIR__ . '/data/ultimo-respaldo-descargado.txt', (string) time());
}

function last_backup_download(): ?int
{
    $file = __DIR__ . '/data/ultimo-respaldo-descargado.txt';
    return is_file($file) ? (int) file_get_contents($file) : null;
}
