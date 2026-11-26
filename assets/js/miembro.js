/* miembro.js — zona del miembro: membresía, medidas, gráfica, metas y privacidad. */
(function () {
    "use strict";

    const api = () => window.FitLife.api;
    const $ = (id) => document.getElementById(id);

    const MEDIDAS = {
        peso_kg:    { etiqueta: "Peso",    unidad: "kg" },
        cintura_cm: { etiqueta: "Cintura", unidad: "cm" },
        pecho_cm:   { etiqueta: "Pecho",   unidad: "cm" },
        brazo_cm:   { etiqueta: "Brazo",   unidad: "cm" },
        muslo_cm:   { etiqueta: "Muslo",   unidad: "cm" },
    };
    const NUM = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

    let medidas = [];
    let metas = [];

    /* ---------- utilidades ---------- */
    function fechaCorta(iso) {
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
        return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
    }

    function hoyLocal(sumarDias = 0) {
        const d = new Date();
        d.setDate(d.getDate() + sumarDias);
        const mes = String(d.getMonth() + 1).padStart(2, "0");
        const dia = String(d.getDate()).padStart(2, "0");
        return `${d.getFullYear()}-${mes}-${dia}`;
    }

    function el(etiqueta, texto, clase) {
        const nodo = document.createElement(etiqueta);
        if (texto !== undefined) nodo.textContent = texto;
        if (clase) nodo.className = clase;
        return nodo;
    }

    function mostrarAviso(texto, tipo) {
        const aviso = $("aviso");
        aviso.textContent = texto;
        aviso.className = "aviso aviso-" + tipo;
        aviso.hidden = false;
        aviso.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function ocultarAviso() {
        $("aviso").hidden = true;
    }

    /* Ejecuta una acción; si la sesión expiró vuelve al login, y si falla muestra el error. */
    async function ejecutar(accion) {
        try {
            await accion();
        } catch (err) {
            if (err.estado === 401) {
                window.location.href = "index.html";
                return;
            }
            mostrarAviso(err.message, "error");
        }
    }

    /* ---------- membresía ---------- */
    function pintarMembresia(perfil) {
        $("nombre").textContent = perfil.usuario.nombre;
        const caja = $("membresia-texto");
        caja.replaceChildren();

        if (!perfil.membresia) {
            caja.textContent = "No tienes una membresía activa en este momento. Pregunta en recepción por nuestros planes.";
            return;
        }

        const m = perfil.membresia;
        caja.append(el("strong", "Plan " + m.plan), document.createTextNode(` · vence el ${fechaCorta(m.fecha_fin)} · `));
        const dias = m.dias_restantes;
        caja.append(el("span", dias === 0 ? "vence hoy" : `${dias} día${dias === 1 ? "" : "s"} restante${dias === 1 ? "" : "s"}`,
            "dias " + (dias <= 7 ? "poco" : "ok")));
    }

    /* ---------- gráfica SVG ---------- */
    function svgEl(etiqueta, atributos, texto) {
        const nodo = document.createElementNS("http://www.w3.org/2000/svg", etiqueta);
        for (const [k, v] of Object.entries(atributos || {})) nodo.setAttribute(k, String(v));
        if (texto !== undefined) nodo.textContent = texto;
        return nodo;
    }

    function dibujarGrafica() {
        const clave = $("grafica-medida").value;
        const info = MEDIDAS[clave];
        const svg = $("grafica");
        const stats = $("estadisticas");
        svg.replaceChildren();
        stats.replaceChildren();

        const puntos = medidas.filter((m) => m[clave] !== null).map((m) => ({ fecha: m.fecha, valor: m[clave] }));
        $("grafica-vacia").hidden = puntos.length >= 2;
        svg.toggleAttribute("hidden", puntos.length < 2);
        if (puntos.length < 2) return;

        const meta = metas.find((m) => m.medida === clave && m.estado === "activa");
        const valores = puntos.map((p) => p.valor);
        if (meta) valores.push(meta.valor_objetivo);

        const W = 640, H = 280, mi = 52, md = 16, ms = 16, mb = 34;
        let min = Math.min(...valores), max = Math.max(...valores);
        const relleno = (max - min) * 0.15 || 1;
        min -= relleno; max += relleno;

        const tiempos = puntos.map((p) => Date.parse(p.fecha + "T00:00:00Z"));
        const t0 = tiempos[0], t1 = tiempos[tiempos.length - 1];
        const x = (i) => mi + (t1 > t0 ? (tiempos[i] - t0) / (t1 - t0) : i / (puntos.length - 1)) * (W - mi - md);
        const y = (v) => ms + (1 - (v - min) / (max - min)) * (H - ms - mb);

        for (let i = 0; i <= 4; i++) {
            const v = min + ((max - min) * i) / 4;
            svg.append(svgEl("line", { x1: mi, x2: W - md, y1: y(v), y2: y(v), class: "g-eje" }));
            svg.append(svgEl("text", { x: mi - 8, y: y(v) + 4, "text-anchor": "end", class: "g-texto" }, NUM.format(Math.round(v * 10) / 10)));
        }

        if (meta) {
            svg.append(svgEl("line", { x1: mi, x2: W - md, y1: y(meta.valor_objetivo), y2: y(meta.valor_objetivo), class: "g-meta" }));
            svg.append(svgEl("text", { x: W - md, y: y(meta.valor_objetivo) - 6, "text-anchor": "end", class: "g-meta-texto" },
                `Meta: ${NUM.format(meta.valor_objetivo)} ${info.unidad}`));
        }

        svg.append(svgEl("polyline", { class: "g-linea", points: puntos.map((p, i) => `${x(i)},${y(p.valor)}`).join(" ") }));
        puntos.forEach((p, i) => {
            const punto = svgEl("circle", { cx: x(i), cy: y(p.valor), r: 4, class: "g-punto" });
            punto.append(svgEl("title", {}, `${fechaCorta(p.fecha)}: ${NUM.format(p.valor)} ${info.unidad}`));
            svg.append(punto);
        });

        svg.append(svgEl("text", { x: mi, y: H - 10, class: "g-texto" }, fechaCorta(puntos[0].fecha)));
        svg.append(svgEl("text", { x: W - md, y: H - 10, "text-anchor": "end", class: "g-texto" }, fechaCorta(puntos[puntos.length - 1].fecha)));

        const primera = puntos[0].valor, ultima = puntos[puntos.length - 1].valor;
        const cambio = Math.round((ultima - primera) * 100) / 100;
        svg.setAttribute("aria-label",
            `Evolución de ${info.etiqueta.toLowerCase()}: de ${NUM.format(primera)} a ${NUM.format(ultima)} ${info.unidad}`);

        [
            [`${NUM.format(primera)} ${info.unidad}`, "Primera medida"],
            [`${NUM.format(ultima)} ${info.unidad}`, "Última medida"],
            [`${cambio > 0 ? "+" : ""}${NUM.format(cambio)} ${info.unidad}`, "Cambio total"],
        ].forEach(([valor, etq]) => {
            const li = el("li");
            li.append(el("span", valor, "valor"), el("span", etq, "etq"));
            stats.append(li);
        });
    }

    /* ---------- historial ---------- */
    function pintarHistorial() {
        const cuerpo = $("historial");
        cuerpo.replaceChildren();

        if (!medidas.length) {
            const fila = document.createElement("tr");
            const celda = el("td", "Aún no has registrado medidas.", "sin-datos");
            celda.colSpan = 8;
            fila.append(celda);
            cuerpo.append(fila);
            return;
        }

        [...medidas].reverse().forEach((m) => {
            const fila = document.createElement("tr");
            const celdas = [fechaCorta(m.fecha)];
            Object.keys(MEDIDAS).forEach((k) => celdas.push(m[k] === null ? "—" : NUM.format(m[k])));
            celdas.push(m.nota || "—");
            celdas.forEach((t) => fila.append(el("td", t)));

            const accion = document.createElement("td");
            const boton = el("button", "Eliminar", "btn-texto");
            boton.type = "button";
            boton.setAttribute("aria-label", "Eliminar la medida del " + fechaCorta(m.fecha));
            boton.addEventListener("click", () => {
                if (!window.confirm("¿Eliminar esta medida?")) return;
                ejecutar(async () => {
                    await api().post("/miembro/medida-eliminar.php", { id: m.id });
                    await cargarProgreso();
                });
            });
            accion.append(boton);
            fila.append(accion);
            cuerpo.append(fila);
        });
    }

    /* ---------- metas ---------- */
    function pintarMetas() {
        const caja = $("lista-metas");
        caja.replaceChildren();

        if (!metas.length) {
            caja.append(el("p", "Todavía no tienes metas. Crea la primera abajo.", "sin-datos"));
            return;
        }

        metas.forEach((m) => {
            const bloque = el("div", undefined, "meta " + m.estado);
            const cab = el("div", undefined, "meta-cabecera");
            cab.append(
                el("span", `${m.etiqueta}: ${NUM.format(m.valor_inicial)} → ${NUM.format(m.valor_objetivo)} ${m.unidad}`, "meta-titulo"),
                el("span", m.estado, "insignia-estado " + m.estado)
            );

            const barra = el("div", undefined, "barra-progreso");
            barra.setAttribute("role", "progressbar");
            barra.setAttribute("aria-valuemin", "0");
            barra.setAttribute("aria-valuemax", "100");
            barra.setAttribute("aria-valuenow", String(m.progreso));
            const relleno = document.createElement("span");
            relleno.style.width = m.progreso + "%";
            barra.append(relleno);

            const actual = m.valor_actual === null ? "sin medidas" : `${NUM.format(m.valor_actual)} ${m.unidad}`;
            let detalle = `Actual: ${actual} · ${m.progreso}% completado`;
            if (m.fecha_limite) detalle += ` · fecha límite ${fechaCorta(m.fecha_limite)}`;
            bloque.append(cab, barra, el("div", detalle, "meta-detalle"));

            if (m.estado !== "lograda") {
                const nuevoEstado = m.estado === "activa" ? "abandonada" : "activa";
                const boton = el("button", m.estado === "activa" ? "Abandonar meta" : "Reactivar meta", "btn-texto");
                boton.type = "button";
                boton.addEventListener("click", () => ejecutar(async () => {
                    await api().post("/miembro/meta-estado.php", { id: m.id, estado: nuevoEstado });
                    await cargarProgreso();
                }));
                bloque.append(boton);
            }
            caja.append(bloque);
        });
    }

    /* ---------- carga de datos ---------- */
    async function cargarProgreso() {
        const [rm, rt] = await Promise.all([api().get("/miembro/medidas.php"), api().get("/miembro/metas.php")]);
        medidas = rm.medidas;
        metas = rt.metas;
        dibujarGrafica();
        pintarHistorial();
        pintarMetas();
    }

    async function iniciar() {
        const perfil = await api().get("/miembro/perfil.php");
        pintarMembresia(perfil);

        $("consentimiento").hidden = perfil.consentimiento;
        $("progreso").hidden = !perfil.consentimiento;
        if (perfil.consentimiento) await cargarProgreso();
    }

    /* ---------- eventos ---------- */
    function configurarFormularios() {
        for (const [clave, info] of Object.entries(MEDIDAS)) {
            for (const id of ["grafica-medida", "meta-medida"]) {
                const opcion = el("option", `${info.etiqueta} (${info.unidad})`);
                opcion.value = clave;
                $(id).append(opcion);
            }
        }
        $("grafica-medida").addEventListener("change", dibujarGrafica);

        $("m-fecha").value = hoyLocal();
        $("m-fecha").max = hoyLocal();
        $("meta-fecha").min = hoyLocal(1);

        $("form-medidas").addEventListener("submit", (evento) => {
            evento.preventDefault();
            ocultarAviso();
            ejecutar(async () => {
                await api().post("/miembro/medidas.php", {
                    fecha: $("m-fecha").value,
                    peso_kg: $("m-peso").value,
                    cintura_cm: $("m-cintura").value,
                    pecho_cm: $("m-pecho").value,
                    brazo_cm: $("m-brazo").value,
                    muslo_cm: $("m-muslo").value,
                    nota: $("m-nota").value,
                });
                for (const id of ["m-peso", "m-cintura", "m-pecho", "m-brazo", "m-muslo", "m-nota"]) $(id).value = "";
                await cargarProgreso();
                mostrarAviso("Medidas guardadas.", "ok");
            });
        });

        $("form-meta").addEventListener("submit", (evento) => {
            evento.preventDefault();
            ocultarAviso();
            ejecutar(async () => {
                const respuesta = await api().post("/miembro/metas.php", {
                    medida: $("meta-medida").value,
                    valor_objetivo: $("meta-objetivo").value,
                    fecha_limite: $("meta-fecha").value,
                });
                $("meta-objetivo").value = "";
                $("meta-fecha").value = "";
                await cargarProgreso();
                if (respuesta.aviso) mostrarAviso(respuesta.aviso, "info");
                else mostrarAviso("Meta creada. ¡Vamos por ella!", "ok");
            });
        });

        $("aceptar").addEventListener("click", () => ejecutar(async () => {
            await api().post("/miembro/consentimiento.php", { aceptar: true });
            await iniciar();
        }));

        $("borrar-datos").addEventListener("click", () => {
            const texto = "Se eliminarán todas tus medidas y metas y se retirará tu autorización. Esta acción no se puede deshacer. ¿Continuar?";
            if (!window.confirm(texto)) return;
            ejecutar(async () => {
                await api().post("/miembro/borrar-datos.php", { confirmar: true });
                await iniciar();
                mostrarAviso("Tus datos corporales fueron eliminados.", "ok");
            });
        });

        $("salir").addEventListener("click", () => ejecutar(async () => {
            await api().post("/logout.php");
            window.location.href = "index.html";
        }));
    }

    document.addEventListener("DOMContentLoaded", () => {
        configurarFormularios();
        ejecutar(iniciar);
    });
})();
