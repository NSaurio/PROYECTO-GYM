# FIT LIFE.GYM

Sistema web y API REST para la gestión integral de un gimnasio (**FIT LIFE.GYM**), compuesto por:

1. **Sitio Web Público y Portal de Miembros** (`*.html`, `assets/`) respaldado por la **API REST en PHP + MySQL** (`api/`).
2. **Panel Administrativo y API REST Administrativa** en **Node.js + Express + MySQL** (`admin/`).
3. **Autenticación JWT (HS256)** con vigencia de **40 segundos**, manejo estricto de expiración (`401 Unauthorized`) y control de permisos/consentimiento (`403 Forbidden`).
4. **Colección de Postman** (`postman/FIT_LIFE_GYM.postman_collection.json`) lista para importar y ejecutar.

---

## Estructura del proyecto

```text
PROYECTO/
├── api/                         # Backend REST en PHP (sesiones + JWT HS256 de 40s)
│   ├── .htaccess                # Reenvío de cabecera Authorization en Apache
│   ├── _jwt.php                 # Codificación y validación JWT (HS256, 40s)
│   ├── _lib.php                 # Helpers HTTP, BD, validación, exigir_sesion(), exigir_rol()
│   ├── config.php               # Configuración de MySQL y parámetros JWT
│   ├── diagnostico.php          # Diagnóstico de conexión PHP <-> MySQL (modo dev)
│   ├── login.php                # Inicio de sesión (genera JWT 40s y sesión PHP)
│   ├── logout.php               # Cierre de sesión
│   ├── me.php                   # Verificación de sesión / token JWT vigente
│   ├── register.php             # Registro de nuevos miembros
│   ├── miembro/                 # Endpoints protegidos del miembro
│   ├── password-reset/          # Solicitud y confirmación de recuperación de clave
│   └── publico/                 # Catálogo público (planes y horarios)
├── admin/                       # Panel web EJS + API REST JWT en Node.js (puerto 3000)
│   ├── scripts/
│   │   ├── crear-admin.js       # Crear o promover administrador interactivo
│   │   └── crear-demo.js        # Crear cuentas demo para pruebas (`npm run seed-demo`)
│   ├── src/
│   │   ├── app.js               # Configuración Express, montaje de `/api` y vistas EJS
│   │   ├── config/env.js        # Variables de entorno (Puerto, MySQL, Session, JWT)
│   │   ├── middlewares/         # auth.js, jwtAuth.js (401/403), csrf.js, errores.js
│   │   ├── recursos/            # 13 módulos CRUD (usuarios, planes, equipos, etc.)
│   │   ├── routes/
│   │   │   ├── api.js           # API REST JSON con JWT 40s (`/api/*`)
│   │   │   └── index.js         # Rutas web HTML del panel admin
│   │   └── utils/jwt.js         # Firma y verificación JWT HS256 (40s)
│   └── test/                    # Pruebas unitarias (`npm test`)
├── assets/                      # CSS y JS del frontend público/miembros
├── postman/                     # Colección de Postman y guía de uso
│   ├── FIT_LIFE_GYM.postman_collection.json
│   └── README.md
├── sql/                         # Scripts SQL en orden de ejecución
│   ├── schema.sql               # Base de datos `fitlife_gym`, usuarios, resets e intentos
│   ├── ampliacion.sql           # Planes, entrenadores, clases, horarios, pagos, reservas, etc.
│   └── progreso.sql             # Medidas corporales y metas
└── storage/                     # Logs de correos en desarrollo (`correos.log`)
```

---

## Requisitos previos

- **Apache + PHP 8.x** (con extensión `pdo_mysql`, por ejemplo XAMPP)
- **MySQL 8.x** o **MariaDB 10.4+**
- **Node.js 18.11+** y **npm**
- **Postman** (para importar y ejecutar la colección de pruebas)

---

## Instalación y puesta en marcha

### 1. Base de datos (MySQL)
Ejecuta los scripts SQL en el siguiente orden desde MySQL Workbench o phpMyAdmin:
1. `sql/schema.sql`
2. `sql/ampliacion.sql`
3. `sql/progreso.sql`

Esto crea la base de datos `fitlife_gym` con todas sus tablas y datos de ejemplo.

### 2. Backend PHP (`api/`)
1. Copia o ubica la carpeta `PROYECTO` dentro del directorio raíz de Apache (por ejemplo `htdocs/PROYECTO` en XAMPP) o configura un VirtualHost apuntando a `http://localhost/PROYECTO`.
2. Revisa `api/config.php` para validar los datos de conexión a MySQL (`host`, `port`, `nombre`, `usuario`, `clave`) y el secreto JWT (`jwt.secret`, `jwt.expiracion => 40`).
3. Verifica que Apache y MySQL estén iniciados y comprueba `http://localhost/PROYECTO/api/diagnostico.php`.

### 3. Backend Admin en Node.js (`admin/`)
1. Entra a la carpeta `admin/`:
   ```bash
   cd admin
   npm install
   ```
2. Si no existe `.env`, copia `.env.example` a `.env` y define `SESSION_SECRET` (opcionalmente puedes definir `JWT_SECRET` y `JWT_EXPIRES_SECONDS=40`).
3. Crea las cuentas demo no personales para probar la API y Postman:
   ```bash
   npm run seed-demo
   ```
   *(También puedes crear un administrador personalizado con `npm run crear-admin`.)*
4. Inicia el servidor Node.js:
   ```bash
   npm start
   ```
   El panel web queda disponible en `http://localhost:3000` y la API REST JWT en `http://localhost:3000/api`.

---

## Autenticación JWT (40 segundos)

Tanto la API PHP (`api/`) como la API Admin Node.js (`admin/src/routes/api.js`) utilizan **JSON Web Tokens (HS256)** con tiempo de vida de **40 segundos (`expires_in: 40`)**.

- **Encabezado requerido en rutas protegidas:**
  ```http
  Authorization: Bearer <token>
  ```
- **Respuestas de seguridad:**
  - `401 Unauthorized` (`code: "TOKEN_MISSING"`): falta la cabecera `Authorization`.
  - `401 Unauthorized` (`code: "TOKEN_INVALID"`): formato inválido, firma manipulada o usuario inactivo.
  - `401 Unauthorized` (`code: "TOKEN_EXPIRED"`): han transcurrido más de **40 segundos** desde la emisión del token.
  - `403 Forbidden` (`code: "FORBIDDEN"`): el token es válido pero el rol no tiene permiso (ej. un `miembro` intentando acceder a rutas de `admin`), la acción está prohibida en el recurso (ej. crear en `usuarios` o `auditoria`), o el miembro no ha aceptado el consentimiento de datos corporales.

---

## Endpoints principales

### API PHP (`http://localhost/PROYECTO/api`)
| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/diagnostico.php` | Público (`dev=true`) | Verifica PHP, MySQL y tablas |
| `POST` | `/register.php` | Público | Registro de miembro |
| `POST` | `/login.php` | Público | Autentica y retorna JWT (40s) + sesión |
| `GET` | `/me.php` | Opcional / JWT | Valida sesión o JWT activo (401 si JWT inválido/expirado) |
| `POST` | `/logout.php` | Público | Cierra sesión PHP |
| `POST` | `/password-reset/request.php` | Público | Solicita enlace de recuperación |
| `POST` | `/password-reset/confirm.php` | Público | Confirma nueva contraseña con token |
| `GET` | `/publico/planes.php` | Público | Lista planes activos |
| `GET` | `/publico/horarios.php` | Público | Lista horarios de clases activos |
| `GET` | `/miembro/perfil.php` | JWT / Sesión | Perfil del miembro y membresía activa |
| `POST` | `/miembro/consentimiento.php` | JWT / Sesión | Acepta uso de datos corporales |
| `GET`/`POST` | `/miembro/medidas.php` | JWT + Consentimiento | Lista o registra medidas corporales |
| `POST` | `/miembro/medida-eliminar.php` | JWT / Sesión | Elimina una medida del miembro |
| `GET`/`POST` | `/miembro/metas.php` | JWT + Consentimiento | Lista o crea metas saludables |
| `POST` | `/miembro/meta-estado.php` | JWT / Sesión | Cambia estado (`activa` / `abandonada`) |
| `POST` | `/miembro/borrar-datos.php` | JWT / Sesión | Retira consentimiento y borra medidas/metas |

### API Admin Node.js (`http://localhost:3000/api`)
| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/health` | Público | Estado del servicio y TTL JWT (40s) |
| `POST` | `/auth/login` | Público | Autentica y retorna JWT (40s) |
| `GET` | `/auth/me` | JWT | Información del token y usuario autenticado |
| `POST` | `/auth/logout` | JWT | Registra cierre de sesión |
| `GET` | `/dashboard` | JWT (`admin`) | Métricas generales del gimnasio |
| `GET`/`PUT` | `/usuarios` | JWT (`admin`) | Lista, consulta y edición de usuarios (`POST`/`DELETE` -> 403) |
| `GET`/`POST`/`PUT`/`DELETE` | `/entrenadores` | JWT (`admin`) | CRUD de entrenadores |
| `GET`/`POST`/`PUT`/`DELETE` | `/planes` | JWT (`admin`) | CRUD de planes |
| `GET`/`POST`/`PUT`/`DELETE` | `/membresias` | JWT (`admin`) | CRUD de membresías |
| `GET`/`POST`/`PUT`/`DELETE` | `/pagos` | JWT (`admin`) | CRUD de pagos |
| `GET`/`POST`/`PUT`/`DELETE` | `/clases` | JWT (`admin`) | CRUD de clases |
| `GET`/`POST`/`PUT`/`DELETE` | `/horarios` | JWT (`admin`) | CRUD de horarios |
| `GET`/`POST`/`PUT`/`DELETE` | `/reservas` | JWT (`admin`) | CRUD de reservas |
| `GET`/`POST`/`PUT`/`DELETE` | `/asistencias` | JWT (`admin`) | CRUD de asistencias |
| `GET`/`POST`/`PUT`/`DELETE` | `/equipos` | JWT (`admin`) | CRUD de equipos |
| `GET` | `/medidas` | JWT (`admin`) | Consulta de medidas (solo miembros con consentimiento) |
| `GET` | `/metas` | JWT (`admin`) | Consulta de metas (solo miembros con consentimiento) |
| `GET` | `/auditoria` | JWT (`admin`) | Registro de auditoría (`POST`/`PUT`/`DELETE` -> 403) |

---

## Pruebas

### Pruebas unitarias en Node.js
```bash
cd admin
npm test
```

### Pruebas en Postman
Importa `postman/FIT_LIFE_GYM.postman_collection.json` en Postman y sigue las instrucciones de [postman/README.md](postman/README.md).
