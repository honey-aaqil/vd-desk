<?php
require_once __DIR__ . '/../env_loader.php';

if (!defined('WEBHOOK_SECRET')) {
    define('WEBHOOK_SECRET', env('WEBHOOK_SECRET', ''));
}

if (!defined('SPREADSHEET_ID')) {
    define('SPREADSHEET_ID', env('SPREADSHEET_ID', ''));
}

if (!defined('SHEET_GID')) {
    define('SHEET_GID', (int) env('SHEET_GID', 0));
}

if (!defined('SHEET_COLS')) {
    define('SHEET_COLS', env('SHEET_COLS', 'A:P'));
}

if (!defined('RATING_CONSTANT')) {
    define('RATING_CONSTANT', (int) env('RATING_CONSTANT', 5));
}

if (!defined('SERVICE_ACCOUNT_EMAIL')) {
    define('SERVICE_ACCOUNT_EMAIL', env('SERVICE_ACCOUNT_EMAIL', ''));
}

if (!defined('SERVICE_ACCOUNT_KEY_ID')) {
    define('SERVICE_ACCOUNT_KEY_ID', env('SERVICE_ACCOUNT_KEY_ID', ''));
}
