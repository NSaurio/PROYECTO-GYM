'use strict';

/* Registro de módulos del panel. Para agregar uno nuevo: crea su archivo aquí
   (copia el de "planes" como plantilla) y añádelo a esta lista. */
const recursos = [
  require('./usuarios'),
  require('./entrenadores'),
  require('./planes'),
  require('./membresias'),
  require('./pagos'),
  require('./clases'),
  require('./horarios'),
  require('./reservas'),
  require('./asistencias'),
  require('./equipos'),
  require('./medidas'),
  require('./metas'),
  require('./auditoria'),
];

const porRuta = new Map(recursos.map((r) => [r.ruta, r]));

/* Agrupa los recursos para el menú lateral, respetando el orden de aparición. */
function menu() {
  const grupos = new Map();
  for (const r of recursos) {
    if (!grupos.has(r.grupo)) grupos.set(r.grupo, []);
    grupos.get(r.grupo).push({ ruta: r.ruta, titulo: r.titulo, icono: r.icono });
  }
  return [...grupos].map(([nombre, items]) => ({ nombre, items }));
}

module.exports = { recursos, porRuta, menu: menu() };
