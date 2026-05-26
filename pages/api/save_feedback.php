<?php
require_once __DIR__ . '/cors_config.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

require_once __DIR__ . '/db.php';

$data = json_decode(file_get_contents('php://input'), true);

$profileId = trim($data['profile_id'] ?? '');
$type      = trim($data['type']       ?? '');
$comment   = trim($data['comment']    ?? '');

if ($profileId === '' || !in_array($type, ['up', 'down'], true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid input']);
    exit;
}

$ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? null;
if ($ip) $ip = trim(explode(',', $ip)[0]);

try {
    $stmt = $conn->prepare(
        "INSERT INTO profile_feedback (profile_id, type, comment, ip_address) VALUES (?, ?, ?, ?)"
    );
    $stmt->execute([$profileId, $type, $comment !== '' ? $comment : null, $ip]);

    echo json_encode(['success' => true]);
} catch (PDOException $e) {
    error_log("[save_feedback] " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error']);
}
