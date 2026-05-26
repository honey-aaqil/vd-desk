<?php
require_once 'cors_config.php';
require_once __DIR__ . '/admin_guard.php';
require_once 'db.php';

header('Content-Type: text/html; charset=utf-8');

try {
    $stmt = $conn->query("SELECT id, name, email, role FROM users ORDER BY name ASC");

    if ($stmt->rowCount() > 0) {
        while ($user = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $id = (int)$user['id'];
            echo "<tr>";
            echo "<td class='px-6 py-4'>" . htmlspecialchars($user['name']) . "</td>";
            echo "<td class='px-6 py-4'>" . htmlspecialchars($user['email']) . "</td>";
            echo "<td class='px-6 py-4'>" . htmlspecialchars($user['role']) . "</td>";
            echo "<td class='px-6 py-4 text-right'>";
            echo "<button class='action-btn edit-btn' onclick='editUser($id)'>";
            echo "<i class='fas fa-edit'></i>";
            echo "</button>";
            echo "<button class='action-btn delete-btn' onclick='deleteUser($id)'>";
            echo "<i class='fas fa-trash'></i>";
            echo "</button>";
            echo "</td>";
            echo "</tr>";
        }
    } else {
        echo "<tr><td colspan='4' class='text-center py-4'>No users found</td></tr>";
    }
} catch (PDOException $e) {
    error_log('[get_users] ' . $e->getMessage());
    echo "<tr><td colspan='4' class='text-center py-4 text-red-600'>";
    echo "<i class='fas fa-exclamation-circle'></i> Error loading users";
    echo "</td></tr>";
}

$conn = null;
