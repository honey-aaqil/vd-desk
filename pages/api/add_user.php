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

$name     = trim($_POST['name'] ?? '');
$email    = strtolower(trim($_POST['email'] ?? ''));
$password = $_POST['password'] ?? '';
$role     = $_POST['role'] ?? 'user';

if ($name === '' || $email === '' || $password === '') {
    http_response_code(400);
    echo "Missing required fields";
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo "Invalid email";
    exit;
}

// Only allow known roles. Prevents privilege escalation via crafted payloads.
if (!in_array($role, ['user', 'admin'], true)) {
    $role = 'user';
}

try {
    $checkStmt = $conn->prepare("SELECT COUNT(*) FROM users WHERE email = ?");
    $checkStmt->execute([$email]);
    if ((int)$checkStmt->fetchColumn() > 0) {
        http_response_code(409);
        echo "Email already exists";
        exit;
    }

    $hashed = password_hash($password, PASSWORD_BCRYPT);

    $stmt = $conn->prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)");
    $stmt->execute([$name, $email, $hashed, $role]);
    echo "User added successfully";
} catch (PDOException $e) {
    error_log('[add_user] ' . $e->getMessage());
    http_response_code(500);
    echo "Error adding user";
}
