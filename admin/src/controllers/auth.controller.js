'use strict';

const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const auditoria = require('../services/auditoria');

// Hash válido de una contraseña cualquiera: se compara cuando el correo no existe
// para que el tiempo de respuesta no revele qué correos son administradores.
const HASH_FALSO = '$2y$10$.vGA1O9wmRjrwAVXD98HNOgsNpDczlqm3Jq7KnEd1rVAGv3Fykk1a';

async function comparar(password, hash) {
  try {
    return await bcrypt.compare(password, hash);
  } catch (err) {
    return false; // hash inválido (por ejemplo '!' de los usuarios de ejemplo)
  }
}

function rutaSegura(ruta) {
  return typeof ruta === 'string' && ruta.startsWith('/') && !ruta.startsWith('//') && !ruta.startsWith('/login')
    ? ruta : '/';
}

function mostrarLogin(req, res) {
  if (req.session.adminId) return res.redirect('/');
  return res.render('login', { titulo: 'Iniciar sesión', error: null, correo: '' });
}

async function login(req, res, next) {
  try {
    const correo = String(req.body.correo || '').trim().toLowerCase().slice(0, 150);
    const password = String(req.body.password || '');
    const ip = String(req.ip || '').slice(0, 45);

    const mostrarError = (estado, mensaje) =>
      res.status(estado).render('login', { titulo: 'Iniciar sesión', error: mensaje, correo });

    if (!correo || !password || password.length > 1000) {
      return mostrarError(422, 'Ingresa tu correo y tu contraseña.');
    }

    // Límite de intentos fallidos (misma tabla que usa el sitio PHP).
    const [[porCorreo]] = await pool.query(
      'SELECT COUNT(*) AS n FROM intentos_login WHERE correo = ? AND creado_en > NOW() - INTERVAL 15 MINUTE', [correo]);
    const [[porIp]] = await pool.query(
      'SELECT COUNT(*) AS n FROM intentos_login WHERE ip = ? AND creado_en > NOW() - INTERVAL 15 MINUTE', [ip]);

    if (Number(porCorreo.n) >= 5 || Number(porIp.n) >= 20) {
      return mostrarError(429, 'Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.');
    }

    const [filas] = await pool.query(
      "SELECT id, nombre, password_hash FROM usuarios WHERE correo = ? AND rol = 'admin' AND activo = 1", [correo]);
    const admin = filas[0];

    const valido = await comparar(password, admin ? admin.password_hash : HASH_FALSO);

    if (!admin || !valido) {
      await pool.query('INSERT INTO intentos_login (correo, ip) VALUES (?, ?)', [correo, ip]);
      return mostrarError(401, 'Correo o contraseña incorrectos.');
    }

    await pool.query('DELETE FROM intentos_login WHERE correo = ?', [correo]);

    const destino = rutaSegura(req.session.volverA);

    // Sesión nueva al iniciar (evita fijación de sesión).
    await new Promise((ok, fallo) => req.session.regenerate((e) => (e ? fallo(e) : ok())));
    req.session.adminId = admin.id;
    await new Promise((ok, fallo) => req.session.save((e) => (e ? fallo(e) : ok())));

    await pool.query('UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?', [admin.id]);
    await auditoria.registrar(req, 'login', 'sesion', admin.id, null);

    return res.redirect(destino);
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    await auditoria.registrar(req, 'logout', 'sesion', req.admin && req.admin.id, null);
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie('fitlife.sid');
      return res.redirect('/login');
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { mostrarLogin, login, logout };
