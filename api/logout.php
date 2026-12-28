<?php
require __DIR__ . '/helper.php';

ambil_input();
$_SESSION = [];
session_destroy();
kirim(200, ['pesan' => 'Berhasil keluar.']);
