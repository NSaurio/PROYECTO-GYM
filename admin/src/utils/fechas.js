'use strict';

/* Aritmética de fechas "YYYY-MM-DD" en UTC (sin problemas de zona horaria). */

function aUtc(texto) {
  const [a, m, d] = texto.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function sumarDias(texto, dias) {
  const f = aUtc(texto);
  f.setUTCDate(f.getUTCDate() + Number(dias));
  return f.toISOString().slice(0, 10);
}

/* 1 = lunes ... 7 = domingo (igual que horarios_clase.dia_semana). */
function diaSemana(texto) {
  const d = aUtc(texto).getUTCDay(); // 0 = domingo
  return d === 0 ? 7 : d;
}

module.exports = { sumarDias, diaSemana };
