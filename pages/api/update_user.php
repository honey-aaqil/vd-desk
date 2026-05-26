<?php
require_once 'cors_config.php';
require_once __DIR__ . '/admin_guard.php';
require_once 'db.php';

header('Content-Type: text/plain; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo "Method not allowed";
    exit;
}

$id    = (int)($_POST['user_id'] ?? 0);
$name  = trim($_POST['name'] ?? '');
$email = strtolower(trim($_POST['email'] ?? ''));
$role  = $_POST['role'] ?? 'user';

if ($id <= 0 || $name === '' || $email === '') {
    http_response_code(400);
    echo "Missing required fields";
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo "Invalid email";
    exit;
}

if (!in_array($role, ['user', 'admin'], true)) {
    $role = 'user';
}

try {
    $checkStmt = $conn->prepare("SELECT COUNT(*) FROM users WHERE email = ? AND id != ?");
    $checkStmt->execute([$email, $id]);
    if ((int)$checkStmt->fetchColumn() > 0) {
        http_response_code(409);
        echo "Email already exists";
        exit;
    }

    $stmt = $conn->prepare("UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?");
    $stmt->execute([$name, $email, $role, $id]);
    echo "User updated successfully";
} catch (PDOException $e) {
    error_log('[update_user] ' . $e->getMessage());
    http_response_code(500);
    echo "Error updating user";
}
