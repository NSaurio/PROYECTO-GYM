'use strict';

const pool = require('../db/pool');

const ROLES = [
  { valor: 'miembro', etiqueta: 'Miembro' }, { valor: 'entrenador', etiqueta: 'Entrenador' },
  { valor: 'admin', etiqueta: 'Administrador' },
];

module.exports = {
  ruta: 'usuarios', tabla: 'usuarios', titulo: 'Usuarios', singular: 'usuario', grupo: 'Personas', icono: '👥',
  // Las cuentas se crean desde el registro del sitio (o con npm run crear-admin); aquí no se borran, se desactivan.
  permite: { crear: false, editar: true, eliminar: false },
  lista: {
    select: 'u.id, u.nombre, u.correo, u.ciudad, u.rol, u.activo, u.creado_en',
    from: 'usuarios u',
    buscar: ['u.nombre', 'u.correo', 'u.ciudad', 'u.telefono'],
    orden: { id: 'u.id', nombre: 'u.nombre', correo: 'u.correo', creado_en: 'u.creado_en' },
    ordenPorDefecto: 'creado_en', dirPorDefecto: 'desc',
    columnas: [
      { clave: 'id', titulo: '#', orden: true },
      { clave: 'nombre', titulo: 'Nombre', orden: true },
      { clave: 'correo', titulo: 'Correo', orden: true },
      { clave: 'ciudad', titulo: 'Ciudad' },
      { clave: 'rol', titulo: 'Rol', formato: 'estado' },
      { clave: 'activo', titulo: 'Activo', formato: 'bool' },
      { clave: 'creado_en', titulo: 'Registro', formato: 'fecha', orden: true },
    ],
    filtros: [
      { nombre: 'rol', campo: 'u.rol', etiqueta: 'Rol', opciones: ROLES },
      { nombre: 'activo', campo: 'u.activo', etiqueta: 'Activo', opciones: [{ valor: '1', etiqueta: 'Sí' }, { valor: '0', etiqueta: 'No' }] },
    ],
  },
  campos: [
    { nombre: 'nombre', etiqueta: 'Nombre completo', tipo: 'texto', max: 100, min: 2 },
    { nombre: 'correo', etiqueta: 'Correo', tipo: 'email' },
    { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'telefono' },
    { nombre: 'pais', etiqueta: 'País', tipo: 'texto', max: 60 },
    { nombre: 'ciudad', etiqueta: 'Ciudad', tipo: 'texto', max: 60 },
    { nombre: 'rol', etiqueta: 'Rol', tipo: 'enum', opciones: ROLES },
    { nombre: 'activo', etiqueta: 'Cuenta activa', tipo: 'bool', porDefecto: 1,
      ayuda: 'Una cuenta desactivada no puede iniciar sesión en el sitio ni en este panel.' },
  ],

  /* Protege al propio administrador y garantiza que siempre quede al menos uno activo. */
  async antes({ valores, id, admin, errores }) {
    const [[actual]] = await pool.query('SELECT rol, activo FROM usuarios WHERE id = ?', [id]);
    if (!actual) return;

    const dejaDeSerAdminActivo = actual.rol === 'admin' && actual.activo === 1 &&
      (valores.rol !== 'admin' || !valores.activo);
    if (!dejaDeSerAdminActivo) return;

    if (Number(id) === admin.id) {
      errores._general = 'No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.';
      return;
    }

    const [[otros]] = await pool.query(
      "SELECT COUNT(*) AS n FROM usuarios WHERE rol = 'admin' AND activo = 1 AND id <> ?", [id]);
    if (Number(otros.n) === 0) {
      errores._general = 'Debe quedar al menos un administrador activo.';
    }
  },
};
