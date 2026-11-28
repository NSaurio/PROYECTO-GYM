'use strict';

const { DIAS } = require('../utils/formato');

const OPCIONES_DIA = DIAS.slice(1).map((nombre, i) => ({ valor: String(i + 1), etiqueta: nombre }));

module.exports = {
  ruta: 'horarios', tabla: 'horarios_clase', titulo: 'Horarios', singular: 'horario', grupo: 'Operación', icono: '🕒',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'h.id, c.nombre AS clase, h.dia_semana, h.hora_inicio, h.hora_fin, h.sala',
    from: 'horarios_clase h JOIN clases c ON c.id = h.clase_id',
    buscar: ['c.nombre', 'h.sala'],
    orden: { id: 'h.id', clase: 'c.nombre', dia_semana: 'h.dia_semana', hora_inicio: 'h.hora_inicio' },
    ordenPorDefecto: 'dia_semana', dirPorDefecto: 'asc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'clase', titulo: 'Clase', orden: true },
      { clave: 'dia_semana', titulo: 'Día', formato: 'dia', orden: true },
      { clave: 'hora_inicio', titulo: 'Inicio', formato: 'hora', orden: true },
      { clave: 'hora_fin', titulo: 'Fin', formato: 'hora' },
      { clave: 'sala', titulo: 'Sala' },
    ],
    filtros: [{ nombre: 'dia', campo: 'h.dia_semana', etiqueta: 'Día', opciones: OPCIONES_DIA }],
  },
  campos: [
    {
      nombre: 'clase_id', etiqueta: 'Clase', tipo: 'select',
      opcionesSql: 'SELECT id AS valor, nombre AS etiqueta FROM clases ORDER BY nombre',
    },
    { nombre: 'dia_semana', etiqueta: 'Día de la semana', tipo: 'enum', opciones: OPCIONES_DIA },
    { nombre: 'hora_inicio', etiqueta: 'Hora de inicio', tipo: 'hora' },
    { nombre: 'hora_fin', etiqueta: 'Hora de fin', tipo: 'hora' },
    { nombre: 'sala', etiqueta: 'Sala', tipo: 'texto', max: 40, requerido: false, valorVacio: '' },
  ],
  async antes({ valores, errores }) {
    if (valores.hora_inicio && valores.hora_fin && valores.hora_fin <= valores.hora_inicio) {
      errores.hora_fin = 'La hora de fin debe ser posterior a la de inicio.';
    }
  },
};
