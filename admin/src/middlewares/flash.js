'use strict';

/* Mensajes de una sola vez (se muestran tras una redirección). */
module.exports = function flash(req, res, next) {
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  req.flash = (tipo, texto) => { req.session.flash = { tipo, texto }; };
  next();
};
