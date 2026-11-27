<?php
declare(strict_types=1);
require __DIR__ . '/../_lib.php';

solo_get();
$uid = exigir_sesion();
$pdo = db();

$st = $pdo->prepare('SELECT nombre, correo, consentimiento_corporal FROM usuarios WHERE id = ?');
$st->execute([$uid]);
$u = $st->fetch();

$st = $pdo->prepare(
    "SELECT p.nombre AS plan, m.fecha_inicio, m.fecha_fin, DATEDIFF(m.fecha_fin, CURDATE()) AS dias_restantes
     FROM membresias m JOIN planes p ON p.id = m.plan_id
     WHERE m.usuario_id = ? AND m.estado = 'activa' AND m.fecha_fin >= CURDATE()
     ORDER BY m.fecha_fin DESC LIMIT 1"
);
$st->execute([$uid]);
$m = $st->fetch();

responder(200, [
    'ok'           => true,
    'usuario'      => ['nombre' => $u['nombre'], 'correo' => $u['correo']],
    'consentimiento' => !empty($u['consentimiento_corporal']),
    'membresia'    => $m ? [
        'plan'            => $m['plan'],
        'fecha_inicio'    => $m['fecha_inicio'],
        'fecha_fin'       => $m['fecha_fin'],
        'dias_restantes'  => (int) $m['dias_restantes'],
    ] : null,
]);
