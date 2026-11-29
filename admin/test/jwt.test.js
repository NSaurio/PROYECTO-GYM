'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

// Mock del pool antes de cargar middlewares que lo importan
require.cache[require.resolve('../src/db/pool')] = {
  id: 'pool',
  filename: 'pool',
  loaded: true,
  exports: {
    async query(sql, params) {
      const id = Number(params[0]);
      if (id === 1) return [[{ id: 1, nombre: 'Admin Demo', correo: 'admin.demo@fitlife.example', rol: 'admin', activo: 1 }]];
      if (id === 2) return [[{ id: 2, nombre: 'Miembro Demo', correo: 'miembro.demo@fitlife.example', rol: 'miembro', activo: 1 }]];
      return [[]];
    },
  },
};

const { firmarJwt, verificarJwt, JwtError } = require('../src/utils/jwt');
const { autenticarJwt, requerirRol } = require('../src/middlewares/jwtAuth');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(d) { this.body = d; return this; },
  };
}

test('JWT se firma con expiración por defecto de 40 segundos', () => {
  const { token, iat, exp, expiresIn } = firmarJwt({ sub: 1, rol: 'admin' });
  assert.equal(expiresIn, 40);
  assert.equal(exp - iat, 40);

  const payload = verificarJwt(token, undefined, iat + 39);
  assert.equal(payload.sub, 1);
  assert.equal(payload.rol, 'admin');
});

test('JWT expirado (>40s) lanza TOKEN_EXPIRED con status 401', () => {
  const { token, iat } = firmarJwt({ sub: 1, rol: 'admin' }, 40);
  assert.throws(
    () => verificarJwt(token, undefined, iat + 40),
    (err) => err instanceof JwtError && err.status === 401 && err.code === 'TOKEN_EXPIRED'
  );
  assert.throws(
    () => verificarJwt(token, undefined, iat + 41),
    (err) => err instanceof JwtError && err.status === 401 && err.code === 'TOKEN_EXPIRED'
  );
});

test('JWT manipulado o malformado lanza TOKEN_INVALID con status 401', () => {
  const { token, iat } = firmarJwt({ sub: 1, rol: 'admin' }, 40);
  const [h, p, s] = token.split('.');
  const manipulado = `${h}.${p}.${s.slice(0, -1)}${s.slice(-1) === 'a' ? 'b' : 'a'}`;

  assert.throws(
    () => verificarJwt(manipulado, undefined, iat + 5),
    (err) => err instanceof JwtError && err.status === 401 && err.code === 'TOKEN_INVALID'
  );
  assert.throws(
    () => verificarJwt('invalido', undefined, iat + 5),
    (err) => err instanceof JwtError && err.status === 401 && err.code === 'TOKEN_INVALID'
  );
});

test('autenticarJwt responde 401 cuando falta cabecera o token es inválido', async () => {
  const reqSin = { get: () => '' };
  const resSin = mockRes();
  let paso = false;
  await autenticarJwt(reqSin, resSin, () => { paso = true; });
  assert.equal(paso, false);
  assert.equal(resSin.statusCode, 401);
  assert.equal(resSin.body.code, 'TOKEN_MISSING');

  const reqMal = { get: () => 'Bearer token.invalido.aqui' };
  const resMal = mockRes();
  await autenticarJwt(reqMal, resMal, () => { paso = true; });
  assert.equal(paso, false);
  assert.equal(resMal.statusCode, 401);
  assert.equal(resMal.body.code, 'TOKEN_INVALID');
});

test('requerirRol responde 403 Forbidden para rol miembro y permite admin', async () => {
  const { token: tokenMiembro } = firmarJwt({ sub: 2, rol: 'miembro' }, 40);
  const req = { get: (h) => (h.toLowerCase() === 'authorization' ? `Bearer ${tokenMiembro}` : '') };
  const res = mockRes();
  let nextAuth = false;
  await autenticarJwt(req, res, () => { nextAuth = true; });
  assert.equal(nextAuth, true);

  let nextRol = false;
  const resRol = mockRes();
  requerirRol('admin')(req, resRol, () => { nextRol = true; });
  assert.equal(nextRol, false);
  assert.equal(resRol.statusCode, 403);
  assert.equal(resRol.body.error, 'Forbidden');

  const { token: tokenAdmin } = firmarJwt({ sub: 1, rol: 'admin' }, 40);
  const reqAdmin = { get: (h) => (h.toLowerCase() === 'authorization' ? `Bearer ${tokenAdmin}` : '') };
  const resAdmin = mockRes();
  await autenticarJwt(reqAdmin, resAdmin, () => {});
  let pasoAdmin = false;
  requerirRol('admin')(reqAdmin, mockRes(), () => { pasoAdmin = true; });
  assert.equal(pasoAdmin, true);
});
