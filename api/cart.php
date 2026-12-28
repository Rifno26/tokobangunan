<?php
require __DIR__ . '/helper.php';
$userId = wajib_login();
$metode = $_SERVER['REQUEST_METHOD'];

if ($metode === 'GET') {
    teruskan(...panggil_java('/internal/cart?userId=' . $userId, null, 'GET'));
}

$input = ambil_input(['POST', 'PUT', 'DELETE']);
$id = angka($_GET['id'] ?? null, 1, 2147483647);
if ($metode !== 'POST' && $id === null) {
    kirim(422, ['pesan' => 'Barang di keranjang tidak dikenali.']);
}
if ($metode === 'DELETE') {
    teruskan(...panggil_java("/internal/cart/$id?userId=$userId", null, 'DELETE'));
}

$jumlah = angka($input['jumlah'] ?? null, 1, 1000000);
if ($jumlah === null) {
    kirim(422, ['pesan' => 'Jumlah minimal 1.']);
}
if ($metode === 'PUT') {
    teruskan(...panggil_java("/internal/cart/$id", ['userId' => $userId, 'jumlah' => $jumlah], 'PUT'));
}
$productId = angka($input['product_id'] ?? null, 1, 2147483647);
if ($productId === null) {
    kirim(422, ['pesan' => 'Barang tidak dikenali.']);
}
teruskan(...panggil_java('/internal/cart', ['userId' => $userId, 'productId' => $productId, 'jumlah' => $jumlah]));
