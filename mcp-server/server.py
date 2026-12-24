"""Threaded HTTP server for Crème & Bloom web app + live MCP JSON sync API."""
from __future__ import annotations

import argparse
import json
import mimetypes
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from store import ensure_db, load_db, save_db


def make_handler(web_root: Path, data_file: Path):
    class CakeShopHandler(SimpleHTTPRequestHandler):
        protocol_version = "HTTP/1.0"

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(web_root), **kwargs)

        def log_message(self, fmt: str, *args) -> None:
            pass  # keep daemon output quiet

        def _send_json(self, code: int, payload: dict) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "close")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self) -> None:
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Content-Length", "0")
            self.end_headers()

        def do_GET(self) -> None:
            path = urlparse(self.path).path
            if path == "/api/health":
                ensure_db(data_file)
                st = data_file.stat()
                data = load_db(data_file)
                self._send_json(
                    200,
                    {
                        "ok": True,
                        "service": "creme-and-bloom-live-api",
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

        def do_POST(self) -> None:
            self._handle_write()

        def do_PUT(self) -> None:
            self._handle_write()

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
