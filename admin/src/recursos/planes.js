'use strict';

module.exports = {
  ruta: 'planes', tabla: 'planes', titulo: 'Planes', singular: 'plan', grupo: 'Comercial', icono: '💳',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'p.id, p.nombre, p.precio_mensual, p.duracion_dias, p.activo',
    from: 'planes p',
    buscar: ['p.nombre', 'p.descripcion'],
    orden: { id: 'p.id', nombre: 'p.nombre', precio_mensual: 'p.precio_mensual' },
    ordenPorDefecto: 'precio_mensual', dirPorDefecto: 'asc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'nombre', titulo: 'Plan', orden: true },
      { clave: 'precio_mensual', titulo: 'Precio', formato: 'dinero', orden: true },
      { clave: 'duracion_dias', titulo: 'Duración (días)' },
      { clave: 'activo', titulo: 'Activo', formato: 'bool' },
    ],
    filtros: [{ nombre: 'activo', campo: 'p.activo', etiqueta: 'Activo', opciones: [{ valor: '1', etiqueta: 'Sí' }, { valor: '0', etiqueta: 'No' }] }],
  },
  campos: [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', max: 60 },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', max: 255, requerido: false, valorVacio: '' },
    { nombre: 'precio_mensual', etiqueta: 'Precio mensual (COP)', tipo: 'decimal', min: 0 },
    { nombre: 'duracion_dias', etiqueta: 'Duración (días)', tipo: 'entero', min: 1, max: 3650, porDefecto: 30 },
    { nombre: 'activo', etiqueta: 'Plan activo', tipo: 'bool', porDefecto: 1 },
  ],
};
