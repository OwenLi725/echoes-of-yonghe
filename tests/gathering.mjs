// node tests/gathering.mjs [--full [--staggered] [--album]] [--group] [--package] [folder containing dist/ and 同網同遊.command]
// Four or eight independent Chrome profiles. No debug bridge, simulated packets or public bind.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright";

const root = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const full = args[0] === "--full";
if (full) args.shift();
const staggered = full && args[0] === "--staggered";
if (staggered) args.shift();
const album = full && args[0] === "--album";
const captures = process.env.YONGHE_ALBUM || join(root,"screenshots/實機畫面");
if (album) {
  args.shift();
  mkdirSync(captures, {recursive:true});
}
const groupPhoto = args[0] === "--group";
if (groupPhoto) args.shift();
const seats = full ? 8 : 4;
if (args[0] === "--package") {
  args.shift();
  assert.equal(args.length, 1, "Provide a package folder");
}
assert.ok(args.length <= 1);
const folder = args.length ? resolve(args[0]) : root;
const launcher = "同網同遊.command";
const index = join(folder, "dist", "index.html");
const original = readFileSync(index);
assert.ok(original.includes("connect-src 'none'") && !original.includes("yonghe-room"));
assert.ok(readFileSync(join(root, launcher)).equals(readFileSync(join(folder, launcher))),
  "Use the checked-in loopback-capable launcher");
const phrase = "愿秋日再相逢 GatheringTest6429";
const errors = new Set();
const totals = { poses: 0, replies: 0, nameplates: 0, leaves: 0 };
const clients = [];
const relay = spawn("python3", [join(folder, launcher), "--test-loopback", "--port", "0", "--no-open"],
  { stdio: ["ignore", "pipe", "pipe"] });
let browser;
let origin;
const stop = () => { if (relay.exitCode === null && !relay.killed) relay.kill("SIGTERM"); };
process.once("exit", stop);

function listen() {
  return new Promise((resolveUrl, reject) => {
    const timer = setTimeout(() => reject(new Error("Loopback startup timed out")), 12000);
    const fail = () => { clearTimeout(timer); reject(new Error("Loopback startup failed")); };
    relay.once("exit", fail);
    relay.once("error", fail);
    relay.stderr.on("data", () => errors.add("Unexpected relay stderr"));
    let buffer = "";
    relay.stdout.on("data", chunk => {
      buffer += chunk.toString();
      const match = buffer.match(/^Room: (http:\/\/127\.0\.0\.1:\d+)\/$/m);
      if (match) { clearTimeout(timer); resolveUrl(match[1]); }
    });
  });
}

async function until(check, message, duration = 16000) {
  const deadline = Date.now() + duration;
  while (Date.now() < deadline) {
    assert.deepEqual([...errors], []);
    if (await check()) return;
    await sleep(60);
  }
  throw new Error("Timed out: " + message);
}

const sameKeys = (object, names) =>
  object && Object.keys(object).sort().join(" ") === names.split(" ").sort().join(" ");
function checkPacket(row) {
  if (!row || JSON.stringify(row).includes("GatheringTest6429")) return false;
  if (row.type === "leave") return sameKeys(row, "type presenceId seq");
  return row.type === "pose" &&
    sameKeys(row, "type presenceId seq x z face action stage look") &&
    sameKeys(row.look, "body hairStyle hairColor outfit outfitColor expression skinTone braceletColor pouchColor talismanColor aura") &&
    [row.x, row.z, row.face, row.seq].every(Number.isFinite);
}

