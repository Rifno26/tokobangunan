<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

bm_require_method(['GET']);
$id = bm_require_positive_id($_GET['id'] ?? null, 'ID pesanan');
bm_proxy_passthrough('GET', '/api/orders/' . $id, null, null, true);
