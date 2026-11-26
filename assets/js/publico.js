/* publico.js — muestra planes y horarios leídos de la base de datos.
   Si el servidor no responde, se deja el contenido escrito en el HTML (no se rompe nada). */
(function () {
    "use strict";

    const DIAS = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    const COP = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

    async function cargar(ruta) {
        const respuesta = await fetch(ruta, { credentials: "same-origin" });
        if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);
        return respuesta.json();
    }

    function elemento(etiqueta, texto, clase) {
        const el = document.createElement(etiqueta);
        if (texto !== undefined) el.textContent = texto;
        if (clase) el.className = clase;
        return el;
    }

    async function pintarPlanes() {
        const contenedor = document.querySelector("[data-planes]");
        if (!contenedor) return;

        try {
            const datos = await cargar("api/publico/planes.php");
            if (!datos.planes || !datos.planes.length) return;

            contenedor.replaceChildren(...datos.planes.map((plan) => {
                const tarjeta = elemento("div", undefined, "card");
                tarjeta.append(elemento("h3", plan.nombre));
                tarjeta.append(elemento("p", COP.format(plan.precio_mensual) + " / mes"));
                if (plan.descripcion) tarjeta.append(elemento("p", plan.descripcion));
                return tarjeta;
            }));
        } catch (err) { /* se conserva el contenido estático */ }
    }

    async function pintarHorarios() {
        const cuerpo = document.querySelector("[data-horarios]");
        if (!cuerpo) return;

        try {
            const datos = await cargar("api/publico/horarios.php");
            if (!datos.horarios || !datos.horarios.length) {
                cuerpo.replaceChildren(filaMensaje("Aún no hay horarios publicados."));
                return;
            }

            cuerpo.replaceChildren(...datos.horarios.map((h) => {
                const fila = document.createElement("tr");
                fila.append(
                    elemento("td", DIAS[h.dia_semana] || ""),
                    elemento("td", h.inicio + " – " + h.fin),
                    elemento("td", h.clase),
                    elemento("td", h.sala || "—"),
                    elemento("td", h.entrenador || "—")
                );
                return fila;
            }));
        } catch (err) {
            cuerpo.replaceChildren(filaMensaje("No se pudieron cargar los horarios en este momento."));
        }
    }

    function filaMensaje(texto) {
        const fila = document.createElement("tr");
        const celda = elemento("td", texto, "sin-datos");
        celda.colSpan = 5;
        fila.append(celda);
        return fila;
    }

    document.addEventListener("DOMContentLoaded", () => {
        pintarPlanes();
        pintarHorarios();
    });
})();
