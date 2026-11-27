<?php
declare(strict_types=1);
require __DIR__ . '/../_lib.php';

solo_post();
$uid = exigir_sesion();
$d = leer_json();

if (($d['aceptar'] ?? false) !== true) {
    fallar(422, 'Debes aceptar expresamente para continuar.');
}

db()->prepare('UPDATE usuarios SET consentimiento_corporal = COALESCE(consentimiento_corporal, NOW()) WHERE id = ?')
    ->execute([$uid]);

responder(200, ['ok' => true]);
