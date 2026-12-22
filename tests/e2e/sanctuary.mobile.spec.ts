import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CoPresenceMode, SanctuarySnapshot, TimeOfDay, WeatherType } from "../../src/types/sanctuary";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SHOT_DIR = path.resolve(__dirname, "../../screenshots");
fs.mkdirSync(SHOT_DIR, { recursive: true });

const USE_GPU = process.env.E2E_USE_GPU === "1";
const MIN_MOBILE_FPS = USE_GPU ? 30 : 8;

interface YongheSanctuaryE2EHook {
  snapshot(): SanctuarySnapshot;
  teleportTo(x: number, z: number): void;
  openPond(): void;
  closePond(): void;
  setCoPresenceMode(mode: CoPresenceMode): void;
  setAtmosphere(time: TimeOfDay, weather: WeatherType): void;
  flush(): Promise<void>;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function isAllowedOfflineUrl(url: string): boolean {
  return (
    url.startsWith("http://127.0.0.1") ||
    url.startsWith("http://localhost") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  );
}

function rectsOverlap(a: Box, b: Box, eps = 0.5): boolean {
  return (
    a.x < b.x + b.width - eps &&
    a.x + a.width > b.x + eps &&
    a.y < b.y + b.height - eps &&
    a.y + a.height > b.y + eps
  );
}

async function getSnapshot(page: Page): Promise<SanctuarySnapshot> {
  return page.evaluate(() => {
    const hook = (window as unknown as { __yongheSanctuary?: YongheSanctuaryE2EHook }).__yongheSanctuary;
    if (!hook) throw new Error("__yongheSanctuary hook is not attached");
    return hook.snapshot();
  });
}

async function closeOpenDialog(page: Page): Promise<void> {
  const openDialog = page.locator("dialog[open]");
  if ((await openDialog.count()) > 0) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(180);
  }
  if ((await openDialog.count()) > 0) {
    const closeBtn = openDialog
      .locator('button[aria-label*="close" i], button[aria-label*="关闭"], button:has-text("关闭"), button:has-text("×")')
      .first();
    if ((await closeBtn.count()) > 0 && (await closeBtn.isVisible())) {
      await closeBtn.click();
      await page.waitForTimeout(180);
    }
  }
}

