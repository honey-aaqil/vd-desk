<?php
/**
 * Fetch recruiter data directly from Google Sheets via service account (Sheets API v4).
 *
 * GET /api/get_sheet_data.php?empId=1001        → single employee (parsed)
 * GET /api/get_sheet_data.php                   → all rows (parsed)
 * GET /api/get_sheet_data.php?empId=1001&debug=1 → parsed + raw_row + col_map for diagnosis
 */
header('Content-Type: application/json');
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/google_sheets_client.php';

$empId = trim($_GET['empId'] ?? '');
$debug = !empty($_GET['debug']);

try {
    $sheetTitle = getSheetTitleByGid(SPREADSHEET_ID, SHEET_GID);
    $rows       = fetchSheetValues(SPREADSHEET_ID, $sheetTitle . '!' . SHEET_COLS);

    if (empty($rows)) {
        http_response_code(502);
        echo json_encode(['success' => false, 'message' => 'No data returned from Google Sheet']);
        exit;
    }

    // Row 0 is the header — build a column map from it, then process data rows
    $headerRow = $rows[0];
    $colMap    = buildColumnMap($headerRow);
    $dataRows  = array_slice($rows, 1);

    if ($empId !== '') {
        $foundRaw = null;
        foreach ($dataRows as $row) {
            $idCol = $colMap['empId'] ?? 0;
            if (isset($row[$idCol]) && (string)$row[$idCol] === $empId) {
                $foundRaw = $row;
                break;
            }
        }
        if ($foundRaw === null) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => "Employee ID {$empId} not found in sheet"]);
            exit;
        }
        $parsed = parseRecruiterRow($foundRaw, $colMap, RATING_CONSTANT);
        $out    = ['success' => true, 'data' => $parsed];
        if ($debug) {
            $out['_debug'] = [
                'sheet_title' => $sheetTitle,
                'col_map'     => $colMap,
                'header_row'  => $headerRow,
                'raw_row'     => $foundRaw,
            ];
        }
        echo json_encode($out);
    } else {
        $all = array_map(fn($row) => parseRecruiterRow($row, $colMap, RATING_CONSTANT), $dataRows);
        $out = ['success' => true, 'data' => $all];
        if ($debug) {
            $out['_debug'] = [
                'sheet_title' => $sheetTitle,
                'col_map'     => $colMap,
                'header_row'  => $headerRow,
            ];
        }
        echo json_encode($out);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
