'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);

const env = require('./config/env');
const formato = require('./utils/formato');
const { menu } = require('./recursos');
const flash = require('./middlewares/flash');
const csrf = require('./middlewares/csrf');
const { noEncontrado, manejadorErrores } = require('./middlewares/errores');
const apiRutas = require('./routes/api');
const rutas = require('./routes');

const OCHO_HORAS = 8 * 60 * 60 * 1000;

function crearApp() {
  const app = express();

  if (env.confiarProxy) app.set('trust proxy', 1);

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  // Cabeceras de seguridad. Sin HTTPS (desarrollo) se desactiva upgrade-insecure-requests.
  const directivas = env.produccion ? {} : { 'upgrade-insecure-requests': null };
  app.use(helmet({
    contentSecurityPolicy: { useDefaults: true, directives: directivas },
    crossOriginEmbedderPolicy: false,
  }));

  app.use('/static', express.static(path.join(__dirname, 'public'), { maxAge: env.produccion ? '1d' : 0 }));

  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  // Las páginas del panel llevan datos privados: que el navegador no las guarde.
  app.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  // Sesiones guardadas en MySQL (tabla "sessions", se crea sola).
  const almacen = new MySQLStore({
    ...env.db,
    createDatabaseTable: true,
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: OCHO_HORAS,
  });

  app.use(session({
    name: 'fitlife.sid',
    secret: env.sessionSecret,
    store: almacen,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { httpOnly: true, sameSite: 'lax', secure: env.cookieSegura, maxAge: OCHO_HORAS },
  }));

  // Variables disponibles en todas las vistas
  app.use((req, res, next) => {
    res.locals.admin = null;
    res.locals.menu = menu;
    res.locals.fmt = formato;
    res.locals.activo = '';
    next();
  });

  app.use('/api', apiRutas);

  app.use(flash);
  app.use(csrf);
  app.use(rutas);
  app.use(noEncontrado);
  app.use(manejadorErrores);

  return app;
}

module.exports = crearApp;
