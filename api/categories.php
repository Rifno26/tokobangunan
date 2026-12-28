<?php
require __DIR__ . '/helper.php';

[$kode, $hasil] = panggil_java('/internal/categories', null, 'GET');
if ($kode !== 200) {
    kirim(502, ['pesan' => 'Gagal mengambil kategori.']);
}
kirim(200, $hasil);
