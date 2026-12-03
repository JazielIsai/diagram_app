<?php
// 1. Copia este archivo como config.php (en la misma carpeta).
// 2. Cambia la contraseña. config.php NO se sube a git, pero sí va en el .zip para Hostinger.

return [
    // Contraseña para entrar a /api/stats.php
    'password' => 'cambia-esta-contraseña',

    // Zona horaria para agrupar las visitas por día.
    'timezone' => 'America/Mexico_City',

    // Remitente del formulario. Usa una cuenta del dominio configurada en Hostinger.
    'contact_from' => 'no-reply@isai-dev.com',
];
