<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

bm_require_method(['POST']);
$rawBody = bm_read_raw_body();
$res = bm_proxy_raw('POST', '/api/auth/register', null, $rawBody, false);
$decoded = json_decode($res['body'], true);

if ($res['status'] >= 200 && $res['status'] < 300 && !empty($decoded['data']['token'])) {
    session_regenerate_id(true);
    $_SESSION['bm_token'] = (string)$decoded['data']['token'];
    unset($decoded['data']['token']);
    bm_json_response($res['status'], $decoded);
}

http_response_code($res['status']);
echo $res['body'];