async function joinRoom(browser) {
  const start = Date.now();
  const context = await browser.newContext({
    locale: "zh-CN", viewport: { width: 1000, height: 660 }, deviceScaleFactor: 1, serviceWorkers: "block",
  });
  context.setDefaultTimeout(18000);
  const client = { context, own: null, last: new Map(), received: 0, walks: new Set(), virtual: 12, departing: false };
  const joined = clients.push(client);
  await context.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    const raw = req.postData() ?? "";
    const safe = url.origin === origin && !url.search && !url.hash &&
      !raw.includes("GatheringTest6429") && !JSON.stringify(req.headers()).includes("GatheringTest6429");
    if (safe && req.method() === "GET" && !raw &&
        /^\/(assets\/[\w.-]+|arrival\.jpg)?$/.test(url.pathname)) return route.continue();
    if (safe && req.method() === "POST" && url.pathname === "/room/pose") {
      try {
        const packet = JSON.parse(raw);
        if (checkPacket(packet)) {
          if (packet.type === "pose") { client.own = packet; totals.poses++; }
          else totals.leaves++;
          return route.continue();
        }
      } catch { /* Unexpected body, never print it. */ }
    }
    errors.add("Unexpected request or non-public packet");
    return route.abort();
  });
  await context.routeWebSocket("**/*", socket => {
    errors.add("Unexpected socket");
    void socket.close();
  });
  const p = client.page = await context.newPage();
  client.counter = p.getByTestId("hud-copresence-btn");
  p.on("console", m => { if (m.type() === "error") errors.add("Console error"); });
  p.on("crash", () => errors.add("Page crashed"));
  p.on("pageerror", () => errors.add("Page exception"));
  p.on("response", async response => {
    if (!response.ok()) { errors.add("HTTP " + response.status()); return; }
    if (response.request().method() !== "POST") return;
    let rows;
    try { rows = await response.json(); }
    catch {
      // The room cancels its one pending poll when a player leaves.
      if (!client.departing) errors.add("Unreadable room response");
      return;
    }
    if (!Array.isArray(rows) || rows.some(row => !checkPacket(row) || row.type !== "pose")) {
      errors.add("Room response contains unexpected data");
      return;
    }
    if (client.departing) return;
    client.last = new Map(rows.map(row => [row.presenceId, row]));
    for (const row of rows) if (row.action === "walking") client.walks.add(row.presenceId);
    client.received++;
    totals.replies++;
  });
  await p.goto(origin + "/", { waitUntil: "domcontentloaded" });
  // In this stress case the eighth context boots while seven others are
  // drawing on the same GPU. Record each launch separately.
  await p.locator("#arrival").waitFor({ state: "detached", timeout: staggered ? 35000 : 18000 });
  await client.counter.waitFor();
  assert.equal(await p.locator('meta[name="yonghe-room"]').getAttribute("content"), "lan");
  console.log("Ready", joined, Date.now()-start, "ms");
  return client;
}

// Cross-check the visible real-player count against the exact set of anonymous
// profile IDs reaching each browser, independently of the virtual walker count.
async function checkGroup(group) {
  const expected = group.length - 1;
  await until(async () => {
    if (!group.every(c => c.own) || new Set(group.map(c => c.own.presenceId)).size !== group.length) return false;
    for (const c of group) {
      if (c.last.size !== expected || !group.every(o => o === c || c.last.has(o.own.presenceId))) return false;
      if ((await c.counter.innerText()).trim() !== "同游 " + expected) return false;
      const title = await c.counter.getAttribute("title");
      const prefix = `虚拟访客 ${c.virtual} · 其他玩家 ${expected} · 本次游名 `;
      if (!title?.startsWith(prefix)) return false;
      c.alias = title.slice(prefix.length);
      if (!/^[\u3400-\u9fff]{2}$/.test(c.alias)) return false;
    }
    return new Set(group.map(c => c.alias)).size === group.length;
  }, "roster and HUD for " + group.length + " profiles");
}

// Use only the regular walking keys. Move each visitor clear of the shared
// spawn, but stay inside the distance at which the game displays names.
async function walkToX(c, target) {
  for (let i = 0; i < 6; i++) {
    const dx = target - c.own.x;
    if (Math.abs(dx) <= .45) return;
    const key = dx > 0 ? "d" : "a";
    const before = c.own.seq;
    await c.page.keyboard.down(key);
    // Account for braking and reversing before measuring the next key press.
    try { await sleep(Math.max(79, Math.min(714, Math.round(Math.abs(dx) * 195)))); }
    finally { await c.page.keyboard.up(key); }
    await until(() => c.own.seq > before && c.own.action === "still", "walking key release");
  }
  assert.ok(Math.abs(target - c.own.x) < .7, "Visitor did not reach the gathering point");
}

