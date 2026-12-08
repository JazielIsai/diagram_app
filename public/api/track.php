<?php
// Recibe un evento de la app y lo guarda. Responde siempre 204 (sin contenido).
// No guarda IPs ni datos personales: solo un ID aleatorio que genera el navegador.

declare(strict_types=1);
require __DIR__ . '/lib.php';

header('Cache-Control: no-store');

$done = static function (): void {
    http_response_code(204);
    exit;
};

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || app_config() === null) {
    $done();
}

// Ignora bots y navegadores automatizados.
$ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
if ($ua === '' || preg_match('/bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python/i', $ua)) {
    $done();
}

$raw = file_get_contents('php://input', false, null, 0, 2048);
$data = json_decode((string) $raw, true);
if (!is_array($data)) {
    $done();
}

$event = (string) ($data['event'] ?? '');
$visitor = (string) ($data['visitor'] ?? '');
if (!isset(EVENTS[$event]) || !preg_match('/^[a-zA-Z0-9-]{8,64}$/', $visitor)) {
    $done();
}

$detail = isset($data['detail']) ? (string) $data['detail'] : null;
if (isset(DETAILS[$event])) {
    if (!in_array($detail, DETAILS[$event], true)) {
        $done(); // plantilla o método de pago desconocido
    }
} else {
    $detail = null;
}

$path = (string) ($data['path'] ?? '/');
$path = preg_match('#^/[a-zA-Z0-9/_-]{0,99}$#', $path) ? $path : '/';

// Solo guardamos el dominio de origen (google.com, facebook.com…), nunca la URL completa.
$referrer = null;
if (!empty($data['referrer'])) {
    $host = parse_url((string) $data['referrer'], PHP_URL_HOST);
    $own = $_SERVER['HTTP_HOST'] ?? '';
    if ($host && strcasecmp($host, $own) !== 0) {
        $referrer = substr(preg_replace('/^www\./', '', strtolower($host)), 0, 80);
    }
}

$device = preg_match('/ipad|tablet/i', $ua) ? 'Tableta' : (preg_match('/mobi|android|iphone/i', $ua) ? 'Móvil' : 'Escritorio');

try {
    $pdo = db();
    $now = time();

    // BEGIN IMMEDIATE reserva la escritura desde el inicio: si otra visita está
    // escribiendo, esta espera su turno (busy_timeout) en vez de chocar con ella.
    $pdo->exec('BEGIN IMMEDIATE');

    // Límite simple contra abusos: máximo 60 eventos por visitante por minuto.
    $recent = $pdo->prepare('SELECT COUNT(*) FROM events WHERE visitor = ? AND ts > ?');
    $recent->execute([$visitor, $now - 60]);
    $count = (int) $recent->fetchColumn();
    $recent->closeCursor();

    if ($count < 60) {
        $insert = $pdo->prepare('
            INSERT INTO events (ts, day, event, detail, path, visitor, referrer, device)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $insert->execute([$now, date('Y-m-d', $now), $event, $detail ?: null, $path, $visitor, $referrer, $device]);
    }
    $pdo->exec('COMMIT');

    // Copia automática del mes (solo la primera visita de cada mes hace el trabajo).
    ensure_monthly_backup();
} catch (Throwable $err) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('track.php: ' . $err->getMessage());
}

$done();
