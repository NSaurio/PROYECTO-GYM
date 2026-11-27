<?php
declare(strict_types=1);

/* Funciones comunes de la API. Se incluye al inicio de cada endpoint. */

$config = require __DIR__ . '/config.php';
require_once __DIR__ . '/_jwt.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    'secure'   => !empty($_SERVER['HTTPS']),
]);
// Los endpoints públicos (solo lectura) definen SIN_SESION para no crear cookies innecesarias.
if (!defined('SIN_SESION')) {
    session_start();
}

function responder(int $codigo, array $datos)
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function nombre_error_http(int $codigo): string
{
    $mapa = [
        400 => 'Bad Request',
        401 => 'Unauthorized',
        403 => 'Forbidden',
        404 => 'Not Found',
        405 => 'Method Not Allowed',
        409 => 'Conflict',
        415 => 'Unsupported Media Type',
        422 => 'Unprocessable Entity',
        429 => 'Too Many Requests',
        500 => 'Internal Server Error',
    ];
    return $mapa[$codigo] ?? 'Error';
}

function fallar(int $codigo, string $mensaje, array $extra = [])
{
    responder($codigo, array_merge([
        'ok'      => false,
        'status'  => $codigo,
        'error'   => nombre_error_http($codigo),
        'message' => $mensaje,
    ], $extra));
}

function jwt_config(): array
{
    global $config;
    $jwt = $config['jwt'] ?? [];
    return [
        'secret'     => (string) ($jwt['secret'] ?? 'fitlife_gym_jwt_secret_2026_cambia_en_produccion'),
        'expiracion' => max(1, (int) ($jwt['expiracion'] ?? JWT_EXPIRACION_DEFECTO)),
    ];
}

set_exception_handler(function (Throwable $e) {
    error_log('[fitlife] ' . $e->getMessage() . ' en ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        fallar(500, 'Ocurrió un error en el servidor. Inténtalo de nuevo.');
    }
});

function solo_post(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        header('Allow: POST');
        fallar(405, 'Método no permitido.');
    }
}

/* Exige JSON: además de ser lo que envía api.js, evita que un formulario
   de otro sitio pueda enviar peticiones a escondidas (CSRF). */
function leer_json(): array
{
    $tipo = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($tipo, 'application/json') !== 0) {
        fallar(415, 'Se esperaba una petición JSON.');
    }

    $datos = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($datos)) {
        fallar(400, 'El cuerpo de la petición no es un JSON válido.');
    }
    return $datos;
}

