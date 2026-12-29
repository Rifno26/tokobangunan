<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = bm_require_method(['GET', 'POST', 'PUT', 'DELETE']);
if ($method === 'GET') {
    $query = [
        'q' => $_GET['q'] ?? null,
        'categoryId' => $_GET['categoryId'] ?? null,
        'sort' => $_GET['sort'] ?? 'newest',
    ];
    bm_proxy_passthrough('GET', '/api/admin/products', $query, null, true);
}
if ($method === 'POST') {
    bm_proxy_passthrough('POST', '/api/admin/products', null, bm_read_raw_body(), true);
}
$id = bm_require_positive_id($_GET['id'] ?? null, 'ID produk');
if ($method === 'PUT') {
    bm_proxy_passthrough('PUT', '/api/admin/products/' . $id, null, bm_read_raw_body(), true);
}
bm_proxy_passthrough('DELETE', '/api/admin/products/' . $id, null, null, true);
