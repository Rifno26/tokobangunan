<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

bm_require_method(['PATCH', 'POST', 'PUT']);
$body = bm_read_json_body();
$id = bm_require_positive_id($_GET['id'] ?? ($body['id'] ?? null), 'ID pesanan');
$payload = json_encode([
    'status' => (string)($body['status'] ?? ''),
    'note' => isset($body['note']) ? (string)$body['note'] : null,
]);
bm_proxy_passthrough('PATCH', '/api/admin/orders/' . $id . '/status', null, $payload, true);