test("mobile 390x844 touch HUD zero-overlap, touch joystick walk, unified pond, beads, woodfish, map & 6 screenshots", async ({ page }) => {
  const externalUrls: string[] = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedResponses: string[] = [];

  page.on("request", (req) => {
    const url = req.url();
    if (!isAllowedOfflineUrl(url)) {
      externalUrls.push(url);
    }
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("response", (res) => {
    if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
  });

  await page.goto("/?e2e=1", { waitUntil: "networkidle" });
  await page.waitForFunction(
    () => Boolean((window as unknown as { __yongheSanctuary?: YongheSanctuaryE2EHook }).__yongheSanctuary?.snapshot().entered),
    { timeout: 20_000 },
  );
  await page.waitForTimeout(450);

  const bootSnap = await getSnapshot(page);
  expect(bootSnap.entered).toBe(true);
  expect(bootSnap.localStorageLength).toBe(0);
  expect(bootSnap.flatShadedMeshCount).toBe(0);
  expect(bootSnap.drawCalls).toBeLessThanOrEqual(220);
  expect(bootSnap.unobstructedRatio).toBeGreaterThanOrEqual(0.85);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Verify zero HUD bounding-box collisions & 44x44 touch targets on 390x844
  const viewportW = 390;
  const viewportH = 844;

  const joystick = page.getByTestId("mobile-joystick");
  await expect(joystick).toBeVisible();
  const joystickBox = await joystick.boundingBox();
  expect(joystickBox).not.toBeNull();
  expect(joystickBox!.x).toBeGreaterThanOrEqual(0);
  expect(joystickBox!.y).toBeGreaterThanOrEqual(0);
  expect(joystickBox!.x + joystickBox!.width).toBeLessThanOrEqual(viewportW);
  expect(joystickBox!.y + joystickBox!.height).toBeLessThanOrEqual(viewportH);

  const topRightIds = ["hud-map-btn", "hud-journal-btn", "hud-settings-btn"] as const;
  const topRightBoxes: Box[] = [];
  for (const id of topRightIds) {
    const loc = page.getByTestId(id);
    await expect(loc).toBeVisible();
    const box = await loc.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewportW);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewportH);
    topRightBoxes.push(box!);
  }
  for (let i = 0; i < topRightBoxes.length; i += 1) {
    for (let j = i + 1; j < topRightBoxes.length; j += 1) {
      expect(rectsOverlap(topRightBoxes[i], topRightBoxes[j])).toBe(false);
    }
  }

  // Top-left pill (hud-copresence-btn and its enclosing top-left pill container) must not overlap top-right buttons
  const coPresenceBtn = page.getByTestId("hud-copresence-btn");
  await expect(coPresenceBtn).toBeVisible();
  const topLeftPillBox = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="hud-copresence-btn"]') as HTMLElement | null;
    if (!el) return null;
    let pill: HTMLElement = el;
    while (
      pill.parentElement &&
      pill.parentElement !== document.body &&
      !pill.parentElement.querySelector('[data-testid="hud-map-btn"]')
    ) {
      pill = pill.parentElement;
    }
    const r = pill.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  expect(topLeftPillBox).not.toBeNull();
  expect(topLeftPillBox!.x).toBeGreaterThanOrEqual(0);
  expect(topLeftPillBox!.x + topLeftPillBox!.width).toBeLessThanOrEqual(viewportW);
  expect(topLeftPillBox!.height).toBeLessThanOrEqual(64);
  for (const trBox of topRightBoxes) {
    expect(rectsOverlap(topLeftPillBox!, trBox)).toBe(false);
  }

  // Bottom dock buttons must not overlap mobile-joystick or each other, and fit in 390px
  const dockIds = ["dock-greet-btn", "dock-bow-btn", "dock-woodfish-btn", "dock-beads-btn", "dock-blessing-btn"] as const;
  const dockBoxes: Box[] = [];
  for (const id of dockIds) {
    const loc = page.getByTestId(id);
    await expect(loc).toBeVisible();
    const box = await loc.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewportW);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewportH);
    expect(rectsOverlap(joystickBox!, box!)).toBe(false);
    dockBoxes.push(box!);
  }
  for (let i = 0; i < dockBoxes.length; i += 1) {
    for (let j = i + 1; j < dockBoxes.length; j += 1) {
      expect(rectsOverlap(dockBoxes[i], dockBoxes[j])).toBe(false);
    }
  }

  // 13: Mobile landing screenshot
  await page.screenshot({ path: path.join(SHOT_DIR, "13_mobile_landing.png") });

  // Mobile touch drag on mobile-joystick moves playerWorldPos & measure FPS
  const startPos = { ...bootSnap.playerWorldPos };
  const joyCx = joystickBox!.x + joystickBox!.width / 2;
  const joyCy = joystickBox!.y + joystickBox!.height / 2;
  const cdp = await page.context().newCDPSession(page);

  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: joyCx, y: joyCy, id: 1 }],
  });
  for (let s = 1; s <= 6; s += 1) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: joyCx, y: joyCy - s * 5.5, id: 1 }],
    });
    await page.waitForTimeout(25);
  }
  const mobileFps = await page.evaluate(async () => {
    let frames = 0;
    const t0 = performance.now();
    await new Promise<void>((resolve) => {
      const step = () => {
        frames += 1;
        if (performance.now() - t0 >= 1100) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const elapsedSec = (performance.now() - t0) / 1000;
    return frames / elapsedSec;
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForTimeout(180);

  const afterTouchSnap = await getSnapshot(page);
  const movedDist = Math.hypot(afterTouchSnap.playerWorldPos.x - startPos.x, afterTouchSnap.playerWorldPos.z - startPos.z);
  expect(movedDist).toBeGreaterThan(0.8);
  expect(mobileFps).toBeGreaterThanOrEqual(MIN_MOBILE_FPS);
  expect(afterTouchSnap.flatShadedMeshCount).toBe(0);
  expect(afterTouchSnap.drawCalls).toBeLessThanOrEqual(220);
  console.log(
    "[E2E_METRICS_MOBILE]",
    JSON.stringify({
      avgFps: Number(mobileFps.toFixed(1)),
      bootDrawCalls: bootSnap.drawCalls,
      walkDrawCalls: afterTouchSnap.drawCalls,
      unobstructedRatio: Number(bootSnap.unobstructedRatio.toFixed(3)),
      flatShadedMeshCount: afterTouchSnap.flatShadedMeshCount,
      localStorageLength: bootSnap.localStorageLength,
    }),
  );

  // 14: Mobile Unified Wishing Pond
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.teleportTo(-20.5, 9.4);
    h.openPond();
  });
  await page.waitForTimeout(900);
  expect((await getSnapshot(page)).inPondMode).toBe(true);
  expect(await page.locator("#pond-canvas").count()).toBe(0);
  await expect(page.getByTestId("pond-toss-btn")).toBeVisible();
  await expect(page.getByTestId("pond-feed-btn")).toBeVisible();
  await expect(page.getByTestId("pond-wish-btn")).toBeVisible();
  await expect(page.getByTestId("pond-back-btn")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: path.join(SHOT_DIR, "14_mobile_wishing_pond.png") });
  await page.getByTestId("pond-back-btn").click();
  await page.waitForTimeout(320);

  // 15: Mobile 108 Prayer Beads
  const beadsBefore = (await getSnapshot(page)).beadCount;
  await page.getByTestId("dock-beads-btn").click();
  await page.waitForTimeout(240);
  await expect(page.getByTestId("beads-count-btn")).toBeVisible();
  await page.getByTestId("beads-count-btn").click();
  await page.waitForTimeout(160);
  expect((await getSnapshot(page)).beadCount).toBe(beadsBefore + 1);
  await page.screenshot({ path: path.join(SHOT_DIR, "15_mobile_prayer_beads.png") });
  await closeOpenDialog(page);

  // 16: Mobile Pocket Wooden Fish & Singing Bowl
  await page.getByTestId("dock-woodfish-btn").click();
  await page.waitForTimeout(240);
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.screenshot({ path: path.join(SHOT_DIR, "16_mobile_woodfish.png") });
  await closeOpenDialog(page);

  // 17: Mobile Interactive Map
  await page.getByTestId("hud-map-btn").click();
  await page.waitForTimeout(260);
  await expect(page.getByTestId("scroll-map")).toBeVisible();
  await expect(page.getByTestId("map-player-pin")).toBeVisible();
  await page.screenshot({ path: path.join(SHOT_DIR, "17_mobile_map.png") });
  await closeOpenDialog(page);

  // 18: Mobile Night + Co-Presence
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.teleportTo(0, 3.416);
    h.setCoPresenceMode("festive");
    h.setAtmosphere("night", "breeze");
  });
  await page.waitForTimeout(550);
  const nightSnap = await getSnapshot(page);
  expect(nightSnap.timeOfDay).toBe("night");
  expect(nightSnap.peerCount).toBe(24);
  expect(nightSnap.drawCalls).toBeLessThanOrEqual(220);
  expect(nightSnap.flatShadedMeshCount).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: path.join(SHOT_DIR, "18_mobile_night_copresence.png") });

  await page.evaluate(async () => {
    await (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.flush();
  });
  expect(await page.evaluate(() => window.localStorage.length)).toBe(0);

  expect(externalUrls).toEqual([]);
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(failedResponses).toEqual([]);
});
