<?php
require_once __DIR__ . '/session-config.php';
header('Content-Type: text/plain; charset=utf-8');

// Auth required.
if (empty($_SESSION['email'])) {
    http_response_code(401);
    echo 'Authentication required';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo 'Method not allowed';
    exit;
}

$uploadDir = __DIR__ . '/uploads/';
$outputDir = __DIR__ . '/output/';
foreach ([$uploadDir, $outputDir] as $d) {
    if (!is_dir($d) && !mkdir($d, 0755, true)) {
        http_response_code(500);
        echo 'Server error';
        exit;
    }
}

$allowedMime = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/gif'  => 'gif',
    'image/webp' => 'webp',
];
$maxBytes = 5 * 1024 * 1024;

function safeStoreImage(array $file, string $dir, array $allowedMime, int $maxBytes): ?string {
    if (!isset($file['tmp_name']) || !is_uploaded_file($file['tmp_name'])) return null;
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) return null;
    if (($file['size'] ?? 0) > $maxBytes) return null;

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime  = $finfo->file($file['tmp_name']);
    if (!isset($allowedMime[$mime])) return null;
    if (@getimagesize($file['tmp_name']) === false) return null;

    $ext  = $allowedMime[$mime];
    $name = bin2hex(random_bytes(12)) . '.' . $ext;
    $dest = $dir . $name;
    if (!move_uploaded_file($file['tmp_name'], $dest)) return null;
    @chmod($dest, 0644);
    return $dest;
}

$portraitPath = safeStoreImage($_FILES['portrait'] ?? [], $uploadDir, $allowedMime, $maxBytes);
$shape1Path   = safeStoreImage($_FILES['shape1']   ?? [], $uploadDir, $allowedMime, $maxBytes);
$shape2Path   = safeStoreImage($_FILES['shape2']   ?? [], $uploadDir, $allowedMime, $maxBytes);

if (!$portraitPath || !$shape1Path || !$shape2Path) {
    http_response_code(400);
    echo 'All three images must be valid PNG/JPEG/GIF/WebP under 5MB.';
    exit;
}

$outputName = 'combined_' . bin2hex(random_bytes(8)) . '.png';
$outputPath = $outputDir . $outputName;

if (function_exists('combineImages') && combineImages($portraitPath, $shape1Path, $shape2Path, $outputPath)) {
    $webPath = 'output/' . $outputName;
    echo 'Success! ' . htmlspecialchars($webPath, ENT_QUOTES, 'UTF-8');
} else {
    http_response_code(500);
    echo 'Image processing failed.';
}
