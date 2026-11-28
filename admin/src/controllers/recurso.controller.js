'use strict';

const crud = require('../services/crud');
const auditoria = require('../services/auditoria');
const { validar } = require('../utils/campos');
const { AppError, mensajeDeDb } = require('../utils/errores');

/* Controlador genérico: sirve a cualquier recurso definido en src/recursos. */

const POR_PAGINA = 15;

function entero(valor, defecto) {
  const n = parseInt(valor, 10);
  return Number.isFinite(n) && n > 0 ? n : defecto;
}

function texto(valor, max) {
  return typeof valor === 'string' ? valor.trim().slice(0, max) : '';
}

/* Convierte un valor de la base al formato que esperan los <input> del formulario. */
function aValorFormulario(campo, valor) {
  if (valor === null || valor === undefined) return '';
  switch (campo.tipo) {
    case 'fechahora': return String(valor).replace(' ', 'T').slice(0, 16);
    case 'hora': return String(valor).slice(0, 5);
    case 'bool': return Number(valor) ? '1' : '';
    default: return String(valor);
  }
}

function valoresPorDefecto(recurso) {
  const v = {};
  for (const c of recurso.campos) {
    v[c.nombre] = c.porDefecto !== undefined ? String(c.porDefecto) : '';
  }
  return v;
}

async function cargarOpciones(recurso) {
  const opciones = {};
  for (const c of recurso.campos) {
    if (c.tipo === 'select' || c.tipo === 'enum') opciones[c.nombre] = await crud.opcionesDeCampo(c);
  }
  return opciones;
}

/* Comprueba que los valores de los campos select existan entre las opciones ofrecidas. */
async function validarSelects(recurso, valores, errores) {
  for (const c of recurso.campos) {
    if (c.tipo !== 'select' || errores[c.nombre] || valores[c.nombre] == null) continue;
    const opciones = await crud.opcionesDeCampo(c);
    if (!opciones.some((o) => Number(o.valor) === valores[c.nombre])) {
      errores[c.nombre] = `Selecciona una opción válida en ${c.etiqueta}.`;
    }
  }
}

function crearControlador(recurso) {
  const base = `/${recurso.ruta}`;

  async function renderForm(res, { modo, id, valores, errores, estado = 200 }) {
    res.status(estado).render('recurso/form', {
      titulo: modo === 'crear' ? `Nuevo ${recurso.singular}` : `Editar ${recurso.singular}`,
      activo: recurso.ruta,
      recurso, modo, id, valores, errores,
      opciones: await cargarOpciones(recurso),
    });
  }

  function permitir(accion) {
    if (!recurso.permite[accion]) throw new AppError(404, 'Esta acción no está disponible.');
  }

  return {
    async lista(req, res, next) {
      try {
        const filtros = {};
        for (const f of recurso.lista.filtros || []) filtros[f.nombre] = texto(req.query[f.nombre], 20);

        const q = texto(req.query.q, 100);
        const datos = await crud.listar(recurso, {
          q, filtros,
          orden: texto(req.query.orden, 30),
          dir: texto(req.query.dir, 4),
          pagina: entero(req.query.pagina, 1),
          porPagina: POR_PAGINA,
        });

        res.render('recurso/lista', { titulo: recurso.titulo, activo: recurso.ruta, recurso, datos, q, filtros });
      } catch (err) { next(err); }
    },

    async nuevo(req, res, next) {
      try {
        permitir('crear');
        await renderForm(res, { modo: 'crear', valores: valoresPorDefecto(recurso), errores: {} });
      } catch (err) { next(err); }
    },

    async crear(req, res, next) {
      try {
        permitir('crear');
        const { valores, errores } = validar(recurso.campos, req.body, 'crear');
        await validarSelects(recurso, valores, errores);

        if (!Object.keys(errores).length && recurso.antes) {
          await recurso.antes({ valores, errores, accion: 'crear', id: null, admin: req.admin });
        }

        if (Object.keys(errores).length) {
          return await renderForm(res, { modo: 'crear', valores: req.body, errores, estado: 422 });
        }

        try {
          const id = await crud.crear(recurso, valores);
          await auditoria.registrar(req, 'crear', recurso.ruta, id, valores);
          req.flash('ok', `${recurso.singular[0].toUpperCase()}${recurso.singular.slice(1)} creado correctamente.`);
          return res.redirect(base);
        } catch (err) {
          const mensaje = mensajeDeDb(err);
          if (!mensaje) throw err;
          return await renderForm(res, { modo: 'crear', valores: req.body, errores: { _general: mensaje }, estado: 422 });
        }
      } catch (err) { return next(err); }
    },

    async editar(req, res, next) {
      try {
        permitir('editar');
        const fila = await crud.obtener(recurso, req.params.id);
        if (!fila) throw new AppError(404, 'El registro no existe.');

        const valores = {};
        for (const c of recurso.campos) valores[c.nombre] = aValorFormulario(c, fila[c.nombre]);
        await renderForm(res, { modo: 'editar', id: fila.id, valores, errores: {} });
      } catch (err) { next(err); }
    },

    async actualizar(req, res, next) {
      try {
        permitir('editar');
        const id = Number(req.params.id);
        const existente = await crud.obtener(recurso, id);
        if (!existente) throw new AppError(404, 'El registro no existe.');

        const { valores, errores } = validar(recurso.campos, req.body, 'editar');
        await validarSelects(recurso, valores, errores);

        if (!Object.keys(errores).length && recurso.antes) {
          await recurso.antes({ valores, errores, accion: 'editar', id, admin: req.admin });
        }

        if (Object.keys(errores).length) {
          return await renderForm(res, { modo: 'editar', id, valores: req.body, errores, estado: 422 });
        }

        try {
          await crud.actualizar(recurso, id, valores);
          await auditoria.registrar(req, 'editar', recurso.ruta, id, valores);
          req.flash('ok', 'Cambios guardados correctamente.');
          return res.redirect(base);
        } catch (err) {
          const mensaje = mensajeDeDb(err);
          if (!mensaje) throw err;
          return await renderForm(res, { modo: 'editar', id, valores: req.body, errores: { _general: mensaje }, estado: 422 });
        }
      } catch (err) { return next(err); }
    },

    async eliminar(req, res, next) {
      try {
        permitir('eliminar');
        const id = Number(req.params.id);
        try {
          const filas = await crud.eliminar(recurso, id);
          if (!filas) throw new AppError(404, 'El registro no existe.');
          await auditoria.registrar(req, 'eliminar', recurso.ruta, id, null);
          req.flash('ok', 'Registro eliminado.');
        } catch (err) {
          const mensaje = mensajeDeDb(err);
          if (!mensaje) throw err;
          req.flash('error', mensaje);
        }
        return res.redirect(base);
      } catch (err) { return next(err); }
    },
  };
}

module.exports = { crearControlador };
