'use strict';

const pool = require('../db/pool');

async function resumen() {
  const [
    [[miembros]], [[membresias]], [[ingresos]], [[reservas]], [[asistenciasHoy]], [[equipos]],
    [porVencer], [ultimosPagos], [ultimosMiembros],
  ] = await Promise.all([
    pool.query("SELECT COUNT(*) AS n FROM usuarios WHERE rol = 'miembro' AND activo = 1"),
    pool.query("SELECT COUNT(*) AS n FROM membresias WHERE estado = 'activa' AND fecha_fin >= CURDATE()"),
    pool.query(
      `SELECT COALESCE(SUM(monto), 0) AS total FROM pagos
       WHERE estado = 'pagado' AND YEAR(fecha_pago) = YEAR(CURDATE()) AND MONTH(fecha_pago) = MONTH(CURDATE())`
    ),
    pool.query(
      `SELECT COUNT(*) AS n FROM reservas
       WHERE estado = 'reservada' AND fecha BETWEEN CURDATE() AND CURDATE() + INTERVAL 7 DAY`
    ),
    pool.query('SELECT COUNT(*) AS n FROM asistencias WHERE DATE(entrada) = CURDATE()'),
    pool.query("SELECT COUNT(*) AS n FROM equipos WHERE estado <> 'operativo'"),
    pool.query(
      `SELECT m.id, u.nombre AS usuario, p.nombre AS plan, m.fecha_fin
       FROM membresias m JOIN usuarios u ON u.id = m.usuario_id JOIN planes p ON p.id = m.plan_id
       WHERE m.estado = 'activa' AND m.fecha_fin BETWEEN CURDATE() AND CURDATE() + INTERVAL 7 DAY
       ORDER BY m.fecha_fin ASC LIMIT 5`
    ),
    pool.query(
      `SELECT pg.id, u.nombre AS usuario, pg.monto, pg.metodo, pg.estado, pg.fecha_pago
       FROM pagos pg JOIN usuarios u ON u.id = pg.usuario_id
       ORDER BY pg.fecha_pago DESC LIMIT 5`
    ),
    pool.query(
      `SELECT id, nombre, correo, creado_en FROM usuarios
       WHERE rol = 'miembro' ORDER BY creado_en DESC, id DESC LIMIT 5`
    ),
  ]);

  return {
    miembrosActivos: Number(miembros.n),
    membresiasActivas: Number(membresias.n),
    ingresosMes: Number(ingresos.total),
    reservasProximas: Number(reservas.n),
    asistenciasHoy: Number(asistenciasHoy.n),
    equiposConProblemas: Number(equipos.n),
    porVencer,
    ultimosPagos,
    ultimosMiembros,
  };
}

module.exports = { resumen };
