<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = bm_require_method(['GET', 'PATCH', 'POST']);
if ($method === 'GET') {
    bm_proxy_passthrough('GET', '/api/admin/users', null, null, true);
}
$body = bm_read_json_body();
$id = bm_require_positive_id($_GET['id'] ?? ($body['id'] ?? null), 'ID pengguna');
$payload = json_encode(['role' => (string)($body['role'] ?? '')]);
bm_proxy_passthrough('PATCH', '/api/admin/users/' . $id . '/role', null, $payload, true);
