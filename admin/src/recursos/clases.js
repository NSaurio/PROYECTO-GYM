'use strict';

module.exports = {
  ruta: 'clases', tabla: 'clases', titulo: 'Clases', singular: 'clase', grupo: 'Operación', icono: '💃',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'c.id, c.nombre, c.duracion_min, c.cupo_maximo, e.nombre AS entrenador, c.activo',
    from: 'clases c LEFT JOIN entrenadores e ON e.id = c.entrenador_id',
    buscar: ['c.nombre', 'c.descripcion', 'e.nombre'],
    orden: { id: 'c.id', nombre: 'c.nombre', duracion_min: 'c.duracion_min', cupo_maximo: 'c.cupo_maximo' },
    ordenPorDefecto: 'nombre', dirPorDefecto: 'asc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'nombre', titulo: 'Clase', orden: true },
      { clave: 'duracion_min', titulo: 'Duración (min)', orden: true },
      { clave: 'cupo_maximo', titulo: 'Cupo', orden: true },
      { clave: 'entrenador', titulo: 'Entrenador' },
      { clave: 'activo', titulo: 'Activa', formato: 'bool' },
    ],
    filtros: [{ nombre: 'activo', campo: 'c.activo', etiqueta: 'Activa', opciones: [{ valor: '1', etiqueta: 'Sí' }, { valor: '0', etiqueta: 'No' }] }],
  },
  campos: [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', max: 80 },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', max: 255, requerido: false, valorVacio: '' },
    { nombre: 'duracion_min', etiqueta: 'Duración (minutos)', tipo: 'entero', min: 5, max: 300, porDefecto: 60 },
    { nombre: 'cupo_maximo', etiqueta: 'Cupo máximo', tipo: 'entero', min: 1, max: 500, porDefecto: 20 },
    {
      nombre: 'entrenador_id', etiqueta: 'Entrenador', tipo: 'select', requerido: false,
      opcionesSql: 'SELECT id AS valor, nombre AS etiqueta FROM entrenadores ORDER BY nombre',
    },
    { nombre: 'activo', etiqueta: 'Clase activa', tipo: 'bool', porDefecto: 1 },
  ],
};
