<?php
require __DIR__ . '/../helper.php';
wajib_admin();

$metode = $_SERVER['REQUEST_METHOD'];
$input = ambil_input(['POST', 'PUT', 'DELETE']);
$path = '/internal/categories';

if ($metode !== 'POST') {
    $id = angka($_GET['id'] ?? null, 1, 2147483647);
    if ($id === null) {
        kirim(422, ['pesan' => 'Tambahkan ?id= di alamat.']);
    }
    $path .= '/' . $id;
}

$data = null;
if ($metode !== 'DELETE') {
    $nama = trim(teks($input, 'nama'));
    if ($nama === '' || strlen($nama) > 100) {
        kirim(422, ['pesan' => 'Nama kategori wajib diisi, maksimal 100 karakter.']);
    }
    $data = ['nama' => $nama];
}

[$kode, $hasil] = panggil_java($path, $data, $metode);

if ($kode === 404) {
    kirim(404, ['pesan' => 'Kategori tidak ditemukan.']);
}
if ($kode === 409) {
    kirim(409, ['pesan' => $metode === 'DELETE'
        ? 'Kategori masih berisi barang.'
        : 'Nama kategori sudah dipakai.']);
}
if ($kode !== 200 && $kode !== 201) {
    kirim(502, ['pesan' => 'Gagal memproses kategori.']);
}
kirim($kode, $metode === 'DELETE' ? ['pesan' => 'Kategori dihapus.'] : $hasil);
