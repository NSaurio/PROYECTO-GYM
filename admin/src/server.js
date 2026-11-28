'use strict';

const env = require('./config/env');

if (env.sessionSecret.length < 32) {
  console.error('Falta SESSION_SECRET (mínimo 32 caracteres) en admin/.env. Revisa .env.example.');
  process.exit(1);
}

const pool = require('./db/pool');
const crearApp = require('./app');

const TABLAS = ['planes', 'entrenadores', 'clases', 'horarios_clase', 'membresias', 'pagos',
  'reservas', 'asistencias', 'equipos', 'auditoria_admin', 'intentos_login', 'medidas_corporales', 'metas'];

async function verificarBaseDeDatos() {
  await pool.query('SELECT 1');

  const [tablas] = await pool.query(
    'SELECT TABLE_NAME AS nombre FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
  const existentes = new Set(tablas.map((t) => t.nombre));
  const faltan = TABLAS.filter((t) => !existentes.has(t));

  const [cols] = await pool.query(
    "SELECT COLUMN_NAME AS nombre FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios'");
  const columnas = new Set(cols.map((c) => c.nombre));
  for (const c of ['rol', 'activo', 'ultimo_acceso', 'consentimiento_corporal']) {
    if (!columnas.has(c)) faltan.push(`usuarios.${c}`);
  }

  if (faltan.length) {
    throw new Error(`Faltan elementos en la base de datos (${faltan.join(', ')}). Ejecuta en MySQL Workbench, en orden: sql/schema.sql, sql/ampliacion.sql y sql/progreso.sql.`);
  }
}

(async () => {
  try {
    await verificarBaseDeDatos();
  } catch (err) {
    console.error('\n[admin] No se pudo iniciar:', err.message, '\n');
    process.exit(1);
  }

  const servidor = crearApp().listen(env.puerto, () => {
    console.log(`[admin] Panel de FIT LIFE.GYM en http://localhost:${env.puerto}  (${env.entorno})`);
  });

  const cerrar = () => servidor.close(() => pool.end().finally(() => process.exit(0)));
  process.on('SIGINT', cerrar);
  process.on('SIGTERM', cerrar);
})();
