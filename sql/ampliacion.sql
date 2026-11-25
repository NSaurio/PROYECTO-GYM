-- =====================================================================
-- FIT LIFE.GYM — ampliación de la base de datos (panel administrativo)
--
-- Ejecutar DESPUÉS de schema.sql. Es seguro ejecutarlo varias veces:
-- no duplica columnas, tablas ni datos de ejemplo.
-- En MySQL Workbench: File > Open SQL Script... > este archivo > rayo.
-- =====================================================================

USE fitlife_gym;

-- ---------------------------------------------------------------------
-- 1) Nuevas columnas en usuarios: rol, activo y último acceso
-- ---------------------------------------------------------------------
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'rol');
SET @sql := IF(@existe = 0,
    'ALTER TABLE usuarios ADD COLUMN rol ENUM(''miembro'',''entrenador'',''admin'') NOT NULL DEFAULT ''miembro'' AFTER password_hash',
    'SELECT 1');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'activo');
SET @sql := IF(@existe = 0,
    'ALTER TABLE usuarios ADD COLUMN activo TINYINT(1) NOT NULL DEFAULT 1 AFTER rol',
    'SELECT 1');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'ultimo_acceso');
SET @sql := IF(@existe = 0,
    'ALTER TABLE usuarios ADD COLUMN ultimo_acceso DATETIME NULL AFTER activo',
    'SELECT 1');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

