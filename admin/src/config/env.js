'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const entorno = process.env.NODE_ENV || 'development';

module.exports = {
  entorno,
  produccion: entorno === 'production',
  puerto: Number(process.env.PORT) || 3000,
  confiarProxy: process.env.TRUST_PROXY === '1',
  cookieSegura: process.env.COOKIE_SECURE === '1',
  sessionSecret: process.env.SESSION_SECRET || '',
  jwtSecret: process.env.JWT_SECRET || process.env.SESSION_SECRET || 'fitlife_gym_jwt_secret_2026_cambia_en_produccion',
  jwtExpiresSeconds: Math.max(1, Number(process.env.JWT_EXPIRES_SECONDS) || 40),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'fitlife_gym',
  },
};
