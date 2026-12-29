<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

bm_require_method(['GET']);
$id = bm_require_positive_id($_GET['id'] ?? null, 'ID produk');
bm_proxy_passthrough('GET', '/api/products/' . $id, null, null, false);
