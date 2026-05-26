<?php
/**
 * env_loader.php — Tiny .env loader.
 *
 * Reads pages/.env once per request, stores values in a static cache, and
 * exposes env(NAME, default) for callers. We don't use putenv/$_ENV because
 * other code on the host may already populate those for unrelated apps.
 */

if (!function_exists('env')) {
    function env(string $key, $default = null) {
        static $vars = null;

        if ($vars === null) {
            $vars = [];
            $paths = [
                __DIR__ . '/.env',          // pages/.env  (primary)
                __DIR__ . '/../.env',       // repo-root .env (fallback)
            ];
            foreach ($paths as $path) {
                if (!is_file($path)) continue;
                $raw = file_get_contents($path);
                if ($raw === false) continue;

                // Strip a possible UTF-8/UTF-16 BOM.
                $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw);
                if (strncmp($raw, "\xFF\xFE", 2) === 0 || strncmp($raw, "\xFE\xFF", 2) === 0) {
                    $raw = @mb_convert_encoding($raw, 'UTF-8', 'UTF-16') ?: $raw;
                }

                foreach (preg_split('/\r\n|\r|\n/', $raw) as $line) {
                    $line = trim($line);
                    if ($line === '' || $line[0] === '#') continue;
                    if (strpos($line, '=') === false) continue;
                    [$name, $value] = explode('=', $line, 2);
                    $name  = trim($name);
                    $value = trim($value);
                    // Strip surrounding quotes if present.
                    if (strlen($value) >= 2 && (
                        ($value[0] === '"'  && substr($value, -1) === '"') ||
                        ($value[0] === "'"  && substr($value, -1) === "'")
                    )) {
                        $value = substr($value, 1, -1);
                    }
                    // Earlier file (pages/.env) wins over fallback.
                    if (!array_key_exists($name, $vars)) {
                        $vars[$name] = $value;
                    }
                }
            }
        }

        return array_key_exists($key, $vars) ? $vars[$key] : $default;
    }
}
