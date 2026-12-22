"""Exercise the LAN launcher on loopback only. Add --browser for two Chrome contexts."""
import argparse
from http.client import HTTPConnection
from pathlib import Path
import json
import runpy
import subprocess
import sys
from unittest.mock import Mock, patch
from urllib.parse import urlsplit
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
LAUNCHER = ROOT / "同網同遊.command"


def check_interface():
    module = runpy.run_path(str(LAUNCHER))
    local = "inet 192.168.12.19 netmask 0xffffff00\nstatus: active"
    with patch("subprocess.run", return_value=Mock(returncode=0, stdout=local)):
        assert str(module["private_interface"](None).network) == "192.168.12.0/24"
    for invalid in ("inet 203.0.113.6 netmask 0xffffff00\nstatus: active", local.replace("active", "inactive")):
        with patch("subprocess.run", return_value=Mock(returncode=0, stdout=invalid)):
            try:
                module["private_interface"]("en0")
            except ValueError:
                continue
            raise AssertionError("Unexpected public or inactive interface")
    return module


def check_room(module):
    room = module["Room"]()
    pose = dict(type="pose", presenceId=str(uuid4()), x=0, z=47.5, face=0, seq=1, action="still", stage="empty")
    assert room.exchange(pose, "sender") == (200, [])
    assert room.exchange(dict(pose, seq=2), "other")[0] == 409
    assert room.exchange(dict(pose, seq=2, x=5), "sender") == (200, [])
    room.exchange(pose, "sender")
    probe = dict(pose, presenceId=str(uuid4()))
    status, rows = room.exchange(probe, "other")
    assert status == 200 and rows[0]["x"] == 5
    for i in range(2, module["ROOM_SIZE"]):
        assert room.exchange(dict(pose, presenceId=str(uuid4())), i)[0] == 200
    assert room.exchange(dict(pose, presenceId=str(uuid4())), "extra")[0] == 429
    room.prune(module["monotonic"]() + module["TTL"] + 0.05)
    assert not room.present
    for invalid in (dict(seq=True), dict(seq=0), dict(x=49), dict(x=float("nan")), dict(action="other"),
                    dict(stage="unknown"), dict(face=5), dict(name="unknown"), dict(look={"memo":"unpublished"})):
        assert not module["valid"](dict(pose, **invalid))
    print("Local checks passed: subnet choice, pose schema, ownership, ordering, capacity and expiry")


def check_http(url):
    loc = urlsplit(url)
    assert loc.hostname == "127.0.0.1"
    origin = "http://" + loc.netloc

    def ask(path="/room/pose", body=None, headers=None, status=200):
        conn = HTTPConnection("127.0.0.1", loc.port, timeout=4)
        post = body is not None
        h = {"Origin": origin, "Content-Type": "application/json"} if post else {}
        h.update(headers or {})
        conn.request("POST" if post else "GET", path, body=json.dumps(body) if post else None, headers=h)
        reply = conn.getresponse()
        payload = reply.read()
        assert reply.status == status, (path, reply.status, status)
        assert reply.getheader("Cache-Control") == "no-store"
        if path == "/arrival.jpg":
            assert reply.getheader("Content-Type") == "image/jpeg" and payload[:2] == b"\xff\xd8"
        conn.close()
        return payload

    page = ask("/")
    assert b"connect-src 'self'" in page and b'<meta name="yonghe-room" content="lan">' in page
    assert b"connect-src 'none'" not in page
    ask("/arrival.jpg")
    ask("/src/main.ts", status=404)
    ask("/index.html", headers={"Host": "other.invalid"}, status=403)
    pose = dict(type="pose", presenceId=str(uuid4()), x=0, z=47.5, face=0, seq=1, action="still", stage="empty")
    ask(body=pose, headers={"Origin": "http://other.invalid"}, status=403)
    ask(body=pose, headers={"Content-Type": "text/plain"}, status=415)
    ask(body=dict(pose, privateNote="untouched"), status=400)
    ask(body=dict(pose, privateNote="x" * 1200), status=413)
    assert json.loads(ask(body=pose)) == []
    second = dict(pose, presenceId=str(uuid4()))
    assert json.loads(ask(body=second)) == [pose]
    for row in (pose, second):
        ask(body=dict(type="leave", presenceId=row["presenceId"], seq=2))
        ask(body=row, status=409)
    print("HTTP passed: no-store, CSP, assets, room boundary, packet size, response and leave")


