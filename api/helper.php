<?php
// Fungsi bersama untuk semua endpoint

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'path' => '/']);
session_start();

function kirim(int $kode, array $data): void
{
    http_response_code($kode);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

// Hanya menerima JSON (form dari situs lain tidak bisa mengirim ini)
function ambil_input(array $metode = ['POST']): array
{
    if (!in_array($_SERVER['REQUEST_METHOD'], $metode, true)) {
        kirim(405, ['pesan' => 'Metode tidak didukung.']);
    }
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
        kirim(415, ['pesan' => 'Kirim data dalam format JSON.']);
    }
    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) {
        kirim(400, ['pesan' => 'JSON tidak valid.']);
    }
    return $data;
}

function teks(array $data, string $kunci): string
{
    return is_string($data[$kunci] ?? null) ? $data[$kunci] : '';
}

// Mengembalikan [kode HTTP, isi jawaban] dari layanan Java
function panggil_java(string $path, ?array $data = null, string $metode = 'POST'): array
{
    $ch = curl_init('http://127.0.0.1:8081' . $path);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $metode,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
    ]);
    if ($data !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    }
    $hasil = curl_exec($ch);
    $kode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    if ($hasil === false || $kode >= 500) {
        kirim(502, ['pesan' => 'Layanan bermasalah, coba lagi.']);
    }
    return [$kode, json_decode($hasil, true) ?? []];
}

// NF05: endpoint admin menolak akun nonadmin
function wajib_admin(): void
{
    if (!isset($_SESSION['user_id'])) {
        kirim(401, ['pesan' => 'Silakan login dulu.']);
    }
    if (($_SESSION['role'] ?? '') !== 'admin') {
        kirim(403, ['pesan' => 'Khusus admin.']);
    }
}

// Angka bulat dalam rentang, atau null kalau tidak valid
function angka($nilai, int $min, int $maks): ?int
{
    $hasil = filter_var($nilai, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $maks]]);
    return $hasil === false ? null : $hasil;
}

// Meneruskan daftar barang ke Java (dipakai katalog dan admin)
function daftar_barang(bool $semua): void
{
    $query = [
        'cari' => substr(trim(teks($_GET, 'cari')), 0, 100),
        'urut' => teks($_GET, 'urut') ?: 'terbaru',
        'halaman' => angka($_GET['halaman'] ?? 1, 1, 100000) ?? 1,
        'semua' => $semua ? 'true' : 'false',
    ];
    $kategori = angka($_GET['kategori'] ?? null, 1, 2147483647);
    if ($kategori !== null) {
        $query['kategori'] = $kategori;
    }
    [$kode, $hasil] = panggil_java('/internal/products?' . http_build_query($query), null, 'GET');
    if ($kode !== 200) {
        kirim(502, ['pesan' => 'Gagal mengambil data barang.']);
    }
    if (empty($hasil['data'])) {
        $hasil['pesan'] = 'Barang tidak ditemukan.';
    }
    kirim(200, $hasil);
}

function wajib_login(): int
{
    if (!isset($_SESSION['user_id'])) {
        kirim(401, ['pesan' => 'Silakan login dulu.']);
    }
    return (int) $_SESSION['user_id'];
}

// Meneruskan jawaban Java yang punya pesan untuk pengguna
function teruskan(int $kode, array $hasil): void
{
    if ($kode === 200 || $kode === 201) {
        kirim($kode, $hasil);
    }
    if (in_array($kode, [404, 409, 422], true) && isset($hasil['pesan'])) {
        kirim($kode, $hasil);
    }
    kirim(502, ['pesan' => 'Layanan bermasalah, coba lagi.']);
}
