<?php
require_once __DIR__ . '/session-config.php';
include 'db.php';

$allowedDomains = ['vdartinc.com', 'dimiour.io', 'trustpeople.com'];

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    header("Location: loginpage.php");
    exit();
}

$name     = trim($_POST['name'] ?? '');
$email    = strtolower(trim($_POST['email'] ?? ''));
$password = $_POST['password'] ?? '';

if ($name === '' || $email === '' || $password === '') {
    $_SESSION['error'] = "All fields are required.";
    header("Location: loginpage.php");
    exit();
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $_SESSION['error'] = "Please enter a valid email address.";
    header("Location: loginpage.php");
    exit();
}

$domain = substr($email, strpos($email, '@') + 1);
if (!in_array($domain, $allowedDomains, true)) {
    $_SESSION['error'] = "Registration is only allowed with company email domains (@vdartinc.com, @dimiour.io, @trustpeople.com)";
    header("Location: loginpage.php");
    exit();
}

// Minimum password strength.
if (strlen($password) < 8) {
    $_SESSION['error'] = "Password must be at least 8 characters.";
    header("Location: loginpage.php");
    exit();
}

$stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $_SESSION['error'] = "This email is already registered. Please login or use a different email.";
    header("Location: loginpage.php");
    exit();
}
$stmt->close();

$hashedPassword = password_hash($password, PASSWORD_BCRYPT);

$stmt = $conn->prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)");
$stmt->bind_param("sss", $name, $email, $hashedPassword);

if ($stmt->execute()) {
    $_SESSION['success'] = "🎉 Welcome to VDart Hub! Your account has been created successfully. Please login to continue.";
    error_log(date('Y-m-d H:i:s') . " - New user registered: " . $email . "\n", 3, "registration.log");
    header("Location: loginpage.php");
} else {
    error_log(date('Y-m-d H:i:s') . " - Registration failed for: " . $email . " - Error: " . $conn->error . "\n", 3, "registration_errors.log");
    $_SESSION['error'] = "Registration failed. Please try again or contact support.";
    header("Location: loginpage.php");
}

$stmt->close();
$conn->close();
exit();
