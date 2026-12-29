<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = bm_require_method(['GET', 'POST', 'PUT', 'DELETE']);
if ($method === 'GET') {
    bm_proxy_passthrough('GET', '/api/admin/categories', null, null, true);
}
if ($method === 'POST') {
    bm_proxy_passthrough('POST', '/api/admin/categories', null, bm_read_raw_body(), true);
}
$id = bm_require_positive_id($_GET['id'] ?? null, 'ID kategori');
if ($method === 'PUT') {
    bm_proxy_passthrough('PUT', '/api/admin/categories/' . $id, null, bm_read_raw_body(), true);
}
bm_proxy_passthrough('DELETE', '/api/admin/categories/' . $id, null, null, true);
