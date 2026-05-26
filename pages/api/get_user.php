<?php
require_once 'cors_config.php';
require_once __DIR__ . '/admin_guard.php';
require_once 'db.php';

header('Content-Type: text/plain; charset=utf-8');

if (!isset($_GET['id'])) {
    http_response_code(400);
    echo "Missing id";
    exit;
}

$id = (int)$_GET['id'];
if ($id <= 0) {
    http_response_code(400);
    echo "Invalid id";
    exit;
}

try {
    $stmt = $conn->prepare("SELECT id, name, email, role FROM users WHERE id = ?");
    $stmt->execute([$id]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        // Comma-separated string for legacy frontend consumer.
        echo $user['id'] . ',' . $user['name'] . ',' . $user['email'] . ',' . $user['role'];
    } else {
        http_response_code(404);
        echo "User not found";
    }
} catch (PDOException $e) {
    error_log('[get_user] ' . $e->getMessage());
    http_response_code(500);
    echo "Error fetching user";
}
