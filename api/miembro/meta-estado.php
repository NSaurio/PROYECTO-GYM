<?php
declare(strict_types=1);
require __DIR__ . '/../_lib.php';

solo_post();
$uid = exigir_sesion();
$d = leer_json();

$id = (int) ($d['id'] ?? 0);
$estado = (string) ($d['estado'] ?? '');
if (!in_array($estado, ['activa', 'abandonada'], true)) {
    fallar(422, 'Estado no válido.');
}

$st = db()->prepare("UPDATE metas SET estado = ? WHERE id = ? AND usuario_id = ? AND estado <> 'lograda'");
$st->execute([$estado, $id, $uid]);

if ($st->rowCount() === 0) {
    fallar(404, 'No se pudo actualizar esa meta.');
}
responder(200, ['ok' => true]);
