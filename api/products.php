<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

bm_require_method(['GET']);
$query = [
    'q' => $_GET['q'] ?? null,
    'categoryId' => $_GET['categoryId'] ?? null,
    'minPrice' => $_GET['minPrice'] ?? null,
    'maxPrice' => $_GET['maxPrice'] ?? null,
    'inStock' => $_GET['inStock'] ?? null,
    'sort' => $_GET['sort'] ?? 'newest',
];
bm_proxy_passthrough('GET', '/api/products', $query, null, false);
