import { expect, test, type Locator, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  CoPresenceMode,
  JournalTab,
  KeepsakeCategory,
  SanctuarySnapshot,
  StationActionKind,
  TimeOfDay,
  WeatherType,
  ZoneId,
} from "../../src/types/sanctuary";
import { SCENIC_ZONES, ZONE_ORDER } from "../../src/world/worldLayout";
import { northern } from "../../src/world/northPlan";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SHOT_DIR = path.resolve(__dirname, "../../screenshots");
fs.mkdirSync(SHOT_DIR, { recursive: true });

const USE_GPU = process.env.E2E_USE_GPU === "1";
const MIN_DESKTOP_FPS = USE_GPU ? 45 : 8;
const CURRENCY_OR_PRICE_RE = /(\$|¥|￥|\bRMB\b|\bUSD\b|\bCNY\b|\u4ef7\u683c|价格|\u552e\u4ef7|售价|\u8d2d\u4e70|购买|\u8d2d\u7269\u8f66|购物车|checkout)/i;

interface YongheSanctuaryE2EHook {
  snapshot(): SanctuarySnapshot;
  teleportTo(x: number, z: number): void;
  teleportZone(zone: ZoneId): void;
  walkPathTo(x: number, z: number): boolean;
  setOrbit(yaw: number, pitch: number, dist: number): void;
  reattachCamera(): void;
  openPond(): void;
  closePond(): void;
  throwPondCoin(hit?: boolean): void;
  feedPondKoi(): void;
  spinAllPrayerWheels(): void;
  lightAllButterLamps(): void;
  strikeWoodfishOnBeat(): void;
  countPrayerBeads(n: number): void;
  sendBlessingSpark(): { sent: boolean; targetLabel: string };
  setCoPresenceMode(mode: CoPresenceMode): void;
  openStationDialog(kind: StationActionKind): void;
  openJournalTab(tab: JournalTab, cat?: KeepsakeCategory): void;
  openMap(): void;
  setAtmosphere(time: TimeOfDay, weather: WeatherType): void;
  advanceFocusMs(ms: number): void;
  flush(): Promise<void>;
}

function isAllowedOfflineUrl(url: string): boolean {
  return (
    url.startsWith("http://127.0.0.1") ||
    url.startsWith("http://localhost") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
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
    const closeBtn = openDialog.locator('button[aria-label*="close" i], button[aria-label*="关闭"], button:has-text("关闭"), button:has-text("×")').first();
    if ((await closeBtn.count()) > 0 && (await closeBtn.isVisible())) {
      await closeBtn.click();
      await page.waitForTimeout(180);
    }
  }
}

async function clickFirstMatchingButton(container: Locator, pattern: RegExp): Promise<boolean> {
  const buttons = container.locator("button:visible");
  const count = await buttons.count();
  for (let i = 0; i < count; i += 1) {
    const btn = buttons.nth(i);
    if (await btn.isDisabled()) continue;
    const text = ((await btn.innerText()) || (await btn.getAttribute("aria-label")) || "").trim();
    if (pattern.test(text)) {
      await btn.click();
      return true;
    }
  }
  return false;
}

test("hides __yongheSanctuary hook without ?e2e=1, enforces strict offline CSP, zero localStorage and zero monetization", async ({ page }) => {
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

  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(550);

  const hasHook = await page.evaluate(() => typeof (window as unknown as { __yongheSanctuary?: unknown }).__yongheSanctuary !== "undefined");
  expect(hasHook).toBe(false);

  const localStorageLength = await page.evaluate(() => window.localStorage.length);
  expect(localStorageLength).toBe(0);

  await expect(page.locator("canvas:visible").first()).toBeVisible();

  const bodyText = await page.evaluate(() => document.body.innerText);
  expect(CURRENCY_OR_PRICE_RE.test(bodyText)).toBe(false);

  expect(externalUrls).toEqual([]);
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(failedResponses).toEqual([]);
});

