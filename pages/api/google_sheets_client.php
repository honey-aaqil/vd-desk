<?php
/**
 * Lightweight Google Sheets API v4 client — service account JWT auth.
 * Requires pages/api/service_account.json with the downloaded JSON key from Google Cloud Console.
 *
 * Usage:
 *   require_once 'google_sheets_client.php';
 *   $title = getSheetTitleByGid(SPREADSHEET_ID, SHEET_GID);   // e.g. "Recruiters"
 *   $rows  = fetchSheetValues(SPREADSHEET_ID, $title . '!A:P');
 */

define('_GOOGLE_TOKEN_ENDPOINT', 'https://oauth2.googleapis.com/token');
define('_SHEETS_API_BASE',       'https://sheets.googleapis.com/v4/spreadsheets');
define('_TOKEN_CACHE_FILE',      __DIR__ . '/.sheets_token_cache.json');
define('_SERVICE_ACCOUNT_FILE',  __DIR__ . '/service_account.json');

function _base64url_encode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function _loadServiceAccount(): array {
    if (!file_exists(_SERVICE_ACCOUNT_FILE)) {
        throw new RuntimeException(
            'service_account.json not found. Download it from Google Cloud Console → IAM → Service Accounts → Keys.'
        );
    }
    $creds = json_decode(file_get_contents(_SERVICE_ACCOUNT_FILE), true);
    if (!$creds || empty($creds['private_key']) || empty($creds['client_email'])) {
        throw new RuntimeException(
            'service_account.json is incomplete — must contain private_key and client_email.'
        );
    }
    if ($creds['private_key'] === 'PASTE_YOUR_PRIVATE_KEY_HERE') {
        throw new RuntimeException(
            'service_account.json still has the placeholder private_key. Replace it with your actual key.'
        );
    }
    return $creds;
}

/**
 * Obtain a valid OAuth2 access token (cached up to 1 h).
 */
function getGoogleAccessToken(string $scope = 'https://www.googleapis.com/auth/spreadsheets.readonly'): string {
    // Return cached token if still valid
    if (file_exists(_TOKEN_CACHE_FILE)) {
        $cache = json_decode(file_get_contents(_TOKEN_CACHE_FILE), true);
        if ($cache && !empty($cache['access_token']) && isset($cache['expires_at']) && time() < (int)$cache['expires_at'] - 60) {
            return $cache['access_token'];
        }
    }

    $creds = _loadServiceAccount();
    $now   = time();

    // Build JWT header + claim
    $header = _base64url_encode(json_encode([
        'alg' => 'RS256',
        'typ' => 'JWT',
        'kid' => $creds['private_key_id'] ?? '',
    ]));
    $claim = _base64url_encode(json_encode([
        'iss'   => $creds['client_email'],
        'scope' => $scope,
        'aud'   => _GOOGLE_TOKEN_ENDPOINT,
        'exp'   => $now + 3600,
        'iat'   => $now,
    ]));

    $signingInput = $header . '.' . $claim;
    if (!openssl_sign($signingInput, $signature, $creds['private_key'], OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('Failed to sign JWT — check that private_key in service_account.json is valid PEM.');
    }

    $jwt = $signingInput . '.' . _base64url_encode($signature);

    // Exchange JWT for access token
    $ch = curl_init(_GOOGLE_TOKEN_ENDPOINT);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => http_build_query([
            'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            'assertion'  => $jwt,
        ]),
        CURLOPT_HTTPHEADER     => ['Content-Type: application/x-www-form-urlencoded'],
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);

    $res = curl_exec($ch);
    $err = curl_error($ch);
    curl_close($ch);

    if ($res === false) {
        throw new RuntimeException('Token request cURL error: ' . $err);
    }

    $tokenData = json_decode($res, true);
    if (empty($tokenData['access_token'])) {
        throw new RuntimeException(
            'Token exchange failed: ' . ($tokenData['error_description'] ?? $tokenData['error'] ?? $res)
        );
    }

    // Read existing cache (may contain sheet_titles) so we don't clobber them
    $existingCache = [];
    if (file_exists(_TOKEN_CACHE_FILE)) {
        $existingCache = json_decode(file_get_contents(_TOKEN_CACHE_FILE), true) ?? [];
    }

    @file_put_contents(_TOKEN_CACHE_FILE, json_encode(array_merge($existingCache, [
        'access_token' => $tokenData['access_token'],
        'expires_at'   => $now + (int)($tokenData['expires_in'] ?? 3600),
    ])));

    return $tokenData['access_token'];
}

/**
 * Resolve a sheet tab title from its numeric gid.
 * Result is cached in the token cache file — no extra API call on repeat requests.
 *
 * @param string $spreadsheetId  Spreadsheet ID from the URL.
 * @param int    $gid            Numeric gid from the URL fragment (#gid=...).
 */
