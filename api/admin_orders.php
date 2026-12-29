<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

bm_require_method(['GET']);
$query = [
    'status' => $_GET['status'] ?? null,
    'q' => $_GET['q'] ?? null,
];
bm_proxy_passthrough('GET', '/api/admin/orders', $query, null, true);
