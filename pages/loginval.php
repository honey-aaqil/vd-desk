<?php
require_once __DIR__ . '/session-config.php';
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: loginpage.php");
    exit();
}

$email    = trim($_POST['email'] ?? '');
$password = $_POST['password'] ?? '';

if ($email === '' || $password === '') {
    $_SESSION['error'] = "Please enter both email and password.";
    header("Location: loginpage.php");
    exit();
}

$stmt = $conn->prepare("SELECT id, name, email, password, role FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();
$user   = $result->fetch_assoc();
$stmt->close();

if (!$user) {
    $_SESSION['error'] = "⚠️ Invalid email or password";
    header("Location: loginpage.php");
    exit();
}

$stored        = (string)$user['password'];
$passwordValid = false;

if (password_verify($password, $stored)) {
    $passwordValid = true;
} elseif (hash_equals($stored, $password)) {
    // Legacy plaintext fallback. Upgrade to a hash on first successful login.
    $passwordValid = true;
    $newHash = password_hash($password, PASSWORD_BCRYPT);
    $upd = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
    $upd->bind_param("si", $newHash, $user['id']);
    $upd->execute();
    $upd->close();
}

if (!$passwordValid) {
    $_SESSION['error'] = "⚠️ Invalid email or password";
    header("Location: loginpage.php");
    exit();
}

// Prevent session fixation: regenerate ID on privilege change.
session_regenerate_id(true);

$_SESSION['email']    = $user['email'];
$_SESSION['name']     = $user['name'];
$_SESSION['user_id']  = $user['id'];
$_SESSION['role']     = $user['role'] ?? 'user';
$_SESSION['loggedin'] = true;

$conn->close();

header("Location: ../index.php");
exit();