test("desktop 1440x900 Frame-0 walk, eleven zones, rituals, visitors and both garden maps", async ({ page }) => {
  test.setTimeout(80000);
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

  // 01: Frame-0 landing in South Ginkgo Archway Avenue (zero blocking veil)
  const bootSnap = await getSnapshot(page);
  expect(bootSnap.entered).toBe(true);
  expect(bootSnap.zone).toBe("south_ginkgo_avenue");
  expect(bootSnap.flatShadedMeshCount).toBe(0);
  expect(bootSnap.drawCalls).toBeLessThanOrEqual(220);
  expect(bootSnap.unobstructedRatio).toBeGreaterThanOrEqual(0.85);
  expect(bootSnap.localStorageLength).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: path.join(SHOT_DIR, "01_desktop_south_ginkgo.png") });

  // Frame-0 immediate WASD walk + FPS measurement
  const startPos = { ...bootSnap.playerWorldPos };
  await page.keyboard.down("KeyW");
  const fpsStats = await page.evaluate(async () => {
    let frames = 0;
    const t0 = performance.now();
    await new Promise<void>((resolve) => {
      const step = () => {
        frames += 1;
        if (performance.now() - t0 >= 1600) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const elapsedSec = (performance.now() - t0) / 1000;
    return { frames, elapsedSec, avgFps: frames / elapsedSec };
  });
  await page.keyboard.up("KeyW");

  const afterWalkSnap = await getSnapshot(page);
  const movedDist = Math.hypot(afterWalkSnap.playerWorldPos.x - startPos.x, afterWalkSnap.playerWorldPos.z - startPos.z);
  expect(movedDist).toBeGreaterThan(2.0);
  expect(fpsStats.avgFps).toBeGreaterThanOrEqual(MIN_DESKTOP_FPS);
  expect(afterWalkSnap.flatShadedMeshCount).toBe(0);
  expect(afterWalkSnap.drawCalls).toBeLessThanOrEqual(220);
  console.log(
    "[E2E_METRICS_DESKTOP_BOOT]",
    JSON.stringify({
      avgFps: Number(fpsStats.avgFps.toFixed(1)),
      bootDrawCalls: bootSnap.drawCalls,
      walkDrawCalls: afterWalkSnap.drawCalls,
      unobstructedRatio: Number(bootSnap.unobstructedRatio.toFixed(3)),
      flatShadedMeshCount: afterWalkSnap.flatShadedMeshCount,
      localStorageLength: bootSnap.localStorageLength,
    }),
  );

  // Zone 2: Southeast Pine & Tea Pavilion — Tea Brewing ritual
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.teleportTo(30.5, 38.5);
  });
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.openStationDialog("tea_ritual");
  });
  await page.waitForTimeout(220);
  const teaDialog = page.locator("dialog[open]");
  await expect(teaDialog).toBeVisible();
  const cups = (await getSnapshot(page)).teaBrewCount;
  const teaAction = teaDialog.locator(".tea-main");
  for (const label of ["温壶注泉", "按住斟茶", "按住斟茶", "捧起闻香", "尝一口", "饮尽还盏"]) {
    await expect(teaAction).toHaveText(label);
    await teaAction.click();
  }
  await expect(teaDialog.locator(".pine-tea")).toHaveAttribute("data-brew", "complete");
  expect((await getSnapshot(page)).teaBrewCount).toBe(cups + 1);
  await closeOpenDialog(page);

  // Zone 3: Southwest Willow & Lotus Marsh (plus nonexistent zone guard check)
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.teleportZone("nonexistent_zone" as ZoneId);
    h.teleportZone("southwest_willow_lotus");
  });
  await page.waitForTimeout(180);

  // Zone 4: Jinshui Bridge elevation check + 02_desktop_jinshui_bridge.png
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.teleportTo(0, 17.0);
  });
  await page.waitForTimeout(360);
  const bridgeSnap = await getSnapshot(page);
  expect(bridgeSnap.zone).toBe("jade_river_bridge");
  expect(bridgeSnap.playerWorldPos.y).toBeGreaterThan(1.2);
  await page.screenshot({ path: path.join(SHOT_DIR, "02_desktop_jinshui_bridge.png") });

  // Unified-Canvas Close-Up 3D Wishing Pond (NO second #pond-canvas)
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.teleportTo(-20.5, 9.4);
    h.openPond();
  });
  await page.waitForTimeout(950);

  const pondEntrySnap = await getSnapshot(page);
  expect(pondEntrySnap.inPondMode).toBe(true);
  expect(await page.locator("#pond-canvas").count()).toBe(0);
  expect(await page.locator("canvas:visible").count()).toBe(1);

  await expect(page.getByTestId("pond-toss-btn")).toBeVisible();
  await expect(page.getByTestId("pond-feed-btn")).toBeVisible();
  await expect(page.getByTestId("pond-wish-btn")).toBeVisible();
  await expect(page.getByTestId("pond-back-btn")).toBeVisible();

  const coinsBeforeToss = pondEntrySnap.coins;
  await page.getByTestId("pond-toss-btn").click();
  await page.waitForTimeout(260);
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.throwPondCoin(true);
  });
  await page.waitForTimeout(300);
  const afterTossSnap = await getSnapshot(page);
  expect(afterTossSnap.coins).toBeLessThan(coinsBeforeToss);

  await page.getByTestId("pond-feed-btn").click();
  await page.waitForTimeout(200);

  const wishesBefore = (await getSnapshot(page)).wishCount;
  await page.getByTestId("pond-wish-btn").click();
  await page.waitForTimeout(200);
  const wishDialog = page.locator("dialog[open]");
  await expect(wishDialog).toBeVisible();
  const wishTextarea = wishDialog.locator("textarea").first();
  await wishTextarea.fill("云游静境，岁岁平安");
  const submitClicked =
    (await wishDialog.locator('[data-testid="wish-submit-btn"]').count()) > 0
      ? (await wishDialog.getByTestId("wish-submit-btn").click(), true)
      : await clickFirstMatchingButton(wishDialog, /放流|许愿|寄愿|提交|放入|送出/i);
  expect(submitClicked).toBe(true);
  await page.waitForTimeout(450);

  const afterWishSnap = await getSnapshot(page);
  expect(afterWishSnap.wishCount).toBeGreaterThan(wishesBefore);
  await page.screenshot({ path: path.join(SHOT_DIR, "03_desktop_wishing_pond.png") });

  await page.getByTestId("pond-back-btn").click();
  await page.waitForTimeout(360);
  expect((await getSnapshot(page)).inPondMode).toBe(false);

  // Zone 5: Courtyard — 7 Prayer Wheels, 3-Step Incense, Bell & Drum, 36-Lot Fortune
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.teleportTo(2.6, -13.6);
    h.spinAllPrayerWheels();
  });
  await page.waitForTimeout(300);
  expect((await getSnapshot(page)).sevenWheelsCount).toBeGreaterThanOrEqual(1);

  // 3-step Incense ritual (incense-take-btn)
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.openStationDialog("incense");
  });
  await page.waitForTimeout(200);
  await expect(page.getByTestId("incense-take-btn")).toBeVisible();
  await page.getByTestId("incense-take-btn").click();
  await page.waitForTimeout(160);
  const incenseDialog = page.locator("dialog[open]");
  for (let step = 0; step < 12; step += 1) {
    if ((await getSnapshot(page)).incenseLitCount >= 1) break;
    await expect(incenseDialog).toHaveAttribute("data-ready", "true", {timeout:9000});
    if((await getSnapshot(page)).incenseLitCount >= 1) break;
    const clicked = await clickFirstMatchingButton(incenseDialog, /点香|轻摆|第[一二三]拜/);
    expect(clicked).toBe(true);
  }
  expect((await getSnapshot(page)).incenseLitCount).toBeGreaterThanOrEqual(1);
  await closeOpenDialog(page);

  // Bell & Drum Towers
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.openStationDialog("bell");
  });
  await page.waitForTimeout(180);
  const bellDialog = page.locator("dialog[open]");
  await expect(bellDialog).toBeVisible();
  await clickFirstMatchingButton(bellDialog, /叩|敲|撞|钟/i);
  await page.waitForTimeout(180);
  expect((await getSnapshot(page)).bellRings).toBeGreaterThanOrEqual(1);
  await closeOpenDialog(page);

  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.openStationDialog("drum");
  });
  await page.waitForTimeout(180);
  const drumDialog = page.locator("dialog[open]");
  await expect(drumDialog).toBeVisible();
  await clickFirstMatchingButton(drumDialog, /擂|击|鼓/i);
  await page.waitForTimeout(180);
  expect((await getSnapshot(page)).drumBeats).toBeGreaterThanOrEqual(1);
  await closeOpenDialog(page);

  // 36-Lot Fortune Scroll (fortune-shake-btn + 04_desktop_fortune_dialog.png)
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.openStationDialog("fortune");
  });
  await page.waitForTimeout(220);
  const fortuneDialog = page.locator("dialog[open]");
  await expect(fortuneDialog).toBeVisible();
  for (let i = 0; i < 6; i += 1) {
    const dialogText = await fortuneDialog.innerText();
    if (/(上上签|大吉|中吉|中平|下签|第.{1,4}签)/.test(dialogText)) break;
    const shakeBtn = page.getByTestId("fortune-shake-btn");
    if ((await shakeBtn.count()) > 0 && (await shakeBtn.isVisible()) && (await shakeBtn.isEnabled())) {
      await shakeBtn.click();
      await page.waitForTimeout(120);
    } else {
      break;
    }
  }
  await expect(fortuneDialog).toContainText(/(上上签|大吉|中吉|中平|下签|第.{1,4}签)/);
  await page.screenshot({ path: path.join(SHOT_DIR, "04_desktop_fortune_dialog.png") });
  await closeOpenDialog(page);

  // Zone 7: Main Hall live-cutaway, 7 Butter Lamps, Wooden Fish / Singing Bowl
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.teleportTo(2.5, -31.4);
    h.lightAllButterLamps();
  });
  await page.waitForTimeout(600);

  const hallSnap = await getSnapshot(page);
  expect(hallSnap.zone).toBe("main_hall_sutra");
  expect(hallSnap.mainHallRoofOpacity).toBeLessThan(0.15);
  expect(hallSnap.playerWorldPos.y).toBeGreaterThan(1.0);
  expect(hallSnap.litLampsCount).toBe(7);
  await page.screenshot({ path: path.join(SHOT_DIR, "05_desktop_main_hall.png") });

  await page.getByTestId("dock-woodfish-btn").click();
  await page.waitForTimeout(220);
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.strikeWoodfishOnBeat();
    h.strikeWoodfishOnBeat();
  });
  await page.waitForTimeout(180);
  expect((await getSnapshot(page)).chantOnBeatTotal).toBeGreaterThanOrEqual(2);
  await closeOpenDialog(page);

  // Zone 8: Northwest Stele Rubbing (stele-dab-btn) & Focus Timer (advanceFocusMs)
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.teleportTo(-32.8, -33.5);
  });
  await page.waitForTimeout(260);
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.openStationDialog("stele");
  });
  await page.waitForTimeout(200);
  await expect(page.getByTestId("stele-dab-btn")).toBeVisible();
  await page.getByTestId("stele-dab-btn").click();
  await page.getByTestId("stele-dab-btn").click();
  await page.getByTestId("stele-dab-btn").click();
  await page.waitForTimeout(200);
  expect((await getSnapshot(page)).steleRubProgress).toBeGreaterThan(0);
  await closeOpenDialog(page);

  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.openStationDialog("focus");
  });
  await page.waitForTimeout(200);
  const focusDialog = page.locator("dialog[open]");
  await expect(focusDialog).toBeVisible();
  await clickFirstMatchingButton(focusDialog, /开启专注计时|开始专注/i);
  await page.waitForTimeout(180);
  expect((await getSnapshot(page)).focusActive).toBe(true);
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.advanceFocusMs(25 * 60 * 1000 + 2000);
  });
  await page.waitForTimeout(180);
  await closeOpenDialog(page);

  // Zone 6: East Tianji Keepsakes (keepsake-lang-toggle, zero prices) & Avatar Studio
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.teleportTo(33.0, -11.5);
  });
  await page.waitForTimeout(240);
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.openJournalTab("keepsakes", "xiexiu");
  });
  await page.waitForTimeout(240);
  const keepsakeDialog = page.locator("dialog[open]");
  await expect(keepsakeDialog).toBeVisible();
  const zhText = await keepsakeDialog.innerText();
  expect(CURRENCY_OR_PRICE_RE.test(zhText)).toBe(false);
  await page.getByTestId("keepsake-lang-toggle").click();
  await page.waitForTimeout(180);
  const enText = await keepsakeDialog.innerText();
  const casebook=keepsakeDialog.locator(".jw");
  await expect(casebook).toHaveAttribute("lang","en");
  await expect(casebook).toHaveAccessibleName("Yonghe keepsakes");
  await expect(casebook.getByRole("button",{name:"Try on",exact:true})).toBeVisible();
  await expect(casebook.getByRole("button",{name:"Beads",exact:true})).toBeVisible();
  expect(enText).not.toEqual(zhText);
  await page.getByTestId("keepsake-lang-toggle").click();
  await expect(casebook).toHaveAttribute("lang","zh-CN");
  await expect(casebook.getByRole("button",{name:"试戴",exact:true})).toBeVisible();
  expect(await keepsakeDialog.innerText()).toBe(zhText);
  expect(CURRENCY_OR_PRICE_RE.test(enText)).toBe(false);

  // Switch to Avatar Studio tab
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.openJournalTab("avatar");
  });
  await page.waitForTimeout(380);
  const avatarDialog = page.locator("dialog[open]");
  await expect(avatarDialog).toBeVisible();
  const avatarCanvas = avatarDialog.locator("#ys-avatar-preview-canvas");
  await expect(avatarCanvas).toBeVisible();
  const avatarBox = await avatarCanvas.boundingBox();
  expect(avatarBox).not.toBeNull();
  expect(avatarBox!.width).toBeGreaterThan(100);
  expect(avatarBox!.height).toBeGreaterThan(100);
  await page.screenshot({ path: path.join(SHOT_DIR, "06_desktop_keepsake_avatar.png") });

  // Swap outfits, hair styles, expressions, rotate & randomize in Avatar Studio preview
  for (const label of [
    "汉服云肩披风",
    "现代轻奢风衣",
    "宫廷织锦长袍",
    "素雅居士禅衣",
    "青丝披肩",
    "现代短发",
    "束发道冠",
    "星眸灵动",
    "清冷淡然",
  ]) {
    const btn = avatarDialog.locator("button.ys-swatch-btn", { hasText: label }).first();
    await expect(btn).toBeVisible();
    await btn.click();
    await page.waitForTimeout(90);
  }
  await avatarDialog.locator("#ys-av-rot-r").click();
  await page.waitForTimeout(80);
  await avatarDialog.locator("#ys-av-rand").click();
  await page.waitForTimeout(120);
  // Restore clean default silhouette for subsequent courtyard screenshots
  for (const label of ["端方匀称", "新中式盘扣", "天青汝瓷", "玉簪发髻", "玄墨黑", "温润含笑", "暖象牙"]) {
    await avatarDialog.locator("button.ys-swatch-btn", { hasText: label }).first().click();
  }
  await page.waitForTimeout(140);
  await expect(avatarCanvas).toBeVisible();
  await closeOpenDialog(page);

  // Benchmark-Evolved Feature 1: 108 Prayer Beads
  const beadsBefore = (await getSnapshot(page)).beadCount;
  await page.getByTestId("dock-beads-btn").click();
  await page.waitForTimeout(220);
  await expect(page.getByTestId("beads-count-btn")).toBeVisible();
  await page.getByTestId("beads-count-btn").click();
  await page.getByTestId("beads-count-btn").click();
  await page.getByTestId("beads-count-btn").click();
  await page.waitForTimeout(200);
  expect((await getSnapshot(page)).beadCount).toBe(beadsBefore + 3);
  await page.screenshot({ path: path.join(SHOT_DIR, "07_desktop_prayer_beads.png") });
  await closeOpenDialog(page);

  // Benchmark-Evolved Feature 2: Non-Intrusive Multiplayer Co-Presence & Blessing Spark
  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.teleportTo(0, 3.416);
  });
  await page.waitForTimeout(300);

  const coBtn = page.getByTestId("hud-copresence-btn");
  await expect(coBtn).toBeVisible();
  expect((await getSnapshot(page)).coPresenceMode).toBe("sparse");

  await coBtn.click();
  await page.waitForTimeout(260);
  const festiveSnap = await getSnapshot(page);
  expect(festiveSnap.coPresenceMode).toBe("festive");
  expect(festiveSnap.peerCount).toBe(24);
  expect(festiveSnap.drawCalls).toBeLessThanOrEqual(220);
  expect(festiveSnap.flatShadedMeshCount).toBe(0);

  await coBtn.click();
  await page.waitForTimeout(150);
  const soloSnap = await getSnapshot(page);
  expect(soloSnap.coPresenceMode).toBe("solo");
  expect(soloSnap.peerCount).toBe(0);

  await coBtn.click();
  await page.waitForTimeout(180);
  const sparseAgainSnap = await getSnapshot(page);
  expect(sparseAgainSnap.coPresenceMode).toBe("sparse");
  expect(sparseAgainSnap.peerCount).toBe(12);

  await page.getByTestId("dock-greet-btn").click();
  await page.waitForTimeout(140);
  await page.getByTestId("dock-bow-btn").click();
  await page.waitForTimeout(140);
  await page.getByTestId("dock-blessing-btn").click();
  await page.waitForTimeout(320);
  expect((await getSnapshot(page)).blessingsSent).toBeGreaterThanOrEqual(1);
  await page.screenshot({ path: path.join(SHOT_DIR, "08_desktop_copresence_blessing.png") });

  // Visit all eight forecourt zones before crossing to the north map.
  const forecourt=ZONE_ORDER.filter(id=>!northern(id));
  expect(forecourt).toHaveLength(8);
  expect([...(await getSnapshot(page)).visitedZones].sort()).toEqual([...forecourt].sort());
  await page.getByTestId("hud-map-btn").click();
  await page.waitForTimeout(260);
  await expect(page.getByTestId("scroll-map")).toBeVisible();
  await expect(page.getByTestId("map-player-pin")).toBeVisible();
  for (const zoneId of forecourt) {
    await expect(page.getByTestId(`map-node-${zoneId}`)).toBeVisible();
  }
  await page.screenshot({ path: path.join(SHOT_DIR, "09_desktop_map.png") });
  await page.getByTestId("map-north").click();
  await expect(page.getByTestId("map-node-light")).toBeVisible();
  const north=ZONE_ORDER.filter(northern);
  expect(north).toHaveLength(3);
  for(const id of north)await expect(page.getByTestId("map-node-"+id)).toBeVisible();
  await page.screenshot({path:path.join(SHOT_DIR,"09b_north_map.png")});
  for(const id of north){
    await page.getByTestId("map-node-"+id).click();
    await page.getByTestId("map-go-"+id).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page.locator("#ys-zone-name")).toHaveText(SCENIC_ZONES[id].shortName);
    expect((await getSnapshot(page)).visitedZones).toContain(id);
    if(id!==north[north.length-1])await page.getByTestId("hud-map-btn").click();
  }

  // Benchmark-Evolved Feature 4: Atmosphere Transitions (dusk, night, snow)
  await page.evaluate(() => {
    const h = (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary;
    h.teleportTo(0, 2.5);
    h.setAtmosphere("dusk", "sunny");
  });
  await page.waitForTimeout(480);
  expect((await getSnapshot(page)).timeOfDay).toBe("dusk");
  await page.screenshot({ path: path.join(SHOT_DIR, "10_desktop_dusk.png") });

  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.setAtmosphere("night", "breeze");
  });
  await page.waitForTimeout(480);
  expect((await getSnapshot(page)).timeOfDay).toBe("night");
  await page.screenshot({ path: path.join(SHOT_DIR, "11_desktop_night.png") });

  await page.evaluate(() => {
    (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.setAtmosphere("dusk", "snow");
  });
  await page.waitForTimeout(550);
  expect((await getSnapshot(page)).weather).toBe("snow");
  await page.screenshot({ path: path.join(SHOT_DIR, "12_desktop_snow.png") });

  // Final persistence & integrity assertions
  await page.evaluate(async () => {
    await (window as unknown as { __yongheSanctuary: YongheSanctuaryE2EHook }).__yongheSanctuary.flush();
  });
  const finalSnap = await getSnapshot(page);
  expect([...finalSnap.visitedZones].sort()).toEqual([...ZONE_ORDER].sort());
  expect(finalSnap.flatShadedMeshCount).toBe(0);
  expect(finalSnap.drawCalls).toBeLessThanOrEqual(220);
  expect(finalSnap.localStorageLength).toBe(0);
  console.log(
    "[E2E_METRICS_DESKTOP_FINAL]",
    JSON.stringify({
      finalDrawCalls: finalSnap.drawCalls,
      visitedZones: finalSnap.visitedZones.length,
      unobstructedRatio: Number(finalSnap.unobstructedRatio.toFixed(3)),
      flatShadedMeshCount: finalSnap.flatShadedMeshCount,
      localStorageLength: finalSnap.localStorageLength,
    }),
  );

  expect(externalUrls).toEqual([]);
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(failedResponses).toEqual([]);
});