async function seeWalker(mover) {
  const id = mover.own.presenceId;
  const others = clients.filter(c => c !== mover);
  const startX = mover.own.x;
  // Both crossings must work independently, including from behind a
  // taller person. No second-side retry can conceal a missed observer.
  for (const offset of [3.1, -3.1]) {
    const seen = new Set();
    for(const c of others)c.walks.delete(id);
    // Watch while the person is walking. Waiting for the slowest observer
    // and the final key release first could miss the 2.6 second priority
    // window on a faster screen. Each viewer must also receive the pose.
    const direction = Math.sign(offset);
    const follow = async c => {
      await until(() => direction * ((c.last.get(id)?.x ?? startX) - startX) > 1.2, "movement on the correct side");
      const label = c.page.locator(".ys-peer-tag.is-calling:visible").filter({ hasText: "同行 · " + mover.alias });
      try { await label.first().waitFor({ state: "visible", timeout: 2200 }); seen.add(c); }
      catch {
        const remote = c.last.get(id);
        console.log("Missed tag", clients.indexOf(c), "watching", clients.indexOf(mover), "side", direction,
          "walk action received", c.walks.has(id), "separation", remote && Math.hypot(remote.x-c.own.x, remote.z-c.own.z),
          "on-screen tags", await c.page.locator(".ys-peer-tag:visible").count());
      }
    };
    await Promise.all([walkToX(mover, startX + offset), ...others.map(follow)]);
    await until(() => others.every(c => direction * ((c.last.get(id)?.x ?? startX) - startX) > 2),
      "remote movement delivered");
    assert.equal(seen.size, others.length, "Each observer should see the moving visitor's nameplate");
    assert.ok(others.every(c => c.walks.has(id)), "Walking action should reach all observers");
    totals.nameplates += seen.size;
  }
  await walkToX(mover, startX);
  await until(() => others.every(c => Math.abs((c.last.get(id)?.x ?? Infinity) - startX) < .8),
    "return to gathering point");
}

async function openGatheringMap(host) {
  await host.page.getByTestId("hud-map-btn").click();
  const party = host.page.locator(".ys-meet");
  await party.waitFor();
  assert.equal(await party.locator("button").count(), seats - 1);
  assert.equal(await party.locator("strong").innerText(), "本次游名 · " + host.alias);
  for (const guest of clients.filter(c => c !== host)) {
    assert.equal(await party.getByRole("button", { name: "去找" + guest.alias }).count(), 1);
  }
  return party;
}

async function meetVisitor(host, guest) {
  await walkToX(guest, 5.6);
  await walkToX(host, -4.1);
  await until(() => host.last.get(guest.own.presenceId)?.x > 5, "target for map walk");
  const party = await openGatheringMap(host);
  if (process.argv.includes("--package") && full) {
    await host.page.waitForTimeout(350);
    await host.page.screenshot({ path: join(root, "screenshots/eight-map.png") });
  }
  const before = host.own.x;
  await party.getByRole("button", { name: "去找" + guest.alias }).click();
  await until(() => host.own.action === "walking" && host.own.x > before + .25, "meeting walk started");
  const distance = () => Math.hypot(host.own.x - guest.own.x, host.own.z - guest.own.z);
  await until(() => host.own.action === "still" && distance() < 2.25, "reached companion");
  assert(distance() > 1.15, "stop beside the other visitor");
  console.log("PASS  Choose companion on map, walk over and stop", distance().toFixed(2), "m away");
}

