<?php
// Configuración del backend. valores en mi entorno.
return [
    'db' => [
        'host'    => '127.0.0.1',
        'port'    => 3306,
        'nombre'  => 'fitlife_gym',
        'usuario' => 'root',   // XAMPP: root. En producción usa un usuario propio.
        'clave'   => '',       // XAMPP: vacía por defecto. Con Workbench, la que definiste al instalar MySQL.
    ],

    // true  = los correos de recuperación se guardan en storage/correos.log (para desarrollar sin servidor de correo)
    // false = se envían con mail() (necesita un servidor de correo configurado)
    'dev' => true,

    // URL donde se publica el sitio (sin barra final). Se usa en el enlace de recuperación.
    'url_sitio' => 'http://localhost/PROYECTO',

    'correo_remitente' => 'no-reply@fitlife.gym',

    // Configuración de JWT (JSON Web Token) para la API REST y Postman.
    // Cambia 'secret' por una clave larga aleatoria en producción.
    'jwt' => [
        'secret'     => 'fitlife_gym_jwt_secret_2026_cambia_en_produccion',
        'expiracion' => 40, // segundos (40s)
    ],
];
