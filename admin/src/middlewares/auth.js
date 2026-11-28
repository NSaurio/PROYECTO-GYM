'use strict';

const pool = require('../db/pool');

/* Exige un administrador con sesión. Se vuelve a consultar la base en cada petición:
   si le quitan el rol o lo desactivan, pierde el acceso de inmediato. */
async function requerirAdmin(req, res, next) {
  try {
    const id = req.session.adminId;

    if (!id) {
      // Solo recordar páginas reales (no favicon.ico, imágenes, etc.) para volver a ellas tras el login.
      if (req.method === 'GET' && !/\.[a-z0-9]+$/i.test(req.path)) req.session.volverA = req.originalUrl;
      return res.redirect('/login');
    }

    const [filas] = await pool.query(
      "SELECT id, nombre, correo FROM usuarios WHERE id = ? AND rol = 'admin' AND activo = 1",
      [id]
    );

    if (!filas.length) {
      return req.session.destroy(() => res.redirect('/login'));
    }

    req.admin = filas[0];
    res.locals.admin = filas[0];
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { requerirAdmin };
