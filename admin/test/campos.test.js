'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validar, esFechaValida } = require('../src/utils/campos');
const fmt = require('../src/utils/formato');

test('texto obligatorio, recortado y con límite', () => {
  const campos = [{ nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', max: 5 }];
  assert.deepEqual(validar(campos, { nombre: '  Ana ' }, 'crear').valores, { nombre: 'Ana' });
  assert.ok(validar(campos, { nombre: '' }, 'crear').errores.nombre);
  assert.ok(validar(campos, { nombre: 'demasiado' }, 'crear').errores.nombre);
  assert.ok(validar(campos, { nombre: 'a\u0000b' }, 'crear').errores.nombre);
});

test('opcional vacío devuelve null o el valorVacio indicado', () => {
  const campos = [
    { nombre: 'a', etiqueta: 'A', tipo: 'texto', requerido: false },
    { nombre: 'b', etiqueta: 'B', tipo: 'texto', requerido: false, valorVacio: '' },
  ];
  assert.deepEqual(validar(campos, {}, 'crear').valores, { a: null, b: '' });
});

test('bool: ausente = 0, "1" = 1', () => {
  const campos = [{ nombre: 'activo', etiqueta: 'Activo', tipo: 'bool' }];
  assert.equal(validar(campos, {}, 'crear').valores.activo, 0);
  assert.equal(validar(campos, { activo: '1' }, 'crear').valores.activo, 1);
});

test('entero y decimal respetan rangos y formato', () => {
  const campos = [
    { nombre: 'n', etiqueta: 'N', tipo: 'entero', min: 1, max: 10 },
    { nombre: 'p', etiqueta: 'P', tipo: 'decimal', min: 0 },
  ];
  assert.deepEqual(validar(campos, { n: '5', p: '1200,50' }, 'crear').valores, { n: 5, p: '1200.50' });
  assert.ok(validar(campos, { n: '11', p: '1' }, 'crear').errores.n);
  assert.ok(validar(campos, { n: '1', p: '1.234' }, 'crear').errores.p);
  assert.ok(validar(campos, { n: 'abc', p: '-1' }, 'crear').errores.n);
});

test('enum solo acepta las opciones definidas', () => {
  const campos = [{ nombre: 'e', etiqueta: 'E', tipo: 'enum', opciones: [{ valor: 'a' }, { valor: 'b' }] }];
  assert.equal(validar(campos, { e: 'a' }, 'crear').valores.e, 'a');
  assert.ok(validar(campos, { e: 'x' }, 'crear').errores.e);
});

test('fechas, horas y fecha-hora', () => {
  assert.equal(esFechaValida('2026-02-29'), false);
  assert.equal(esFechaValida('2028-02-29'), true);
  const campos = [
    { nombre: 'f', etiqueta: 'F', tipo: 'fecha' },
    { nombre: 'h', etiqueta: 'H', tipo: 'hora' },
    { nombre: 'd', etiqueta: 'D', tipo: 'fechahora' },
  ];
  const r = validar(campos, { f: '2026-11-04', h: '07:30', d: '2026-11-04T07:30' }, 'crear');
  assert.deepEqual(r.valores, { f: '2026-11-04', h: '07:30:00', d: '2026-11-04 07:30:00' });
  assert.ok(validar(campos, { f: '2026-13-01', h: '25:00', d: 'x' }, 'crear').errores.h);
});

test('correo y teléfono', () => {
  const campos = [
    { nombre: 'c', etiqueta: 'C', tipo: 'email' },
    { nombre: 't', etiqueta: 'T', tipo: 'telefono' },
  ];
  assert.deepEqual(validar(campos, { c: ' A@B.CO ', t: '+57 300 123 4567' }, 'crear').valores, { c: 'a@b.co', t: '+57 300 123 4567' });
  assert.ok(validar(campos, { c: 'sin-arroba', t: 'abc' }, 'crear').errores.t);
});

test('soloCrear / soloEditar', () => {
  const campos = [
    { nombre: 'a', etiqueta: 'A', tipo: 'texto', soloCrear: true },
    { nombre: 'b', etiqueta: 'B', tipo: 'texto', soloEditar: true },
  ];
  assert.deepEqual(Object.keys(validar(campos, { a: 'x', b: 'y' }, 'crear').valores), ['a']);
  assert.deepEqual(Object.keys(validar(campos, { a: 'x', b: 'y' }, 'editar').valores), ['b']);
});

test('formato: escapa HTML y formatea valores', () => {
  assert.equal(fmt.celda('<b>x</b>'), '&lt;b&gt;x&lt;/b&gt;');
  assert.equal(fmt.fecha('2026-11-04'), '04/11/2026');
  assert.equal(fmt.fechaHora('2026-11-04 07:30:00'), '04/11/2026 07:30');
  assert.equal(fmt.celda(null), '<span class="vacio">—</span>');
  assert.match(fmt.celda('activa', 'estado'), /badge-activa/);
  assert.equal(fmt.celda(3, 'dia'), 'Miércoles');
  assert.match(fmt.dinero('90000.00'), /90\.000/);
});

test('fechas: sumarDias y diaSemana', () => {
  const { sumarDias, diaSemana } = require('../src/utils/fechas');
  assert.equal(sumarDias('2026-11-04', 30), '2026-12-04');
  assert.equal(sumarDias('2026-12-20', 30), '2027-01-19');
  assert.equal(sumarDias('2028-02-28', 1), '2028-02-29');
  assert.equal(diaSemana('2026-11-02'), 1); // lunes
  assert.equal(diaSemana('2026-11-08'), 7); // domingo
});

test('formato: medidas y estados de metas', () => {
  assert.equal(fmt.celda('peso_kg', 'medida'), 'Peso (kg)');
  assert.match(fmt.celda('lograda', 'estado'), /Lograda/);
});
