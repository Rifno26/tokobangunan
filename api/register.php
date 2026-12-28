<?php
require __DIR__ . '/helper.php';

$input = ambil_input();
$nama = trim(teks($input, 'nama'));
$email = strtolower(trim(teks($input, 'email')));
$noHp = trim(teks($input, 'no_hp'));
$sandi = teks($input, 'password');

if ($nama === '' || strlen($nama) > 100) {
    kirim(422, ['pesan' => 'Nama wajib diisi, maksimal 100 karakter.']);
}
if (strlen($email) > 150 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    kirim(422, ['pesan' => 'Email tidak valid.']);
}
if (!preg_match('/^\+?[0-9]{8,15}$/', $noHp)) {
    kirim(422, ['pesan' => 'Nomor HP harus 8-15 angka.']);
}
if (strlen($sandi) < 8 || strlen($sandi) > 72) { // bcrypt hanya membaca 72 byte
    kirim(422, ['pesan' => 'Kata sandi harus 8-72 karakter.']);
}

[$kode] = panggil_java('/internal/users', [
    'nama' => $nama,
    'email' => $email,
    'noHp' => $noHp,
    'passwordHash' => password_hash($sandi, PASSWORD_BCRYPT),
]);

if ($kode === 409) {
    kirim(409, ['pesan' => 'Email sudah terdaftar.']);
}
if ($kode !== 201) {
    kirim(502, ['pesan' => 'Pendaftaran gagal, coba lagi.']);
}
kirim(201, ['pesan' => 'Pendaftaran berhasil.']);
