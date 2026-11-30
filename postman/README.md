# Colección de Postman — FIT LIFE.GYM

Esta carpeta contiene la colección lista para importar y probar toda la API del proyecto **FIT LIFE.GYM** (Backend PHP + API Administrativa Node.js), incluyendo autenticación JWT con expiración de **40 segundos**, manejo automático de tokens y pruebas de errores (`400`, `401`, `403`, `404`, `405`, `409`, `422`).

## Archivo principal
- `FIT_LIFE_GYM.postman_collection.json`

## Preparación rápida antes de ejecutar

1. **Base de datos y servicios activos:**
   - Ejecuta los scripts SQL (`sql/schema.sql`, `sql/ampliacion.sql`, `sql/progreso.sql`) en MySQL.
   - Inicia **Apache + MySQL** (XAMPP) con el proyecto accesible en `http://localhost/PROYECTO/api` (puedes ajustar la variable `php_base_url` si usas otro puerto o carpeta).
   - En `admin/`, crea las cuentas demo no personales y levanta el servidor Node.js:
     ```bash
     cd admin
     npm install
     npm run seed-demo
     npm start
     ```
2. **Importar en Postman:**
   - Abre Postman → **Import** → selecciona `postman/FIT_LIFE_GYM.postman_collection.json`.
3. **Ejecutar toda la colección:**
   - Haz clic en la colección **FIT LIFE.GYM - API REST & JWT (40s)** → **Run**.
   - Todos los tokens (`token_miembro`, `token_admin`, `token_miembro_node`) e IDs dinámicos se generan, guardan y reutilizan automáticamente.

## Cómo funciona la autenticación JWT (40s) y renovación automática

- **Guardado automático:** Al ejecutar los endpoints de Login (`POST /login.php` en PHP o `POST /auth/login` en Node.js), el script `Tests` guarda automáticamente el JWT y su marca de expiración (`exp`) en las variables de colección (`token_miembro` / `token_admin`).
- **Envío automático:** Las solicitudes protegidas usan autenticación **Bearer Token** apuntando a `{{token_miembro}}` o `{{token_admin}}`.
- **Renovación automática tras expirar (>40s):** Las carpetas protegidas (`03`, `05`, `06`, `07`, `08`, `09`) tienen un script `Pre-request` que verifica si el token falta o si pasaron los 40 segundos; en ese caso realiza automáticamente una nueva petición de Login en segundo plano y actualiza el token sin copiarlo manualmente.
- **Prueba manual de expiración de 40s (`401 Unauthorized`):**
  1. Ejecuta `POST Login Admin - Genera JWT 40s` (carpeta `04`) o `POST Login Miembro - Genera JWT 40s` (carpeta `01`).
  2. Espera **41 segundos**.
  3. Ve a la carpeta `10. Seguridad JWT (40s) y Errores 401 / 403 / 404` y ejecuta `Admin - Prueba Expiración 40s` o `PHP - Prueba Expiración 40s` (estas solicitudes **no** auto-renuevan el token). Verás la respuesta **`401 Unauthorized`** con `code: "TOKEN_EXPIRED"`.
  4. Luego ejecuta `Renovación Automática Post-Expiración (Auto-Login JWT)` (o cualquier endpoint normal) para comprobar que vuelve a iniciar sesión automáticamente y obtiene un nuevo token válido (`200 OK`).

## Seguridad de credenciales
La colección **no** incluye tokens reales ni contraseñas personales. Usa únicamente variables de entorno/colección con cuentas demo sintéticas (`admin.demo@fitlife.example` y `miembro.demo@fitlife.example`) creadas por `npm run seed-demo`.
