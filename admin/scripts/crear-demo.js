'use strict';

/* Crea o actualiza cuentas demo no personales para probar el proyecto y la colección de Postman.
   Uso: npm run seed-demo */

const bcrypt = require('bcryptjs');
const pool = require('../src/db/pool');

const CUENTAS_DEMO = [
  {
    nombre: 'Admin Demo FitLife',
    correo: 'admin.demo@fitlife.example',
    password: 'AdminFitLife2026!',
    rol: 'admin',
  },
  {
    nombre: 'Miembro Demo FitLife',
    correo: 'miembro.demo@fitlife.example',
    password: 'MiembroFitLife2026!',
    rol: 'miembro',
  },
];

(async () => {
  try {
    for (const c of CUENTAS_DEMO) {
      const hash = await bcrypt.hash(c.password, 10);
      const [filas] = await pool.query('SELECT id FROM usuarios WHERE correo = ?', [c.correo]);
      if (filas.length) {
        await pool.query(
          'UPDATE usuarios SET nombre = ?, rol = ?, activo = 1, password_hash = ? WHERE id = ?',
          [c.nombre, c.rol, hash, filas[0].id]
        );
      } else {
        await pool.query(
          `INSERT INTO usuarios (nombre, pais, ciudad, telefono, correo, password_hash, rol, activo)
           VALUES (?, 'Colombia', 'Bogotá', '+57 3000000000', ?, ?, ?, 1)`,
          [c.nombre, c.correo, hash, c.rol]
        );
      }
      console.log(`Cuenta demo lista (${c.rol}): ${c.correo}`);
    }
  } catch (err) {
    console.error('Error al crear cuentas demo:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
