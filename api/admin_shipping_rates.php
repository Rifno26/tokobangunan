<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = bm_require_method(['GET', 'POST', 'PUT', 'DELETE']);
if ($method === 'GET') {
    bm_proxy_passthrough('GET', '/api/admin/shipping-rates', null, null, true);
}
if ($method === 'POST') {
    bm_proxy_passthrough('POST', '/api/admin/shipping-rates', null, bm_read_raw_body(), true);
}
$id = bm_require_positive_id($_GET['id'] ?? null, 'ID tarif ongkir');
if ($method === 'PUT') {
    bm_proxy_passthrough('PUT', '/api/admin/shipping-rates/' . $id, null, bm_read_raw_body(), true);
}
bm_proxy_passthrough('DELETE', '/api/admin/shipping-rates/' . $id, null, null, true);
