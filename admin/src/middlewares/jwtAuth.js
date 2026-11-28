'use strict';

const pool = require('../db/pool');
const { verificarJwt, JwtError } = require('../utils/jwt');

function errorJson(res, status, error, message, extra = {}) {
  return res.status(status).json({
    ok: false,
    status,
    error,
    message,
    ...extra,
  });
}

async function autenticarJwt(req, res, next) {
  try {
    const authHeader = req.get('authorization') || '';
    if (!authHeader) {
      return errorJson(res, 401, 'Unauthorized', 'Cabecera Authorization faltante.', { code: 'TOKEN_MISSING' });
    }

    const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
    if (!match) {
      return errorJson(res, 401, 'Unauthorized', 'Formato de token inválido. Use: Bearer <token>', { code: 'TOKEN_INVALID' });
    }

    const payload = verificarJwt(match[1]);
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return errorJson(res, 401, 'Unauthorized', 'Token sin identificador de usuario válido.', { code: 'TOKEN_INVALID' });
    }

    const [filas] = await pool.query(
      'SELECT id, nombre, correo, rol, activo FROM usuarios WHERE id = ?',
      [userId]
    );
    const usuario = filas[0];
    if (!usuario || Number(usuario.activo) !== 1) {
      return errorJson(res, 401, 'Unauthorized', 'Usuario inactivo o no encontrado.', { code: 'TOKEN_INVALID' });
    }

    req.usuario = usuario;
    req.admin = usuario;
    req.jwtPayload = payload;
    return next();
  } catch (err) {
    if (err instanceof JwtError) {
      return errorJson(res, 401, 'Unauthorized', err.message, { code: err.code });
    }
    return next(err);
  }
}

function requerirRol(...roles) {
  return (req, res, next) => {
    if (!req.usuario) {
      return errorJson(res, 401, 'Unauthorized', 'Autenticación requerida.', { code: 'TOKEN_MISSING' });
    }
    if (!roles.includes(req.usuario.rol)) {
      return errorJson(res, 403, 'Forbidden', 'No tienes permisos suficientes para acceder a este recurso.', { code: 'FORBIDDEN' });
    }
    return next();
  };
}

module.exports = { autenticarJwt, requerirRol, errorJson };
