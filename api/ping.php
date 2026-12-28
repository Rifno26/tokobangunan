<?php
$ch = curl_init('http://127.0.0.1:8081/ping');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 5);
$hasil = curl_exec($ch);
$kode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

header('Content-Type: application/json');
if ($hasil === false || $kode !== 200) {
    http_response_code(502);
    echo json_encode(['pesan' => 'Layanan bermasalah, coba lagi.']);
    exit;
}
echo $hasil;