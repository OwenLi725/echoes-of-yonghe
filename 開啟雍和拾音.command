#!/usr/bin/env python3
"""
雍和拾音 · Echoes of Yonghe — Standalone Offline Loopback Launcher
- Strict 127.0.0.1 loopback binding (ports 8820..8834)
- Health endpoint: /.well-known/yonghe-sanctuary
- Strict path-traversal & symlink containment inside ./dist/
- Explicit static MIME types & security headers (Cache-Control: no-store, nosniff)
- Launches Google Chrome only (never Safari)
"""

import http.server
import http.client
import hashlib
import json
import os
import posixpath
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.parse
from pathlib import Path

VERSION = "3.25.1"
BASE_DIR = Path(__file__).resolve().parent
DIST_DIR = (BASE_DIR / "dist").resolve()
INDEX = DIST_DIR / "index.html"
BUILD_ID = hashlib.sha256(INDEX.read_bytes()).hexdigest() if INDEX.is_file() else None

STATIC_MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".glb": "model/gltf-binary",
    ".json": "application/json; charset=utf-8",
}


class LocalGardenServer(http.server.ThreadingHTTPServer):
    # Keep each browser's asset requests together, even during rapid reloads.
    request_queue_size = 64
    daemon_threads = True

    def get_request(self):
        connection, address = super().get_request()
        connection.settimeout(10)
        return connection, address


class SanctuaryHandler(http.server.BaseHTTPRequestHandler):
    server_version = f"YongheEcho/{VERSION}"

    def log_message(self, format: str, *args: object) -> None:
        return

    def _send_security_headers(self, content_type: str, content_length: int) -> None:
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(content_length))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")

    def do_HEAD(self) -> None:
        self._handle(send_body=False)

    def do_GET(self) -> None:
        self._handle(send_body=True)

    def _handle(self, send_body: bool) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        req_path = urllib.parse.unquote(parsed.path)

        if req_path == "/.well-known/yonghe-sanctuary":
            payload = json.dumps(
                {
                    "status": "ok",
                    "app": "yonghe-echo",
                    "version": VERSION,
                    "build": BUILD_ID,
                }
            ).encode("utf-8")
            self.send_response(200)
            self._send_security_headers("application/json; charset=utf-8", len(payload))
            self.end_headers()
            if send_body:
                self.wfile.write(payload)
            return

        if req_path in ("", "/"):
            rel_path = "index.html"
        else:
            normalized = posixpath.normpath(req_path).lstrip("/")
            if normalized.startswith("..") or "/../" in f"/{normalized}/":
                self.send_error(403, "Forbidden")
                return
            rel_path = normalized

        candidate = DIST_DIR / rel_path
        try:
            if candidate.is_symlink():
                self.send_error(403, "Symlink access forbidden")
                return
            resolved = candidate.resolve(strict=True)
            resolved.relative_to(DIST_DIR)
        except (FileNotFoundError, ValueError, RuntimeError):
            self.send_error(404, "Not Found")
            return

        if resolved.is_dir():
            resolved = resolved / "index.html"
            if not resolved.exists() or resolved.is_symlink():
                self.send_error(404, "Not Found")
                return

        ext = resolved.suffix.lower()
        mime = STATIC_MIME_TYPES.get(ext)
        if mime is None:
            self.send_error(403, "Unsupported static asset type")
            return

        data = resolved.read_bytes()
        self.send_response(200)
        self._send_security_headers(mime, len(data))
        self.end_headers()
        if send_body:
            self.wfile.write(data)


def bind_loopback_server() -> tuple[http.server.ThreadingHTTPServer, int]:
    for port in range(8820, 8835):
        try:
            srv = LocalGardenServer(("127.0.0.1", port), SanctuaryHandler)
            return srv, port
        except OSError:
            continue
    raise RuntimeError("No free loopback port available in 8820..8834")


def open_chrome(url: str) -> None:
    if "--hall" in sys.argv:
        url += "?hall=face"
    if sys.platform == "darwin":
        chrome_app = Path("/Applications/Google Chrome.app")
        if chrome_app.exists():
            subprocess.Popen(["open", "-na", "Google Chrome", "--args", "--new-window", url])
        else:
            print(f"Google Chrome not found in /Applications; open manually in Chrome: {url}")
    else:
        print(f"Open in Chrome/Chromium: {url}")


def main() -> int:
    if not DIST_DIR.is_dir() or not (DIST_DIR / "index.html").is_file():
        print(f"[Error] Missing offline build at: {DIST_DIR}", file=sys.stderr)
        return 1

    # Retain the IndexedDB origin on repeat launches, even if a different
    # loopback port has become free since this copy was opened.
    for port in range(8820, 8835):
        conn = http.client.HTTPConnection("127.0.0.1", port, timeout=.18)
        try:
            conn.request("GET", "/.well-known/yonghe-sanctuary")
            status = json.loads(conn.getresponse().read(512))
            if isinstance(status, dict) and status.get("app") == "yonghe-echo" and status.get("build") == BUILD_ID:
                url = f"http://127.0.0.1:{port}/"
                print(f"Reusing the open courtyard at {url}")
                if "--no-open" not in sys.argv:
                    open_chrome(url)
                return 0
        except (OSError, ValueError, http.client.HTTPException):
            pass
        finally:
            conn.close()
    server, port = bind_loopback_server()
    url = f"http://127.0.0.1:{port}/"
    print("============================================================")
    print("  雍和拾音 · Echoes of Yonghe (Offline Loopback)")
    print(f"  Serving: {DIST_DIR}")
    print(f"  URL:     {url}")
    print(f"  Health:  {url}.well-known/yonghe-sanctuary")
    print("  Press Ctrl+C to stop the sanctuary server.")
    print("============================================================")

    def shutdown_handler(_signum: int, _frame: object) -> None:
        threading.Thread(target=server.shutdown, daemon=True).start()

    signal.signal(signal.SIGINT, shutdown_handler)
    signal.signal(signal.SIGTERM, shutdown_handler)

    if "--no-open" not in sys.argv:
        threading.Timer(0.45, lambda: open_chrome(url)).start()
    try:
        server.serve_forever()
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
