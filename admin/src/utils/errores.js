'use strict';

class AppError extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

/* Traduce errores conocidos de MySQL a mensajes entendibles. null = error inesperado. */
function mensajeDeDb(err) {
  switch (err && err.code) {
    case 'ER_DUP_ENTRY':
      return 'Ya existe un registro con ese valor (debe ser único).';
    case 'ER_ROW_IS_REFERENCED':
    case 'ER_ROW_IS_REFERENCED_2':
      return 'No se puede eliminar: tiene registros relacionados. Desactívalo en su lugar.';
    case 'ER_NO_REFERENCED_ROW':
    case 'ER_NO_REFERENCED_ROW_2':
      return 'Una de las relaciones seleccionadas no existe.';
    case 'ER_DATA_TOO_LONG':
      return 'Uno de los valores es demasiado largo.';
    case 'ER_CHECK_CONSTRAINT_VIOLATED':
      return 'Un valor no cumple las reglas de la base de datos.';
    default:
      return null;
  }
}

module.exports = { AppError, mensajeDeDb };
