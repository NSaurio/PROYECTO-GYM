'use strict';

const crypto = require('crypto');
const env = require('../config/env');

/* Implementación JWT (HS256 - RFC 7519) sin dependencias externas, con expiración de 40s por defecto. */

function b64urlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function b64urlDecode(str) {
  let s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Buffer.from(s, 'base64');
}

class JwtError extends Error {
  constructor(code, message) {
    super(message);
    this.status = 401;
    this.code = code;
  }
}

function firmarJwt(payload, ttlSegundos = env.jwtExpiresSeconds, secreto = env.jwtSecret) {
  const iat = Math.floor(Date.now() / 1000);
  const ttl = Math.max(1, Number(ttlSegundos) || env.jwtExpiresSeconds);
  const exp = iat + ttl;

  const header = b64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64urlEncode(JSON.stringify({ ...payload, iat, exp }));
  const firma = b64urlEncode(crypto.createHmac('sha256', secreto).update(`${header}.${body}`).digest());

  return {
    token: `${header}.${body}.${firma}`,
    iat,
    exp,
    expiresIn: ttl,
  };
}

function verificarJwt(token, secreto = env.jwtSecret, ahoraSegundos = Math.floor(Date.now() / 1000)) {
  if (typeof token !== 'string' || !token) {
    throw new JwtError('TOKEN_INVALID', 'Token JWT inválido.');
  }

  const partes = token.split('.');
  if (partes.length !== 3 || !partes[0] || !partes[1] || !partes[2]) {
    throw new JwtError('TOKEN_INVALID', 'Formato de token JWT inválido.');
  }

  const [segHeader, segPayload, segFirma] = partes;

  let header;
  let payload;
  try {
    header = JSON.parse(b64urlDecode(segHeader).toString('utf8'));
    payload = JSON.parse(b64urlDecode(segPayload).toString('utf8'));
  } catch {
    throw new JwtError('TOKEN_INVALID', 'Token JWT malformado.');
  }

  if (!header || header.alg !== 'HS256' || !payload || typeof payload !== 'object') {
    throw new JwtError('TOKEN_INVALID', 'Token JWT no válido.');
  }

  const firmaEsperada = b64urlEncode(crypto.createHmac('sha256', secreto).update(`${segHeader}.${segPayload}`).digest());
  const bufRecibida = Buffer.from(segFirma, 'utf8');
  const bufEsperada = Buffer.from(firmaEsperada, 'utf8');

  if (bufRecibida.length !== bufEsperada.length || !crypto.timingSafeEqual(bufRecibida, bufEsperada)) {
    throw new JwtError('TOKEN_INVALID', 'Firma del token JWT inválida.');
  }

  if (payload.nbf !== undefined && ahoraSegundos < Number(payload.nbf)) {
    throw new JwtError('TOKEN_INVALID', 'Token JWT aún no válido.');
  }

  if (payload.exp === undefined || ahoraSegundos >= Number(payload.exp)) {
    throw new JwtError(
      'TOKEN_EXPIRED',
      `El token JWT ha expirado (límite de ${env.jwtExpiresSeconds}s). Inicia sesión nuevamente.`
    );
  }

  return payload;
}

module.exports = { firmarJwt, verificarJwt, JwtError };
