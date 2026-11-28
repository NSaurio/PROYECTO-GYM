'use strict';

const pool = require('../db/pool');
const { diaSemana } = require('../utils/fechas');

const ESTADOS = [
  { valor: 'reservada', etiqueta: 'Reservada' }, { valor: 'asistio', etiqueta: 'Asistió' },
  { valor: 'cancelada', etiqueta: 'Cancelada' }, { valor: 'no_asistio', etiqueta: 'No asistió' },
];

module.exports = {
  ruta: 'reservas', tabla: 'reservas', titulo: 'Reservas', singular: 'reserva', grupo: 'Operación', icono: '📅',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'r.id, u.nombre AS usuario, c.nombre AS clase, r.fecha, h.hora_inicio, r.estado',
    from: `reservas r JOIN usuarios u ON u.id = r.usuario_id
           JOIN horarios_clase h ON h.id = r.horario_id JOIN clases c ON c.id = h.clase_id`,
    buscar: ['u.nombre', 'u.correo', 'c.nombre'],
    orden: { id: 'r.id', usuario: 'u.nombre', clase: 'c.nombre', fecha: 'r.fecha', estado: 'r.estado' },
    ordenPorDefecto: 'fecha', dirPorDefecto: 'desc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'usuario', titulo: 'Miembro', orden: true },
      { clave: 'clase', titulo: 'Clase', orden: true },
      { clave: 'fecha', titulo: 'Fecha', formato: 'fecha', orden: true },
      { clave: 'hora_inicio', titulo: 'Hora', formato: 'hora' },
      { clave: 'estado', titulo: 'Estado', formato: 'estado', orden: true },
    ],
    filtros: [{ nombre: 'estado', campo: 'r.estado', etiqueta: 'Estado', opciones: ESTADOS }],
  },
  campos: [
    {
      nombre: 'usuario_id', etiqueta: 'Miembro', tipo: 'select',
      opcionesSql: "SELECT id AS valor, CONCAT(nombre, ' — ', correo) AS etiqueta FROM usuarios WHERE rol = 'miembro' ORDER BY nombre",
    },
    {
      nombre: 'horario_id', etiqueta: 'Clase y horario', tipo: 'select',
      opcionesSql: `SELECT h.id AS valor,
                           CONCAT(c.nombre, ' · ', ELT(h.dia_semana, 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'),
                                  ' ', TIME_FORMAT(h.hora_inicio, '%H:%i')) AS etiqueta
                    FROM horarios_clase h JOIN clases c ON c.id = h.clase_id
                    ORDER BY c.nombre, h.dia_semana, h.hora_inicio`,
    },
    { nombre: 'fecha', etiqueta: 'Fecha de la clase', tipo: 'fecha' },
    { nombre: 'estado', etiqueta: 'Estado', tipo: 'enum', opciones: ESTADOS, porDefecto: 'reservada' },
  ],

  async antes({ valores, id, errores }) {
    const [[h]] = await pool.query(
      `SELECT h.dia_semana, c.cupo_maximo FROM horarios_clase h JOIN clases c ON c.id = h.clase_id WHERE h.id = ?`,
      [valores.horario_id]);
    if (!h) { errores.horario_id = 'Horario no válido.'; return; }

    if (diaSemana(valores.fecha) !== h.dia_semana) {
      errores.fecha = 'La fecha no cae en el día de la semana de esa clase.';
      return;
    }

    if (valores.estado === 'reservada') {
      const [[ocupados]] = await pool.query(
        "SELECT COUNT(*) AS n FROM reservas WHERE horario_id = ? AND fecha = ? AND estado = 'reservada' AND id <> ?",
        [valores.horario_id, valores.fecha, id || 0]);
      if (Number(ocupados.n) >= h.cupo_maximo) {
        errores._general = `La clase ya alcanzó su cupo máximo (${h.cupo_maximo}) para esa fecha.`;
      }
    }
  },
};
