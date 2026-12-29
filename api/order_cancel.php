<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

bm_require_method(['POST', 'PATCH']);
$body = bm_read_json_body();
$idRaw = $_GET['id'] ?? ($body['id'] ?? null);
$id = bm_require_positive_id($idRaw, 'ID pesanan');
bm_proxy_passthrough('POST', '/api/orders/' . $id . '/cancel', null, null, true);
