<?php
require_once __DIR__ . '/session-config.php';

header('Content-Type: application/json');

// Auth: only authenticated users may upload.
if (empty($_SESSION['email'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Authentication required']);
    exit;
}

// Production-safe error handling — log, never display.
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/upload_errors.log');

$response = ['success' => false, 'message' => '', 'files' => []];

$uploadDir = __DIR__ . '/employee_photos/';

if (!file_exists($uploadDir)) {
    if (!mkdir($uploadDir, 0755, true)) {
        error_log('[upload] Failed to create directory: ' . $uploadDir);
        $response['message'] = 'Server error';
        echo json_encode($response);
        exit;
    }
}

if (!is_writable($uploadDir)) {
    error_log('[upload] Directory not writable: ' . $uploadDir);
    $response['message'] = 'Server error';
    echo json_encode($response);
    exit;
}

if (!isset($_FILES['images']) || empty($_FILES['images']['name'][0])) {
    $response['message'] = 'No files were uploaded';
    echo json_encode($response);
    exit;
}

// Allowlist: only image formats. Map detected MIME → extension.
$allowedMimeMap = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/gif'  => 'gif',
    'image/webp' => 'webp',
];
$maxBytes = 5 * 1024 * 1024; // 5MB

$uploadedFiles = [];
$errors = [];

foreach ($_FILES['images']['tmp_name'] as $key => $tmpName) {
    $originalFileName = $_FILES['images']['name'][$key];
    $fileSize         = (int)$_FILES['images']['size'][$key];
    $fileError        = (int)$_FILES['images']['error'][$key];

    if ($fileError === UPLOAD_ERR_NO_FILE) continue;
    if ($fileError !== UPLOAD_ERR_OK) {
        $errors[] = htmlspecialchars($originalFileName) . ': upload error';
        continue;
    }
    if ($fileSize > $maxBytes) {
        $errors[] = htmlspecialchars($originalFileName) . ': exceeds 5MB';
        continue;
    }
    if (!is_uploaded_file($tmpName)) {
        $errors[] = htmlspecialchars($originalFileName) . ': invalid upload';
        continue;
    }

    // Reject if not a real image. Trust finfo, NOT the client-supplied type.
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime  = $finfo->file($tmpName);
    if (!isset($allowedMimeMap[$mime])) {
        $errors[] = htmlspecialchars($originalFileName) . ': not an allowed image type';
        continue;
    }
    // Double-check with getimagesize (rejects polyglot files lacking real image headers).
    if (@getimagesize($tmpName) === false) {
        $errors[] = htmlspecialchars($originalFileName) . ': not a valid image';
        continue;
    }

    $extension   = $allowedMimeMap[$mime];
    $baseName    = pathinfo($originalFileName, PATHINFO_FILENAME);
    $cleanBase   = preg_replace('/[^a-zA-Z0-9]/', '_', $baseName);
    if ($cleanBase === '' || $cleanBase === null) $cleanBase = 'img';
    $newFileName = $cleanBase . '_' . time() . '_' . bin2hex(random_bytes(8)) . '.' . $extension;
    $fullPath    = $uploadDir . $newFileName;

    if (move_uploaded_file($tmpName, $fullPath)) {
        @chmod($fullPath, 0644);
        $uploadedFiles[] = [
            'original_name' => $originalFileName,
            'saved_name'    => $newFileName,
            'size'          => $fileSize,
            'path'          => 'employee_photos/' . $newFileName,
        ];
    } else {
        $errors[] = htmlspecialchars($originalFileName) . ': failed to save';
        error_log('[upload] move_uploaded_file failed for ' . $originalFileName);
    }
}

if (count($uploadedFiles) > 0) {
    $response['success'] = true;
    $response['files']   = $uploadedFiles;
    $response['message'] = 'Files uploaded successfully';
    if (!empty($errors)) {
        $response['warnings'] = $errors;
    }
} else {
    $response['message'] = count($errors) > 0
        ? 'Upload failed: ' . implode(', ', $errors)
        : 'Upload failed';
}

echo json_encode($response);
