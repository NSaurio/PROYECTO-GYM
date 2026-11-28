'use strict';

const { produccion } = require('../config/env');

function noEncontrado(req, res, next) {
  const err = new Error('La página que buscas no existe.');
  err.estado = 404;
  next(err);
}

// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, next) {
  if (res.headersSent) return next(err);

  const estado = err.estado || err.status || 500;
  if (estado >= 500) console.error('[admin]', err);

  res.status(estado).render('error', {
    titulo: 'Error',
    estado,
    mensaje: estado < 500 ? err.message : 'Ocurrió un error en el servidor. Inténtalo de nuevo.',
    detalle: !produccion && estado >= 500 ? err.stack : null,
  });
}

module.exports = { noEncontrado, manejadorErrores };
