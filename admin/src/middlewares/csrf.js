'use strict';

const crypto = require('crypto');
const { AppError } = require('../utils/errores');

/* Protección CSRF: cada sesión tiene un token que todo formulario POST debe devolver. */
module.exports = function csrf(req, res, next) {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(32).toString('hex');
  res.locals.csrfToken = req.session.csrf;

  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const enviado = Buffer.from(String((req.body && req.body._csrf) || req.get('x-csrf-token') || ''));
  const esperado = Buffer.from(req.session.csrf);

  if (enviado.length !== esperado.length || !crypto.timingSafeEqual(enviado, esperado)) {
    return next(new AppError(403, 'La sesión del formulario expiró o no es válida. Recarga la página e inténtalo de nuevo.'));
  }
  return next();
};
