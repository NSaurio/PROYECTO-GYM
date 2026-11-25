-- =====================================================================
-- FIT LIFE.GYM — Etapa 1 de "Mi progreso": medidas corporales y metas
--
-- Ejecutar DESPUÉS de schema.sql y ampliacion.sql. Se puede repetir
-- sin duplicar nada.
-- =====================================================================

USE fitlife_gym;

-- Consentimiento expreso para guardar datos corporales (fecha en que lo aceptó).
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'consentimiento_corporal');
SET @sql := IF(@existe = 0,
    'ALTER TABLE usuarios ADD COLUMN consentimiento_corporal DATETIME NULL AFTER ultimo_acceso',
    'SELECT 1');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

CREATE TABLE IF NOT EXISTS medidas_corporales (
    id         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED  NOT NULL,
    fecha      DATE          NOT NULL,
    peso_kg    DECIMAL(5,2)  NULL,
    cintura_cm DECIMAL(5,1)  NULL,
    pecho_cm   DECIMAL(5,1)  NULL,
    brazo_cm   DECIMAL(5,1)  NULL,
    muslo_cm   DECIMAL(5,1)  NULL,
    nota       VARCHAR(200)  NOT NULL DEFAULT '',
    creado_en  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_medidas_usuario_fecha (usuario_id, fecha),
    CONSTRAINT fk_medidas_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- valor_inicial se guarda al crear la meta (última medida de ese momento) para calcular el avance.
CREATE TABLE IF NOT EXISTS metas (
    id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id     INT UNSIGNED NOT NULL,
    medida         ENUM('peso_kg','cintura_cm','pecho_cm','brazo_cm','muslo_cm') NOT NULL,
    valor_inicial  DECIMAL(5,2) NOT NULL,
    valor_objetivo DECIMAL(5,2) NOT NULL,
    fecha_limite   DATE         NULL,
    estado         ENUM('activa','lograda','abandonada') NOT NULL DEFAULT 'activa',
    creado_en      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_metas_usuario (usuario_id, estado),
    CONSTRAINT fk_metas_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------- Datos de ejemplo (3 o más registros) -----------------------
UPDATE usuarios SET consentimiento_corporal = NOW()
WHERE correo IN ('laura.gomez@ejemplo.com', 'carlos.ramirez@ejemplo.com', 'juan.perez@ejemplo.com')
  AND consentimiento_corporal IS NULL;

INSERT INTO medidas_corporales (usuario_id, fecha, peso_kg, cintura_cm, pecho_cm, brazo_cm, muslo_cm, nota)
SELECT * FROM (
    SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com') AS usuario_id,
           CURDATE() - INTERVAL 21 DAY AS fecha, 68.40 AS peso_kg, 84.0 AS cintura_cm, 96.0 AS pecho_cm, 28.5 AS brazo_cm, 55.0 AS muslo_cm, 'Primera medición' AS nota
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com'), CURDATE() - INTERVAL 14 DAY, 67.90, 83.0, 95.5, 28.5, 54.5, ''
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com'), CURDATE() - INTERVAL 7 DAY,  67.20, 81.5, 95.0, 28.8, 54.0, ''
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com'), CURDATE(),                   66.80, 80.5, 94.5, 29.0, 54.0, 'Se siente con más energía'
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'carlos.ramirez@ejemplo.com'), CURDATE() - INTERVAL 14 DAY, 82.00, 90.0, 104.0, 34.0, 60.0, 'Primera medición'
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'carlos.ramirez@ejemplo.com'), CURDATE() - INTERVAL 7 DAY,  81.20, 89.0, 104.5, 34.2, 60.0, ''
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'carlos.ramirez@ejemplo.com'), CURDATE(),                   80.50, 88.0, 105.0, 34.5, 60.5, ''
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'juan.perez@ejemplo.com'), CURDATE() - INTERVAL 14 DAY, 90.50, 98.0, NULL, NULL, NULL, 'Primera medición'
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'juan.perez@ejemplo.com'), CURDATE() - INTERVAL 7 DAY,  89.80, 97.0, NULL, NULL, NULL, ''
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'juan.perez@ejemplo.com'), CURDATE(),                   89.00, 95.5, NULL, NULL, NULL, ''
) AS datos
WHERE NOT EXISTS (SELECT 1 FROM medidas_corporales);

INSERT INTO metas (usuario_id, medida, valor_inicial, valor_objetivo, fecha_limite, estado)
SELECT * FROM (
    SELECT (SELECT id FROM usuarios WHERE correo = 'laura.gomez@ejemplo.com') AS usuario_id,
           'peso_kg' AS medida, 68.40 AS valor_inicial, 64.00 AS valor_objetivo,
           CURDATE() + INTERVAL 60 DAY AS fecha_limite, 'activa' AS estado
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'carlos.ramirez@ejemplo.com'),
           'peso_kg', 82.00, 78.00, CURDATE() + INTERVAL 75 DAY, 'activa'
    UNION ALL SELECT (SELECT id FROM usuarios WHERE correo = 'juan.perez@ejemplo.com'),
           'cintura_cm', 98.00, 90.00, CURDATE() + INTERVAL 90 DAY, 'activa'
) AS datos
WHERE NOT EXISTS (SELECT 1 FROM metas);

SELECT 'medidas_corporales' AS tabla, COUNT(*) AS registros FROM medidas_corporales
UNION ALL SELECT 'metas', COUNT(*) FROM metas;
