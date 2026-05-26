<?php
/**
 * admin_guard.php — Include at the top of admin-only endpoints.
 * Starts the session safely (using the hardened config) and returns
 * 401/403 JSON if the caller is unauthenticated or not an admin.
 */

if (session_status() === PHP_SESSION_NONE) {
    @session_start();
}

if (empty($_SESSION['email'])) {
    http_response_code(401);
    if (!headers_sent()) header('Content-Type: application/json');
    echo json_encode([
        'success' => false,
        'error'   => 'Authentication required',
    ]);
    exit;
}

if (($_SESSION['role'] ?? 'user') !== 'admin') {
    http_response_code(403);
    if (!headers_sent()) header('Content-Type: application/json');
    echo json_encode([
        'success' => false,
        'error'   => 'Admin access required',
    ]);
    exit;
}