async function sittingWithFriends(host) {
  const page = host.page;
  const back = page.getByTestId("pond-back-btn");
  if (await back.isVisible()) await back.click();
  await checkGroup(clients);
  await openGatheringMap(host);
  await page.getByTestId("map-group").click();
  const panel = page.locator(".gp-photo[open]");
  const ready = () => panel.locator("canvas[data-ready]").waitFor();
  await ready();
  const companions = clients.filter(c => c !== host);
  const visitors = panel.locator("[data-seat][aria-pressed=true]");
  assert.equal(await visitors.count(), seats - 1);
  const names = await visitors.allInnerTexts();
  for (const guest of companions) {
    assert.ok(names.includes(guest.alias), "the local cast matches the current guests");
  }
  assert.equal((await panel.innerText()).includes(phrase), false);
  const publicPose = c => [c.own.x, c.own.z, c.own.action, c.own.look];
  const before = clients.map(publicPose), counts = clients.map(c => c.received);
  await panel.locator('[data-place="0"]').click();
  await panel.locator('[data-pose="1"]').click();
  await ready();
  await until(() => clients.every((c, i) => c.received >= counts[i] + 3), "live traffic during portrait");
  await checkGroup(clients);
  assert.deepEqual(clients.map(publicPose), before, "the sitting must not move any player or send gestures");
  // Inspect the text painted on the final card in this page only.
  // Never log a wish, the aliases or the picture's raw bytes.
  await page.evaluate(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const paint = proto.fillText;
    window.printedLines = [];
    proto.fillText = function(line, ...args) {
      if (this.canvas.width === 2648 && this.canvas.height === 2060) window.printedLines.push(line);
      return paint.call(this, line, ...args);
    };
    window.restoreLetters = () => { proto.fillText = paint; };
  });
  const [picture] = await Promise.all([page.waitForEvent("download"), panel.locator(".gp-save").click()]);
  assert.equal(await picture.failure(), null);
  const card = readFileSync(await picture.path());
  assert.deepEqual([card.readUInt32BE(16), card.readUInt32BE(20)], [2648, 2060]);
  const privateText = [phrase, ...clients.map(c => c.alias)];
  const lines = await page.evaluate(() => { window.restoreLetters(); return window.printedLines.join(""); });
  assert(lines.includes("庭前合影"));
  assert(!privateText.some(text => lines.includes(text) || picture.suggestedFilename().includes(text)));
  if (album) {
    await picture.saveAs(join(captures,"32 八人春遊.png"));
    const jpeg = await page.evaluate(async data => {
      const photo = new Image();
      photo.src = "data:image/png;base64," + data;
      await photo.decode();
      const c = document.createElement("canvas");
      c.width = photo.naturalWidth;
      c.height = photo.naturalHeight;
      c.getContext("2d").drawImage(photo, 0, 0);
      return c.toDataURL("image/jpeg", .975).split(",")[1];
    }, card.toString("base64"));
    writeFileSync(join(captures,"32 八人春遊.jpg"),Buffer.from(jpeg,"base64"));
  }
  await panel.locator(".gp-close").click();
  await panel.waitFor({state:"detached"});
  await checkGroup(clients);
  console.log("PASS ", seats, "independent guests on the map and in a private card, no aliases, no wishes or public pose changes");
}

async function openBook(c) {
  await c.page.getByTestId("hud-journal-btn").click();
  const dialog = c.page.locator("dialog[open]");
  await dialog.getByRole("button", { name: /心愿与锦鲤/ }).click();
  await dialog.getByText(/私密心愿簿/).waitFor();
  return dialog;
}

async function privateWish(writer) {
  const p = writer.page;
  await p.getByRole("button", { name: "去许愿池" }).click();
  await p.getByTestId("pond-wish-btn").click();
  const dialog = p.locator("dialog[open]");
  await dialog.getByRole("textbox", { name: /写下此刻心愿/ }).fill(phrase);
  await dialog.getByTestId("wish-submit-btn").click();
  await dialog.waitFor({ state: "hidden" });
  await p.getByText(/莲灯入水/).waitFor();
  const counts = clients.map(c => c.received);
  await until(() => clients.every((c, i) => c.received >= counts[i] + 4),
    "real room traffic after private wish");
  await checkGroup(clients);
  for (const c of clients) {
    const book = await openBook(c);
    const text = await book.innerText();
    assert.equal(text.includes(phrase), c === writer, "Wish must be confined to its author's profile");
    if (c !== writer) assert.ok(text.includes("愿簿还是空的"));
    await book.getByRole("button", { name: "关闭", exact: true }).click();
    await book.waitFor({ state: "hidden" });
  }
}

