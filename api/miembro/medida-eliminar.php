<?php
declare(strict_types=1);
require __DIR__ . '/../_lib.php';

solo_post();
$uid = exigir_sesion();
$d = leer_json();
$id = (int) ($d['id'] ?? 0);

$st = db()->prepare('DELETE FROM medidas_corporales WHERE id = ? AND usuario_id = ?');
$st->execute([$id, $uid]);

if ($st->rowCount() === 0) {
    fallar(404, 'No se encontró ese registro.');
}
responder(200, ['ok' => true]);