function db(): PDO
{
    global $config;
    static $pdo = null;

    if ($pdo === null) {
        $c = $config['db'];
        $dsn = "mysql:host={$c['host']};port={$c['port']};dbname={$c['nombre']};charset=utf8mb4";
        try {
            $pdo = new PDO($dsn, $c['usuario'], $c['clave'], [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
        } catch (PDOException $e) {
            error_log('[fitlife] conexión BD: ' . $e->getMessage());
            fallar(500, 'No se pudo conectar con la base de datos. Revisa api/config.php y que MySQL esté activo.');
        }
    }
    return $pdo;
}

/* Lee un campo de texto, lo recorta y valida longitud y caracteres de control. */
function texto(array $datos, string $campo, int $max, int $min = 0): string
{
    $valor = trim((string) ($datos[$campo] ?? ''));

    if (preg_match('/[\x00-\x1F\x7F]/', $valor)) {
        fallar(422, "El campo «$campo» contiene caracteres no permitidos.");
    }
    $largo = mb_strlen($valor);
    if ($largo < $min) {
        fallar(422, "El campo «$campo» es obligatorio.");
    }
    if ($largo > $max) {
        fallar(422, "El campo «$campo» no puede superar $max caracteres.");
    }
    return $valor;
}

function validar_correo(string $correo): string
{
    $correo = strtolower($correo);
    if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
        fallar(422, 'Formato de correo electrónico inválido.');
    }
    return $correo;
}

/* Misma regla que el formulario: 8+ caracteres, minúscula, mayúscula y número.
   Máximo 72 bytes porque bcrypt ignora lo que pase de ahí. */
function validar_password(string $password): void
{
    if (
        strlen($password) < 8 ||
        !preg_match('/[a-z]/', $password) ||
        !preg_match('/[A-Z]/', $password) ||
        !preg_match('/[0-9]/', $password)
    ) {
        fallar(422, 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número.');
    }
    if (strlen($password) > 72) {
        fallar(422, 'La contraseña no puede superar 72 caracteres.');
    }
}


function solo_get(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
        header('Allow: GET');
        fallar(405, 'Método no permitido.');
    }
}

/* Valida el Bearer JWT si la cabecera Authorization está presente. Devuelve null si no hay cabecera. */
function autenticar_desde_jwt(): ?array
{
    $auth = obtener_cabecera_authorization();
    if ($auth === '') {
        return null;
    }

    if (!preg_match('/^Bearer\s+(\S+)$/i', $auth, $m)) {
        fallar(401, 'Formato de token inválido. Use: Bearer <token>', ['code' => 'TOKEN_INVALID']);
    }

    $cfg = jwt_config();
    try {
        $payload = jwt_decodificar($m[1], $cfg['secret']);
    } catch (RuntimeException $e) {
        if ($e->getMessage() === 'TOKEN_EXPIRED') {
            fallar(401, 'El token JWT ha expirado (límite de ' . $cfg['expiracion'] . 's). Inicia sesión nuevamente.', ['code' => 'TOKEN_EXPIRED']);
        }
        fallar(401, 'Token JWT inválido o manipulado.', ['code' => 'TOKEN_INVALID']);
    }

    $id = (int) ($payload['sub'] ?? 0);
    if ($id <= 0) {
        fallar(401, 'Token JWT sin identificador de usuario válido.', ['code' => 'TOKEN_INVALID']);
    }

    $st = db()->prepare('SELECT id, nombre, correo, rol, activo FROM usuarios WHERE id = ?');
    $st->execute([$id]);
    $fila = $st->fetch();
    if (!$fila || (int) $fila['activo'] !== 1) {
        fallar(401, 'Usuario inactivo o no encontrado.', ['code' => 'TOKEN_INVALID']);
    }

    $GLOBALS['_fitlife_usuario_actual'] = $fila;
    $GLOBALS['_fitlife_jwt_payload']    = $payload;
    return $fila;
}

/* Exige un miembro autenticado (por JWT Bearer o por sesión PHP) con cuenta activa. Devuelve su id. */
function exigir_sesion(): int
{
    $porJwt = autenticar_desde_jwt();
    if ($porJwt !== null) {
        return (int) $porJwt['id'];
    }

    $id = (int) ($_SESSION['usuario_id'] ?? 0);
    if ($id > 0) {
        $st = db()->prepare('SELECT id, nombre, correo, rol, activo FROM usuarios WHERE id = ?');
        $st->execute([$id]);
        $fila = $st->fetch();
        if ($fila && (int) $fila['activo'] === 1) {
            $GLOBALS['_fitlife_usuario_actual'] = $fila;
            return (int) $fila['id'];
        }
        $_SESSION = [];
    }
    fallar(401, 'Inicia sesión o envía un token JWT válido para continuar.', ['code' => 'TOKEN_MISSING']);
}

/* Exige que el usuario autenticado tenga uno de los roles permitidos (403 Forbidden en caso contrario). */
function exigir_rol(array $rolesPermitidos): array
{
    exigir_sesion();
    $u = $GLOBALS['_fitlife_usuario_actual'] ?? null;
    if (!$u || !in_array($u['rol'], $rolesPermitidos, true)) {
        fallar(403, 'No tienes permisos para acceder a este recurso.', ['code' => 'FORBIDDEN']);
    }
    return $u;
}

/* Exige que el miembro haya aceptado el tratamiento de sus datos corporales. */
function exigir_consentimiento(int $usuarioId): void
{
    $st = db()->prepare('SELECT consentimiento_corporal FROM usuarios WHERE id = ?');
    $st->execute([$usuarioId]);
    if (!$st->fetchColumn()) {
        fallar(403, 'Primero debes autorizar el uso de tus datos corporales.');
    }
}

/* Medidas permitidas: columna => [mínimo, máximo, decimales, etiqueta, unidad]. */
function reglas_medidas(): array
{
    return [
        'peso_kg'    => [30, 300, 2, 'Peso', 'kg'],
        'cintura_cm' => [30, 250, 1, 'Cintura', 'cm'],
        'pecho_cm'   => [40, 250, 1, 'Pecho', 'cm'],
        'brazo_cm'   => [10, 100, 1, 'Brazo', 'cm'],
        'muslo_cm'   => [20, 150, 1, 'Muslo', 'cm'],
    ];
}

/* Lee un número opcional dentro de un rango. Vacío = null. */
function numero(array $datos, string $campo, float $min, float $max, int $decimales, string $etiqueta): ?float
{
    $valor = trim((string) ($datos[$campo] ?? ''));
    if ($valor === '') {
        return null;
    }
    $valor = str_replace(',', '.', $valor);
    if (!is_numeric($valor)) {
        fallar(422, "$etiqueta debe ser un número.");
    }
    $n = (float) $valor;
    if ($n < $min || $n > $max) {
        fallar(422, "$etiqueta debe estar entre $min y $max.");
    }
    return round($n, $decimales);
}

function validar_fecha(string $fecha, string $etiqueta): string
{
    $d = DateTime::createFromFormat('!Y-m-d', $fecha);
    if (!$d || $d->format('Y-m-d') !== $fecha) {
        fallar(422, "$etiqueta no es una fecha válida.");
    }
    return $fecha;
}
