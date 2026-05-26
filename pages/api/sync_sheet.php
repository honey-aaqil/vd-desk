<?php
require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/google_sheets_client.php';
header('Content-Type: application/json');

$profileId = $_REQUEST['profile_id'] ?? null;
if (!$profileId) {
    echo json_encode(['success' => false, 'error' => 'Missing profile_id']);
    exit;
}

$empId = str_replace('prof_', '', $profileId);

try {
    // Load current profile from DB (verified/approved baseline)
    $stmt = $conn->prepare("SELECT * FROM recruiter_profiles WHERE empId = ?");
    $stmt->execute([$empId]);
    $currentProfile = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$currentProfile) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => "Profile not found for Employee ID: {$empId}"]);
        exit;
    }

    // Fetch sheet rows and build column map from the header row
    $sheetTitle = getSheetTitleByGid(SPREADSHEET_ID, SHEET_GID);
    $rows       = fetchSheetValues(SPREADSHEET_ID, $sheetTitle . '!' . SHEET_COLS);

    if (empty($rows)) {
        echo json_encode(['success' => false, 'error' => 'No data returned from Google Sheet']);
        exit;
    }

    $colMap   = buildColumnMap($rows[0]);
    $idCol    = $colMap['empId'] ?? 0;
    $foundRow = null;

    for ($i = 1; $i < count($rows); $i++) {
        if (isset($rows[$i][$idCol]) && (string)$rows[$i][$idCol] === (string)$empId) {
            $foundRow = $rows[$i];
            break;
        }
    }

    if (!$foundRow) {
        echo json_encode(['success' => false, 'error' => "Employee ID {$empId} not found in spreadsheet"]);
        exit;
    }

    // Extract sheet fields (fall back to current DB value if column missing or cell empty)
    $get = function (string $key) use ($foundRow, $colMap, $currentProfile): ?string {
        if (!isset($colMap[$key])) return $currentProfile[$key] ?? null;
        $val = isset($foundRow[$colMap[$key]]) ? trim((string)$foundRow[$colMap[$key]]) : '';
        return $val !== '' ? $val : ($currentProfile[$key] ?? null);
    };

    $sheetName     = $get('name');
    $sheetTitle_   = $get('title');
    $sheetPhone    = $get('phone');
    $sheetEmail    = $get('email');
    $sheetLinkedin = $get('linkedin');

    // Parse sheet reviews
    $parsed      = parseRecruiterRow($foundRow, $colMap, RATING_CONSTANT);
    $sheetReviews = $parsed['reviews'];

    // Compare sheet vs DB
    $profileChanged = (
        $sheetName     !== $currentProfile['name']     ||
        $sheetTitle_   !== $currentProfile['title']    ||
        $sheetPhone    !== $currentProfile['phone']    ||
        $sheetEmail    !== $currentProfile['email']    ||
        $sheetLinkedin !== $currentProfile['linkedin']
    );

    $dbReviewsStmt = $conn->prepare(
        "SELECT position, text, author, rating FROM recruiter_reviews WHERE empId = ? ORDER BY position ASC"
    );
    $dbReviewsStmt->execute([$empId]);
    $dbReviews = $dbReviewsStmt->fetchAll(PDO::FETCH_ASSOC);

    $dbClean    = array_map(fn($r) => ['text' => $r['text'], 'author' => $r['author'], 'rating' => (int)$r['rating']], $dbReviews);
    $newClean   = array_map(fn($r) => ['text' => $r['text'], 'author' => $r['author'], 'rating' => (int)$r['rating']], $sheetReviews);
    $reviewsChanged = json_encode($newClean) !== json_encode($dbClean);

    $hasDiff = $profileChanged || $reviewsChanged;

    if ($hasDiff) {
        // Update pending tables instead of main tables
        $conn->beginTransaction();
        try {
            // 1. Check if a pending profile already exists for this employee
            $chk = $conn->prepare("SELECT empId FROM pending_profile_changes WHERE empId = ?");
            $chk->execute([$empId]);
            
            if ($chk->fetch()) {
                // Update existing pending record
                $conn->prepare("
                    UPDATE pending_profile_changes
                      SET name = ?, title = ?, phone = ?, email = ?, linkedin = ?
                    WHERE empId = ?
                ")->execute([
                    $sheetName, $sheetTitle_, $sheetPhone, $sheetEmail, $sheetLinkedin, $empId
                ]);
            } else {
                // Insert new pending record
                $conn->prepare("
                    INSERT INTO pending_profile_changes (empId, name, title, phone, email, linkedin)
                    VALUES (?, ?, ?, ?, ?, ?)
                ")->execute([
                    $empId, $sheetName, $sheetTitle_, $sheetPhone, $sheetEmail, $sheetLinkedin
                ]);
            }

            // 2. Replace pending reviews for this empId
            $conn->prepare("DELETE FROM pending_profile_reviews WHERE empId = ?")->execute([$empId]);
            $ins = $conn->prepare(
                "INSERT INTO pending_profile_reviews (empId, position, text, author, rating) VALUES (?, ?, ?, ?, ?)"
            );
            foreach ($sheetReviews as $idx => $rev) {
                $ins->execute([$empId, $idx, $rev['text'], $rev['author'], $rev['rating']]);
            }

            $conn->commit();
        } catch (Exception $e) {
            $conn->rollBack();
            throw $e;
        }
    }

    // Return the current VERIFIED database data so the frontend doesn't update prematurely.
    // Flag 'pending' as true so the frontend knows changes are awaiting approval.
    echo json_encode([
        'success' => true,
        'data'    => ['profile' => $currentProfile, 'reviews' => $dbReviews],
        'changed' => $hasDiff,
        'pending' => $hasDiff, 
    ]);

} catch (Exception $e) {
    if ($conn->inTransaction()) $conn->rollBack();
    error_log('[sync_sheet] ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Sync failed']);
}