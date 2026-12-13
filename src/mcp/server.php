<?php
// Public MCP server (Streamable HTTP, stateless, JSON responses), served at /mcp. Read-only: it stores and sends nothing.
// This is the source: `vite build` fills in the data from src/mcp/data.js and writes dist/mcp.php.

const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const MAX_BODY_BYTES = 16384;

// Decoded as objects so empty JSON objects ({}) are not turned into arrays ([]) on the way out.
$data = json_decode(<<<'JSON'
__MCP_DATA__
JSON);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id');
header('Cache-Control: no-store');

function send($status, $body = null)
{
    http_response_code($status);
    if ($body !== null) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }
    exit;
}

function fail($status, $id, $code, $message)
{
    send($status, ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]]);
}

function toolResult($value, $isError = false)
{
    $text = json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    return ['content' => [['type' => 'text', 'text' => $text]], 'isError' => $isError];
}

function callTool($name, $args, $data)
{
    switch ($name) {
        case 'get_contact_details':
            return toolResult($data->contact);
        case 'list_pages':
            $language = $args->language ?? 'es';
            if (!is_string($language) || !isset($data->pages->$language)) {
                return toolResult(['error' => 'Unknown language. Use "es" or "en".'], true);
            }
            return toolResult($data->pages->$language);
        case 'get_whatsapp_quote_link':
            $service = $args->service ?? '';
            if (!is_string($service)) {
                return toolResult(['error' => '"service" must be a string.'], true);
            }
            // First 120 characters, without needing the mbstring extension.
            preg_match('/^.{0,120}/us', trim($service), $match);
            $service = $match[0] ?? '';
            $message = 'Hola Soltherra, quiero una cotización' . ($service !== '' ? " de $service" : '') . '.';
            return toolResult(['url' => $data->contact->whatsapp . '?text=' . rawurlencode($message)]);
        default:
            return null;
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    send(204);
}
if ($method !== 'POST') {
    header('Allow: POST, OPTIONS');
    fail(405, null, -32000, 'This is an MCP endpoint: send JSON-RPC messages with POST.');
}

$version = $_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? null;
if ($version !== null && !in_array($version, PROTOCOL_VERSIONS, true)) {
    fail(400, null, -32000, 'Unsupported MCP-Protocol-Version.');
}

$body = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
if (strlen($body) > MAX_BODY_BYTES) {
    fail(413, null, -32600, 'Request too large.');
}
$request = json_decode($body);
if (json_last_error() !== JSON_ERROR_NONE) {
    fail(400, null, -32700, 'Parse error.');
}
if (!is_object($request) || ($request->jsonrpc ?? null) !== '2.0') {
    fail(400, null, -32600, 'Invalid request.');
}
// Notifications and client responses need no answer.
if (!isset($request->method) || !property_exists($request, 'id')) {
    send(202);
}

$id = $request->id;
$params = isset($request->params) && is_object($request->params) ? $request->params : new stdClass();

switch ($request->method) {
    case 'initialize':
        $requested = $params->protocolVersion ?? null;
        $result = [
            'protocolVersion' => in_array($requested, PROTOCOL_VERSIONS, true) ? $requested : PROTOCOL_VERSIONS[0],
            'capabilities' => $data->capabilities,
            'serverInfo' => $data->serverInfo,
            'instructions' => $data->instructions,
        ];
        break;
    case 'ping':
        $result = new stdClass();
        break;
    case 'tools/list':
        $result = ['tools' => $data->tools];
        break;
    case 'tools/call':
        $args = isset($params->arguments) && is_object($params->arguments) ? $params->arguments : new stdClass();
        $result = callTool($params->name ?? null, $args, $data);
        if ($result === null) {
            fail(200, $id, -32602, 'Unknown tool.');
        }
        break;
    default:
        fail(200, $id, -32601, 'Method not found.');
}

send(200, ['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]);
