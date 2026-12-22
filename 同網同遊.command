#!/usr/bin/env python3
"""Echoes of Yonghe • optional, trusted private LAN only. Python 3.9+, no external packages."""

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address, IPv4Interface, IPv4Network
import json
import math
from pathlib import Path
import re
import signal
from socketserver import TCPServer
import subprocess
import sys
from threading import BoundedSemaphore, Lock
from time import monotonic

ROOM_SIZE = 8
TTL = 6.0
MAX_BYTES = 1024
PRIVATE_NETWORKS = tuple(map(IPv4Network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")))
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}", re.I | re.ASCII)
COLORS = ("braceletColor", "pouchColor", "talismanColor")
PALETTE = {
    "body": {"balanced", "slim", "petite", "tall"},
    "hairStyle": {"bun", "ponytail", "longFlow", "twinBuns", "shortModern", "zenCrown"},
    "hairColor": {"ink", "chestnut", "teaGold", "silver", "auburn", "indigo"},
    "outfit": {"newChinese", "hanfuCape", "zenRobe", "trenchCoat", "imperialBroca"},
    "outfitColor": {"cinnabar", "celadon", "giltAmber", "moonIvory", "lapis", "obsidianGold"},
    "expression": {"warmSmile", "serene", "bright", "aloof", "bold"},
    "skinTone": {"porcelain", "ivory", "warmPeach", "wheat"},
    "aura": {"", "hidden-gold", "hidden-cat", "hidden-dragon", "xiexiu-crimson", "xiexiu-void"},
}
ACTIONS = {"still", "walking", "taking", "lighting", "offering", "bowing", "greeting", "petting",
           "releasing", "spinning", "chanting", "woodfish", "sitting"}
COMMON = {"type", "presenceId", "seq"}
POSE = COMMON | {"x", "z", "face", "action", "stage"}
MIME = {".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
        ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp"}


def public_look(look):
    return (type(look) is dict and set(look) == set(PALETTE) | set(COLORS)
            and all(type(look[k]) is str and look[k] in values for k, values in PALETTE.items())
            and all(type(look[k]) is str and (not look[k] or re.fullmatch(r"#[a-fA-F0-9]{6}", look[k]))
                    for k in COLORS))


def bounded(n, lo, hi):
    return type(n) in (float, int) and lo <= n <= hi and math.isfinite(n)


def valid(packet):
    if (type(packet) is not dict or not COMMON.issubset(packet)
            or type(packet["presenceId"]) is not str or not UUID.fullmatch(packet["presenceId"])
            or type(packet["seq"]) is not int or not 1 <= packet["seq"] <= 9007199254740991):
        return False
    if packet["type"] == "leave":
        return set(packet) == COMMON
    return (packet["type"] == "pose" and set(packet) in (POSE, POSE | {"look"})
            and bounded(packet["x"], -48, 48) and bounded(packet["z"], -178, 60)
            and bounded(packet["face"], -3.142, 3.142)
            and type(packet["action"]) is str and packet["action"] in ACTIONS
            and packet["stage"] in ("empty", "unlit", "lit")
            and ("look" not in packet or public_look(packet["look"])))


def unique_items(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate field")
    return result


class Room:
    """One bounded snapshot per tab. No files, names, wish text, accounts or history."""

    def __init__(self):
        self.present = {}
        self.left = {}
        self.lock = Lock()

    def prune(self, now):
        # Called with lock held. A brief tombstone prevents a delayed pose reviving a departed tab.
        for key, (stamp, _, _) in tuple(self.present.items()):
            if now - stamp >= TTL:
                del self.present[key]
        for key, stamp in tuple(self.left.items()):
            if now - stamp >= TTL:
                del self.left[key]

    def exchange(self, packet, client):
        key = packet["presenceId"]
        with self.lock:
            now = monotonic()
            self.prune(now)
            old = self.present.get(key)
            if old and old[1] != client:
                return 409, []
            if packet["type"] == "leave":
                if not old or packet["seq"] >= old[2]["seq"]:
                    self.present.pop(key, None)
                    if len(self.left) >= ROOM_SIZE * 8:
                        del self.left[next(iter(self.left))]
                    self.left[key] = now
                return 200, []
            if key in self.left:
                return 409, []
            if not old and len(self.present) >= ROOM_SIZE:
                return 429, []
            if not old or packet["seq"] > old[2]["seq"]:
                self.present[key] = (now, client, packet)
            return 200, [p for k, (_, _, p) in self.present.items() if k != key]


def read_dist(root):
    # Load a fixed snapshot once. Incoming URLs are never resolved as filesystem paths.
    index = root / "index.html"
    assets = root / "assets"
    if any(p.is_symlink() for p in (root, index, assets)) or not index.is_file() or not assets.is_dir():
        raise ValueError("Expected a regular dist/index.html and dist/assets")
    html = index.read_text(encoding="utf-8")
    if html.count("connect-src 'none'") != 1 or html.count("<head>") != 1:
        raise ValueError("Unexpected offline document")
    html = html.replace("connect-src 'none'", "connect-src 'self'")
    html = html.replace("<head>", '<head>\n    <meta name="yonghe-room" content="lan">')
    item = ("text/html; charset=utf-8", html.encode("utf-8"))
    files = {"/": item, "/index.html": item}
    arrival = root / "arrival.jpg"
    if not arrival.is_symlink() and arrival.is_file():
        files["/arrival.jpg"] = ("image/jpeg", arrival.read_bytes())
    for asset in assets.iterdir():
        if (asset.suffix in MIME and re.fullmatch(r"[a-zA-Z0-9_-]+-[a-zA-Z0-9_-]{6,}\.[a-z0-9]+", asset.name)
                and not asset.is_symlink() and asset.is_file()):
            files["/assets/" + asset.name] = (MIME[asset.suffix], asset.read_bytes())
    if any("/assets/" + part not in files for part in re.findall(r'(?:src|href)="\./assets/([^"]+)"', html)):
        raise ValueError("Incomplete dist assets")
    return files


class Handler(BaseHTTPRequestHandler):
    server_version = "Echo"
    sys_version = ""

    def log_message(self, *args):
        pass

    def reply(self, status, mime="text/plain; charset=utf-8", body=b""):
        self.send_response(status)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'; connect-src 'self'")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def from_room(self, posting=False):
        if self.headers.get_all("Host", []) != [self.server.authority]:
            return False
        origins = self.headers.get_all("Origin", [])
        if posting or origins:
            return origins == ["http://" + self.server.authority]
        return True

    def do_GET(self):
        if not self.from_room():
            return self.reply(403)
        resource = self.server.files.get(self.path)
        if not resource:
            return self.reply(404)
        self.reply(200, *resource)

    do_HEAD = do_GET

    def do_POST(self):
        if self.path != "/room/pose":
            return self.reply(404)
        if not self.from_room(posting=True):
            return self.reply(403)
        if self.headers.get_all("Content-Type") != ["application/json"] or "Transfer-Encoding" in self.headers:
            return self.reply(415)
        lengths = self.headers.get_all("Content-Length", [])
        if len(lengths) != 1 or not re.fullmatch(r"[0-9]{1,4}", lengths[0]) or not 0 < int(lengths[0]) <= MAX_BYTES:
            return self.reply(413)
        try:
            body = self.rfile.read(int(lengths[0]))
            if len(body) != int(lengths[0]):
                return self.reply(400)
            data = json.loads(body.decode("utf-8"), object_pairs_hook=unique_items)
        except (ValueError, RecursionError):
            return self.reply(400)
        if not valid(data):
            return self.reply(400)
        status, rows = self.server.room.exchange(data, self.client_address[0])
        self.reply(status, "application/json", json.dumps(rows, separators=(",", ":")).encode("ascii"))


class Server(ThreadingHTTPServer):
    daemon_threads = True
    # Eight browsers can open six asset connections each, alongside pose updates.
    request_queue_size = ROOM_SIZE * 8

    def __init__(self, interface, port, files):
        self.address = interface
        self.files = files
        self.room = Room()
        self.workers = BoundedSemaphore(24)
        super().__init__((str(interface.ip), port), Handler)
        self.authority = "{}:{}".format(*self.server_address)

    def server_bind(self):
        # The interface is a numeric address. Avoid HTTPServer's reverse DNS lookup.
        TCPServer.server_bind(self)

    def verify_request(self, request, client_address):
        request.settimeout(3)
        return IPv4Address(client_address[0]) in self.address.network

    def process_request(self, request, client_address):
        # Do not drop a script just because another image is still being
        # sent. Keep the same worker bound and wait briefly for a free slot.
        if not self.workers.acquire(timeout=1):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, client_address)
        except BaseException:
            self.workers.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.workers.release()

    def handle_error(self, request, client_address):
        # Disconnects and malformed requests must never produce address-bearing logs.
        pass

    def service_actions(self):
        with self.room.lock:
            self.room.prune(monotonic())


def private_interface(name):
    # Only select one active Wi-Fi/Ethernet interface on this Mac. No wildcard or tunnel binding.
    for iface in ([name] if name else ["en%d" % n for n in range(8)]):
        if not re.fullmatch(r"en[0-9]{1,2}", iface):
            raise ValueError("Use a physical interface such as en0")
        details = subprocess.run(["/sbin/ifconfig", iface], capture_output=True, text=True, timeout=3)
        if details.returncode or "status: active" not in details.stdout:
            continue
        for addr, mask in re.findall(r"\binet ([0-9.]+) netmask (0x[0-9a-fA-F]+)", details.stdout):
            candidate = IPv4Interface((addr, str(IPv4Address(int(mask, 16)))))
            if any(candidate.network.subnet_of(private) for private in PRIVATE_NETWORKS):
                return candidate
    raise ValueError("No active private Wi-Fi or Ethernet IPv4 subnet. Try the offline launcher.")


def main():
    parser = argparse.ArgumentParser(description="Echoes of Yonghe | trusted private LAN only")
    parser.add_argument("--test-loopback", action="store_true", help="Use loopback only. Never open Chrome.")
    parser.add_argument("--no-open", action="store_true")
    parser.add_argument("--interface", help="Physical interface, e.g. en0")
    parser.add_argument("--port", type=int, default=8836)
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535 and not (args.test_loopback and args.port == 0):
        parser.error("Use a port between 1024 and 65535")
    try:
        iface = IPv4Interface("127.0.0.1/32") if args.test_loopback else private_interface(args.interface)
        files = read_dist(Path(__file__).resolve().parent / "dist")
        server = Server(iface, args.port, files)
    except (OSError, ValueError, subprocess.TimeoutExpired):
        print("Could not start. Check dist, the private LAN adapter and port availability.", file=sys.stderr)
        return 1
    url = "http://" + server.authority + "/"
    print("Echoes of Yonghe  |  Trusted LAN only. No sign-in or encryption.", flush=True)
    print("Anyone on this subnet with the link can join. Do not forward the port.")
    print("Only temporary avatars and gestures are exchanged. Close with Ctrl+C.")
    print("Room: " + url, flush=True)
    if not args.test_loopback and not args.no_open and sys.platform == "darwin":
        subprocess.Popen(["/usr/bin/open", "-na", "Google Chrome", "--args", "--new-window", url])
    signal.signal(signal.SIGTERM, signal.default_int_handler)
    try:
        server.serve_forever(poll_interval=0.5)
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
