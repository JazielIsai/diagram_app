<?php
// Envía solicitudes de plantillas y diagramas a medida desde el mismo sitio.

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
date_default_timezone_set('America/Mexico_City');

function respond(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, 'Método no permitido.');
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
if ($origin !== '' && strcasecmp((string) parse_url($origin, PHP_URL_HOST), (string) parse_url('http://' . $host, PHP_URL_HOST)) !== 0) {
    respond(403, 'Origen no permitido.');
}

if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 8192) {
    respond(413, 'Solicitud demasiado larga.');
}

$data = json_decode((string) file_get_contents('php://input', false, null, 0, 8192), true);
if (!is_array($data)) {
    respond(400, 'Solicitud no válida.');
}

if (!empty($data['website'])) {
    respond(200, 'Solicitud recibida.'); // Campo invisible para bots.
}

$openedAt = filter_var($data['openedAt'] ?? null, FILTER_VALIDATE_INT);
$elapsed = $openedAt ? (int) (microtime(true) * 1000) - $openedAt : 0;
if ($elapsed < 2500 || $elapsed > 3600000) {
    respond(400, 'Vuelve a abrir el formulario e inténtalo de nuevo.');
}

$field = static fn (string $key): string => is_string($data[$key] ?? null) ? trim($data[$key]) : '';
$service = $field('service');
$niche = $field('niche');
$name = $field('name');
$email = $field('email');
$template = $field('template');
$details = $field('details');

$services = ['adaptacion', 'paquete-educacion', 'paquete-negocios', 'diagrama-medida'];
$niches = ['educacion', 'proyectos', 'negocios', 'tecnologia', 'medicina', 'arquitectura', 'dibujo', 'historia', 'liderazgo', 'cronogramas', 'tareas'];
if (!in_array($service, $services, true) || !in_array($niche, $niches, true)
    || $name === '' || strlen($name) > 160
    || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 160 || preg_match('/[\r\n]/', $email)
    || strlen($template) > 200 || strlen($details) < 20 || strlen($details) > 6000) {
    respond(422, 'Revisa los datos del formulario.');
}

// Límite global sencillo: evita superar el límite de envíos sin guardar IPs.
$dir = __DIR__ . '/data';
if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
    respond(503, 'El formulario no está disponible.');
}
$file = fopen($dir . '/contact-limit.json', 'c+');
if (!$file || !flock($file, LOCK_EX)) {
    respond(503, 'El formulario no está disponible.');
}
$saved = json_decode((string) stream_get_contents($file), true) ?: [];
$today = date('Y-m-d');
$count = ($saved['date'] ?? '') === $today ? (int) ($saved['count'] ?? 0) : 0;
$last = (int) ($saved['last'] ?? 0);
if ($count >= 50 || time() - $last < 8) {
    flock($file, LOCK_UN);
    fclose($file);
    respond(429, 'Hay demasiadas solicitudes. Inténtalo más tarde.');
}

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
$from = $config['contact_from'] ?? 'no-reply@isai-dev.com';
if (!filter_var($from, FILTER_VALIDATE_EMAIL)) {
    flock($file, LOCK_UN);
    fclose($file);
    respond(503, 'El correo del sitio no está configurado.');
}

$body = "Nueva solicitud desde Diagramas\n\n"
    . "Servicio: {$service}\nNicho: {$niche}\nPlantilla: {$template}\n"
    . "Nombre: {$name}\nCorreo: {$email}\n\nDetalles:\n{$details}\n";
$headers = [
    'From: Diagramas <' . $from . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
];

try {
    $sent = mail('code.isai.dev@gmail.com', 'Nueva solicitud de diagramas', $body, implode("\r\n", $headers));
} catch (Throwable $error) {
    error_log('contact.php: ' . $error->getMessage());
    $sent = false;
}
if ($sent) {
    rewind($file);
    ftruncate($file, 0);
    fwrite($file, json_encode(['date' => $today, 'count' => $count + 1, 'last' => time()]));
    fflush($file);
}
flock($file, LOCK_UN);
fclose($file);

if (!$sent) {
    error_log('contact.php: mail() no aceptó la solicitud.');
    respond(503, 'No se pudo enviar el correo. Inténtalo más tarde.');
}

respond(200, 'Solicitud enviada.');
