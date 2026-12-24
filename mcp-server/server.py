"""Threaded HTTP server for Crème & Bloom web app + live MCP JSON sync API."""
from __future__ import annotations

import argparse
import json
import mimetypes
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cake_shop_mcp_server as mcp_mod
from store import ensure_db, load_db, save_db


def process_jsonrpc(req: dict, data_file: Path) -> dict | None:
    """Process a single MCP JSON-RPC 2.0 request against data_file."""
    method = req.get("method")
    req_id = req.get("id")
    params = req.get("params") or {}

    if req_id is None:
        return None  # notification

    if method == "initialize":
        proto = params.get("protocolVersion") or "2025-03-26"
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": proto,
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "creme-bloom-bakery-mcp", "version": "1.0.0"},
            },
        }

    if method == "ping":
        return {"jsonrpc": "2.0", "id": req_id, "result": {}}

    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": mcp_mod.TOOLS}}

    if method == "tools/call":
        mcp_mod.DATA_FILE = data_file
        t_name = params.get("name", "")
        t_args = params.get("arguments") or {}
        try:
            text, is_error = mcp_mod.execute_tool(t_name, t_args)
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": text}],
                    "isError": is_error,
                },
            }
        except Exception as exc:
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": f"Error executing {t_name}: {exc}"}],
                    "isError": True,
                },
            }

    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


def make_handler(web_root: Path, data_file: Path):
    class CakeShopHandler(SimpleHTTPRequestHandler):
        protocol_version = "HTTP/1.0"

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(web_root), **kwargs)

        def log_message(self, fmt: str, *args) -> None:
            pass  # keep daemon output quiet

        def _send_json(self, code: int, payload: dict | list, extra_headers: dict | None = None) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "close")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Expose-Headers", "Mcp-Session-Id")
            if extra_headers:
                for k, v in extra_headers.items():
                    self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self) -> None:
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Authorization")
            self.send_header("Access-Control-Expose-Headers", "Mcp-Session-Id")
            self.send_header("Content-Length", "0")
            self.end_headers()

        def do_GET(self) -> None:
            path = urlparse(self.path).path
            if path in ("/mcp", "/api/mcp"):
                self._send_json(
                    200,
                    {
                        "name": "creme-bloom-bakery-mcp",
                        "version": "1.0.0",
                        "transport": "streamable-http",
                        "endpoint": path,
                        "toolsCount": len(mcp_mod.TOOLS),
                        "status": "ready",
                        "hint": "POST JSON-RPC 2.0 MCP requests to /mcp or /api/mcp from Claude.ai, Cursor, or any Streamable HTTP MCP client.",
                    },
                )
                return
            if path == "/api/health":
                ensure_db(data_file)
                st = data_file.stat()
                data = load_db(data_file)
                self._send_json(
                    200,
                    {
                        "ok": True,
                        "service": "creme-and-bloom-live-api",
                        "mcpEndpoint": "/mcp",
                        "mtime": st.st_mtime,
                        "updatedAt": data.get("_updatedAt"),
                    },
                )
                return
            if path == "/api/state":
                data = load_db(data_file)
                self._send_json(200, data)
                return
            super().do_GET()

        def do_DELETE(self) -> None:
            path = urlparse(self.path).path
            if path in ("/mcp", "/api/mcp"):
                self.send_response(204)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            self._send_json(404, {"error": "Not found"})

        def do_POST(self) -> None:
            path = urlparse(self.path).path
            if path in ("/mcp", "/api/mcp"):
                self._handle_mcp()
                return
            self._handle_write()

        def do_PUT(self) -> None:
            self._handle_write()

        def _handle_mcp(self) -> None:
            try:
                length = int(self.headers.get("Content-Length", "0"))
                raw = self.rfile.read(length) if length > 0 else b""
                payload = json.loads(raw.decode("utf-8"))
            except Exception as exc:
                self._send_json(
                    400,
                    {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"Parse error: {exc}"}},
                )
                return

            session_id = self.headers.get("Mcp-Session-Id") or "creme-bloom-live-session"
            headers = {"Mcp-Session-Id": session_id}

            if isinstance(payload, list):
                responses = []
                for req in payload:
                    if isinstance(req, dict):
                        resp = process_jsonrpc(req, data_file)
                        if resp is not None:
                            responses.append(resp)
                if not responses:
                    self.send_response(202)
                    self.send_header("Access-Control-Allow-Origin", "*")
                    self.send_header("Mcp-Session-Id", session_id)
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                self._send_json(200, responses, headers)
                return

            if not isinstance(payload, dict):
                self._send_json(
                    400,
                    {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Invalid Request"}},
                )
                return

            resp = process_jsonrpc(payload, data_file)
            if resp is None:
                self.send_response(202)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Mcp-Session-Id", session_id)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            self._send_json(200, resp, headers)

        def _handle_write(self) -> None:
            path = urlparse(self.path).path
            if path != "/api/state":
                self._send_json(404, {"error": "Not found"})
                return
            try:
                length = int(self.headers.get("Content-Length", "0"))
                raw = self.rfile.read(length)
                payload = json.loads(raw.decode("utf-8"))
                if not isinstance(payload, dict) or "cakes" not in payload or "orders" not in payload:
                    self._send_json(400, {"error": "Invalid shop state payload"})
                    return
                save_db(data_file, payload)
                self._send_json(200, {"ok": True, "updatedAt": payload.get("_updatedAt")})
            except Exception as exc:
                self._send_json(500, {"error": str(exc)})

    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("image/jpeg", ".jpg")
    mimetypes.add_type("image/svg+xml", ".svg")
    return CakeShopHandler


def main() -> None:
    parser = argparse.ArgumentParser(description="Crème & Bloom Live Web + API Server")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument(
        "--web-root",
        type=Path,
        default=Path(__file__).resolve().parent.parent,
    )
    parser.add_argument(
        "--data-file",
        type=Path,
        default=Path(__file__).resolve().parent / "cake_shop_db.json",
    )
    args = parser.parse_args()
    ensure_db(args.data_file)

    server = ThreadingHTTPServer(("127.0.0.1", args.port), make_handler(args.web_root, args.data_file))
    server.allow_reuse_address = True
    print(f"Crème & Bloom server running at http://127.0.0.1:{args.port} (DB: {args.data_file})", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
