<?php
declare(strict_types=1);
require __DIR__ . '/../_lib.php';

$uid = exigir_sesion();
exigir_consentimiento($uid);
$pdo = db();
$reglas = reglas_medidas();

/* Última medida registrada de una columna (el nombre viene de la lista blanca reglas_medidas). */
function ultima_medida(PDO $pdo, int $uid, string $col): ?float
{
    $st = $pdo->prepare("SELECT $col FROM medidas_corporales WHERE usuario_id = ? AND $col IS NOT NULL ORDER BY fecha DESC, id DESC LIMIT 1");
    $st->execute([$uid]);
    $v = $st->fetchColumn();
    return $v === false ? null : (float) $v;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $st = $pdo->prepare('SELECT id, medida, valor_inicial, valor_objetivo, fecha_limite, estado FROM metas WHERE usuario_id = ? ORDER BY estado = \'activa\' DESC, id DESC LIMIT 50');
    $st->execute([$uid]);
    $metas = [];

    foreach ($st->fetchAll() as $m) {
        $actual   = ultima_medida($pdo, $uid, $m['medida']);
        $inicial  = (float) $m['valor_inicial'];
        $objetivo = (float) $m['valor_objetivo'];
        $progreso = 0.0;
        if ($actual !== null && $inicial !== $objetivo) {
            $progreso = max(0.0, min(100.0, ($inicial - $actual) / ($inicial - $objetivo) * 100));
        }

        $estado = $m['estado'];
        if ($estado === 'activa' && $progreso >= 100) {
            $pdo->prepare("UPDATE metas SET estado = 'lograda' WHERE id = ?")->execute([$m['id']]);
            $estado = 'lograda';
        }

        $metas[] = [
            'id' => (int) $m['id'], 'medida' => $m['medida'],
            'etiqueta' => $reglas[$m['medida']][3], 'unidad' => $reglas[$m['medida']][4],
            'valor_inicial' => $inicial, 'valor_objetivo' => $objetivo, 'valor_actual' => $actual,
            'progreso' => round($progreso), 'fecha_limite' => $m['fecha_limite'], 'estado' => $estado,
        ];
    }
    responder(200, ['ok' => true, 'metas' => $metas]);
}

solo_post();
$d = leer_json();

$medida = (string) ($d['medida'] ?? '');
if (!isset($reglas[$medida])) {
    fallar(422, 'Selecciona una medida válida.');
}
[$min, $max, $dec, $etiqueta, $unidad] = $reglas[$medida];

$objetivo = numero($d, 'valor_objetivo', $min, $max, $dec, 'El objetivo');
if ($objetivo === null) {
    fallar(422, 'Ingresa el valor objetivo.');
}

$inicial = ultima_medida($pdo, $uid, $medida);
if ($inicial === null) {
    fallar(422, "Registra primero una medida de $etiqueta para poder crear la meta.");
}
if (abs($inicial - $objetivo) < 0.05) {
    fallar(422, 'El objetivo es igual a tu medida actual.');
}

$fechaLimite = null;
$texto = trim((string) ($d['fecha_limite'] ?? ''));
if ($texto !== '') {
    $fechaLimite = validar_fecha($texto, 'La fecha límite');
    if ($fechaLimite <= date('Y-m-d')) {
        fallar(422, 'La fecha límite debe ser posterior a hoy.');
    }
}

// Metas de peso saludables: se avisa (y se bloquea lo extremo) según el ritmo semanal que implican.
$aviso = null;
if ($medida === 'peso_kg') {
    if ($objetivo < 35) {
        fallar(422, 'Ese peso objetivo es demasiado bajo. Si tienes dudas, consulta con un profesional de la salud.');
    }
    if ($fechaLimite !== null) {
        $dias = max(7, (int) ((strtotime($fechaLimite) - strtotime(date('Y-m-d'))) / 86400));
        $ritmo = abs($inicial - $objetivo) / ($dias / 7);
        if ($ritmo > 2) {
            fallar(422, 'Esa meta implica cambiar más de 2 kg por semana, lo cual no es seguro. Amplía el plazo o elige un objetivo más cercano.');
        }
        if ($ritmo > 1) {
            $aviso = 'Tu meta implica cambiar más de 1 kg por semana. Un ritmo de 0,25 a 1 kg semanal suele ser más sostenible; considera consultar a un profesional.';
        }
    }
}

$st = $pdo->prepare("SELECT COUNT(*) FROM metas WHERE usuario_id = ? AND estado = 'activa'");
$st->execute([$uid]);
if ((int) $st->fetchColumn() >= 5) {
    fallar(422, 'Ya tienes 5 metas activas. Termina o abandona alguna para crear otra.');
}

$pdo->prepare('INSERT INTO metas (usuario_id, medida, valor_inicial, valor_objetivo, fecha_limite) VALUES (?, ?, ?, ?, ?)')
    ->execute([$uid, $medida, $inicial, $objetivo, $fechaLimite]);

responder(201, ['ok' => true, 'aviso' => $aviso]);
