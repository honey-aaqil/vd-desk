<?php
require_once __DIR__ . '/../env_loader.php';

$host     = env('DB_HOST', 'localhost');
$dbname   = env('DB_NAME', 'signature');
$username = env('DB_USER', 'root');
$password = env('DB_PASS', '');
$charset  = env('DB_CHARSET', 'utf8mb4');

try {
    $conn = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=$charset",
        $username,
        $password,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
} catch (PDOException $e) {
    error_log('[api/db] connection failed: ' . $e->getMessage());
    http_response_code(500);
    die('Database connection failed');
}
