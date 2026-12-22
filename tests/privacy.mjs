// Run with the normal, offline launcher open: node tests/privacy.mjs [port]
// Browser-visible behavior only. No application probes, DB calls or persistent Chrome profiles.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const port = Number(process.argv[2] ?? 8820);
assert(Number.isInteger(port) && port > 1023 && port <= 65535);
const origin = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
  channel: "chrome", headless: true,
  args: ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"],
});
const faults = [];
const counters = { localGets: 0, uploads: 0, external: 0, sockets: 0 };
const wish = '愿 <mark>远山</mark> & "星河" 相逢';
const plain = '愿 远山 & "星河" 相逢';
const note = '重逢于 <em>桥畔</em> & 灯下';
const plainNote = '重逢于 桥畔 & 灯下';
const companionWish = "愿明年银杏叶再落满小径";
const privateWish = "愿茶亭有松风相伴";
const cancelled = "此愿暂留心底";
const mobileNote = "雨过天青，今日重逢";

async function profile(mobile) {
  const c = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    locale: "zh-CN", isMobile: mobile, hasTouch: mobile, serviceWorkers: "block",
  });
  c.setDefaultTimeout(15000);
  await c.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) counters.external++;
    else if (request.method() !== "GET" || request.postData() != null) counters.uploads++;
    else if (url.search || !/^\/(?:assets\/[A-Za-z0-9_.-]+|arrival\.jpg)?$/.test(url.pathname)) {
      faults.push("Unexpected request outside the static game files");
    } else {
      counters.localGets++;
      return route.continue();
    }
    return route.abort();
  });
  await c.routeWebSocket("**/*", socket => { counters.sockets++; void socket.close(); });
  c.on("page", page => {
    page.on("pageerror", err => faults.push("Uncaught " + err.name));
    page.on("console", msg => { if (msg.type() === "error") faults.push("Console error"); });
    page.on("response", response => {
      if (!response.ok()) faults.push("Unexpected HTTP " + response.status());
    });
  });
  return c;
}

const button = (root, name) => root.getByRole("button", { name, exact: typeof name === "string" });
// A closing dialog may be visible for a few frames behind the next one.
const modal = page => page.locator("dialog[open]");
const action = (page, target) => page.viewportSize().width === 390 ? target.tap() : target.click();
async function start(c) {
  const page = await c.newPage();
  await page.goto(origin + "/");
  await page.getByTestId("hud-journal-btn").waitFor();
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  assert.match(policy, /connect-src 'none'/);
  assert.equal(await page.locator('meta[name="yonghe-room"]').count(), 0);
  return page;
}
async function journal(page) {
  await action(page, page.getByTestId("hud-journal-btn"));
  const book = modal(page);
  await action(page, button(book, /心愿与锦鲤/));
  await book.getByText(/私密心愿簿/).waitFor();
  return book;
}
async function reopen(page) {
  await page.reload();
  return journal(page);
}
async function compose(page, text, cancel = false) {
  const dialog = modal(page);
  await dialog.getByRole("textbox", { name: /写下此刻心愿/ }).fill(text);
  await action(page, button(dialog, "翠玉青莲"));
  await action(page, button(dialog, cancel ? "暂不放灯" : "放灯"));
  await dialog.waitFor({ state: "hidden" });
  if (!cancel) await page.getByText(/莲灯入水/).waitFor();
  assert.equal((await page.locator("body").innerText()).includes(text === wish ? plain : text), false,
    "The public scene should not show the typed text");
}
async function checkBook(book, included, excluded) {
  const visible = await book.innerText();
  for (const text of included) assert.ok(visible.includes(text), "Expected journal text missing: " + text);
  for (const text of excluded) assert.ok(!visible.includes(text), "Unexpected journal text: " + text);
  assert.equal(await book.locator("mark, em").count(), 0, "Harmless formatting must not become markup");
}

try {
  const author = await profile(false);
  const a = await start(author);
  await action(a, button(a, "去许愿池"));
  await action(a, a.getByTestId("pond-wish-btn"));
  await compose(a, cancelled, true);
  await action(a, a.getByTestId("pond-wish-btn"));
  await compose(a, wish);
  let book = await reopen(a);
  await checkBook(book, [plain], [cancelled, privateWish, "<mark>"]);
  console.log("PASS  Cancel, jade lotus, reload, plain-text rendering");

  // Keep one old, same-profile view open while recording the follow-up.
  const companion = await start(author);
  const earlier = await journal(companion);
  await checkBook(earlier, [plain], [plainNote]);
  await action(a, button(book, "写下还愿感言"));
  await book.getByRole("textbox", { name: "还愿感言" }).fill(note);
  await action(a, button(book, "记入愿簿"));
  await book.waitFor({ state: "hidden" });
  book = await reopen(a);
  await checkBook(book, [plain, plainNote], ["<em>"]);
  await action(companion, button(earlier, /放流新莲灯/));
  await compose(companion, companionWish);
  await companion.close();
  book = await reopen(a);
  await checkBook(book, [plain, plainNote, companionWish], [cancelled, privateWish]);
  console.log("PASS  Return note and second wish retained across concurrent tabs");

  const independent = await profile(true);
  const b = await start(independent);
  let otherBook = await journal(b);
  await checkBook(otherBook, ["愿簿还是空的"], [plain, plainNote, companionWish]);
  await action(b, button(otherBook, /放流新莲灯/));
  await compose(b, privateWish);
  otherBook = await reopen(b);
  await checkBook(otherBook, [privateWish], [plain, plainNote, companionWish]);
  // Reload as soon as the app acknowledges the action by closing the editor.
  // Deliberately no extra grace period for a deferred world-state save.
  await action(b, button(otherBook, "写下还愿感言"));
  await otherBook.getByRole("textbox", { name: "还愿感言" }).fill(mobileNote);
  await action(b, button(otherBook, "记入愿簿"));
  await otherBook.waitFor({ state: "hidden" });
  otherBook = await reopen(b);
  await checkBook(otherBook, [privateWish, mobileNote], [plain, plainNote, companionWish]);
  await action(b, button(otherBook, /化孔明灯升空/));
  await otherBook.waitFor({ state: "hidden" });
  otherBook = await reopen(b);
  await checkBook(otherBook, [privateWish, mobileNote, "已化孔明灯升空"], [plain, plainNote, companionWish]);
  console.log("PASS  Immediate refresh on dialog closure after touch follow-up and lantern ascension");
  book = await reopen(a);
  await checkBook(book, [plain, plainNote, companionWish], [privateWish, mobileNote]);
  console.log("PASS  Independent 390×844 touch profile, two-way isolation after reload");

  await independent.close();
  await author.close();
  assert.ok(counters.localGets > 0);
  assert.equal(counters.external + counters.uploads + counters.sockets, 0);
  assert.deepEqual(faults, []);
  console.log("PASS  Offline CSP, only static local requests", counters);
} finally {
  await browser.close();
}
