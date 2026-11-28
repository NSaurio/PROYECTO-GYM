'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const { recursos } = require('../recursos');
const crud = require('../services/crud');
const dashboard = require('../services/dashboard');
const auditoria = require('../services/auditoria');
const { validar } = require('../utils/campos');
const { mensajeDeDb } = require('../utils/errores');
const { firmarJwt } = require('../utils/jwt');
const { autenticarJwt, requerirRol, errorJson } = require('../middlewares/jwtAuth');

const HASH_FALSO = '$2y$10$.vGA1O9wmRjrwAVXD98HNOgsNpDczlqm3Jq7KnEd1rVAGv3Fykk1a';

async function comparar(password, hash) {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

function entero(valor, defecto, max = 100) {
  const n = parseInt(valor, 10);
  if (!Number.isFinite(n) || n < 1) return defecto;
  return Math.min(n, max);
}

function texto(valor, max) {
  return typeof valor === 'string' ? valor.trim().slice(0, max) : '';
}

async function validarSelects(recurso, valores, errores) {
  for (const c of recurso.campos) {
    if (c.tipo !== 'select' || errores[c.nombre] || valores[c.nombre] == null) continue;
    const opciones = await crud.opcionesDeCampo(c);
    if (!opciones.some((o) => Number(o.valor) === valores[c.nombre])) {
      errores[c.nombre] = `Selecciona una opción válida en ${c.etiqueta}.`;
    }
  }
}

async function obtenerDetalle(recurso, id) {
  if (recurso.campos.length > 0) {
    return crud.obtener(recurso, id);
  }
  const alias = recurso.lista.from.split(/\s+/)[1] || recurso.tabla;
  const [filas] = await pool.query(
    `SELECT ${recurso.lista.select} FROM ${recurso.lista.from} WHERE ${alias}.id = ? LIMIT 1`,
    [id]
  );
  return filas[0] || null;
}

const api = express.Router();

api.use((req, res, next) => {
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return next();
});

api.use(express.json({ limit: '100kb' }));

api.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return errorJson(res, 400, 'Bad Request', 'El cuerpo de la petición no es un JSON válido.');
  }
  return next(err);
});

api.get('/health', (req, res) => {
  res.json({ ok: true, status: 200, servicio: 'fitlife-admin-api', jwt_expiracion_seg: 40 });
});

api.post('/auth/login', async (req, res, next) => {
  try {
    const body = req.body || {};
    const correo = String(body.correo || '').trim().toLowerCase().slice(0, 150);
    const password = String(body.password || '');
    const ip = String(req.ip || '').slice(0, 45);

    if (!correo || !password || password.length > 1000) {
      return errorJson(res, 422, 'Unprocessable Entity', 'Ingresa tu correo y tu contraseña.');
    }

    const [[porCorreo]] = await pool.query(
      'SELECT COUNT(*) AS n FROM intentos_login WHERE correo = ? AND creado_en > NOW() - INTERVAL 15 MINUTE',
      [correo]
    );
    const [[porIp]] = await pool.query(
      'SELECT COUNT(*) AS n FROM intentos_login WHERE ip = ? AND creado_en > NOW() - INTERVAL 15 MINUTE',
      [ip]
    );

    if (Number(porCorreo.n) >= 5 || Number(porIp.n) >= 20) {
      return errorJson(res, 429, 'Too Many Requests', 'Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.');
    }

    const [filas] = await pool.query(
      'SELECT id, nombre, correo, rol, password_hash FROM usuarios WHERE correo = ? AND activo = 1',
      [correo]
    );
    const usuario = filas[0];
    const valido = await comparar(password, usuario ? usuario.password_hash : HASH_FALSO);

    if (!usuario || !valido) {
      await pool.query('INSERT INTO intentos_login (correo, ip) VALUES (?, ?)', [correo, ip]);
      return errorJson(res, 401, 'Unauthorized', 'Correo o contraseña incorrectos.');
    }

    await pool.query('DELETE FROM intentos_login WHERE correo = ?', [correo]);
    await pool.query('UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?', [usuario.id]);

    const jwt = firmarJwt({
      sub: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
    });

    if (usuario.rol === 'admin') {
      req.admin = usuario;
      await auditoria.registrar(req, 'login', 'sesion_jwt', usuario.id, null);
    }

    return res.status(200).json({
      ok: true,
      status: 200,
      message: 'Autenticación exitosa. Token JWT generado.',
      token: jwt.token,
      token_type: 'Bearer',
      expires_in: jwt.expiresIn,
      exp: jwt.exp,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
      },
    });
  } catch (err) {
    return next(err);
  }
});

