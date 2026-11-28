'use strict';

const ESTADOS = [
  { valor: 'activa', etiqueta: 'Activa' }, { valor: 'lograda', etiqueta: 'Lograda' },
  { valor: 'abandonada', etiqueta: 'Abandonada' },
];

/* Solo lectura, y solo de miembros con consentimiento vigente (ver medidas.js). */
module.exports = {
  ruta: 'metas', tabla: 'metas', titulo: 'Metas de miembros', singular: 'meta', grupo: 'Progreso', icono: '🎯',
  permite: { crear: false, editar: false, eliminar: false },
  lista: {
    select: 'm.id, u.nombre AS usuario, m.medida, m.valor_inicial, m.valor_objetivo, m.fecha_limite, m.estado',
    from: 'metas m JOIN usuarios u ON u.id = m.usuario_id AND u.consentimiento_corporal IS NOT NULL',
    buscar: ['u.nombre', 'u.correo'],
    orden: { id: 'm.id', usuario: 'u.nombre', fecha_limite: 'm.fecha_limite', estado: 'm.estado' },
    ordenPorDefecto: 'id', dirPorDefecto: 'desc',
    columnas: [
      { clave: 'usuario', titulo: 'Miembro', orden: true },
      { clave: 'medida', titulo: 'Medida', formato: 'medida' },
      { clave: 'valor_inicial', titulo: 'Inicial' },
      { clave: 'valor_objetivo', titulo: 'Objetivo' },
      { clave: 'fecha_limite', titulo: 'Fecha límite', formato: 'fecha', orden: true },
      { clave: 'estado', titulo: 'Estado', formato: 'estado', orden: true },
    ],
    filtros: [{ nombre: 'estado', campo: 'm.estado', etiqueta: 'Estado', opciones: ESTADOS }],
  },
  campos: [],
};