test("walk the four sound stops via live controls, retry, save and revisit", async ({page}) => {
  test.setTimeout(100000);
  const errors:string[]=[];
  page.on("pageerror", err=>errors.push(String(err)));
  page.on("console", line=>{ if(line.type()==="error")errors.push(line.text()) });
  await page.goto("/");
  await page.locator("#echo-open").click();
  const take=(name:string)=>page.screenshot({path:path.join(SHOT_DIR, name+".png")});
  await take("19_journey");
  await page.locator('[data-do="travel"]').click();
  for (let stop=0;stop<4;stop++){
    await expect(page.locator(".ej-play-"+stop)).toBeVisible({timeout:20000});
    if(stop===1) {
      await expect(page.locator(".ej-tip")).toContainText("轮到你了");
      await page.keyboard.press("1");
      await expect(page.locator(".ej-tip")).toContainText("再听");
    }
    await take(["20_wind","21_water","22_bell","23_wood"][stop]);
    if(stop<2) {
      for (const n of (stop===0?"123":"312")) { await page.keyboard.press(n); await page.waitForTimeout(180); }
    } else {
      for(const delay of [100,300,580]) await page.locator(".ej-solo").click({delay});
    }
    await page.locator('[data-do="next"]').click();
  }
  const listen=page.locator('[data-do="listen"]');
  await expect(listen).toBeVisible();
  await take("24_concert");
  const save=page.waitForEvent("download");
  await page.locator('[data-do="wave"]').click();
  const track=await save;
  expect(track.suggestedFilename()).toMatch(/\.wav$/);
  const pcm=fs.readFileSync(await track.path());
  expect(pcm.subarray(0,4).toString()).toBe("RIFF");
  expect(pcm.readUInt32LE(24)).toBe(44100);
  expect(pcm.subarray(44).some(n=>n!==0)).toBe(true);
  await page.reload();
  await expect(page.locator("#echo-open")).toContainText("听曲");
  await page.locator("#echo-open").click();
  await expect(listen).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#echo-photo").click();
  await expect(page.locator(".ys-postcard canvas")).toBeVisible();
  expect(await page.locator(".ys-postcard canvas").evaluate(c=>(c as HTMLCanvasElement).toDataURL().length)).toBeGreaterThan(120000);
  await take("25_card");
  expect(errors).toEqual([]);
});
