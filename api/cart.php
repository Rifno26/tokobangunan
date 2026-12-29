<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = bm_require_method(['GET', 'POST', 'PUT', 'DELETE']);

if ($method === 'GET') {
    bm_proxy_passthrough('GET', '/api/cart', null, null, true);
}

if ($method === 'POST') {
    bm_proxy_passthrough('POST', '/api/cart', null, bm_read_raw_body(), true);
}

if ($method === 'PUT') {
    $id = bm_require_positive_id($_GET['id'] ?? null, 'ID item keranjang');
    bm_proxy_passthrough('PUT', '/api/cart/' . $id, null, bm_read_raw_body(), true);
}

if (isset($_GET['id']) && $_GET['id'] !== '') {
    $id = bm_require_positive_id($_GET['id'], 'ID item keranjang');
    bm_proxy_passthrough('DELETE', '/api/cart/' . $id, null, null, true);
}
bm_proxy_passthrough('DELETE', '/api/cart', null, null, true);
