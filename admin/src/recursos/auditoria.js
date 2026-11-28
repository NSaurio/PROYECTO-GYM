'use strict';

const ACCIONES = ['login', 'logout', 'crear', 'editar', 'eliminar'].map((a) => ({ valor: a, etiqueta: a }));

module.exports = {
  ruta: 'auditoria', tabla: 'auditoria_admin', titulo: 'Auditoría', singular: 'registro', grupo: 'Sistema', icono: '🔎',
  permite: { crear: false, editar: false, eliminar: false }, // solo lectura
  lista: {
    select: 'a.id, a.creado_en, u.nombre AS admin, a.accion, a.entidad, a.entidad_id, a.ip, a.detalle',
    from: 'auditoria_admin a LEFT JOIN usuarios u ON u.id = a.admin_id',
    buscar: ['u.nombre', 'a.accion', 'a.entidad', 'a.ip'],
    orden: { id: 'a.id', creado_en: 'a.creado_en', accion: 'a.accion', entidad: 'a.entidad' },
    ordenPorDefecto: 'creado_en', dirPorDefecto: 'desc',
    columnas: [
      { clave: 'creado_en', titulo: 'Fecha', formato: 'fechahora', orden: true },
      { clave: 'admin', titulo: 'Administrador' },
      { clave: 'accion', titulo: 'Acción', orden: true },
      { clave: 'entidad', titulo: 'Sección', orden: true },
      { clave: 'entidad_id', titulo: 'ID' },
      { clave: 'ip', titulo: 'IP' },
      { clave: 'detalle', titulo: 'Detalle', formato: 'corto' },
    ],
    filtros: [{ nombre: 'accion', campo: 'a.accion', etiqueta: 'Acción', opciones: ACCIONES }],
  },
  campos: [],
};
