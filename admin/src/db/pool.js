'use strict';

const mysql = require('mysql2/promise');
const { db } = require('../config/env');

// dateStrings: las fechas llegan como texto ("2026-11-04") y no se desplazan por zona horaria.
// charset/collation iguales a las de las tablas para evitar errores de "mix of collations".
module.exports = mysql.createPool({
  ...db,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4_unicode_ci',
  dateStrings: true,
});
