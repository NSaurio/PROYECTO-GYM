'use strict';

const express = require('express');
const { recursos } = require('../recursos');
const { requerirAdmin } = require('../middlewares/auth');
const auth = require('../controllers/auth.controller');
const dashboard = require('../controllers/dashboard.controller');
const { crearControlador } = require('../controllers/recurso.controller');

const router = express.Router();

// Públicas
router.get('/login', auth.mostrarLogin);
router.post('/login', auth.login);

// Todo lo demás exige un administrador con sesión
router.use(requerirAdmin);

router.post('/logout', auth.logout);
router.get('/', dashboard.inicio);

for (const recurso of recursos) {
  const c = crearControlador(recurso);
  const base = `/${recurso.ruta}`;

  router.get(base, c.lista);

  if (recurso.permite.crear) {
    router.get(`${base}/nuevo`, c.nuevo);
    router.post(base, c.crear);
  }
  if (recurso.permite.editar) {
    router.get(`${base}/:id(\\d+)/editar`, c.editar);
    router.post(`${base}/:id(\\d+)`, c.actualizar);
  }
  if (recurso.permite.eliminar) {
    router.post(`${base}/:id(\\d+)/eliminar`, c.eliminar);
  }
}

module.exports = router;
