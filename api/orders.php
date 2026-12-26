<?php
require __DIR__ . '/helper.php';
$userId = wajib_login();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    teruskan(...panggil_java('/internal/orders?userId=' . $userId, null, 'GET'));
}

$input = ambil_input();
$metode = teks($input, 'metode_ambil');
$alamat = trim(teks($input, 'alamat'));
$tarifId = angka($input['shipping_rate_id'] ?? null, 1, 2147483647);
$total = angka($input['total_dilihat'] ?? null, 0, 99999999999999);

if (!in_array($metode, ['ambil', 'antar'], true)) {
    kirim(422, ['pesan' => 'Pilih ambil di toko atau diantar.']);
}
if ($metode === 'antar' && ($alamat === '' || strlen($alamat) > 500 || $tarifId === null)) {
    kirim(422, ['pesan' => 'Isi wilayah dan alamat pengantaran.']);
}
if ($total === null) {
    kirim(422, ['pesan' => 'Muat ulang halaman checkout.']);
}
teruskan(...panggil_java('/internal/orders', [
    'userId' => $userId,
    'metodeAmbil' => $metode,
    'alamat' => $alamat,
    'shippingRateId' => $tarifId,
    'totalDilihat' => $total,
]));
