<?php
require __DIR__ . '/helper.php';
wajib_login();
teruskan(...panggil_java('/internal/shipping-rates', null, 'GET'));
