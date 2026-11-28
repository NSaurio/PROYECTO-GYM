'use strict';

/* Funciones de formato para las vistas. Sin dependencias. */

const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const ETIQUETAS = {
  activa: 'Activa', vencida: 'Vencida', cancelada: 'Cancelada',
  pendiente: 'Pendiente', pagado: 'Pagado', rechazado: 'Rechazado', reembolsado: 'Reembolsado',
  reservada: 'Reservada', asistio: 'Asistió', no_asistio: 'No asistió',
  operativo: 'Operativo', mantenimiento: 'Mantenimiento', fuera_servicio: 'Fuera de servicio',
  miembro: 'Miembro', entrenador: 'Entrenador', admin: 'Administrador',
  lograda: 'Lograda', abandonada: 'Abandonada',
};

const MEDIDAS = {
  peso_kg: 'Peso (kg)', cintura_cm: 'Cintura (cm)', pecho_cm: 'Pecho (cm)',
  brazo_cm: 'Brazo (cm)', muslo_cm: 'Muslo (cm)',
};

function escapar(valor) {
  return String(valor)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fecha(valor) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

function fechaHora(valor) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(valor || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : '';
}

function hora(valor) {
  const m = /^(\d{2}):(\d{2})/.exec(String(valor || ''));
  return m ? `${m[1]}:${m[2]}` : '';
}

function dinero(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(valor));
}

function etiqueta(valor) {
  return ETIQUETAS[valor] || String(valor);
}

/* Devuelve HTML ya escapado, listo para imprimir con <%- %>. */
function celda(valor, formato) {
  if (valor === null || valor === undefined || valor === '') return '<span class="vacio">—</span>';

  switch (formato) {
    case 'fecha': return escapar(fecha(valor));
    case 'fechahora': return escapar(fechaHora(valor));
    case 'hora': return escapar(hora(valor));
    case 'dinero': return escapar(dinero(valor));
    case 'dia': return escapar(DIAS[Number(valor)] || valor);
    case 'medida': return escapar(MEDIDAS[valor] || valor);
    case 'bool': return Number(valor) ? '<span class="badge badge-si">Sí</span>' : '<span class="badge badge-no">No</span>';
    case 'estado': return `<span class="badge badge-${escapar(valor)}">${escapar(etiqueta(valor))}</span>`;
    case 'corto': {
      const t = String(valor);
      return `<span title="${escapar(t)}">${escapar(t.length > 70 ? t.slice(0, 70) + '…' : t)}</span>`;
    }
    default: return escapar(valor);
  }
}

module.exports = { DIAS, escapar, fecha, fechaHora, hora, dinero, etiqueta, celda };
