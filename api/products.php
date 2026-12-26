<?php
require __DIR__ . '/helper.php';

// Tanpa ?id= menampilkan katalog, dengan ?id= menampilkan detail
if (!isset($_GET['id'])) {
    daftar_barang(false);
}

$id = angka($_GET['id'], 1, 2147483647);
$tidakAda = ['pesan' => 'Barang tidak ditemukan.'];
if ($id === null) {
    kirim(404, $tidakAda);
}
[$kode, $barang] = panggil_java('/internal/products/' . $id, null, 'GET');
if ($kode !== 200 || empty($barang['aktif'])) {
    kirim(404, $tidakAda);
}
kirim(200, $barang);
