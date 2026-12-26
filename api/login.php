<?php
require __DIR__ . '/helper.php';

$input = ambil_input();
$email = strtolower(trim(teks($input, 'email')));
$sandi = teks($input, 'password');
$gagal = ['pesan' => 'Email atau kata sandi salah.']; // sengaja tidak spesifik

if ($email === '' || $sandi === '') {
    kirim(401, $gagal);
}

[$kode, $user] = panggil_java('/internal/users/cari', ['email' => $email]);

if ($kode === 404) {
    kirim(401, $gagal);
}
if ($kode !== 200) {
    kirim(502, ['pesan' => 'Layanan bermasalah, coba lagi.']);
}
if (!password_verify($sandi, $user['password_hash'])) {
    kirim(401, $gagal);
}

session_regenerate_id(true); // mencegah session fixation
$_SESSION['user_id'] = $user['id'];
$_SESSION['role'] = $user['role'];
$_SESSION['nama'] = $user['nama'];

kirim(200, ['nama' => $user['nama'], 'role' => $user['role']]);
