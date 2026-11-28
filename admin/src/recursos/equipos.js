'use strict';

const CATEGORIAS = [
  { valor: 'cardio', etiqueta: 'Cardio' }, { valor: 'espalda', etiqueta: 'Espalda / poleas' },
  { valor: 'piernas', etiqueta: 'Piernas / prensa' }, { valor: 'otros', etiqueta: 'Otros' },
];
const ESTADOS = [
  { valor: 'operativo', etiqueta: 'Operativo' }, { valor: 'mantenimiento', etiqueta: 'En mantenimiento' },
  { valor: 'fuera_servicio', etiqueta: 'Fuera de servicio' },
];

module.exports = {
  ruta: 'equipos', tabla: 'equipos', titulo: 'Equipos', singular: 'equipo', grupo: 'Operación', icono: '🛠️',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'q.id, q.nombre, q.categoria, q.cantidad, q.estado',
    from: 'equipos q',
    buscar: ['q.nombre', 'q.descripcion'],
    orden: { id: 'q.id', nombre: 'q.nombre', cantidad: 'q.cantidad', estado: 'q.estado' },
    ordenPorDefecto: 'nombre', dirPorDefecto: 'asc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'nombre', titulo: 'Equipo', orden: true },
      { clave: 'categoria', titulo: 'Categoría' },
      { clave: 'cantidad', titulo: 'Cantidad', orden: true },
      { clave: 'estado', titulo: 'Estado', formato: 'estado', orden: true },
    ],
    filtros: [
      { nombre: 'estado', campo: 'q.estado', etiqueta: 'Estado', opciones: ESTADOS },
      { nombre: 'categoria', campo: 'q.categoria', etiqueta: 'Categoría', opciones: CATEGORIAS },
    ],
  },
  campos: [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', max: 100 },
    { nombre: 'categoria', etiqueta: 'Categoría', tipo: 'enum', opciones: CATEGORIAS, porDefecto: 'otros' },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', max: 255, requerido: false, valorVacio: '' },
    { nombre: 'cantidad', etiqueta: 'Cantidad', tipo: 'entero', min: 0, max: 10000, porDefecto: 1 },
    { nombre: 'estado', etiqueta: 'Estado', tipo: 'enum', opciones: ESTADOS, porDefecto: 'operativo' },
  ],
};
