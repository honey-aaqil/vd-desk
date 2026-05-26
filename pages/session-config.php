<?php
// session-config.php — secure session bootstrap.
// Include at the top of any page or endpoint that touches $_SESSION.

if (session_status() === PHP_SESSION_ACTIVE) {
    return;
}

ini_set('session.use_only_cookies', 1);
ini_set('session.use_strict_mode', 1);
ini_set('session.use_trans_sid', 0);
ini_set('session.cookie_httponly', 1);
ini_set('session.cookie_samesite', 'Lax');
ini_set('session.cache_limiter', 'nocache');

// Only mark the cookie Secure when the request is HTTPS so cookies are
// still issued in local dev over HTTP.
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
ini_set('session.cookie_secure', $isHttps ? 1 : 0);

session_start();