try {
  origin = await listen();
  browser = await chromium.launch({
    channel:"chrome",headless:true,
    args:process.platform==="darwin"?["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]
  });
  // Exercise concurrent arrivals for the full house and staggered joins
  // for the smaller group. All visitors use unmodified player controls.
  if (full && !staggered) await Promise.all(Array.from({ length: seats }, () => joinRoom(browser)));
  else for(let i=0;i<seats;i++)await joinRoom(browser);
  await checkGroup(clients);
  await until(() => new Set(clients.map(c => JSON.stringify(c.own.look))).size === seats &&
    clients.every(c => clients.every(o => o === c ||
      JSON.stringify(c.last.get(o.own.presenceId)?.look) === JSON.stringify(o.own.look))), "distinct outfits on every screen");
  const initialLooks = clients.map(c => JSON.stringify(c.own.look));
  console.log("PASS ", seats, "different starting appearances and matching ephemeral names");
  if (album || process.argv.includes("--package")) {
    mkdirSync(join(root,"screenshots"),{recursive:true});
    await clients[0].page.setViewportSize({width:1440,height:900});
    await sleep(album ? 3740 : 1200);
    if (album) await clients[0].page.screenshot({ path:join(captures,"15 八人同遊.jpg"),quality:95 });
    await clients[0].page.screenshot({ path: join(root, full ? "screenshots/eight-arrivals.png" : "screenshots/four-arrivals.png") });
  }
  for (const mover of clients) await seeWalker(mover);
  console.log("PASS ", seats, "independent visitors,", totals.nameplates, "directed nameplate and movement checks");
  await meetVisitor(clients[0], clients[1]);
  if(full){
    // Co-presence at the same altar must not merge personal lamp progress.
    await Promise.all(clients.map(async c=>{
      await c.page.locator("#inspect-bronzes").click();
      await c.page.locator(".bv-oil").click();
      await c.page.locator(".bo-ready").waitFor({state:"attached"});
    }));
    await clients[0].page.locator(".bo-next").click();
    await clients[0].page.locator('.bo-row[aria-busy="false"]').waitFor({state:"attached"});
    const counts=clients.map(c=>c.received);
    await until(()=>clients.every((c,i)=>c.received>counts[i]+2&&c.own.z<-30),"room updates during altar inspection");
    await Promise.all(clients.map(async(c,i)=>{
      assert.equal(await c.page.locator('.bo-light[aria-disabled="true"]').count(),i===0?3:2);
      await c.page.keyboard.press("Escape");
      await c.page.locator(".bv-back").click();
    }));
    await checkGroup(clients);
    if (album || process.argv.includes("--package")) {
      await sleep(album ? 4350 : 1250);
      if (album) await clients[0].page.screenshot({ path:join(captures,"16 正殿會合.jpg"),quality:95 });
      await clients[0].page.screenshot({ path: join(root, "screenshots/eight-hall.png") });
    }
    console.log("PASS  All eight in the main hall, room still active, lamp progress isolated");
  }

  const visitor = clients.at(-1);
  const others = clients.slice(0, -1);
  await visitor.counter.click();
  visitor.virtual = 24;
  await checkGroup(clients);
  visitor.departing = true;
  await visitor.counter.click();
  await checkGroup(others);
  assert.equal((await visitor.counter.innerText()).trim(), "独行");
  const oldId = visitor.own.presenceId;
  visitor.departing = false;
  visitor.virtual = 12;
  await visitor.counter.click();
  await until(() => visitor.own.presenceId !== oldId, "new anonymous identity after returning");
  await checkGroup(clients);
  assert.deepEqual(clients.map(c => JSON.stringify(c.own.look)), initialLooks);
  console.log("PASS  Changing 12 to 24 simulated walkers kept the player count separate. Solo and return worked.");

  await privateWish(clients[0]);
  console.log("PASS  Wish present only in its author's journal during ongoing LAN-mode exchanges");
  if (groupPhoto) await sittingWithFriends(clients[0]);
  const staleMap = await openGatheringMap(clients[0]);
  const leaving = visitor.alias;
  visitor.departing = true;
  await visitor.page.goto("about:blank");
  await checkGroup(others);
  await staleMap.getByRole("button", { name: "去找" + leaving }).click();
  await clients[0].page.getByText("对方已离开庭院。").waitFor();
  console.log("PASS  Departed visitor removed and stale map action handled");
  for (const c of clients) c.departing = true;
  await Promise.all(clients.map(c => c.context.close()));
  assert.deepEqual([...errors], []);
  assert.ok(original.equals(readFileSync(index)), "Offline index must remain unchanged");
  console.log("PASS  Page exit removed exactly one visitor. Loopback only.", totals);
} finally {
  try { await browser?.close(); }
  finally { stop(); }
}
