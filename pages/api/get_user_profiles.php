<?php
header('Content-Type: application/json');
require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/db.php';

try {
    $stmt = $conn->prepare(
        "SELECT profile_id AS id, name, updated_at AS date
         FROM recruiter_profiles
         ORDER BY updated_at DESC"
    );
    $stmt->execute();
    $profiles = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(['success' => true, 'data' => $profiles]);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database error']);
}
?>