function getSheetTitleByGid(string $spreadsheetId, int $gid): string {
    // Check cache first
    if (file_exists(_TOKEN_CACHE_FILE)) {
        $cache = json_decode(file_get_contents(_TOKEN_CACHE_FILE), true) ?? [];
        $cacheKey = 'sheet_title_' . $spreadsheetId . '_' . $gid;
        if (!empty($cache[$cacheKey])) {
            return $cache[$cacheKey];
        }
    }

    $token = getGoogleAccessToken();
    $url   = _SHEETS_API_BASE . '/' . urlencode($spreadsheetId)
           . '?fields=sheets.properties(sheetId,title)';

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $token],
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);

    $res      = curl_exec($ch);
    $err      = curl_error($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($res === false) {
        throw new RuntimeException('Spreadsheet metadata cURL error: ' . $err);
    }

    $data = json_decode($res, true);
    if ($httpCode !== 200) {
        throw new RuntimeException(
            'Spreadsheet metadata HTTP ' . $httpCode . ': ' . ($data['error']['message'] ?? $res)
        );
    }

    $title = null;
    foreach ($data['sheets'] ?? [] as $sheet) {
        if ((int)($sheet['properties']['sheetId'] ?? -1) === $gid) {
            $title = $sheet['properties']['title'];
            break;
        }
    }

    if ($title === null) {
        throw new RuntimeException("No sheet with gid={$gid} found in spreadsheet {$spreadsheetId}");
    }

    // Cache the title
    $existingCache = [];
    if (file_exists(_TOKEN_CACHE_FILE)) {
        $existingCache = json_decode(file_get_contents(_TOKEN_CACHE_FILE), true) ?? [];
    }
    $existingCache['sheet_title_' . $spreadsheetId . '_' . $gid] = $title;
    @file_put_contents(_TOKEN_CACHE_FILE, json_encode($existingCache));

    return $title;
}

/**
 * Fetch all values from a sheet range via Google Sheets API v4.
 * Returns a 2D array: rows → cells (strings). Empty trailing cells are omitted per API behaviour.
 *
 * @param string $spreadsheetId  The sheet ID from its URL.
 * @param string $range          e.g. "Sheet1!A:P" or "Sheet1!A1:P100"
 */
function fetchSheetValues(string $spreadsheetId, string $range): array {
    $token = getGoogleAccessToken();
    $url   = _SHEETS_API_BASE . '/' . urlencode($spreadsheetId) . '/values/' . urlencode($range);

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $token],
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);

    $res      = curl_exec($ch);
    $err      = curl_error($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($res === false) {
        throw new RuntimeException('Sheets API cURL error: ' . $err);
    }

    $data = json_decode($res, true);

    if ($httpCode !== 200) {
        // Token may have been revoked — clear cache so next call retries auth
        @unlink(_TOKEN_CACHE_FILE);
        throw new RuntimeException(
            'Sheets API HTTP ' . $httpCode . ': ' . ($data['error']['message'] ?? $res)
        );
    }

    return $data['values'] ?? [];
}

/**
 * Build a column-index map from the header row of a sheet.
 *
 * Returns an array like:
 *   ['empId' => 0, 'name' => 1, 'title' => 2, 'phone' => 3,
 *    'email' => 4, 'linkedin' => 5,
 *    'candidate_1' => 6, 'review_1' => 7, ... 'candidate_5' => 14, 'review_5' => 15]
 *
 * Handles the "Desigination" typo and common header variations.
 */
function buildColumnMap(array $headerRow): array {
    $map = [];
    foreach ($headerRow as $i => $cell) {
        $h = strtolower(trim((string)$cell));
        if (in_array($h, ['emp id', 'emp_id', 'empid', 'employee id', 'employee_id'])) {
            $map['empId'] = $i;
        } elseif (in_array($h, ['recruiter name', 'name', 'full name'])) {
            $map['name'] = $i;
        } elseif (in_array($h, ['desigination', 'designation', 'title', 'job title', 'position'])) {
            $map['title'] = $i;
        } elseif (in_array($h, ['phone number', 'phone', 'mobile', 'mobile number', 'contact'])) {
            $map['phone'] = $i;
        } elseif (in_array($h, ['email id', 'email', 'email address'])) {
            $map['email'] = $i;
        } elseif (in_array($h, ['linkedin url', 'linkedin', 'linkedin profile', 'linkedin link'])) {
            $map['linkedin'] = $i;
        } elseif (preg_match('/^candidate\s*name\s*(\d+)$/i', $h, $m)) {
            $map['candidate_' . $m[1]] = $i;
        } elseif (preg_match('/^review\s*(\d+)$/i', $h, $m)) {
            $map['review_' . $m[1]] = $i;
        }
    }
    return $map;
}

/**
 * Parse a single data row into a structured recruiter array using a pre-built column map.
 */
function parseRecruiterRow(array $row, array $colMap, int $ratingConstant): array {
    $get = fn(string $key): string => isset($colMap[$key], $row[$colMap[$key]])
        ? trim((string)$row[$colMap[$key]])
        : '';

    $reviews = [];
    for ($n = 1; $n <= 5; $n++) {
        $author = $get("candidate_{$n}");
        $text   = $get("review_{$n}");
        if ($author === '' && $text === '') continue;
        $reviews[] = [
            'author' => $author !== '' ? $author : 'Unknown',
            'text'   => $text,
            'rating' => $ratingConstant,
        ];
    }

    return [
        'empId'    => $get('empId'),
        'name'     => $get('name'),
        'title'    => $get('title'),
        'phone'    => $get('phone'),
        'email'    => $get('email'),
        'linkedin' => $get('linkedin'),
        'reviews'  => $reviews,
    ];
}