-- ---------------------------------------------------------------------
-- 2) Tablas nuevas
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planes (
    id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    nombre         VARCHAR(60)   NOT NULL,
    descripcion    VARCHAR(255)  NOT NULL DEFAULT '',
    precio_mensual DECIMAL(10,2) NOT NULL,
    duracion_dias  SMALLINT UNSIGNED NOT NULL DEFAULT 30,
    activo         TINYINT(1)    NOT NULL DEFAULT 1,
    creado_en      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_planes_nombre (nombre),
    CONSTRAINT chk_planes_precio CHECK (precio_mensual >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS entrenadores (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre       VARCHAR(100) NOT NULL,
    especialidad VARCHAR(100) NOT NULL,
    telefono     VARCHAR(25)  NOT NULL,
    correo       VARCHAR(150) NOT NULL,
    activo       TINYINT(1)   NOT NULL DEFAULT 1,
    creado_en    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_entrenadores_correo (correo)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clases (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre        VARCHAR(80)  NOT NULL,
    descripcion   VARCHAR(255) NOT NULL DEFAULT '',
    duracion_min  SMALLINT UNSIGNED NOT NULL,
    cupo_maximo   SMALLINT UNSIGNED NOT NULL DEFAULT 20,
    entrenador_id INT UNSIGNED NULL,
    activo        TINYINT(1)   NOT NULL DEFAULT 1,
    creado_en     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_clases_nombre (nombre),
    KEY idx_clases_entrenador (entrenador_id),
    CONSTRAINT fk_clases_entrenador FOREIGN KEY (entrenador_id)
        REFERENCES entrenadores (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- dia_semana: 1 = lunes ... 7 = domingo
CREATE TABLE IF NOT EXISTS horarios_clase (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    clase_id    INT UNSIGNED NOT NULL,
    dia_semana  TINYINT UNSIGNED NOT NULL,
    hora_inicio TIME         NOT NULL,
    hora_fin    TIME         NOT NULL,
    sala        VARCHAR(40)  NOT NULL DEFAULT '',
    PRIMARY KEY (id),
    UNIQUE KEY uq_horario (clase_id, dia_semana, hora_inicio),
    CONSTRAINT fk_horario_clase FOREIGN KEY (clase_id)
        REFERENCES clases (id) ON DELETE CASCADE,
    CONSTRAINT chk_horario_dia CHECK (dia_semana BETWEEN 1 AND 7)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS membresias (
    id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    usuario_id    INT UNSIGNED  NOT NULL,
    plan_id       INT UNSIGNED  NOT NULL,
    fecha_inicio  DATE          NOT NULL,
    fecha_fin     DATE          NOT NULL,
    estado        ENUM('activa','vencida','cancelada') NOT NULL DEFAULT 'activa',
    precio_pagado DECIMAL(10,2) NOT NULL,
    creado_en     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_membresias_usuario (usuario_id, estado),
    KEY idx_membresias_fin (fecha_fin),
    CONSTRAINT fk_membresia_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT fk_membresia_plan FOREIGN KEY (plan_id)
        REFERENCES planes (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pagos (
    id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    usuario_id  INT UNSIGNED  NOT NULL,
    membresia_id INT UNSIGNED NULL,
    monto       DECIMAL(10,2) NOT NULL,
    metodo      ENUM('efectivo','tarjeta','transferencia','pse','nequi') NOT NULL,
    estado      ENUM('pendiente','pagado','rechazado','reembolsado') NOT NULL DEFAULT 'pagado',
    referencia  VARCHAR(60)   NULL,
    fecha_pago  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_pagos_usuario (usuario_id),
    KEY idx_pagos_fecha (fecha_pago),
    CONSTRAINT fk_pago_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT fk_pago_membresia FOREIGN KEY (membresia_id)
        REFERENCES membresias (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reservas (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    horario_id INT UNSIGNED NOT NULL,
    fecha      DATE         NOT NULL,
    estado     ENUM('reservada','asistio','cancelada','no_asistio') NOT NULL DEFAULT 'reservada',
    creado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_reserva (usuario_id, horario_id, fecha),
    KEY idx_reservas_fecha (fecha),
    CONSTRAINT fk_reserva_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT fk_reserva_horario FOREIGN KEY (horario_id)
        REFERENCES horarios_clase (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS asistencias (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    entrada    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    nota       VARCHAR(120) NOT NULL DEFAULT '',
    PRIMARY KEY (id),
    KEY idx_asistencias_usuario (usuario_id, entrada),
    CONSTRAINT fk_asistencia_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS equipos (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre      VARCHAR(100) NOT NULL,
    categoria   ENUM('cardio','espalda','piernas','otros') NOT NULL DEFAULT 'otros',
    descripcion VARCHAR(255) NOT NULL DEFAULT '',
    cantidad    SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    estado      ENUM('operativo','mantenimiento','fuera_servicio') NOT NULL DEFAULT 'operativo',
    creado_en   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_equipos_nombre (nombre)
) ENGINE=InnoDB;

-- Registro de acciones del panel administrativo (quién hizo qué y cuándo).
CREATE TABLE IF NOT EXISTS auditoria_admin (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    admin_id   INT UNSIGNED NULL,
    accion     VARCHAR(30)  NOT NULL,
    entidad    VARCHAR(40)  NOT NULL,
    entidad_id INT UNSIGNED NULL,
    detalle    TEXT         NULL,
    ip         VARCHAR(45)  NOT NULL DEFAULT '',
    creado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_auditoria_fecha (creado_en),
    KEY idx_auditoria_admin (admin_id),
    CONSTRAINT fk_auditoria_admin FOREIGN KEY (admin_id)
        REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================================
-- 3) DATOS DE EJEMPLO (cada tabla de negocio queda con 3 o más registros)
-- Los miembros de ejemplo tienen contraseña inutilizable ('!'): para
-- entrar con ellos usa «Recuperar contraseña». El administrador se crea
-- con:  cd admin  y luego  npm run crear-admin
-- =====================================================================

INSERT IGNORE INTO planes (nombre, descripcion, precio_mensual, duracion_dias) VALUES
 ('Básico',  'Acceso a la zona de máquinas y pesas.',                          60000.00, 30),
 ('Pro',     'Zona de máquinas y clases grupales.',                            90000.00, 30),
 ('Premium', 'Acceso total: máquinas, clases, plan nutricional y entrenador.', 120000.00, 30);

INSERT IGNORE INTO entrenadores (nombre, especialidad, telefono, correo) VALUES
 ('Andrés Molina',    'Entrenamiento funcional y fuerza', '+57 3105551001', 'andres.molina@fitlife.example'),
 ('Valentina Ruiz',   'Baile y zumba',                    '+57 3105551002', 'valentina.ruiz@fitlife.example'),
 ('Camilo Herrera',   'Spinning y cardio',                '+57 3105551003', 'camilo.herrera@fitlife.example'),
 ('Daniela Ortiz',    'Yoga y pilates',                   '+57 3105551004', 'daniela.ortiz@fitlife.example');

INSERT IGNORE INTO clases (nombre, descripcion, duracion_min, cupo_maximo, entrenador_id) VALUES
 ('Zumba',   'Quema calorías y mejora tu coordinación con ritmos latinos e internacionales llenos de energía.', 60, 30,
    (SELECT id FROM entrenadores WHERE correo = 'valentina.ruiz@fitlife.example')),
 ('Spinning','Rodadas de alta intensidad en bicicleta estática con música para exigir tus piernas.',            45, 20,
    (SELECT id FROM entrenadores WHERE correo = 'camilo.herrera@fitlife.example')),
 ('Yoga',    'Conecta tu respiración, mejora tu flexibilidad y alivia el estrés.',                              50, 20,
    (SELECT id FROM entrenadores WHERE correo = 'daniela.ortiz@fitlife.example')),
 ('Pilates', 'Fortalece el centro del cuerpo con ejercicios controlados.',                                      50, 15,
    (SELECT id FROM entrenadores WHERE correo = 'daniela.ortiz@fitlife.example')),
 ('Combat',  'Entrenamiento de artes marciales con música, sin contacto.',                                      55, 25,
    (SELECT id FROM entrenadores WHERE correo = 'andres.molina@fitlife.example')),
 ('Abdominales Express', 'Sesión corta enfocada en el abdomen.',                                                30, 25,
    (SELECT id FROM entrenadores WHERE correo = 'andres.molina@fitlife.example'));

INSERT IGNORE INTO horarios_clase (clase_id, dia_semana, hora_inicio, hora_fin, sala) VALUES
 ((SELECT id FROM clases WHERE nombre = 'Zumba'),    1, '18:00:00', '19:00:00', 'Sala 1'),
 ((SELECT id FROM clases WHERE nombre = 'Zumba'),    3, '18:00:00', '19:00:00', 'Sala 1'),
 ((SELECT id FROM clases WHERE nombre = 'Zumba'),    6, '09:00:00', '10:00:00', 'Sala 1'),
 ((SELECT id FROM clases WHERE nombre = 'Spinning'), 2, '06:00:00', '06:45:00', 'Sala Spinning'),
 ((SELECT id FROM clases WHERE nombre = 'Spinning'), 4, '19:00:00', '19:45:00', 'Sala Spinning'),
 ((SELECT id FROM clases WHERE nombre = 'Yoga'),     1, '07:00:00', '07:50:00', 'Sala 2'),
 ((SELECT id FROM clases WHERE nombre = 'Yoga'),     5, '07:00:00', '07:50:00', 'Sala 2'),
 ((SELECT id FROM clases WHERE nombre = 'Pilates'),  6, '10:30:00', '11:20:00', 'Sala 2'),
 ((SELECT id FROM clases WHERE nombre = 'Combat'),   6, '11:00:00', '11:55:00', 'Sala 1'),
 ((SELECT id FROM clases WHERE nombre = 'Abdominales Express'), 7, '09:00:00', '09:30:00', 'Sala 1');

INSERT IGNORE INTO equipos (nombre, categoria, descripcion, cantidad, estado) VALUES
 ('Treadmill Pro X-100',           'cardio',  'Inclinación automática y amortiguación inteligente Pro-Shox.',                         6,  'operativo'),
 ('Polea alta Lat Pulldown',       'espalda', 'Torre de 120 kg con cables de acero para dorsales.',                                   3,  'operativo'),
 ('Prensa de piernas inclinada 45°','piernas','Soporta hasta 500 kg en discos libres con rieles de rodamiento lineal.',                2,  'operativo'),
 ('Bicicleta de spinning',         'cardio',  'Bicicleta estática para las clases de spinning.',                                      20, 'operativo'),
 ('Banco multiposición',           'otros',   'Banco ajustable para trabajo con mancuernas.',                                         8,  'mantenimiento');

-- Miembros de ejemplo (contraseña inutilizable hasta que usen "Recuperar contraseña").
INSERT IGNORE INTO usuarios (nombre, pais, ciudad, telefono, correo, password_hash) VALUES
 ('Laura Gómez',     'Colombia', 'Bogotá',       '+57 3001112233', 'laura.gomez@ejemplo.com',     '!'),
 ('Carlos Ramírez',  'Colombia', 'Medellín',     '+57 3012223344', 'carlos.ramirez@ejemplo.com',  '!'),
 ('Ana Torres',      'Colombia', 'Cali',         '+57 3023334455', 'ana.torres@ejemplo.com',      '!'),
 ('Juan Pérez',      'Colombia', 'Bogotá',       '+57 3034445566', 'juan.perez@ejemplo.com',      '!'),
 ('María Fernández', 'Colombia', 'Barranquilla', '+57 3045556677', 'maria.fernandez@ejemplo.com', '!');

-- Membresías (las fechas son relativas al día en que ejecutes el script).
INSERT INTO membresias (usuario_id, plan_id, fecha_inicio, fecha_fin, estado, precio_pagado)
SELECT * FROM (
    SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com')     AS usuario_id,
           (SELECT id FROM planes   WHERE nombre = 'Pro')                         AS plan_id,
           CURDATE() - INTERVAL 10 DAY AS fecha_inicio, CURDATE() + INTERVAL 20 DAY AS fecha_fin,
           'activa' AS estado, 90000.00 AS precio_pagado
    UNION ALL
    SELECT (SELECT id FROM usuarios WHERE correo = 'carlos.ramirez@ejemplo.com'),
           (SELECT id FROM planes   WHERE nombre = 'Premium'),
           CURDATE() - INTERVAL 27 DAY, CURDATE() + INTERVAL 3 DAY, 'activa', 120000.00
    UNION ALL
    SELECT (SELECT id FROM usuarios WHERE correo = 'ana.torres@ejemplo.com'),
           (SELECT id FROM planes   WHERE nombre = 'Básico'),
           CURDATE() - INTERVAL 45 DAY, CURDATE() - INTERVAL 15 DAY, 'vencida', 60000.00
    UNION ALL
    SELECT (SELECT id FROM usuarios WHERE correo = 'juan.perez@ejemplo.com'),
           (SELECT id FROM planes   WHERE nombre = 'Básico'),
           CURDATE() - INTERVAL 5 DAY, CURDATE() + INTERVAL 25 DAY, 'activa', 60000.00
    UNION ALL
    SELECT (SELECT id FROM usuarios WHERE correo = 'maria.fernandez@ejemplo.com'),
           (SELECT id FROM planes   WHERE nombre = 'Premium'),
           CURDATE() - INTERVAL 12 DAY, CURDATE() + INTERVAL 18 DAY, 'cancelada', 120000.00
) AS datos
WHERE NOT EXISTS (SELECT 1 FROM membresias);

INSERT INTO pagos (usuario_id, membresia_id, monto, metodo, estado, referencia, fecha_pago)
SELECT * FROM (
    SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com')    AS usuario_id,
           (SELECT m.id FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
             WHERE u.correo = 'laura.gomez@ejemplo.com' ORDER BY m.id DESC LIMIT 1) AS membresia_id,
           90000.00 AS monto, 'tarjeta' AS metodo, 'pagado' AS estado, 'TRX-0001' AS referencia,
           NOW() - INTERVAL 10 DAY AS fecha_pago
    UNION ALL
    SELECT (SELECT id FROM usuarios WHERE correo = 'carlos.ramirez@ejemplo.com'),
           (SELECT m.id FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
             WHERE u.correo = 'carlos.ramirez@ejemplo.com' ORDER BY m.id DESC LIMIT 1),
           120000.00, 'transferencia', 'pagado', 'TRX-0002', NOW() - INTERVAL 27 DAY
    UNION ALL
    SELECT (SELECT id FROM usuarios WHERE correo = 'ana.torres@ejemplo.com'),
           (SELECT m.id FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
             WHERE u.correo = 'ana.torres@ejemplo.com' ORDER BY m.id DESC LIMIT 1),
           60000.00, 'efectivo', 'pagado', NULL, NOW() - INTERVAL 45 DAY
    UNION ALL
    SELECT (SELECT id FROM usuarios WHERE correo = 'juan.perez@ejemplo.com'),
           (SELECT m.id FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
             WHERE u.correo = 'juan.perez@ejemplo.com' ORDER BY m.id DESC LIMIT 1),
           60000.00, 'nequi', 'pagado', 'NEQ-7781', NOW() - INTERVAL 5 DAY
    UNION ALL
    SELECT (SELECT id FROM usuarios WHERE correo = 'maria.fernandez@ejemplo.com'),
           (SELECT m.id FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
             WHERE u.correo = 'maria.fernandez@ejemplo.com' ORDER BY m.id DESC LIMIT 1),
           120000.00, 'pse', 'reembolsado', 'PSE-3320', NOW() - INTERVAL 12 DAY
) AS datos
WHERE NOT EXISTS (SELECT 1 FROM pagos);

-- Reservas: la fecha se calcula como la próxima fecha que cae en el día de la clase.
INSERT INTO reservas (usuario_id, horario_id, fecha, estado)
SELECT u.id, h.id,
       DATE_ADD(CURDATE(), INTERVAL MOD(h.dia_semana + 6 - WEEKDAY(CURDATE()), 7) DAY),
       r.estado
FROM (
    SELECT 'laura.gomez@ejemplo.com' AS correo, 'Zumba' AS clase, 1 AS dia, 'reservada' AS estado
    UNION ALL SELECT 'carlos.ramirez@ejemplo.com', 'Spinning', 2, 'reservada'
    UNION ALL SELECT 'juan.perez@ejemplo.com',     'Yoga',     1, 'reservada'
    UNION ALL SELECT 'laura.gomez@ejemplo.com',    'Pilates',  6, 'reservada'
) AS r
JOIN usuarios u        ON u.correo = r.correo COLLATE utf8mb4_unicode_ci
JOIN clases c          ON c.nombre = r.clase  COLLATE utf8mb4_unicode_ci
JOIN horarios_clase h  ON h.clase_id = c.id AND h.dia_semana = r.dia
WHERE NOT EXISTS (SELECT 1 FROM reservas);

INSERT INTO asistencias (usuario_id, entrada, nota)
SELECT * FROM (
    SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com')    AS usuario_id,
           NOW() - INTERVAL 2 HOUR AS entrada, '' AS nota
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'carlos.ramirez@ejemplo.com'),
           NOW() - INTERVAL 1 DAY, ''
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'juan.perez@ejemplo.com'),
           NOW() - INTERVAL 1 DAY, 'Primera visita'
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com'),
           NOW() - INTERVAL 3 DAY, ''
) AS datos
WHERE NOT EXISTS (SELECT 1 FROM asistencias);

-- Comprobación rápida: cuántos registros tiene cada tabla.
SELECT 'usuarios' AS tabla, COUNT(*) AS registros FROM usuarios
UNION ALL SELECT 'planes',         COUNT(*) FROM planes
UNION ALL SELECT 'entrenadores',   COUNT(*) FROM entrenadores
UNION ALL SELECT 'clases',         COUNT(*) FROM clases
UNION ALL SELECT 'horarios_clase', COUNT(*) FROM horarios_clase
UNION ALL SELECT 'membresias',     COUNT(*) FROM membresias
UNION ALL SELECT 'pagos',          COUNT(*) FROM pagos
UNION ALL SELECT 'reservas',       COUNT(*) FROM reservas
UNION ALL SELECT 'asistencias',    COUNT(*) FROM asistencias
UNION ALL SELECT 'equipos',        COUNT(*) FROM equipos;
