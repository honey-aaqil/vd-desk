<?php
/**
 * Global CORS and Session Configuration.
 * - Echoes Access-Control-Allow-Origin only for known origins.
 * - Replies to preflight OPTIONS requests early.
 * - Bootstraps a hardened session.
 */

require_once __DIR__ . '/../env_loader.php';

$defaultOrigin = (string) env('REACT_APP_URL', 'http://localhost:3000');
$extraOrigins  = array_filter(array_map('trim', explode(',', (string) env('ALLOWED_ORIGINS', ''))));
$allowedOrigins = array_values(array_unique(array_filter(array_merge([$defaultOrigin], $extraOrigins))));

$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
$originToSend  = in_array($requestOrigin, $allowedOrigins, true) ? $requestOrigin : $defaultOrigin;

header("Access-Control-Allow-Origin: $originToSend");
header("Vary: Origin");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Session hardening — only mark cookies Secure on HTTPS, so local dev still works.
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

ini_set('session.use_only_cookies', 1);
ini_set('session.use_strict_mode', 1);
ini_set('session.cookie_httponly', 1);
ini_set('session.cookie_secure', $isHttps ? 1 : 0);
ini_set('session.cookie_samesite', $isHttps ? 'None' : 'Lax');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
