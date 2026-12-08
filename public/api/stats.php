<?php
// Panel de estadísticas privado: https://diagrama.isai-dev.com/api/stats.php

declare(strict_types=1);
require __DIR__ . '/lib.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

$config = app_config();

session_set_cookie_params([
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Strict',
]);
session_start();

$error = '';
$passwordOk = static function (string $input) use ($config): bool {
    $stored = (string) ($config['password'] ?? '');
    if ($stored === '' || $stored === 'cambia-esta-contraseña') {
        return false;
    }
    return str_starts_with($stored, '$2y$') ? password_verify($input, $stored) : hash_equals($stored, $input);
};

if (isset($_GET['salir'])) {
    $_SESSION = [];
    session_destroy();
    header('Location: stats.php');
    exit;
}

if ($config && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($passwordOk((string) ($_POST['password'] ?? ''))) {
        session_regenerate_id(true);
        $_SESSION['stats_ok'] = true;
        header('Location: stats.php');
        exit;
    }
    sleep(1); // frena intentos de adivinar la contraseña
    $error = 'Contraseña incorrecta.';
}

$loggedIn = !empty($_SESSION['stats_ok']);

// Respaldos (solo con sesión iniciada):
//   ?respaldo=1        → copia de este momento
//   ?respaldo=AAAA-MM  → una de las copias mensuales automáticas
if ($config && $loggedIn && isset($_GET['respaldo'])) {
    $month = (string) $_GET['respaldo'];
    if (preg_match('/^\d{4}-\d{2}$/', $month)) {
        $file = backups_dir() . "/estadisticas-{$month}.sqlite";
        if (!is_file($file)) {
            http_response_code(404);
            exit('Ese respaldo no existe.');
        }
        $name = "estadisticas-{$month}.sqlite";
        $tmp = null;
    } else {
        $tmp = tempnam(sys_get_temp_dir(), 'stats');
        @unlink($tmp);
        db()->exec('VACUUM INTO ' . db()->quote($tmp)); // copia segura aunque haya visitas escribiendo
        $file = $tmp;
        $name = 'estadisticas-' . date('Y-m-d') . '.sqlite';
    }
    mark_backup_downloaded();
    header('Content-Type: application/vnd.sqlite3');
    header('Content-Disposition: attachment; filename="' . $name . '"');
    header('Content-Length: ' . filesize($file));
    readfile($file);
    if ($tmp) {
        unlink($tmp);
    }
    exit;
}

// ---------- Datos ----------
$ranges = [7 => '7 días', 30 => '30 días', 90 => '90 días'];
$range = (int) ($_GET['dias'] ?? 30);
if (!isset($ranges[$range])) {
    $range = 30;
}

