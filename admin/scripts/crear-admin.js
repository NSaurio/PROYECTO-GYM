'use strict';

/* Crea (o promueve) un administrador.
   Uso:  npm run crear-admin
         npm run crear-admin -- correo@ejemplo.com "Nombre Apellido"
   La contraseña se pide por teclado (no queda en el historial del terminal). */

const readline = require('readline');
const bcrypt = require('bcryptjs');
const pool = require('../src/db/pool');

function preguntar(texto, { oculto = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(texto, (respuesta) => {
      rl.close();
      if (oculto) process.stdout.write('\n');
      resolve(respuesta);
    });
    if (oculto) {
      // Después de mostrar la pregunta, todo lo que se teclee se imprime como "*".
      rl._writeToOutput = () => rl.output.write('*');
    }
  });
}

function validarPassword(p) {
  if (p.length < 8 || !/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/[0-9]/.test(p)) {
    return 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número.';
  }
  if (Buffer.byteLength(p) > 72) return 'La contraseña no puede superar 72 caracteres.';
  return null;
}

(async () => {
  try {
    const correo = (process.argv[2] || (await preguntar('Correo del administrador: '))).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 150) throw new Error('Correo inválido.');

    const [filas] = await pool.query('SELECT id, nombre FROM usuarios WHERE correo = ?', [correo]);
    const existente = filas[0];

    let nombre = (process.argv[3] || '').trim();
    if (!existente && !nombre) nombre = (await preguntar('Nombre completo: ')).trim();
    if (!existente && (nombre.length < 2 || nombre.length > 100)) throw new Error('El nombre debe tener entre 2 y 100 caracteres.');

    if (existente) console.log(`Ya existe una cuenta con ese correo (${existente.nombre}): se le dará el rol de administrador y se cambiará su contraseña.`);

    const password = await preguntar('Contraseña: ', { oculto: true });
    const error = validarPassword(password);
    if (error) throw new Error(error);

    const confirmacion = await preguntar('Repite la contraseña: ', { oculto: true });
    if (confirmacion !== password) throw new Error('Las contraseñas no coinciden.');

    const hash = await bcrypt.hash(password, 12);

    if (existente) {
      await pool.query("UPDATE usuarios SET rol = 'admin', activo = 1, password_hash = ? WHERE id = ?", [hash, existente.id]);
    } else {
      await pool.query(
        `INSERT INTO usuarios (nombre, pais, ciudad, telefono, correo, password_hash, rol, activo)
         VALUES (?, 'N/A', 'N/A', '0000000', ?, ?, 'admin', 1)`,
        [nombre, correo, hash]
      );
    }

    console.log(`\nListo: ${correo} ya puede entrar al panel (npm start → http://localhost:3000).`);
  } catch (err) {
    console.error('\nNo se pudo crear el administrador:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
