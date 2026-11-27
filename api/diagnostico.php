<?php
declare(strict_types=1);

/*  PHP <-> MySQL. Solo funciona con 'dev' => true en config.php. */
$config = require __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if (empty($config['dev'])) {
    http_response_code(404);
    echo json_encode(['message' => 'No disponible.']);
    exit;
}

$esperadas = [
    'usuarios', 'password_resets', 'intentos_login',                       // schema.sql
    'planes', 'entrenadores', 'clases', 'horarios_clase', 'membresias',   // ampliacion.sql
    'pagos', 'reservas', 'asistencias', 'equipos', 'auditoria_admin',
    'medidas_corporales', 'metas',                                         // progreso.sql
];

$informe = [
    'php'            => PHP_VERSION,
    'extension_pdo_mysql' => extension_loaded('pdo_mysql'),
    'base_de_datos'  => $config['db']['nombre'],
    'conexion'       => false,
];

if (!$informe['extension_pdo_mysql']) {
    $informe['ayuda'] = 'Activa la extensión pdo_mysql en php.ini (XAMPP la trae activa por defecto).';
    echo json_encode($informe, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

try {
    $c = $config['db'];
    $pdo = new PDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['nombre']};charset=utf8mb4", $c['usuario'], $c['clave'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);
    $informe['conexion'] = true;
    $informe['servidor_mysql'] = $pdo->query('SELECT VERSION()')->fetchColumn();

    $existentes = $pdo->query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()')->fetchAll(PDO::FETCH_COLUMN);
    $informe['tablas_faltantes'] = array_values(array_diff($esperadas, $existentes));

    $conteos = [];
    foreach (array_intersect($esperadas, $existentes) as $t) {
        $conteos[$t] = (int) $pdo->query("SELECT COUNT(*) FROM `$t`")->fetchColumn();
    }
    $informe['registros_por_tabla'] = $conteos;

    $informe['resultado'] = $informe['tablas_faltantes']
        ? 'Conectado, pero faltan tablas: ejecuta los scripts SQL pendientes (schema, ampliacion, progreso).'
        : 'Todo en orden: PHP está enlazado a la base de datos y las tablas existen.';
} catch (PDOException $e) {
    $informe['error'] = $e->getMessage();
    $informe['ayuda'] = 'Revisa usuario, clave, host y puerto en api/config.php y que el servidor MySQL esté encendido.';
}

echo json_encode($informe, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
