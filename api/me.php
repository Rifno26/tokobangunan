<?php
require __DIR__ . '/helper.php';

if (!isset($_SESSION['user_id'])) {
    kirim(200, ['login' => false]);
}
kirim(200, ['login' => true, 'nama' => $_SESSION['nama'] ?? '', 'role' => $_SESSION['role']]);
