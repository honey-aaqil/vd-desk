<?php
require_once __DIR__ . '/cors_config.php';
require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/../env_loader.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$empIdRaw = $_GET['empId'] ?? '';
// Only allow simple alphanumeric employee IDs to prevent URL manipulation /
// SSRF-style path tricks against the Apps Script endpoint.
if (!preg_match('/^[A-Za-z0-9_-]{1,32}$/', $empIdRaw)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid Employee ID']);
    exit;
}
$empId = urlencode($empIdRaw);

// NOTE: the upstream URL is a fixed Apps Script deployment from env; nothing
// user-controlled flows into the host portion, so this is not an SSRF.
$base = (string) env('GOOGLE_SHEETS_WEBAPP_URL', '');
if ($base === '') {
    error_log('[proxy_sheet] GOOGLE_SHEETS_WEBAPP_URL is not configured');
    http_response_code(500);
    echo json_encode(['error' => 'Upstream not configured']);
    exit;
}
$url = $base . (strpos($base, '?') === false ? '?' : '&') . 'empId=' . $empId;

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_MAXREDIRS, 5);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 2);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error    = curl_error($ch);
curl_close($ch);

if ($response === false) {
    error_log('[proxy_sheet] curl error: ' . $error);
    http_response_code(502);
    echo json_encode(['error' => 'Upstream request failed']);
    exit;
}

if ($httpCode >= 400) {
    http_response_code(502);
    echo json_encode(['error' => "Upstream HTTP $httpCode"]);
    exit;
}

echo $response;
