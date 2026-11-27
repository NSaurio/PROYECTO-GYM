<?php
declare(strict_types=1);
require __DIR__ . '/../_lib.php';

solo_post();
$uid = exigir_sesion();
$d = leer_json();

if (($d['confirmar'] ?? false) !== true) {
    fallar(422, 'Falta la confirmación.');
}

// Retira el consentimiento y elimina todas las medidas y metas del miembro.
$pdo = db();
$pdo->beginTransaction();
$pdo->prepare('DELETE FROM medidas_corporales WHERE usuario_id = ?')->execute([$uid]);
$pdo->prepare('DELETE FROM metas WHERE usuario_id = ?')->execute([$uid]);
$pdo->prepare('UPDATE usuarios SET consentimiento_corporal = NULL WHERE id = ?')->execute([$uid]);
$pdo->commit();

responder(200, ['ok' => true]);
