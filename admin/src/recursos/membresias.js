'use strict';

const pool = require('../db/pool');
const { sumarDias } = require('../utils/fechas');

const ESTADOS = [
  { valor: 'activa', etiqueta: 'Activa' }, { valor: 'vencida', etiqueta: 'Vencida' },
  { valor: 'cancelada', etiqueta: 'Cancelada' },
];

module.exports = {
  ruta: 'membresias', tabla: 'membresias', titulo: 'Membresías', singular: 'membresía', grupo: 'Comercial', icono: '🎟️',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'm.id, u.nombre AS usuario, p.nombre AS plan, m.fecha_inicio, m.fecha_fin, m.estado, m.precio_pagado',
    from: 'membresias m JOIN usuarios u ON u.id = m.usuario_id JOIN planes p ON p.id = m.plan_id',
    buscar: ['u.nombre', 'u.correo', 'p.nombre'],
    orden: { id: 'm.id', usuario: 'u.nombre', fecha_inicio: 'm.fecha_inicio', fecha_fin: 'm.fecha_fin', estado: 'm.estado' },
    ordenPorDefecto: 'fecha_fin', dirPorDefecto: 'desc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'usuario', titulo: 'Miembro', orden: true },
      { clave: 'plan', titulo: 'Plan' },
      { clave: 'fecha_inicio', titulo: 'Inicio', formato: 'fecha', orden: true },
      { clave: 'fecha_fin', titulo: 'Vence', formato: 'fecha', orden: true },
      { clave: 'estado', titulo: 'Estado', formato: 'estado', orden: true },
      { clave: 'precio_pagado', titulo: 'Precio', formato: 'dinero' },
    ],
    filtros: [{ nombre: 'estado', campo: 'm.estado', etiqueta: 'Estado', opciones: ESTADOS }],
  },
  campos: [
    {
      nombre: 'usuario_id', etiqueta: 'Miembro', tipo: 'select',
      opcionesSql: "SELECT id AS valor, CONCAT(nombre, ' — ', correo) AS etiqueta FROM usuarios WHERE rol = 'miembro' ORDER BY nombre",
    },
    {
      nombre: 'plan_id', etiqueta: 'Plan', tipo: 'select',
      opcionesSql: "SELECT id AS valor, CONCAT(nombre, IF(activo = 1, '', ' (inactivo)')) AS etiqueta FROM planes ORDER BY precio_mensual",
    },
    { nombre: 'fecha_inicio', etiqueta: 'Fecha de inicio', tipo: 'fecha' },
    { nombre: 'fecha_fin', etiqueta: 'Fecha de vencimiento', tipo: 'fecha', requerido: false,
      ayuda: 'Déjala vacía para calcularla con la duración del plan.' },
    { nombre: 'estado', etiqueta: 'Estado', tipo: 'enum', opciones: ESTADOS, porDefecto: 'activa' },
    { nombre: 'precio_pagado', etiqueta: 'Precio pagado (COP)', tipo: 'decimal', min: 0, requerido: false,
      ayuda: 'Déjalo vacío para usar el precio actual del plan.' },
  ],

  async antes({ valores, errores }) {
    const [[plan]] = await pool.query('SELECT precio_mensual, duracion_dias FROM planes WHERE id = ?', [valores.plan_id]);
    if (!plan) { errores.plan_id = 'Plan no válido.'; return; }

    if (!valores.fecha_fin) valores.fecha_fin = sumarDias(valores.fecha_inicio, plan.duracion_dias);
    if (valores.precio_pagado === null) valores.precio_pagado = plan.precio_mensual;

    if (valores.fecha_fin < valores.fecha_inicio) {
      errores.fecha_fin = 'La fecha de vencimiento no puede ser anterior a la de inicio.';
    }
  },
};