if ($config && $loggedIn) {
    $pdo = db();
    ensure_monthly_backup();
    $backups = list_backups();
    $lastDownload = last_backup_download();
    $daysSinceDownload = $lastDownload ? (int) floor((time() - $lastDownload) / 86400) : null;
    $needsBackup = $daysSinceDownload === null || $daysSinceDownload >= 30;
    $today = date('Y-m-d');
    $from = date('Y-m-d', strtotime("-" . ($range - 1) . " days"));

    $one = static function (string $sql, array $params = []) use ($pdo) {
        $st = $pdo->prepare($sql);
        $st->execute($params);
        return (int) $st->fetchColumn();
    };
    $all = static function (string $sql, array $params = []) use ($pdo): array {
        $st = $pdo->prepare($sql);
        $st->execute($params);
        return $st->fetchAll();
    };

    // Nuevos vs. regresaron. "Regresó" = lo hemos visto en 2 o más días distintos (en cualquier momento).
    // "Nuevo" = su primera visita cae en el periodo y todavía no vuelve otro día. Nuevos + regresaron = únicos.
    $loyalty = $all("
        WITH history AS (
            SELECT visitor, MIN(day) AS first_day, COUNT(DISTINCT day) AS days FROM events GROUP BY visitor
        )
        SELECT
            COALESCE(SUM(h.days >= 2), 0) AS came_back,
            COALESCE(SUM(h.days < 2), 0) AS new_once
        FROM (SELECT DISTINCT visitor FROM events WHERE day >= ?) active
        JOIN history h ON h.visitor = active.visitor
    ", [$from])[0];
    $returning = (int) $loyalty['came_back'];
    $newOnce = (int) $loyalty['new_once'];
    $activeTotal = $returning + $newOnce;
    $returnRate = $activeTotal > 0 ? (int) round($returning / $activeTotal * 100) : 0;

    // Visitantes que llegaron por primera vez cada día (para la gráfica).
    $firstsByDay = array_column($all("
        SELECT first_day AS day, COUNT(*) AS n
        FROM (SELECT visitor, MIN(day) AS first_day FROM events GROUP BY visitor)
        WHERE first_day >= ? GROUP BY first_day
    ", [$from]), 'n', 'day');

    $tiles = [
        ['Visitantes únicos', $one("SELECT COUNT(DISTINCT visitor) FROM events WHERE day >= ?", [$from]),
            'Hoy: ' . $one("SELECT COUNT(DISTINCT visitor) FROM events WHERE day = ?", [$today])],
        ['Regresaron otro día', $returning,
            $activeTotal > 0 ? "{$returnRate}% de los visitantes · {$newOnce} nuevos" : 'Aún sin datos'],
        ['Páginas vistas', $one("SELECT COUNT(*) FROM events WHERE event = 'page_view' AND day >= ?", [$from]),
            'Hoy: ' . $one("SELECT COUNT(*) FROM events WHERE event = 'page_view' AND day = ?", [$today])],
        ['Usaron el editor', $one("SELECT COUNT(DISTINCT visitor) FROM events WHERE path = '/editor' AND day >= ?", [$from]),
            'Personas que abrieron /editor'],
        ['Descargas', $one("SELECT COUNT(*) FROM events WHERE event IN ('export_png', 'export_pdf', 'export_svg') AND day >= ?", [$from]),
            'PNG: ' . $one("SELECT COUNT(*) FROM events WHERE event = 'export_png' AND day >= ?", [$from])
            . ' · PDF: ' . $one("SELECT COUNT(*) FROM events WHERE event = 'export_pdf' AND day >= ?", [$from])
            . ' · SVG: ' . $one("SELECT COUNT(*) FROM events WHERE event = 'export_svg' AND day >= ?", [$from])],
        ['Clics en donar', $one("SELECT COUNT(*) FROM events WHERE event = 'donate_click' AND day >= ?", [$from]),
            'Por ' . $one("SELECT COUNT(DISTINCT visitor) FROM events WHERE event = 'donate_click' AND day >= ?", [$from]) . ' personas'],
    ];

    // Serie diaria completa (los días sin datos cuentan como 0).
    $rows = $all("
        SELECT day, COUNT(DISTINCT visitor) AS visitors, SUM(event = 'page_view') AS views
        FROM events WHERE day >= ? GROUP BY day
    ", [$from]);
    $byDay = array_column($rows, null, 'day');
    $daily = [];
    for ($i = $range - 1; $i >= 0; $i--) {
        $d = date('Y-m-d', strtotime("-$i days"));
        $daily[] = [
            'day' => $d,
            'visitors' => (int) ($byDay[$d]['visitors'] ?? 0),
            'views' => (int) ($byDay[$d]['views'] ?? 0),
            'new' => (int) ($firstsByDay[$d] ?? 0),
        ];
    }
    $maxDaily = max(1, ...array_column($daily, 'visitors'));

    $events = $all("
        SELECT event, COUNT(*) AS total, COUNT(DISTINCT visitor) AS people
        FROM events WHERE day >= ? GROUP BY event ORDER BY total DESC
    ", [$from]);

    $breakdown = static fn (string $sql) => $all($sql, [$from]);
    $lists = [
        'Plantillas más usadas' => $breakdown("SELECT detail AS label, COUNT(*) AS total FROM events WHERE event = 'template' AND day >= ? GROUP BY detail ORDER BY total DESC LIMIT 10"),
        'De dónde llegan' => $breakdown("SELECT COALESCE(referrer, 'Directo / desconocido') AS label, COUNT(*) AS total FROM events WHERE event = 'page_view' AND day >= ? GROUP BY label ORDER BY total DESC LIMIT 10"),
        'Dispositivos' => $breakdown("SELECT device AS label, COUNT(DISTINCT visitor) AS total FROM events WHERE day >= ? GROUP BY device ORDER BY total DESC"),
        'Donaciones por método' => $breakdown("SELECT detail AS label, COUNT(*) AS total FROM events WHERE event = 'donate_click' AND day >= ? GROUP BY detail ORDER BY total DESC"),
    ];
}

$templateNames = [
    'blank' => 'En blanco', 'workflow' => 'Flujo de trabajo', 'conceptMap' => 'Mapa conceptual',
    'mindMap' => 'Mapa mental', 'orgChart' => 'Organigrama', 'pdca' => 'Ciclo PDCA',
    'login' => 'Inicio de sesión', 'project' => 'Etapas de proyecto', 'foda' => 'Análisis FODA',
    'paypal' => 'PayPal', 'mercadopago' => 'Mercado Pago',
];
$fmt = static fn (int $n): string => number_format($n, 0, '.', ',');
$shortMonth = static fn (int $m): string => ['', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][$m] ?? '';
$shortDate = static function (string $d): string {
    $m = ['', 'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    [$y, $mo, $da] = explode('-', $d);
    return (int) $da . ' ' . $m[(int) $mo];
};
?>
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Estadísticas · Diagramas</title>
<style>
  :root {
    --bg: #f8fafc; --surface: #ffffff; --border: #e2e8f0; --grid: #eef2f6;
    --text: #0f172a; --muted: #64748b; --bar: #2563eb; --bar-hover: #1d4ed8; --danger: #dc2626;
    color-scheme: light;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0b1220; --surface: #111a2e; --border: #1f2a44; --grid: #18223a;
      --text: #e2e8f0; --muted: #94a3b8; --bar: #60a5fa; --bar-hover: #93c5fd; --danger: #f87171;
      color-scheme: dark;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text); font: 14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .wrap { width: min(1120px, 100%); margin: 0 auto; padding: 24px 16px 48px; }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 20px; }
  h1 { font-size: 20px; margin: 0 auto 0 0; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); margin: 0 0 14px; font-weight: 600; }
  a { color: inherit; }
  .seg { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; background: var(--surface); }
  .seg a { padding: 6px 12px; text-decoration: none; color: var(--muted); }
  .seg a[aria-current] { background: var(--bar); color: #fff; }
  .link { color: var(--muted); font-size: 13px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
  .tiles { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; margin-bottom: 16px; }
  @media (max-width: 1100px) { .tiles { grid-template-columns: repeat(3, 1fr); } }
  .tile .label { color: var(--muted); font-size: 13px; }
  .tile .value { font-size: 30px; font-weight: 700; letter-spacing: -.02em; line-height: 1.2; margin: 4px 0 2px; font-variant-numeric: tabular-nums; }
  .tile .sub { color: var(--muted); font-size: 12px; }

  /* Gráfica de barras: visitantes únicos por día */
  .chart { position: relative; height: 220px; margin: 8px 0 0 36px; border-bottom: 1px solid var(--border); }
  .chart .gridline { position: absolute; left: 0; right: 0; border-top: 1px dashed var(--grid); }
  .chart .gridline span { position: absolute; left: -36px; top: -8px; width: 30px; text-align: right; font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .bars { position: absolute; inset: 0; display: flex; align-items: flex-end; gap: 2px; }
  .col { position: relative; flex: 1; height: 100%; display: flex; align-items: flex-end; cursor: default; }
  .col .bar { width: 100%; min-height: 2px; background: var(--bar); border-radius: 4px 4px 0 0; }
  .col:hover .bar, .col:focus .bar { background: var(--bar-hover); }
  .col .tip {
    display: none; position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%);
    z-index: 2; white-space: nowrap; padding: 6px 10px; border-radius: 8px; font-size: 12px;
    background: var(--text); color: var(--surface); box-shadow: 0 6px 16px rgba(0,0,0,.2);
  }
  .col:hover .tip, .col:focus .tip { display: block; }
  .col .tip b { font-variant-numeric: tabular-nums; }
  .xlabels { display: flex; gap: 2px; margin: 6px 0 0 36px; font-size: 11px; color: var(--muted); overflow: hidden; }
  .xlabels span { flex: 1; text-align: center; overflow: visible; white-space: nowrap; }

  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 8px 0; border-bottom: 1px solid var(--border); }
  th { font-size: 12px; color: var(--muted); font-weight: 500; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; padding-left: 12px; }
  .hbar { height: 6px; margin-top: 6px; border-radius: 0 4px 4px 0; background: var(--bar); opacity: .85; }
  .empty { color: var(--muted); margin: 0; }
  .note { color: var(--muted); font-size: 12px; margin-top: 24px; }
  .backup-alert { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; padding: 12px 16px; border: 1px solid #fed7aa; border-radius: 12px; background: #fff7ed; color: #431407; }
  .backup-alert p { margin: 0; flex: 1; }
  .backup-alert span { font-size: 22px; }
  .btn-link { padding: 8px 14px; border-radius: 8px; background: var(--bar); color: #fff; text-decoration: none; font-weight: 600; white-space: nowrap; }
  .backups { margin-top: 16px; }
  .backups__intro { color: var(--muted); margin: 0 0 8px; }
  .backups__muted { color: var(--muted); font-size: 13px; }
  .backups a { color: var(--bar); font-weight: 600; }
  @media (prefers-color-scheme: dark) { .backup-alert { background: #2a1708; border-color: #7c2d12; color: #fed7aa; } }
  @media (max-width: 600px) { .backup-alert { flex-wrap: wrap; } }

  .login { max-width: 360px; margin: 12vh auto 0; }
  .login form { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
  input[type=password] { padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; font: inherit; background: var(--bg); color: var(--text); }
  button { padding: 10px 12px; border: 0; border-radius: 8px; background: var(--bar); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
  .error { color: var(--danger); margin: 0; }

  @media (max-width: 900px) { .tiles { grid-template-columns: repeat(2, 1fr); } .grid2 { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<div class="wrap">

<?php if (!$config): ?>
  <div class="card login">
    <h1>Falta configurar</h1>
    <p>Copia <code>api/config.example.php</code> como <code>api/config.php</code> y pon tu contraseña.</p>
  </div>

<?php elseif (!$loggedIn): ?>
  <div class="card login">
    <h1>Estadísticas</h1>
    <form method="post">
      <input type="password" name="password" placeholder="Contraseña" autofocus required aria-label="Contraseña">
      <?php if ($error): ?><p class="error"><?= e($error) ?></p><?php endif; ?>
      <button type="submit">Entrar</button>
    </form>
  </div>

<?php else: ?>
  <header>
    <h1>Estadísticas · Diagramas</h1>
    <nav class="seg" aria-label="Periodo">
      <?php foreach ($ranges as $days => $label): ?>
        <a href="?dias=<?= $days ?>" <?= $days === $range ? 'aria-current="page"' : '' ?>><?= e($label) ?></a>
      <?php endforeach; ?>
    </nav>
    <a class="link" href="?respaldo=1">Descargar respaldo</a>
    <a class="link" href="?salir=1">Cerrar sesión</a>
  </header>

  <?php if ($needsBackup): ?>
    <div class="backup-alert" role="status">
      <span aria-hidden="true">💾</span>
      <p>
        <?= $daysSinceDownload === null
            ? '<b>Aún no has descargado un respaldo de tus estadísticas.</b>'
            : '<b>Hace ' . $daysSinceDownload . ' días que no descargas un respaldo.</b>' ?>
        Guárdalo en tu computadora o en Drive por si algo le pasa al servidor.
      </p>
      <a class="btn-link" href="?respaldo=1">Descargar respaldo</a>
    </div>
  <?php endif; ?>

  <section class="tiles">
    <?php foreach ($tiles as [$label, $value, $sub]): ?>
      <div class="card tile">
        <div class="label"><?= e($label) ?></div>
        <div class="value"><?= $fmt($value) ?></div>
        <div class="sub"><?= e($sub) ?></div>
      </div>
    <?php endforeach; ?>
  </section>

  <section class="card">
    <h2>Visitantes únicos por día · últimos <?= e($ranges[$range]) ?></h2>
    <div class="chart" role="img" aria-label="Visitantes únicos por día">
      <?php foreach ([1, 0.5] as $f): $v = (int) round($maxDaily * $f); ?>
        <div class="gridline" style="top: <?= (1 - $v / $maxDaily) * 100 ?>%"><span><?= $fmt($v) ?></span></div>
      <?php endforeach; ?>
      <div class="bars">
        <?php foreach ($daily as $d): ?>
          <div class="col" tabindex="0">
            <div class="bar" style="height: <?= $d['visitors'] / $maxDaily * 100 ?>%"></div>
            <div class="tip"><?= e($shortDate($d['day'])) ?> · <b><?= $fmt($d['visitors']) ?></b> visitantes (<?= $fmt($d['new']) ?> nuevos, <?= $fmt(max(0, $d['visitors'] - $d['new'])) ?> regresaron) · <b><?= $fmt($d['views']) ?></b> vistas</div>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
    <div class="xlabels" aria-hidden="true">
      <?php // Etiquetas contadas desde hoy hacia atrás, para que la última nunca choque con otra.
      $step = max(1, (int) ceil(count($daily) / 7));
      foreach ($daily as $i => $d): ?>
        <span><?= ((count($daily) - 1 - $i) % $step === 0) ? e($shortDate($d['day'])) : '' ?></span>
      <?php endforeach; ?>
    </div>
  </section>

  <div class="grid2">
    <section class="card">
      <h2>Qué hace la gente</h2>
      <?php if (!$events): ?>
        <p class="empty">Aún no hay datos en este periodo.</p>
      <?php else: ?>
        <table>
          <thead><tr><th>Acción</th><th class="num">Veces</th><th class="num">Personas</th></tr></thead>
          <tbody>
          <?php foreach ($events as $row): ?>
            <tr>
              <td><?= e(EVENTS[$row['event']] ?? $row['event']) ?></td>
              <td class="num"><?= $fmt((int) $row['total']) ?></td>
              <td class="num"><?= $fmt((int) $row['people']) ?></td>
            </tr>
          <?php endforeach; ?>
          </tbody>
        </table>
      <?php endif; ?>
    </section>

    <?php foreach ($lists as $title => $items): $max = max(1, ...array_map('intval', array_column($items, 'total') ?: [0])); ?>
      <section class="card">
        <h2><?= e($title) ?></h2>
        <?php if (!$items): ?>
          <p class="empty">Aún no hay datos en este periodo.</p>
        <?php else: ?>
          <table>
            <tbody>
            <?php foreach ($items as $item): ?>
              <tr>
                <td>
                  <?= e($templateNames[$item['label']] ?? $item['label']) ?>
                  <div class="hbar" style="width: <?= (int) $item['total'] / $max * 100 ?>%"></div>
                </td>
                <td class="num"><?= $fmt((int) $item['total']) ?></td>
              </tr>
            <?php endforeach; ?>
            </tbody>
          </table>
        <?php endif; ?>
      </section>
    <?php endforeach; ?>
  </div>

  <section class="card backups">
    <h2>Respaldos</h2>
    <p class="backups__intro">
      Cada mes se guarda sola una copia en el servidor (se conservan las últimas <?= BACKUP_KEEP ?>).
      Descarga una de vez en cuando para tener tu propia copia fuera del servidor.
      <?= $lastDownload ? 'Última descarga: ' . e(date('d/m/Y', $lastDownload)) . '.' : '' ?>
    </p>
    <table>
      <tbody>
        <tr>
          <td><b>Ahora mismo</b> <span class="backups__muted">· copia al momento</span></td>
          <td class="num"><a href="?respaldo=1">Descargar</a></td>
        </tr>
        <?php foreach ($backups as $bk): [$y, $m] = explode('-', $bk['month']); ?>
          <tr>
            <td><?= e($shortMonth((int) $m) . ' ' . $y) ?> <span class="backups__muted">· <?= e(number_format($bk['size'] / 1024, 0)) ?> KB</span></td>
            <td class="num"><a href="?respaldo=<?= e($bk['month']) ?>">Descargar</a></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </section>

  <p class="note">
    Datos anónimos: no se guardan IPs ni información personal. Un "visitante" es un navegador
    (la misma persona en el celular y en la computadora cuenta como dos). No se cuentan bots ni
    visitas con "No rastrear" activado.
    <br>"Regresaron otro día" = visitantes que han entrado en 2 o más días distintos (antes o durante el periodo).
    "Nuevos" = su primera visita fue en el periodo y aún no vuelven otro día. Nuevos + regresaron = visitantes únicos.
  </p>
<?php endif; ?>

</div>
</body>
</html>