CHROME_TEST = r"""
import {chromium} from "playwright";
import assert from "node:assert/strict";
const url=process.argv[2];
const origin=new URL(url).origin;
const b=await chromium.launch({headless:true,channel:"chrome",args:["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]});
let issues=[], gestures=new Set(), coords=[],looks=0, posts=0, leaves=0, silent=false, silentPosts=0;
try {
  const pages=await Promise.all([0,1].map(async id=>{
    const c=await b.newContext({viewport:{width:1152,height:720},locale:"zh-CN"});
    const page=await c.newPage(); page.setDefaultTimeout(12000);
    page.on("pageerror",e=>issues.push("exception "+e.name));
    page.on("console",m=>{if(m.type()==="error")issues.push("console error")});
    page.on("request",r=>{
      const u=new URL(r.url());
      if(u.protocol.startsWith("http") && u.origin!==origin)issues.push("unexpected origin");
      if(r.method()!=="POST")return;
      posts++; if (silent && id === 0) silentPosts++;
      if (u.pathname!=="/room/pose")issues.push("unexpected path");
      const packet=r.postDataJSON();
      if (packet.type==="leave") { leaves++; return; }
      if (!Object.keys(packet).every(k=>["presenceId","seq","x","z","face","action","stage","look","type"].includes(k)))issues.push("unexpected key");
    });
    page.on("response",async r=>{
      if(!r.ok()) issues.push("HTTP "+r.status()+" "+new URL(r.url()).pathname);
      if(id===1 && r.request().method()==="POST" && r.ok()) {
        try {
          const body=await r.json();
          for (const peer of body) {
            gestures.add(peer.action);
            coords.push(peer.z);
            if(peer.look && Object.keys(peer.look).length===11) looks++;
          }
        } catch {}
      }
    });
    await page.goto(url); return page;
  }));
  const [p,q]=pages;
  const label=page=>page.getByTestId("hud-copresence-btn");
  const joined=async page=>page.waitForFunction(()=>document.querySelector(".ys-copresence-btn")?.textContent==="同游 1");
  await Promise.all(pages.map(joined));
  console.log("Joined across two isolated Chrome profiles");
  await p.keyboard.down("w");await p.waitForTimeout(920);await p.keyboard.up("w");
  await p.waitForTimeout(350);
  await p.getByTestId("dock-bow-btn").click();
  await p.waitForTimeout(1080);
  console.log("Peer response",Array.from(gestures),"motion",Math.max(...coords)-Math.min(...coords)>1,"appearance",looks>0);
  assert.ok(gestures.has("walking") && gestures.has("bowing") && Math.max(...coords)-Math.min(...coords)>1 && looks>0);
  await label(p).click(); await label(p).click();
  await q.waitForFunction(()=>document.querySelector(".ys-copresence-btn")?.textContent==="闲游");

  silent=true; await p.waitForTimeout(520); silent=false; assert.equal(silentPosts,0);assert.equal(await label(p).textContent(),"独行");
  assert.ok(leaves>0);
  await label(p).click(); await joined(q);await joined(p);
  console.log("Solo leaves then rejoins");
  const leftAt=performance.now(); await p.goto("about:blank"); await q.waitForFunction(()=>document.querySelector(".ys-copresence-btn")?.textContent==="闲游");
  assert.ok(performance.now()-leftAt < 4000, "leaving should remove a peer before its TTL");
  console.log("Page exit removed peer. Requests",posts,"leaves",leaves,"issues",issues.length);
  assert.deepEqual(issues,[]);
} finally { await b.close(); if(issues.length) console.error(...issues.slice(0,6)); }
"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--browser", action="store_true")
    parser.add_argument("--package", type=Path, default=ROOT, help="Optional isolated copied package")
    args = parser.parse_args()
    check_room(check_interface())
    source = args.package / "dist/index.html"
    original = source.read_bytes()
    assert b"connect-src 'none'" in original and b"yonghe-room" not in original
    launcher = args.package / LAUNCHER.name
    assert launcher.read_bytes() == LAUNCHER.read_bytes()
    proc = subprocess.Popen([sys.executable, str(launcher), "--test-loopback", "--port", "0"],
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    try:
        url = next(line.split()[1] for line in proc.stdout if line.startswith("Room: "))
        check_http(url)
        if args.browser:
            subprocess.run(["node", "--input-type=module", "-", url], input=CHROME_TEST, text=True, cwd=ROOT,
                           check=True, timeout=75)
    finally:
        proc.terminate()
        out, err = proc.communicate(timeout=6)
        assert out == "" and err == "", "The relay should produce no request logs."
    assert source.read_bytes() == original
    print("PASS: offline index unchanged. All sockets used loopback.")


if __name__ == "__main__":
    main()
