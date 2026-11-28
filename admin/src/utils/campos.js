'use strict';

/* Validación y limpieza de formularios a partir de la definición de campos de cada recurso.
   Sin dependencias: se puede probar con `npm test`. */

const CONTROL = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/; // permite saltos de línea y tabulaciones
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO = /^\+?[0-9\s().\-]{7,20}$/;

function esFechaValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [a, m, d] = texto.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

function esHoraValida(texto) {
  const m = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(texto);
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60 && (m[3] === undefined || Number(m[3]) < 60);
}

/* Devuelve { valor } o { error } para un campo. */
function limpiarCampo(campo, bruto) {
  if (campo.tipo === 'bool') {
    return { valor: ['1', 'on', 'true'].includes(String(bruto)) ? 1 : 0 };
  }

  const texto = bruto === undefined || bruto === null ? '' : String(bruto).trim();

  if (texto === '') {
    if (campo.requerido === false) {
      return { valor: campo.valorVacio !== undefined ? campo.valorVacio : null };
    }
    return { error: `${campo.etiqueta} es obligatorio.` };
  }

  if (CONTROL.test(texto)) return { error: `${campo.etiqueta} contiene caracteres no permitidos.` };

  switch (campo.tipo) {
    case 'texto':
    case 'textarea': {
      const max = campo.max || (campo.tipo === 'textarea' ? 1000 : 255);
      const min = campo.min || 0;
      if (texto.length < min) return { error: `${campo.etiqueta} debe tener al menos ${min} caracteres.` };
      if (texto.length > max) return { error: `${campo.etiqueta} no puede superar ${max} caracteres.` };
      if (campo.patron && !campo.patron.test(texto)) {
        return { error: campo.mensajePatron || `${campo.etiqueta} no tiene un formato válido.` };
      }
      return { valor: texto };
    }

    case 'email': {
      const correo = texto.toLowerCase();
      if (correo.length > 150 || !EMAIL.test(correo)) return { error: 'Formato de correo electrónico inválido.' };
      return { valor: correo };
    }

    case 'telefono':
      if (!TELEFONO.test(texto)) return { error: 'Formato de teléfono inválido.' };
      return { valor: texto };

    case 'entero': {
      if (!/^-?\d{1,9}$/.test(texto)) return { error: `${campo.etiqueta} debe ser un número entero.` };
      const n = Number(texto);
      if (campo.min !== undefined && n < campo.min) return { error: `${campo.etiqueta} debe ser como mínimo ${campo.min}.` };
      if (campo.max !== undefined && n > campo.max) return { error: `${campo.etiqueta} debe ser como máximo ${campo.max}.` };
      return { valor: n };
    }

    case 'decimal': {
      const normal = texto.replace(',', '.');
      if (!/^\d{1,8}(\.\d{1,2})?$/.test(normal)) return { error: `${campo.etiqueta} debe ser un valor numérico (máximo 2 decimales).` };
      const n = Number(normal);
      if (campo.min !== undefined && n < campo.min) return { error: `${campo.etiqueta} debe ser como mínimo ${campo.min}.` };
      if (campo.max !== undefined && n > campo.max) return { error: `${campo.etiqueta} debe ser como máximo ${campo.max}.` };
      return { valor: normal };
    }

    case 'enum':
      if (!campo.opciones.some((o) => String(o.valor) === texto)) return { error: `Selecciona una opción válida en ${campo.etiqueta}.` };
      return { valor: texto };

    case 'select':
      if (!/^\d{1,10}$/.test(texto) || Number(texto) < 1) return { error: `Selecciona una opción válida en ${campo.etiqueta}.` };
      return { valor: Number(texto) };

    case 'fecha':
      if (!esFechaValida(texto)) return { error: `${campo.etiqueta} no es una fecha válida.` };
      return { valor: texto };

    case 'hora':
      if (!esHoraValida(texto)) return { error: `${campo.etiqueta} no es una hora válida.` };
      return { valor: texto.length === 5 ? `${texto}:00` : texto };

    case 'fechahora': {
      const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::\d{2})?$/.exec(texto);
      if (!m || !esFechaValida(m[1]) || !esHoraValida(m[2])) return { error: `${campo.etiqueta} no es una fecha y hora válida.` };
      return { valor: `${m[1]} ${m[2]}:00` };
    }

    default:
      return { error: `Tipo de campo no soportado: ${campo.tipo}` };
  }
}

/* modo: 'crear' | 'editar'. Devuelve { valores, errores }. */
function validar(campos, cuerpo, modo) {
  const valores = {};
  const errores = {};

  for (const campo of campos) {
    if (campo.soloCrear && modo !== 'crear') continue;
    if (campo.soloEditar && modo !== 'editar') continue;

    const { valor, error } = limpiarCampo(campo, cuerpo[campo.nombre]);
    if (error) errores[campo.nombre] = error;
    else valores[campo.nombre] = valor;
  }
  return { valores, errores };
}

module.exports = { validar, limpiarCampo, esFechaValida, esHoraValida };
