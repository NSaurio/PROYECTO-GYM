'use strict';

const pool = require('../db/pool');

const METODOS = [
  { valor: 'efectivo', etiqueta: 'Efectivo' }, { valor: 'tarjeta', etiqueta: 'Tarjeta' },
  { valor: 'transferencia', etiqueta: 'Transferencia' }, { valor: 'pse', etiqueta: 'PSE' },
  { valor: 'nequi', etiqueta: 'Nequi' },
];
const ESTADOS = [
  { valor: 'pendiente', etiqueta: 'Pendiente' }, { valor: 'pagado', etiqueta: 'Pagado' },
  { valor: 'rechazado', etiqueta: 'Rechazado' }, { valor: 'reembolsado', etiqueta: 'Reembolsado' },
];

module.exports = {
  ruta: 'pagos', tabla: 'pagos', titulo: 'Pagos', singular: 'pago', grupo: 'Comercial', icono: '💰',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'pg.id, u.nombre AS usuario, pg.monto, pg.metodo, pg.estado, pg.fecha_pago, pg.referencia',
    from: 'pagos pg JOIN usuarios u ON u.id = pg.usuario_id',
    buscar: ['u.nombre', 'u.correo', 'pg.referencia'],
    orden: { id: 'pg.id', usuario: 'u.nombre', monto: 'pg.monto', fecha_pago: 'pg.fecha_pago', estado: 'pg.estado' },
    ordenPorDefecto: 'fecha_pago', dirPorDefecto: 'desc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'usuario', titulo: 'Miembro', orden: true },
      { clave: 'monto', titulo: 'Monto', formato: 'dinero', orden: true },
      { clave: 'metodo', titulo: 'Método' },
      { clave: 'estado', titulo: 'Estado', formato: 'estado', orden: true },
      { clave: 'fecha_pago', titulo: 'Fecha', formato: 'fechahora', orden: true },
      { clave: 'referencia', titulo: 'Referencia' },
    ],
    filtros: [
      { nombre: 'estado', campo: 'pg.estado', etiqueta: 'Estado', opciones: ESTADOS },
      { nombre: 'metodo', campo: 'pg.metodo', etiqueta: 'Método', opciones: METODOS },
    ],
  },
  campos: [
    {
      nombre: 'usuario_id', etiqueta: 'Miembro', tipo: 'select',
      opcionesSql: "SELECT id AS valor, CONCAT(nombre, ' — ', correo) AS etiqueta FROM usuarios WHERE rol = 'miembro' ORDER BY nombre",
    },
    {
      nombre: 'membresia_id', etiqueta: 'Membresía asociada', tipo: 'select', requerido: false,
      opcionesSql: `SELECT m.id AS valor, CONCAT('#', m.id, ' · ', u.nombre, ' · ', p.nombre, ' (', m.fecha_inicio, ')') AS etiqueta
                    FROM membresias m JOIN usuarios u ON u.id = m.usuario_id JOIN planes p ON p.id = m.plan_id
                    ORDER BY m.id DESC`,
    },
    { nombre: 'monto', etiqueta: 'Monto (COP)', tipo: 'decimal', min: 0 },
    { nombre: 'metodo', etiqueta: 'Método de pago', tipo: 'enum', opciones: METODOS, porDefecto: 'efectivo' },
    { nombre: 'estado', etiqueta: 'Estado', tipo: 'enum', opciones: ESTADOS, porDefecto: 'pagado' },
    { nombre: 'referencia', etiqueta: 'Referencia', tipo: 'texto', max: 60, requerido: false },
    { nombre: 'fecha_pago', etiqueta: 'Fecha y hora del pago', tipo: 'fechahora', requerido: false,
      ayuda: 'Déjala vacía para usar la fecha y hora actuales.' },
  ],

  async antes({ valores, errores }) {
    if (valores.fecha_pago === null) delete valores.fecha_pago; // usa el DEFAULT de la base

    if (valores.membresia_id) {
      const [[m]] = await pool.query('SELECT usuario_id FROM membresias WHERE id = ?', [valores.membresia_id]);
      if (m && m.usuario_id !== valores.usuario_id) {
        errores.membresia_id = 'Esa membresía pertenece a otro miembro.';
      }
    }
  },
};
