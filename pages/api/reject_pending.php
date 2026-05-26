<?php
header('Content-Type: application/json');
require_once __DIR__ . '/admin_guard.php';
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

$body  = json_decode(file_get_contents('php://input'), true);
$empId = isset($body['empId']) ? trim((string)$body['empId']) : '';

if ($empId === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Missing empId']);
    exit;
}

try {
    $stmt = $conn->prepare("DELETE FROM pending_profile_changes WHERE empId = ?");
    $stmt->execute([$empId]);

    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'No pending change found for this empId']);
        exit;
    }

    echo json_encode(['success' => true, 'message' => "Pending change for {$empId} rejected and removed."]);
} catch (Exception $e) {
    error_log('[reject_pending] ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Failed to reject change']);
}
