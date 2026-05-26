<?php
header('Content-Type: application/json');
require_once __DIR__ . '/admin_guard.php';
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

$body  = json_decode(file_get_contents('php://input'), true) ?: [];
$empId = isset($body['empId']) ? trim((string)$body['empId']) : '';

if ($empId === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Missing empId']);
    exit;
}

// Only these columns are user-selectable. The list also acts as the
// allowlist that gets interpolated into the UPDATE statement, so a payload
// like {"fields":["password"]} can never widen the surface area.
const APPROVE_ALLOWED_FIELDS = ['name', 'title', 'phone', 'email', 'linkedin'];

// If the client omits `fields`, fall back to "apply everything" so old
// callers keep working. Same for `reviews`.
$requested = $body['fields'] ?? null;
if ($requested === null) {
    $selectedFields = APPROVE_ALLOWED_FIELDS;
} elseif (is_array($requested)) {
    $selectedFields = array_values(array_intersect(APPROVE_ALLOWED_FIELDS, $requested));
} else {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid fields payload']);
    exit;
}

$applyReviews = array_key_exists('reviews', $body) ? (bool)$body['reviews'] : true;

try {
    $stmt = $conn->prepare("SELECT * FROM pending_profile_changes WHERE empId = ?");
    $stmt->execute([$empId]);
    $pending = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$pending) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'No pending change found for this empId']);
        exit;
    }

    $pendingReviews = [];
    if ($applyReviews) {
        $revStmt = $conn->prepare(
            "SELECT position, text, author, rating FROM pending_profile_reviews WHERE empId = ? ORDER BY position ASC"
        );
        $revStmt->execute([$empId]);
        $pendingReviews = $revStmt->fetchAll(PDO::FETCH_ASSOC);
    }

    $conn->beginTransaction();

    // Build a partial UPDATE from the validated allowlist. Skip the SQL
    // entirely when no fields are selected.
    if (!empty($selectedFields)) {
        $setSql = [];
        $params = [];
        foreach ($selectedFields as $col) {
            $setSql[]  = "$col = ?";
            $params[]  = $pending[$col];
        }
        $setSql[] = 'updated_at = CURRENT_TIMESTAMP';
        $params[] = $empId;

        $sql = 'UPDATE recruiter_profiles SET ' . implode(', ', $setSql) . ' WHERE empId = ?';
        $conn->prepare($sql)->execute($params);
    }

    if ($applyReviews) {
        $conn->prepare("DELETE FROM recruiter_reviews WHERE empId = ?")->execute([$empId]);
        $ins = $conn->prepare(
            "INSERT INTO recruiter_reviews (empId, position, text, author, rating) VALUES (?, ?, ?, ?, ?)"
        );
        foreach ($pendingReviews as $rev) {
            $ins->execute([$empId, $rev['position'], $rev['text'], $rev['author'], $rev['rating']]);
        }
    }

    // Approval clears the pending row regardless of what was applied —
    // anything not ticked is simply discarded and a fresh sync will
    // re-surface it if the sheet still disagrees with the DB.
    $conn->prepare("DELETE FROM pending_profile_changes WHERE empId = ?")->execute([$empId]);

    $conn->commit();

    echo json_encode([
        'success' => true,
        'message' => "Changes for {$empId} approved and applied.",
        'applied' => [
            'fields'  => $selectedFields,
            'reviews' => $applyReviews,
        ],
    ]);

} catch (Exception $e) {
    if ($conn->inTransaction()) $conn->rollBack();
    error_log('[approve_pending] ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Failed to approve change']);
}
