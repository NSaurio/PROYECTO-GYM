<?php
declare(strict_types=1);
require __DIR__ . '/../_lib.php';

$uid = exigir_sesion();
exigir_consentimiento($uid);
$pdo = db();
$metodo = $_SERVER['REQUEST_METHOD'] ?? '';

if ($metodo === 'GET') {
    $st = $pdo->prepare(
        'SELECT id, fecha, peso_kg, cintura_cm, pecho_cm, brazo_cm, muslo_cm, nota
         FROM medidas_corporales WHERE usuario_id = ? ORDER BY fecha ASC, id ASC LIMIT 500'
    );
    $st->execute([$uid]);
    $filas = [];
    foreach ($st->fetchAll() as $f) {
        foreach (array_keys(reglas_medidas()) as $col) {
            $f[$col] = $f[$col] === null ? null : (float) $f[$col];
        }
        $f['id'] = (int) $f['id'];
        $filas[] = $f;
    }
    responder(200, ['ok' => true, 'medidas' => $filas]);
}

solo_post();
$d = leer_json();

$hoy   = date('Y-m-d');
$fecha = trim((string) ($d['fecha'] ?? '')) !== '' ? validar_fecha(trim((string) $d['fecha']), 'La fecha') : $hoy;
if ($fecha > $hoy) {
    fallar(422, 'La fecha no puede ser futura.');
}
if ($fecha < date('Y-m-d', strtotime('-5 years'))) {
    fallar(422, 'La fecha es demasiado antigua.');
}

$valores = [];
foreach (reglas_medidas() as $col => [$min, $max, $dec, $etiqueta]) {
    $valores[$col] = numero($d, $col, $min, $max, $dec, $etiqueta);
}
if (count(array_filter($valores, fn ($v) => $v !== null)) === 0) {
    fallar(422, 'Ingresa al menos una medida.');
}

$nota = texto($d, 'nota', 200);

$st = $pdo->prepare('SELECT COUNT(*) FROM medidas_corporales WHERE usuario_id = ?');
$st->execute([$uid]);
if ((int) $st->fetchColumn() >= 400) {
    fallar(422, 'Alcanzaste el máximo de registros. Elimina algunos antiguos para continuar.');
}

$pdo->prepare(
    'INSERT INTO medidas_corporales (usuario_id, fecha, peso_kg, cintura_cm, pecho_cm, brazo_cm, muslo_cm, nota)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
)->execute([$uid, $fecha, $valores['peso_kg'], $valores['cintura_cm'], $valores['pecho_cm'],
            $valores['brazo_cm'], $valores['muslo_cm'], $nota]);

responder(201, ['ok' => true, 'id' => (int) $pdo->lastInsertId()]);
