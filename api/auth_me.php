<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = bm_require_method(['GET', 'PUT']);
if ($method === 'GET') {
    if (bm_get_bearer_token() === null) {
        bm_json_response(401, [
            'success' => false,
            'message' => 'Belum login.',
        ]);
    }
    $res = bm_proxy_raw('GET', '/api/auth/me', null, null, true);
    if ($res['status'] === 401) {
        unset($_SESSION['bm_token']);
    }
    http_response_code($res['status']);
    echo $res['body'];
    exit;
}

$rawBody = bm_read_raw_body();
bm_proxy_passthrough('PUT', '/api/auth/profile', null, $rawBody, true);
