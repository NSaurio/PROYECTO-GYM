<?php
declare(strict_types=1);
define('SIN_SESION', true);
require __DIR__ . '/../_lib.php';

solo_get();
header('Cache-Control: public, max-age=60');

$st = db()->query(
    "SELECT c.nombre AS clase, c.duracion_min, h.dia_semana,
            TIME_FORMAT(h.hora_inicio, '%H:%i') AS inicio, TIME_FORMAT(h.hora_fin, '%H:%i') AS fin,
            h.sala, e.nombre AS entrenador
     FROM horarios_clase h
     JOIN clases c ON c.id = h.clase_id AND c.activo = 1
     LEFT JOIN entrenadores e ON e.id = c.entrenador_id AND e.activo = 1
     ORDER BY h.dia_semana ASC, h.hora_inicio ASC"
);
$horarios = [];
foreach ($st->fetchAll() as $h) {
    $horarios[] = [
        'clase' => $h['clase'], 'duracion_min' => (int) $h['duracion_min'],
        'dia_semana' => (int) $h['dia_semana'], 'inicio' => $h['inicio'], 'fin' => $h['fin'],
        'sala' => $h['sala'], 'entrenador' => $h['entrenador'],
    ];
}
responder(200, ['ok' => true, 'horarios' => $horarios]);
