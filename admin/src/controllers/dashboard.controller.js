'use strict';

const dashboard = require('../services/dashboard');

async function inicio(req, res, next) {
  try {
    const datos = await dashboard.resumen();
    res.render('dashboard', { titulo: 'Panel', activo: 'dashboard', datos });
  } catch (err) {
    next(err);
  }
}

module.exports = { inicio };
