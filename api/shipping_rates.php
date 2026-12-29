<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

bm_require_method(['GET']);
bm_proxy_passthrough('GET', '/api/shipping-rates', null, null, false);
