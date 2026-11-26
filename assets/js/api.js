/* api.js — comunicación con el backend PHP (carpeta /api).
   Las rutas son relativas a la página, así que funciona en
   http://localhost/PROYECTO/ o en cualquier otra carpeta. */
(function () {
    "use strict";

    const FitLife = (window.FitLife = window.FitLife || {});

    class ApiError extends Error {
        constructor(mensaje, estado) {
            super(mensaje);
            this.estado = estado;
        }
    }

    async function solicitar(metodo, ruta, cuerpo, timeoutMs = 10000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        try {
            const opciones = { method: metodo, credentials: "same-origin", signal: controller.signal };
            if (cuerpo !== undefined) {
                opciones.headers = { "Content-Type": "application/json" };
                opciones.body = JSON.stringify(cuerpo);
            }

            const response = await fetch(FitLife.api.baseUrl + ruta, opciones);

            let data = null;
            try { data = await response.json(); } catch { /* sin cuerpo JSON */ }

            if (!response.ok) {
                if (data && data.message) throw new ApiError(data.message, response.status);

                if ([404, 405, 501].includes(response.status)) {
                    throw new ApiError(
                        "No se encontró el servidor PHP. Abre el sitio desde Apache " +
                        "(por ejemplo http://localhost/PROYECTO/), no con Live Server ni con doble clic.",
                        response.status
                    );
                }
                throw new ApiError("El servidor respondió con un error (" + response.status + ").", response.status);
            }

            if (data === null) {
                throw new ApiError("El servidor no devolvió una respuesta válida. Revisa que PHP esté activo.", response.status);
            }

            return data;
        } catch (err) {
            if (err instanceof ApiError) throw err;
            if (err.name === "AbortError") {
                throw new ApiError("El servidor tardó demasiado en responder.", 0);
            }
            throw new ApiError("No se pudo conectar con el servidor. Revisa que Apache esté encendido.", 0);
        } finally {
            clearTimeout(timer);
        }
    }

    FitLife.api = {
        baseUrl: "api",
        get: (ruta) => solicitar("GET", ruta),
        post: (ruta, cuerpo) => solicitar("POST", ruta, cuerpo === undefined ? {} : cuerpo),
    };
})();
