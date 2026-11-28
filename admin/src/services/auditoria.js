'use strict';

const pool = require('../db/pool');

/* Registra una acción del administrador. Un fallo al auditar nunca debe romper la operación. */
async function registrar(req, accion, entidad, entidadId, detalle) {
  try {
    await pool.query(
      'INSERT INTO auditoria_admin (admin_id, accion, entidad, entidad_id, detalle, ip) VALUES (?, ?, ?, ?, ?, ?)',
      [
        (req.admin && req.admin.id) || req.session.adminId || null,
        accion,
        entidad,
        entidadId || null,
        detalle ? JSON.stringify(detalle).slice(0, 5000) : null,
        String(req.ip || '').slice(0, 45),
      ]
    );
  } catch (err) {
    console.error('[admin] no se pudo registrar la auditoría:', err.message);
  }
}

module.exports = { registrar };
