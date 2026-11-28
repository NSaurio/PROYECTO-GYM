'use strict';

const pool = require('../db/pool');

/* Motor genérico de listado/alta/edición/baja. Los nombres de tablas y columnas salen SOLO de las
   definiciones en src/recursos (nunca del usuario); los valores siempre viajan como parámetros. */

function escaparLike(texto) {
  return texto.replace(/[\\%_]/g, '\\$&');
}

function construirWhere(recurso, { q, filtros }) {
  const condiciones = [];
  const params = [];
  const lista = recurso.lista;

  if (q && lista.buscar && lista.buscar.length) {
    condiciones.push('(' + lista.buscar.map((c) => `${c} LIKE ?`).join(' OR ') + ')');
    lista.buscar.forEach(() => params.push(`%${escaparLike(q)}%`));
  }

  for (const filtro of lista.filtros || []) {
    const valor = filtros[filtro.nombre];
    if (valor !== undefined && valor !== '' && filtro.opciones.some((o) => String(o.valor) === valor)) {
      condiciones.push(`${filtro.campo} = ?`);
      params.push(valor);
    }
  }

  return { sql: condiciones.length ? 'WHERE ' + condiciones.join(' AND ') : '', params };
}

async function listar(recurso, { q = '', filtros = {}, orden, dir, pagina = 1, porPagina = 15 }) {
  const lista = recurso.lista;
  const columnaOrden = lista.orden[orden] ? orden : lista.ordenPorDefecto;
  const direccion = (dir || lista.dirPorDefecto || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  const { sql: where, params } = construirWhere(recurso, { q, filtros });

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM ${lista.from} ${where}`, params);

  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const actual = Math.min(Math.max(1, pagina), paginas);

  const [filas] = await pool.query(
    `SELECT ${lista.select} FROM ${lista.from} ${where} ORDER BY ${lista.orden[columnaOrden]} ${direccion} LIMIT ? OFFSET ?`,
    [...params, porPagina, (actual - 1) * porPagina]
  );

  return {
    filas, total, pagina: actual, paginas, porPagina,
    orden: columnaOrden, dir: direccion.toLowerCase(),
  };
}

async function obtener(recurso, id) {
  const columnas = ['id', ...recurso.campos.map((c) => c.nombre)];
  const [filas] = await pool.query('SELECT ?? FROM ?? WHERE id = ?', [columnas, recurso.tabla, id]);
  return filas[0] || null;
}

async function crear(recurso, valores) {
  const columnas = Object.keys(valores);
  const [res] = await pool.query('INSERT INTO ?? (??) VALUES (?)', [
    recurso.tabla, columnas, columnas.map((c) => valores[c]),
  ]);
  return res.insertId;
}

async function actualizar(recurso, id, valores) {
  if (!Object.keys(valores).length) return 0;
  const [res] = await pool.query('UPDATE ?? SET ? WHERE id = ?', [recurso.tabla, valores, id]);
  return res.affectedRows;
}

async function eliminar(recurso, id) {
  const [res] = await pool.query('DELETE FROM ?? WHERE id = ?', [recurso.tabla, id]);
  return res.affectedRows;
}

/* Opciones de un campo select/enum: [{ valor, etiqueta }]. */
async function opcionesDeCampo(campo) {
  if (campo.opciones) return campo.opciones;
  if (!campo.opcionesSql) return [];
  const [filas] = await pool.query(campo.opcionesSql);
  return filas;
}

module.exports = { listar, obtener, crear, actualizar, eliminar, opcionesDeCampo };
