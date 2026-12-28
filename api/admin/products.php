<?php
require __DIR__ . '/../helper.php';
wajib_admin();

$metode = $_SERVER['REQUEST_METHOD'];
if ($metode === 'GET') {
    daftar_barang(true); // termasuk barang nonaktif
}

$input = ambil_input(['POST', 'PUT']);
$path = '/internal/products';

if ($metode === 'PUT') {
    $id = angka($_GET['id'] ?? null, 1, 2147483647);
    if ($id === null) {
        kirim(422, ['pesan' => 'Tambahkan ?id= di alamat.']);
    }
    $path .= '/' . $id;
}

$data = [
    'categoryId' => angka($input['category_id'] ?? null, 1, 2147483647),
    'nama' => trim(teks($input, 'nama')),
    'deskripsi' => trim(teks($input, 'deskripsi')),
    'harga' => angka($input['harga'] ?? null, 1, 999999999999),
    'satuan' => trim(teks($input, 'satuan')),
    'stok' => angka($input['stok'] ?? 0, 0, 1000000000),
    'stokMinimum' => angka($input['stok_minimum'] ?? 0, 0, 1000000000),
    'aktif' => $input['aktif'] ?? ($metode === 'POST' ? true : null),
];

if ($data['categoryId'] === null) {
    kirim(422, ['pesan' => 'Kategori wajib dipilih.']);
}
if ($data['nama'] === '' || strlen($data['nama']) > 150) {
    kirim(422, ['pesan' => 'Nama wajib diisi, maksimal 150 karakter.']);
}
if ($data['harga'] === null) {
    kirim(422, ['pesan' => 'Harga harus angka bulat lebih dari 0.']);
}
if ($data['satuan'] === '' || strlen($data['satuan']) > 20) {
    kirim(422, ['pesan' => 'Satuan wajib diisi, maksimal 20 karakter.']);
}
if ($data['stok'] === null || $data['stokMinimum'] === null) {
    kirim(422, ['pesan' => 'Stok tidak boleh minus.']);
}
if (strlen($data['deskripsi']) > 5000) {
    kirim(422, ['pesan' => 'Deskripsi terlalu panjang.']);
}
if (!is_bool($data['aktif'])) {
    kirim(422, ['pesan' => 'Isi aktif dengan true atau false.']);
}

[$kode, $hasil] = panggil_java($path, $data, $metode);

if ($kode === 404) {
    kirim(404, ['pesan' => 'Barang tidak ditemukan.']);
}
if ($kode === 422) {
    kirim(422, ['pesan' => 'Kategori tidak ditemukan.']);
}
if ($kode !== 200 && $kode !== 201) {
    kirim(502, ['pesan' => 'Gagal menyimpan barang.']);
}
kirim($kode, $hasil);