api.get('/auth/me', autenticarJwt, (req, res) => {
  const ahora = Math.floor(Date.now() / 1000);
  const exp = Number(req.jwtPayload.exp || 0);
  res.json({
    ok: true,
    status: 200,
    autenticado: true,
    usuario: req.usuario,
    exp,
    segundos_restantes: Math.max(0, exp - ahora),
  });
});

api.post('/auth/logout', autenticarJwt, async (req, res, next) => {
  try {
    if (req.usuario.rol === 'admin') {
      await auditoria.registrar(req, 'logout', 'sesion_jwt', req.usuario.id, null);
    }
    return res.json({
      ok: true,
      status: 200,
      message: 'Sesión JWT cerrada. Descarta el token en el cliente.',
    });
  } catch (err) {
    return next(err);
  }
});

api.get('/dashboard', autenticarJwt, requerirRol('admin'), async (req, res, next) => {
  try {
    const resumen = await dashboard.resumen();
    return res.json({ ok: true, status: 200, data: resumen });
  } catch (err) {
    return next(err);
  }
});

for (const recurso of recursos) {
  const base = `/${recurso.ruta}`;
  const soloAdmin = [autenticarJwt, requerirRol('admin')];

  api.get(base, ...soloAdmin, async (req, res, next) => {
    try {
      const filtros = {};
      for (const f of recurso.lista.filtros || []) {
        filtros[f.nombre] = texto(req.query[f.nombre], 20);
      }
      const datos = await crud.listar(recurso, {
        q: texto(req.query.q, 100),
        filtros,
        orden: texto(req.query.orden, 30),
        dir: texto(req.query.dir, 4),
        pagina: entero(req.query.pagina, 1, 1000),
        porPagina: entero(req.query.porPagina, 15, 100),
      });
      return res.json({ ok: true, status: 200, recurso: recurso.ruta, ...datos });
    } catch (err) {
      return next(err);
    }
  });

  api.get(`${base}/:id(\\d+)`, ...soloAdmin, async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const fila = await obtenerDetalle(recurso, id);
      if (!fila) {
        return errorJson(res, 404, 'Not Found', `No se encontró el registro de ${recurso.singular} con ID ${id}.`);
      }
      return res.json({ ok: true, status: 200, data: fila });
    } catch (err) {
      return next(err);
    }
  });

  api.post(base, ...soloAdmin, async (req, res, next) => {
    try {
      if (!recurso.permite.crear) {
        return errorJson(res, 403, 'Forbidden', `No está permitido crear registros en ${recurso.ruta}.`);
      }

      const body = req.body || {};
      const { valores, errores } = validar(recurso.campos, body, 'crear');
      await validarSelects(recurso, valores, errores);

      if (!Object.keys(errores).length && recurso.antes) {
        await recurso.antes({ valores, errores, accion: 'crear', id: null, admin: req.admin });
      }

      if (Object.keys(errores).length) {
        return errorJson(res, 422, 'Unprocessable Entity', 'Error de validación en los campos enviados.', { errores });
      }

      try {
        const id = await crud.crear(recurso, valores);
        await auditoria.registrar(req, 'crear', recurso.ruta, id, valores);
        const creado = await crud.obtener(recurso, id);
        return res.status(201).json({
          ok: true,
          status: 201,
          message: `${recurso.singular[0].toUpperCase()}${recurso.singular.slice(1)} creado correctamente.`,
          id,
          data: creado,
        });
      } catch (err) {
        const mensaje = mensajeDeDb(err);
        if (!mensaje) throw err;
        const status = err.code === 'ER_DUP_ENTRY' ? 409 : 422;
        return errorJson(res, status, status === 409 ? 'Conflict' : 'Unprocessable Entity', mensaje);
      }
    } catch (err) {
      return next(err);
    }
  });

  api.put(`${base}/:id(\\d+)`, ...soloAdmin, async (req, res, next) => {
    try {
      if (!recurso.permite.editar) {
        return errorJson(res, 403, 'Forbidden', `No está permitido editar registros en ${recurso.ruta}.`);
      }

      const id = Number(req.params.id);
      const existente = await crud.obtener(recurso, id);
      if (!existente) {
        return errorJson(res, 404, 'Not Found', `No se encontró el registro de ${recurso.singular} con ID ${id}.`);
      }

      const body = req.body || {};
      const { valores, errores } = validar(recurso.campos, body, 'editar');
      await validarSelects(recurso, valores, errores);

      if (!Object.keys(errores).length && recurso.antes) {
        await recurso.antes({ valores, errores, accion: 'editar', id, admin: req.admin });
      }

      if (Object.keys(errores).length) {
        return errorJson(res, 422, 'Unprocessable Entity', 'Error de validación en los campos enviados.', { errores });
      }

      try {
        await crud.actualizar(recurso, id, valores);
        await auditoria.registrar(req, 'editar', recurso.ruta, id, valores);
        const actualizado = await crud.obtener(recurso, id);
        return res.json({
          ok: true,
          status: 200,
          message: 'Cambios guardados correctamente.',
          data: actualizado,
        });
      } catch (err) {
        const mensaje = mensajeDeDb(err);
        if (!mensaje) throw err;
        const status = err.code === 'ER_DUP_ENTRY' ? 409 : 422;
        return errorJson(res, status, status === 409 ? 'Conflict' : 'Unprocessable Entity', mensaje);
      }
    } catch (err) {
      return next(err);
    }
  });

  api.delete(`${base}/:id(\\d+)`, ...soloAdmin, async (req, res, next) => {
    try {
      if (!recurso.permite.eliminar) {
        return errorJson(res, 403, 'Forbidden', `No está permitido eliminar registros en ${recurso.ruta}.`);
      }

      const id = Number(req.params.id);
      try {
        const filas = await crud.eliminar(recurso, id);
        if (!filas) {
          return errorJson(res, 404, 'Not Found', `No se encontró el registro de ${recurso.singular} con ID ${id}.`);
        }
        await auditoria.registrar(req, 'eliminar', recurso.ruta, id, null);
        return res.json({ ok: true, status: 200, message: 'Registro eliminado correctamente.' });
      } catch (err) {
        const mensaje = mensajeDeDb(err);
        if (!mensaje) throw err;
        return errorJson(res, 409, 'Conflict', mensaje);
      }
    } catch (err) {
      return next(err);
    }
  });
}

api.use((req, res) => {
  errorJson(res, 404, 'Not Found', `Ruta API no encontrada: ${req.method} ${req.originalUrl}`);
});

// eslint-disable-next-line no-unused-vars
api.use((err, req, res, next) => {
  console.error('[admin-api]', err);
  const status = err.estado || err.status || 500;
  errorJson(
    res,
    status,
    status === 401 ? 'Unauthorized' : status === 403 ? 'Forbidden' : status === 404 ? 'Not Found' : 'Internal Server Error',
    status < 500 ? err.message : 'Ocurrió un error interno en la API.'
  );
});

module.exports = api;
