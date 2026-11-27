<?php
declare(strict_types=1);
define('SIN_SESION', true);
require __DIR__ . '/../_lib.php';

solo_get();
header('Cache-Control: public, max-age=60');

$st = db()->query('SELECT nombre, descripcion, precio_mensual, duracion_dias FROM planes WHERE activo = 1 ORDER BY precio_mensual ASC');
$planes = [];
foreach ($st->fetchAll() as $p) {
    $planes[] = [
        'nombre'         => $p['nombre'],
        'descripcion'    => $p['descripcion'],
        'precio_mensual' => (float) $p['precio_mensual'],
        'duracion_dias'  => (int) $p['duracion_dias'],
    ];
}
responder(200, ['ok' => true, 'planes' => $planes]);
