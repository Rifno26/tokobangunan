<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 86400,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
    ]);
    session_start();
}

header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$bmBaseUrl = getenv('BM_BACKEND_URL') ?: 'http://127.0.0.1:8081';
define('BM_BACKEND_URL', rtrim($bmBaseUrl, '/'));

function bm_json_response(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function bm_require_method(array $allowed): string {
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if ($method === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
    if (!in_array($method, $allowed, true)) {
        bm_json_response(405, [
            'success' => false,
            'message' => 'Metode HTTP tidak diizinkan untuk endpoint ini.',
        ]);
    }
    return $method;
}

function bm_read_raw_body(): string {
    $raw = file_get_contents('php://input');
    return $raw === false ? '' : $raw;
}

function bm_read_json_body(): array {
    $raw = bm_read_raw_body();
    if (trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        bm_json_response(400, [
            'success' => false,
            'message' => 'Payload JSON tidak valid.',
        ]);
    }
    return $decoded;
}

function bm_get_bearer_token(): ?string {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if ($authHeader === '' && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $k => $v) {
            if (strtolower((string)$k) === 'authorization') {
                $authHeader = (string)$v;
                break;
            }
        }
    }
    if (stripos($authHeader, 'Bearer ') === 0) {
        return trim(substr($authHeader, 7));
    }
    if (!empty($_SESSION['bm_token']) && is_string($_SESSION['bm_token'])) {
        return $_SESSION['bm_token'];
    }
    return null;
}

function bm_proxy_raw(string $method, string $path, ?array $query = null, ?string $jsonBody = null, bool $withAuth = true): array {
    $url = BM_BACKEND_URL . $path;
    if ($query !== null && count($query) > 0) {
        $filtered = array_filter($query, static fn($v) => $v !== null && $v !== '');
        if (count($filtered) > 0) {
            $url .= '?' . http_build_query($filtered);
        }
    }

    $headers = [
        'Accept: application/json',
        'Content-Type: application/json; charset=UTF-8',
    ];

    if ($withAuth) {
        $token = bm_get_bearer_token();
        if ($token !== null && $token !== '') {
            $headers[] = 'Authorization: Bearer ' . $token;
        }
    }

    $ch = curl_init($url);
    if ($ch === false) {
        bm_json_response(500, [
            'success' => false,
            'message' => 'Gagal menginisialisasi koneksi proxy cURL.',
        ]);
    }

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => strtoupper($method),
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 20,
    ]);

    if ($jsonBody !== null && $jsonBody !== '') {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonBody);
    }

    $response = curl_exec($ch);
    $curlErr = curl_error($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($response === false || $status === 0) {
        bm_json_response(503, [
            'success' => false,
            'message' => 'Backend Spring Boot (port 8081) tidak dapat dihubungi. Pastikan backend sedang berjalan. ' . ($curlErr ?: ''),
        ]);
    }

    return ['status' => $status, 'body' => (string)$response];
}

function bm_proxy_passthrough(string $method, string $path, ?array $query = null, ?string $jsonBody = null, bool $withAuth = true): never {
    $res = bm_proxy_raw($method, $path, $query, $jsonBody, $withAuth);
    http_response_code($res['status']);
    echo $res['body'];
    exit;
}

function bm_require_positive_id($raw, string $label = 'ID'): int {
    $id = filter_var($raw, FILTER_VALIDATE_INT);
    if ($id === false || $id <= 0) {
        bm_json_response(400, [
            'success' => false,
            'message' => $label . ' tidak valid.',
        ]);
    }
    return (int)$id;
}
