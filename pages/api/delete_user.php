<?php
require_once 'cors_config.php';
require_once __DIR__ . '/admin_guard.php';
require_once 'db.php';

header('Content-Type: text/plain; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !isset($_POST['id'])) {
    http_response_code(400);
    echo "Bad request";
    exit;
}

$id = (int)$_POST['id'];
if ($id <= 0) {
    http_response_code(400);
    echo "Invalid id";
    exit;
}

// Prevent admins from deleting themselves (would lock out the system).
if (!empty($_SESSION['user_id']) && (int)$_SESSION['user_id'] === $id) {
    http_response_code(400);
    echo "You cannot delete your own account";
    exit;
}

try {
    $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
    $stmt->execute([$id]);
    echo "User deleted successfully";
} catch (PDOException $e) {
    error_log('[delete_user] ' . $e->getMessage());
    http_response_code(500);
    echo "Error deleting user";
}
