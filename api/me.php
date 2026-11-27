<?php
declare(strict_types=1);
require __DIR__ . '/_lib.php';

solo_get();

// Si envían cabecera Authorization: Bearer <token>, se valida estrictamente el JWT (401 si expiró o es inválido).
$porJwt = autenticar_desde_jwt();
if ($porJwt !== null) {
    $payload = $GLOBALS['_fitlife_jwt_payload'] ?? [];
    $exp = (int) ($payload['exp'] ?? 0);
    responder(200, [
        'ok'                 => true,
        'autenticado'        => true,
        'metodo'             => 'jwt',
        'id'                 => (int) $porJwt['id'],
        'nombre'             => $porJwt['nombre'],
        'correo'             => $porJwt['correo'],
        'rol'                => $porJwt['rol'],
        'exp'                => $exp,
        'segundos_restantes' => max(0, $exp - time()),
    ]);
}

// Compatibilidad con sesión PHP del navegador.
if (empty($_SESSION['usuario_id'])) {
    responder(200, ['autenticado' => false]);
}

responder(200, [
    'ok'          => true,
    'autenticado' => true,
    'metodo'      => 'session',
    'nombre'      => $_SESSION['nombre'] ?? '',
]);
