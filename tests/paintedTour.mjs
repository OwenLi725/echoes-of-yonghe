// Count frames Chrome emits from the real game canvas in a normal, hands-off
// visit. This complements animation callback timings. Nothing is recorded.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.argv[2] || "http://127.0.0.1:8820/");
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.protocol, "http:");
base.search = "?hall=three";
const browser = await chromium.launch({
  channel: "chrome", headless: true,
  args: process.platform === "darwin" ? ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"] : [],
});

try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1,
    locale: "zh-CN", reducedMotion: "no-preference",
  });
  const faults = [];
  page.on("pageerror", error => faults.push(error.message.slice(0, 150)));
  page.on("crash", () => faults.push("renderer crash"));
  await page.goto(base.href);
  await page.locator("#arrival").waitFor({ state: "detached" });
  const view = page.locator("#bronze-view");
  await page.locator(".bv-tour").waitFor();
  await page.evaluate(async () => {
    const canvas = document.querySelector("#ys-canvas");
    const [track] = canvas.captureStream(60).getVideoTracks();
    const reader = new MediaStreamTrackProcessor({ track, maxBufferSize: 4 }).readable.getReader();
    const title = document.querySelector(".qv-caption");
    const controls = document.querySelector("#bronze-view");
    const captions = new Set(), times = [], sizes = new Set();
    const observer = new MutationObserver(() => {
      if (title.textContent.trim()) captions.add(title.textContent.trim());
    });
    observer.observe(title, { childList: true, subtree: true, characterData: true });
    const inspect = frame => {
      if (controls.dataset.tour === "true") {
        times.push(frame.timestamp / 1000);
        sizes.add(frame.displayWidth + "x" + frame.displayHeight);
      }
      frame.close();
    };
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("Chrome emitted no canvas frames")), 8000);
    });
    const first = await Promise.race([reader.read(), timeout]).finally(() => clearTimeout(timer));
    if (first.done) throw new Error("Canvas capture ended before the tour");
    inspect(first.value);
    const pump = (async () => {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        inspect(value);
      }
    })();
    window.endTourSample = async () => {
      observer.disconnect();
      await reader.cancel();
      track.stop();
      await pump;
      const ms = times.at(-1) - times[0];
      const gaps = times.slice(1).map((n, i) => n - times[i]).sort((a, b) => a - b);
      const round = n => Math.round(n * 10) / 10;
      return {
        seconds: round(ms / 1000), frames: times.length, fps: round(gaps.length * 1000 / ms),
        p95: round(gaps[Math.floor(.95 * gaps.length)]), worst: round(gaps.at(-1)),
        over50: gaps.filter(g => g > 50).length, sizes: [...sizes], captions: captions.size,
      };
    };
  });
  await page.keyboard.press("z");
  await page.locator('#bronze-view[data-tour="true"]').waitFor();
  await page.locator('#bronze-view[data-tour="false"]').waitFor({ timeout: 66000 });
  const sample = await page.evaluate(() => window.endTourSample());
  console.log(JSON.stringify({ ...sample, faults }));
  assert.deepEqual(faults, []);
  assert.ok(await view.isVisible(), "the camera returns to the hall");
  assert.ok(sample.captions >= 3, "all three figures were introduced");
  assert.ok(sample.seconds > 47 && sample.seconds < 49, "full visit");
  assert.ok(sample.fps >= 50 && sample.p95 < 34, "check capture and game pacing on this computer");
} finally {
  await browser.close();
}
