<?php
/**
 * auth_guard.php — Require a valid logged-in session.
 * Returns 401 JSON if no session. Use as the first include on any
 * endpoint that should only be reachable by an authenticated user.
 */

if (session_status() === PHP_SESSION_NONE) {
    @ini_set('session.use_strict_mode', 1);
    @session_start();
}

if (empty($_SESSION['email'])) {
    http_response_code(401);
    if (!headers_sent()) {
        header('Content-Type: application/json');
    }
    echo json_encode([
        'success' => false,
        'error'   => 'Authentication required',
    ]);
    exit;
}
