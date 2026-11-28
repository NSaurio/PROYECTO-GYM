'use strict';

module.exports = {
  ruta: 'entrenadores', tabla: 'entrenadores', titulo: 'Entrenadores', singular: 'entrenador', grupo: 'Personas', icono: '🏋️',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'e.id, e.nombre, e.especialidad, e.telefono, e.correo, e.activo',
    from: 'entrenadores e',
    buscar: ['e.nombre', 'e.especialidad', 'e.correo'],
    orden: { id: 'e.id', nombre: 'e.nombre', especialidad: 'e.especialidad' },
    ordenPorDefecto: 'nombre', dirPorDefecto: 'asc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'nombre', titulo: 'Nombre', orden: true },
      { clave: 'especialidad', titulo: 'Especialidad', orden: true },
      { clave: 'telefono', titulo: 'Teléfono' },
      { clave: 'correo', titulo: 'Correo' },
      { clave: 'activo', titulo: 'Activo', formato: 'bool' },
    ],
    filtros: [{ nombre: 'activo', campo: 'e.activo', etiqueta: 'Activo', opciones: [{ valor: '1', etiqueta: 'Sí' }, { valor: '0', etiqueta: 'No' }] }],
  },
  campos: [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', max: 100, min: 2 },
    { nombre: 'especialidad', etiqueta: 'Especialidad', tipo: 'texto', max: 100 },
    { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'telefono' },
    { nombre: 'correo', etiqueta: 'Correo', tipo: 'email' },
    { nombre: 'activo', etiqueta: 'Entrenador activo', tipo: 'bool', porDefecto: 1 },
  ],
};
