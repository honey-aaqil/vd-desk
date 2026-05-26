<?php
header('Content-Type: application/json');
require_once __DIR__ . '/admin_guard.php';
require_once __DIR__ . '/db.php';

try {
    // Fetch all pending changes joined with current DB profile for side-by-side diff
    $stmt = $conn->query("
        SELECT
            p.empId,
            'sync'            AS source,
            CURRENT_TIMESTAMP AS updated_at,
            p.name            AS new_name,
            p.title           AS new_title,
            p.phone           AS new_phone,
            p.email           AS new_email,
            p.linkedin        AS new_linkedin,
            r.name            AS old_name,
            r.title           AS old_title,
            r.phone           AS old_phone,
            r.email           AS old_email,
            r.linkedin        AS old_linkedin,
            r.photoUrl        AS photoUrl
        FROM pending_profile_changes p
        LEFT JOIN recruiter_profiles r ON r.empId = p.empId
    ");
    $changes = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Attach pending reviews and current DB reviews for each entry
    $pendRevStmt = $conn->prepare(
        "SELECT position, text, author, rating FROM pending_profile_reviews WHERE empId = ? ORDER BY position ASC"
    );
    $dbRevStmt = $conn->prepare(
        "SELECT position, text, author, rating FROM recruiter_reviews WHERE empId = ? ORDER BY position ASC"
    );

    foreach ($changes as &$change) {
        $pendRevStmt->execute([$change['empId']]);
        $change['new_reviews'] = $pendRevStmt->fetchAll(PDO::FETCH_ASSOC);

        $dbRevStmt->execute([$change['empId']]);
        $change['old_reviews'] = $dbRevStmt->fetchAll(PDO::FETCH_ASSOC);
    }
    unset($change);

    echo json_encode(['success' => true, 'data' => $changes]);
} catch (Exception $e) {
    error_log('[get_pending_changes] ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Failed to load pending changes']);
}
?>