<?php
// Crea la base fitlife_gym ejecutando sql/schema.sql, ampliacion.sql y progreso.sql.
// Abrir UNA vez: http://localhost/PROYECTO/instalar-bd.php   (?reiniciar=1 borra y vuelve a crear la base)
header('Content-Type: text/plain; charset=utf-8');
if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) { http_response_code(403); exit('Solo local'); }
$c = (require __DIR__ . '/api/config.php')['db'];
mysqli_report(MYSQLI_REPORT_OFF);
$db = new mysqli($c['host'], $c['usuario'], $c['clave'], '', (int)$c['port']);
if ($db->connect_error) exit('Error de conexión: ' . $db->connect_error . "\nRevisa api/config.php y que MySQL esté encendido en XAMPP.");
$db->set_charset('utf8mb4');
if (isset($_GET['reiniciar'])) { $db->query('DROP DATABASE IF EXISTS fitlife_gym'); echo "Base reiniciada\n"; }
else {
    $r = $db->query("SHOW DATABASES LIKE 'fitlife_gym'");
    if ($r && $r->num_rows) exit("La base fitlife_gym ya existe. Si quieres crearla de cero abre: instalar-bd.php?reiniciar=1");
}
foreach (['schema.sql', 'ampliacion.sql', 'progreso.sql'] as $f) {
    echo "== $f\n";
    if (!$db->multi_query(file_get_contents(__DIR__ . '/sql/' . $f))) exit("ERROR: {$db->error}\n");
    $n = 0;
    do { $n++; if ($res = $db->store_result()) $res->free(); } while ($db->more_results() && $db->next_result());
    if ($db->errno) exit("ERROR en sentencia $n: {$db->error}\n");
    echo "OK\n";
}
echo "\nLISTO: base creada. Comprueba en http://localhost/PROYECTO/api/diagnostico.php";
