'use strict';

/* Solo lectura. Únicamente aparecen miembros que autorizaron el uso de sus datos corporales:
   la condición va en el JOIN, así que sin consentimiento la fila no se muestra. */
module.exports = {
  ruta: 'medidas', tabla: 'medidas_corporales', titulo: 'Medidas corporales', singular: 'medida', grupo: 'Progreso', icono: '📏',
  permite: { crear: false, editar: false, eliminar: false },
  lista: {
    select: 'm.id, u.nombre AS usuario, m.fecha, m.peso_kg, m.cintura_cm, m.pecho_cm, m.brazo_cm, m.muslo_cm',
    from: 'medidas_corporales m JOIN usuarios u ON u.id = m.usuario_id AND u.consentimiento_corporal IS NOT NULL',
    buscar: ['u.nombre', 'u.correo'],
    orden: { id: 'm.id', usuario: 'u.nombre', fecha: 'm.fecha', peso_kg: 'm.peso_kg' },
    ordenPorDefecto: 'fecha', dirPorDefecto: 'desc',
    columnas: [
      { clave: 'usuario', titulo: 'Miembro', orden: true },
      { clave: 'fecha', titulo: 'Fecha', formato: 'fecha', orden: true },
      { clave: 'peso_kg', titulo: 'Peso (kg)', orden: true },
      { clave: 'cintura_cm', titulo: 'Cintura (cm)' },
      { clave: 'pecho_cm', titulo: 'Pecho (cm)' },
      { clave: 'brazo_cm', titulo: 'Brazo (cm)' },
      { clave: 'muslo_cm', titulo: 'Muslo (cm)' },
    ],
    filtros: [],
  },
  campos: [],
};
