<?php
require_once __DIR__ . '/env_loader.php';

$servername = env('DB_HOST', 'localhost');
$username   = env('DB_USER', 'root');
$password   = env('DB_PASS', '');
$dbname     = env('DB_NAME', 'signature');
$charset    = env('DB_CHARSET', 'utf8mb4');

$conn = mysqli_connect($servername, $username, $password, $dbname);

if (!$conn) {
    error_log('[db] connection failed: ' . mysqli_connect_error());
    http_response_code(500);
    die('Database connection failed');
}

mysqli_set_charset($conn, $charset);
