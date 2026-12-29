<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = bm_require_method(['GET', 'POST']);
if ($method === 'GET') {
    $query = ['productId' => $_GET['productId'] ?? null];
    bm_proxy_passthrough('GET', '/api/admin/stock-movements', $query, null, true);
}
bm_proxy_passthrough('POST', '/api/admin/stock/adjust', null, bm_read_raw_body(), true);
