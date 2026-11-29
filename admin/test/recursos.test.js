'use strict';

/* Verifica que cada módulo del panel esté bien definido (sin necesitar base de datos). */

const test = require('node:test');
const assert = require('node:assert/strict');

// Sustituye el pool de MySQL por un objeto vacío: aquí solo se inspeccionan las definiciones.
require.cache[require.resolve('../src/db/pool')] = { id: 'pool', filename: 'pool', loaded: true, exports: {} };

const { recursos, porRuta, menu } = require('../src/recursos');

const TIPOS = ['texto', 'textarea', 'email', 'telefono', 'entero', 'decimal', 'enum', 'select', 'bool', 'fecha', 'hora', 'fechahora'];
const IDENTIFICADOR = /^[a-z_]+$/;

test('rutas únicas y menú coherente', () => {
  assert.equal(new Set(recursos.map((r) => r.ruta)).size, recursos.length);
  assert.equal(porRuta.size, recursos.length);
  assert.equal(menu.flatMap((g) => g.items).length, recursos.length);
});

for (const r of recursos) {
  test(`recurso "${r.ruta}" bien definido`, () => {
    assert.match(r.ruta, IDENTIFICADOR);
    assert.match(r.tabla, IDENTIFICADOR);
    assert.ok(r.titulo && r.singular && r.grupo);

    const l = r.lista;
    assert.ok(l.select && l.from, 'falta select/from');
    assert.ok(l.orden[l.ordenPorDefecto], 'ordenPorDefecto no está en orden');
    for (const [clave, expresion] of Object.entries(l.orden)) {
      assert.match(clave, IDENTIFICADOR);
      assert.ok(expresion, `orden.${clave} vacío`);
    }
    for (const col of l.columnas) {
      assert.ok(col.clave && col.titulo);
      if (col.orden) assert.ok(l.orden[col.clave], `columna "${col.clave}" marcada ordenable pero sin expresión en orden`);
    }
    for (const f of l.filtros || []) {
      assert.ok(f.nombre && f.campo && f.etiqueta && f.opciones.length);
    }

    const nombres = new Set();
    for (const c of r.campos) {
      assert.match(c.nombre, IDENTIFICADOR);
      assert.ok(!nombres.has(c.nombre), `campo repetido: ${c.nombre}`);
      nombres.add(c.nombre);
      assert.ok(TIPOS.includes(c.tipo), `tipo desconocido: ${c.tipo}`);
      assert.ok(c.etiqueta);
      if (c.tipo === 'select') assert.ok(c.opcionesSql, `select sin opcionesSql: ${c.nombre}`);
      if (c.tipo === 'enum') assert.ok(Array.isArray(c.opciones) && c.opciones.length, `enum sin opciones: ${c.nombre}`);
    }

    if (r.permite.crear || r.permite.editar) assert.ok(r.campos.length, 'permite editar/crear pero no tiene campos');
  });
}
