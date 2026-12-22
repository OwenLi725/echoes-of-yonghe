// Exercise the same Chrome retry path available to a visitor. Keep the
// graphics failures confined to this temporary page and its main canvas.
import { strict as assert } from "node:assert";
import { chromium } from "playwright";

const url = new URL(process.argv[2] || "http://127.0.0.1:8820/");
assert.ok(url.protocol === "file:" || url.hostname === "127.0.0.1");
url.search = "?hall=face";
const browser = await chromium.launch({ channel: "chrome", headless: true,
  args: process.platform === "darwin" ? ["--use-angle=metal", "--ignore-gpu-blocklist"] : [] });
try {
  if (url.protocol !== "file:") {
    const interrupted = await browser.newPage({ locale: "zh-CN" });
    interrupted.setDefaultTimeout(13500);
    await interrupted.route("**/assets/index-*.js", route => route.abort(), {times:1});
    await interrupted.goto(url.href);
    const retry = interrupted.locator("#arrival-retry");
    assert.equal(await retry.isVisible(), false);
    await retry.click();
    await interrupted.locator("#arrival").waitFor({ state:"detached" });
    await interrupted.locator('#bronze-view[open][data-zoomed="true"]').waitFor();
    await interrupted.close();
    console.log("PASS  Missing module, delayed native retry, original view restored");
  }
  // Force one actual compile failure, only on the initial load of this tab.
  const failed = await browser.newPage({ offline:url.protocol==="file:" });
  failed.setDefaultTimeout(12000);
  await failed.addInitScript(() => {
    if (performance.getEntriesByType("navigation")[0]?.type === "reload") return;
    const original = WebGL2RenderingContext.prototype.shaderSource;
    WebGL2RenderingContext.prototype.shaderSource = function(shader) {
      WebGL2RenderingContext.prototype.shaderSource = original;
      return original.call(this, shader, "#version 300 es\n#error simulated_missing_shader\n");
    };
  });
  await failed.goto(url.href);
  await failed.getByText(/请在 Chrome 中开启图形加速/).waitFor();
  await failed.locator("#arrival").waitFor({ state: "detached" });
  assert.equal(await failed.locator("dialog[open]").count(), 0, "No modal should mask the retry action");
  await Promise.all([failed.waitForEvent("load"), failed.getByRole("button", { name: "重新进入" }).click()]);
  await failed.locator("#arrival").waitFor({ state:"detached" });
  await failed.locator('#bronze-view[open][data-zoomed="true"]').waitFor();
  await failed.close();
  console.log("PASS  Injected compiler error, visible retry, successful next visit");
  const p = await browser.newPage({ viewport: { width: 1120, height: 768 }, offline: url.protocol === "file:" });
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", e => errors.push(e.message.slice(0, 120)));
  await p.addInitScript(() => {
    if (performance.getEntriesByType("navigation")[0]?.type === "reload") return;
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return this.id === "ys-canvas" && type.startsWith("webgl") ? null : get.call(this, type, ...options);
    };
  });
  await p.goto(url.href);
  await p.getByText(/请在 Chrome 中开启图形加速/).waitFor();
  await p.locator("#arrival").waitFor({ state: "detached" });
  await Promise.all([p.waitForEvent("load"), p.getByRole("button", { name: "重新进入" }).click()]);
  p.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); });
  await p.locator("#arrival").waitFor({ state: "detached" });
  const portrait = p.locator('#bronze-view[open][data-zoomed="true"]');
  await portrait.waitFor();
  console.log("PASS  No WebGL on entry, visible retry, reload into requested portrait");
  const lamps = p.locator('.bo-light[aria-disabled="true"]');
  await p.locator(".bv-oil").click();
  await p.locator(".bo-ready").waitFor({ state: "attached" });
  assert.equal(await lamps.count(), 2);
  await p.locator(".bo-next").click();
  await p.locator('.bo-row[aria-busy="false"]').waitFor({ state: "attached" });
  assert.equal(await lamps.count(), 3);
  await p.keyboard.press("Escape");
  await portrait.waitFor();
  const canvas = p.locator("#ys-canvas");
  const rendered = async () => {
    await p.waitForTimeout(900);
    const bytes = (await canvas.screenshot({ type: "jpeg", quality: 85 })).length;
    assert.ok(bytes > 65000, "Expected rendered detail in the main portrait");
    return bytes;
  };
  const before = await rendered();
  const cycle = await canvas.evaluate(view => new Promise((resolve, reject) => {
    const gl = view.getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_lose_context");
    if (!ext) return reject(new Error("Context loss emulation unavailable"));
    const timer = setTimeout(() => reject(new Error("Context restore timed out")), 10000);
    let lost = false;
    view.addEventListener("webglcontextlost", () => {
      lost = gl.isContextLost();
      setTimeout(() => ext.restoreContext(), 500);
    }, { once: true });
    view.addEventListener("webglcontextrestored", () => {
      clearTimeout(timer);
      resolve(lost && !gl.isContextLost());
    }, { once: true });
    ext.loseContext();
  }));
  assert.equal(cycle, true);
  await portrait.waitFor();
  const after = await rendered();
  assert.ok(after > .7 * before, "Portrait should retain its detail after restore");
  await p.locator(".bv-oil").click();
  await p.locator(".bo-ready").waitFor({ state: "attached" });
  assert.equal(await lamps.count(), 3);
  await p.locator(".bo-next").click();
  await p.locator('.bo-row[aria-busy="false"]').waitFor({ state: "attached" });
  assert.equal(await lamps.count(), 4);
  await p.reload();
  await p.locator("#arrival").waitFor({ state: "detached" });
  await portrait.waitFor();
  await p.locator(".bv-oil").click();
  await p.locator(".bo-ready").waitFor({ state: "attached" });
  assert.equal(await lamps.count(), 4);
  assert.deepEqual(errors, []);
  console.log("PASS  Simulated context loss, portrait restored, lamps lit before and after, reload", { before, after });
} finally {
  await browser.close();
}
