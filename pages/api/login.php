<?php
/**
 * login.php — JSON API endpoint for authentication.
 * Accepts POST with email & password, returns JSON response.
 */
header('Content-Type: application/json');

require_once '../session-config.php';
require_once 'db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$email = trim($_POST['email'] ?? '');
$password = $_POST['password'] ?? '';

if (empty($email) || empty($password)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Email and password are required']);
    exit;
}

try {
    $stmt = $conn->prepare("SELECT id, name, email, password, role FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    // Generic error to avoid user enumeration: same response whether
    // the email exists or the password is wrong.
    $invalidResponse = function () {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Invalid email or password']);
        exit;
    };

    if (!$user) $invalidResponse();

    $stored        = (string)$user['password'];
    $passwordValid = false;
    $upgrade       = false;

    if (password_verify($password, $stored)) {
        $passwordValid = true;
    } elseif (hash_equals($stored, $password)) {
        // Legacy plaintext support — upgrade to a hash on first success.
        $passwordValid = true;
        $upgrade       = true;
    }

    if (!$passwordValid) $invalidResponse();

    if ($upgrade) {
        $newHash = password_hash($password, PASSWORD_BCRYPT);
        $u = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
        $u->execute([$newHash, $user['id']]);
    }

    // Mitigate session fixation: rotate session ID after auth state change.
    session_regenerate_id(true);

    $role = $user['role'] ?? 'user';
    $_SESSION['email']   = $user['email'];
    $_SESSION['name']    = $user['name'];
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['role']    = $role;

    echo json_encode([
        'success' => true,
        'message' => 'Login successful',
        'user' => [
            'email' => $user['email'],
            'name'  => $user['name'],
            'role'  => $role,
        ]
    ]);
} catch (PDOException $e) {
    error_log('[login] ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error']);
}

$conn = null;
?>
