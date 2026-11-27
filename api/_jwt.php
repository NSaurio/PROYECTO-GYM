<?php
declare(strict_types=1);

/* Utilidad JWT (HS256 - RFC 7519) sin dependencias externas. */

const JWT_EXPIRACION_DEFECTO = 40;

function jwt_b64url_encode(string $datos): string
{
    return rtrim(strtr(base64_encode($datos), '+/', '-_'), '=');
}

function jwt_b64url_decode(string $datos)
{
    $resto = strlen($datos) % 4;
    if ($resto > 0) {
        $datos .= str_repeat('=', 4 - $resto);
    }
    return base64_decode(strtr($datos, '-_', '+/'), true);
}

function jwt_codificar(array $payload, string $secreto, int $ttlSegundos = JWT_EXPIRACION_DEFECTO): array
{
    $ahora = time();
    $exp = $ahora + max(1, $ttlSegundos);

    $header = ['alg' => 'HS256', 'typ' => 'JWT'];
    $cuerpo = array_merge($payload, [
        'iat' => $ahora,
        'exp' => $exp,
    ]);

    $segHeader  = jwt_b64url_encode((string) json_encode($header, JSON_UNESCAPED_UNICODE));
    $segPayload = jwt_b64url_encode((string) json_encode($cuerpo, JSON_UNESCAPED_UNICODE));
    $firma      = hash_hmac('sha256', $segHeader . '.' . $segPayload, $secreto, true);
    $segFirma   = jwt_b64url_encode($firma);

    return [
        'token'      => $segHeader . '.' . $segPayload . '.' . $segFirma,
        'iat'        => $ahora,
        'exp'        => $exp,
        'expires_in' => $exp - $ahora,
    ];
}

function jwt_decodificar(string $token, string $secreto): array
{
    $partes = explode('.', $token);
    if (count($partes) !== 3) {
        throw new RuntimeException('TOKEN_INVALID');
    }

    [$segHeader, $segPayload, $segFirma] = $partes;
    if ($segHeader === '' || $segPayload === '' || $segFirma === '') {
        throw new RuntimeException('TOKEN_INVALID');
    }

    $headerJson  = jwt_b64url_decode($segHeader);
    $payloadJson = jwt_b64url_decode($segPayload);
    $firmaBin    = jwt_b64url_decode($segFirma);

    if ($headerJson === false || $payloadJson === false || $firmaBin === false) {
        throw new RuntimeException('TOKEN_INVALID');
    }

    $header  = json_decode($headerJson, true);
    $payload = json_decode($payloadJson, true);

    if (!is_array($header) || !is_array($payload) || ($header['alg'] ?? '') !== 'HS256') {
        throw new RuntimeException('TOKEN_INVALID');
    }

    $firmaEsperada = hash_hmac('sha256', $segHeader . '.' . $segPayload, $secreto, true);
    if (!hash_equals($firmaEsperada, $firmaBin)) {
        throw new RuntimeException('TOKEN_INVALID');
    }

    $ahora = time();
    if (isset($payload['nbf']) && $ahora < (int) $payload['nbf']) {
        throw new RuntimeException('TOKEN_INVALID');
    }
    if (!isset($payload['exp']) || $ahora >= (int) $payload['exp']) {
        throw new RuntimeException('TOKEN_EXPIRED');
    }

    return $payload;
}

function obtener_cabecera_authorization(): string
{
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        return trim((string) $_SERVER['HTTP_AUTHORIZATION']);
    }
    if (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        return trim((string) $_SERVER['REDIRECT_HTTP_AUTHORIZATION']);
    }
    if (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $clave => $valor) {
            if (strcasecmp((string) $clave, 'Authorization') === 0) {
                return trim((string) $valor);
            }
        }
    }
    return '';
}
