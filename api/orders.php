<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = bm_require_method(['GET', 'POST']);
if ($method === 'GET') {
    bm_proxy_passthrough('GET', '/api/orders', null, null, true);
}
bm_proxy_passthrough('POST', '/api/orders', null, bm_read_raw_body(), true);
