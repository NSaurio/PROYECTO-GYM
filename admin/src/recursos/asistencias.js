'use strict';

module.exports = {
  ruta: 'asistencias', tabla: 'asistencias', titulo: 'Asistencias', singular: 'asistencia', grupo: 'Operación', icono: '✅',
  permite: { crear: true, editar: true, eliminar: true },
  lista: {
    select: 'a.id, u.nombre AS usuario, a.entrada, a.nota',
    from: 'asistencias a JOIN usuarios u ON u.id = a.usuario_id',
    buscar: ['u.nombre', 'u.correo', 'a.nota'],
    orden: { id: 'a.id', usuario: 'u.nombre', entrada: 'a.entrada' },
    ordenPorDefecto: 'entrada', dirPorDefecto: 'desc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'usuario', titulo: 'Miembro', orden: true },
      { clave: 'entrada', titulo: 'Entrada', formato: 'fechahora', orden: true },
      { clave: 'nota', titulo: 'Nota' },
    ],
    filtros: [],
  },
  campos: [
    {
      nombre: 'usuario_id', etiqueta: 'Miembro', tipo: 'select',
      opcionesSql: "SELECT id AS valor, CONCAT(nombre, ' — ', correo) AS etiqueta FROM usuarios WHERE rol = 'miembro' ORDER BY nombre",
    },
    { nombre: 'entrada', etiqueta: 'Fecha y hora de entrada', tipo: 'fechahora', requerido: false,
      ayuda: 'Déjala vacía para registrar la entrada ahora mismo.' },
    { nombre: 'nota', etiqueta: 'Nota', tipo: 'texto', max: 120, requerido: false, valorVacio: '' },
  ],
  async antes({ valores }) {
    if (valores.entrada === null) delete valores.entrada; // usa el DEFAULT de la base
  },
};
