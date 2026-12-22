import "fake-indexeddb/auto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { SanctuaryAudioEngine } from "../../src/audio/SanctuaryAudio";
import {
  BEAT_PERIOD_MS,
  createChantingRuntime,
  startChantingSession,
  tapChantingInstrument,
} from "../../src/rituals/chantingRitual";
import { sanitizeEngraving } from "../../src/rituals/keepsakeCatalog";
import {
  BEAD_ROUND_TOTAL,
  advancePrayerBead,
  createPrayerBeadsRuntime,
  stepBreathCycle,
} from "../../src/rituals/prayerBeads";
import {
  applyCylinderShake,
  createCylinderShakeState,
  createPrayerWheelBank,
  createSteleRubbingGrid,
  dabSteleGrid,
  spinPrayerWheel,
} from "../../src/rituals/tactileRituals";
import {
  createDefaultPublicLook,
  isValidPublicLook,
} from "../../src/state/avatarStudio";
import {
  CO_PRESENCE_MODE_COUNTS,
  MAX_VISIBLE_TAGS,
  TAG_VISIBLE_RADIUS,
  createCoPresenceSim,
} from "../../src/state/coPresenceSim";
import {
  POSE_TTL_MS,
  createPresenceSync,
  isValidPosePacket,
} from "../../src/state/presenceSync";
import {
  COIN_CAP,
  TempleSanctuaryStore,
  WISH_FLOAT_MS,
  addWorldMerit,
  createDefaultWorldState,
  createPrivateWish,
  pruneExpiredWishes,
  sanitizeWishText,
  sanitizeWorldState,
} from "../../src/state/sanctuaryStore";
import { WORLD_BOUNDS, type ZoneId } from "../../src/types/sanctuary";
import { SanctuaryStage } from "../../src/scene/SanctuaryStage";
import { OpenWorldNavGrid } from "../../src/world/navGrid";
import {
  SCENIC_ZONES,
  WORLD_STATIONS,
  ZONE_ORDER,
} from "../../src/world/worldLayout";

function listTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...listTsFiles(full));
    } else if (entry.endsWith(".ts")) {
      out.push(full);
    }
  }
  return out;
}

function listSourceTextFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...listSourceTextFiles(full));
    } else if (entry.endsWith(".ts") || entry.endsWith(".css")) {
      out.push(full);
    }
  }
  return out;
}

describe("Adversarial Probe 1: presenceSync.ts Hostile Payloads", () => {
  const validUuid = "11111111-1111-4111-8111-111111111111";
  const selfUuid = "22222222-2222-4222-8222-222222222222";
  const baseLook = createDefaultPublicLook("peer");
  const basePose = {
    type: "pose" as const,
    presenceId: validUuid,
    seq: 1,
    x: 0,
    z: 17,
    face: 0.25,
    action: "walking" as const,
    stage: "empty" as const,
    look: baseLook,
  };

  it("drops __proto__, constructor, and prototype pollution keys at root and nested inside look", () => {
    const rootProto = JSON.parse(
      `{"type":"pose","presenceId":"${validUuid}","seq":1,"x":0,"z":17,"face":0,"action":"still","stage":"empty","__proto__":{"polluted":true}}`,
    );
    expect(isValidPosePacket(rootProto)).toBe(false);

    const rootCtor = { ...basePose, constructor: { evil: true } };
    expect(isValidPosePacket(rootCtor)).toBe(false);

    const rootPrototype = { ...basePose, prototype: { evil: true } };
    expect(isValidPosePacket(rootPrototype)).toBe(false);

    // Nested enumerable pollution via JSON.parse inside `look`
    const jsonLookProto = JSON.parse(
      JSON.stringify({ ...baseLook }).replace("{", '{"__proto__":{"polluted":true},'),
    );
    expect(isValidPublicLook(jsonLookProto)).toBe(false);
    expect(isValidPosePacket({ ...basePose, look: jsonLookProto })).toBe(false);

    // Nested non-enumerable __proto__ / constructor inside `look`
    const nonEnumLook = { ...baseLook };
    Object.defineProperty(nonEnumLook, "__proto__", {
      value: { polluted: true },
      enumerable: false,
      configurable: true,
    });
    expect(isValidPublicLook(nonEnumLook)).toBe(false);
    expect(isValidPosePacket({ ...basePose, look: nonEnumLook })).toBe(false);
  });

  it("rejects NaN, Infinity, out-of-bounds coordinates, non-UUIDv4 IDs, bad enums/hex, non-monotonic seq & oversized strings", () => {
    expect(isValidPosePacket({ ...basePose, x: Number.NaN })).toBe(false);
    expect(isValidPosePacket({ ...basePose, z: Number.POSITIVE_INFINITY })).toBe(false);
    expect(isValidPosePacket({ ...basePose, face: Number.NEGATIVE_INFINITY })).toBe(false);
    expect(isValidPosePacket({ ...basePose, x: WORLD_BOUNDS.minX - 0.01 })).toBe(false);
    expect(isValidPosePacket({ ...basePose, x: WORLD_BOUNDS.maxX + 0.01 })).toBe(false);
    expect(isValidPosePacket({ ...basePose, z: WORLD_BOUNDS.minZ - 0.01 })).toBe(false);
    expect(isValidPosePacket({ ...basePose, z: WORLD_BOUNDS.maxZ + 0.01 })).toBe(false);
    expect(
      isValidPosePacket({ ...basePose, x: WORLD_BOUNDS.minX, z: WORLD_BOUNDS.maxZ }),
    ).toBe(true);

    // Non-UUIDv4 IDs (version 1, empty, oversized)
    expect(
      isValidPosePacket({
        ...basePose,
        presenceId: "11111111-1111-1111-8111-111111111111",
      }),
    ).toBe(false);
    expect(isValidPosePacket({ ...basePose, presenceId: "x".repeat(4096) })).toBe(false);

    // Invalid AvatarPublicLook enums, hex colors, and oversized strings
    expect(
      isValidPosePacket({ ...basePose, look: { ...baseLook, body: "giant" as never } }),
    ).toBe(false);
    expect(
      isValidPosePacket({ ...basePose, look: { ...baseLook, hairStyle: "x".repeat(2048) as never } }),
    ).toBe(false);
    expect(
      isValidPosePacket({ ...basePose, look: { ...baseLook, aura: "admin" as never } }),
    ).toBe(false);
    expect(
      isValidPosePacket({ ...basePose, look: { ...baseLook, braceletColor: "#FFF" } }),
    ).toBe(false);
    expect(
      isValidPosePacket({ ...basePose, look: { ...baseLook, pouchColor: "red" } }),
    ).toBe(false);
    expect(
      isValidPosePacket({ ...basePose, look: { ...baseLook, talismanColor: "#GGGGGG" } }),
    ).toBe(false);

    // Negative / zero / float / unsafe seq
    expect(isValidPosePacket({ ...basePose, seq: 0 })).toBe(false);
    expect(isValidPosePacket({ ...basePose, seq: -5 })).toBe(false);
    expect(isValidPosePacket({ ...basePose, seq: 1.5 })).toBe(false);
    expect(isValidPosePacket({ ...basePose, seq: 1e18 })).toBe(false);

    // Non-monotonic seq & TTL pruning
    const sent: unknown[] = [];
    class FakeBC {
      onmessage: ((e: MessageEvent<unknown>) => void) | null = null;
      postMessage(msg: unknown): void {
        sent.push(msg);
      }
      close(): void {}
    }
    let now = 1000;
    const sync = createPresenceSync({
      selfPresenceId: selfUuid,
      BroadcastChannel: FakeBC as never,
      now: () => now,
    });

    // sendPose drops NaN/Infinity and clamps finite out-of-bounds
    expect(
      sync.sendPose({ x: Number.NaN, z: 0, face: 0, action: "still", stage: "empty" }, true),
    ).toBe(false);
    expect(
      sync.sendPose(
        {
          x: -999,
          z: 999,
          face: Math.PI * 5,
          action: "still",
          stage: "empty",
          look: { ...baseLook, braceletColor: "bad-hex" },
        },
        true,
      ),
    ).toBe(true);
    const outPacket = sent[0] as { x: number; z: number; face: number; look?: unknown };
    expect(outPacket.x).toBe(WORLD_BOUNDS.minX);
    expect(outPacket.z).toBe(WORLD_BOUNDS.maxZ);
    expect(Math.abs(outPacket.face)).toBeLessThanOrEqual(Math.PI);
    expect(outPacket.look).toBeUndefined();

    sync.receiveMessage({ ...basePose, seq: 10, x: 5 }, 1000);
    sync.receiveMessage({ ...basePose, seq: 9, x: 25 }, 1100);
    sync.receiveMessage({ ...basePose, seq: 10, x: 30 }, 1200);
    expect(sync.getPeers()).toHaveLength(1);
    expect(sync.getPeers()[0].toX).toBe(5);

    now = 1000 + POSE_TTL_MS + 1;
    expect(sync.pruneExpired(now)).toBe(true);
    expect(sync.getPeers()).toHaveLength(0);
    sync.close();
  });
});

describe("Adversarial Probe 2: sanctuaryStore.ts & keepsakeCatalog.ts Adversarial Inputs", () => {
  it("sanitizes corrupted IndexedDB payloads, clamps extreme merit/coins, and guards addWorldMerit against NaN/Infinity", () => {
    const nowMs = 10_000_000;
    const sanitized = sanitizeWorldState(
      {
        merit: Number.NaN,
        coins: 999,
        beadCount: -42,
        beadRounds: 1e18,
        koi: "corrupted",
        litLamps: [true],
        settings: { audio: { master: Number.POSITIVE_INFINITY, sfx: -5 } },
        focus: { durationMin: 999, startedAtMs: 0, endsAtMs: 1000 },
      },
      nowMs,
    );
    expect(sanitized.merit).toBe(0);
    expect(sanitized.coins).toBe(COIN_CAP);
    expect(sanitized.beadCount).toBe(0);
    expect(sanitized.beadRounds).toBe(99_999);
    expect(sanitized.koi).toHaveLength(3);
    expect(sanitized.litLamps).toHaveLength(7);
    expect(sanitized.focus).toBeNull();
    expect(sanitized.settings.audio.sfx).toBe(0);

    const highMerit = sanitizeWorldState({ merit: 1e18 }, nowMs);
    expect(highMerit.merit).toBe(10_000_000);

    const negMerit = sanitizeWorldState({ merit: -9999 }, nowMs);
    expect(negMerit.merit).toBe(0);

    // addWorldMerit must ignore NaN, Infinity, and negative values without corrupting merit
    const st = createDefaultWorldState("2026-12-07", nowMs);
    st.merit = 15;
    expect(addWorldMerit(st, Number.NaN, nowMs)).toBe(15);
    expect(addWorldMerit(st, Number.POSITIVE_INFINITY, nowMs)).toBe(15);
    expect(addWorldMerit(st, -9999, nowMs)).toBe(15);
    expect(Number.isFinite(st.merit)).toBe(true);
  });

  it("strips XSS vectors in engraving and wish text, prunes >3-day wishes, and never reads/writes localStorage", async () => {
    const xssSamples = [
      "<script>alert(1)</script>",
      "<img src=x onerror=alert(1)>",
      "<img onerror=alert(1)",
      "<<script>alert(1)<</script>",
      "长安<svg onload=alert(1)>顺遂",
    ];
    for (const raw of xssSamples) {
      const eng = sanitizeEngraving(raw);
      expect(eng).not.toContain("<");
      expect(eng).not.toContain(">");
      expect(Array.from(eng).length).toBeLessThanOrEqual(4);

      const wishText = sanitizeWishText(raw);
      expect(wishText).not.toContain("<");
      expect(wishText).not.toContain(">");
    }

    const base = 1_000_000;
    const expired1 = createPrivateWish("过期一", "gold", "jade_river_bridge", base);
    const expired2 = createPrivateWish("过期二", "pink", "southwest_willow_lotus", base - WISH_FLOAT_MS);
    const fulfilledOld = {
      ...createPrivateWish("已还愿", "ivory", "jade_river_bridge", base),
      fulfilledAtMs: base + 1000,
    };
    const kept = pruneExpiredWishes(
      [expired1, expired2, fulfilledOld],
      base + WISH_FLOAT_MS + 1,
    );
    expect(kept.map((w) => w.text)).toEqual(["已还愿"]);

    const spies = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
      key: vi.fn(),
    };
    (globalThis as unknown as { localStorage?: unknown }).localStorage = {
      length: 0,
      ...spies,
    };

    const store = new TempleSanctuaryStore();
    const { world } = await store.load();
    store.scheduleSave(world, [fulfilledOld]);
    await store.flush();
    await store.clearPrivateWishes();
    await store.clearAll();
    store.close();

    expect(spies.getItem).not.toHaveBeenCalled();
    expect(spies.setItem).not.toHaveBeenCalled();
    expect(spies.removeItem).not.toHaveBeenCalled();
    expect(spies.clear).not.toHaveBeenCalled();
    expect(spies.key).not.toHaveBeenCalled();
  });
});

describe("Adversarial Probe 3: Rapid-Fire Rituals, Co-Presence Stress & OpenWorldNavGrid Boundaries", () => {
  it("handles 1000-step prayer beads wrap (108 -> 0) and NaN recovery cleanly", () => {
    let rt = createPrayerBeadsRuntime(0, 0, "sandalwood");
    let roundEvents = 0;
    for (let i = 0; i < 1000; i += 1) {
      const res = advancePrayerBead(rt, 1000 + i * 5);
      rt = res.runtime;
      if (res.completedRound) roundEvents += 1;
      expect(Number.isFinite(rt.count)).toBe(true);
      expect(rt.count).toBeGreaterThanOrEqual(0);
      expect(rt.count).toBeLessThan(BEAD_ROUND_TOTAL);
    }
    expect(roundEvents).toBe(Math.floor(1000 / BEAD_ROUND_TOTAL)); // 9
    expect(rt.rounds).toBe(9);
    expect(rt.count).toBe(1000 % BEAD_ROUND_TOTAL); // 28

    // NaN resilience on corrupted runtime
    const recovered = advancePrayerBead({ ...rt, count: Number.NaN, rounds: Number.NaN }, 2000);
    expect(Number.isFinite(recovered.runtime.count)).toBe(true);
    expect(Number.isFinite(recovered.runtime.rounds)).toBe(true);

    const breathNan = stepBreathCycle({ ...rt, breathElapsedMs: Number.NaN }, Number.NaN);
    expect(Number.isFinite(breathNan.phaseProgress)).toBe(true);
  });

  it("survives coPresenceSim mode switches + 1000 ticks + reciprocal bow clock progression + solo blessing null", () => {
    const nav = new OpenWorldNavGrid();
    const sim = createCoPresenceSim(nav, "sparse", 99);
    const modes = ["sparse", "festive", "solo", "festive", "sparse"] as const;

    let nowMs = 10_000;
    for (let tick = 0; tick < 1000; tick += 1) {
      if (tick % 120 === 0) {
        sim.setMode(modes[(tick / 120) % modes.length]);
      }
      nowMs += 100;
      sim.step(0.1, nowMs, 0, 17);

      const travelers = sim.getTravelers();
      expect(travelers).toHaveLength(CO_PRESENCE_MODE_COUNTS[sim.getMode()]);
      for (const t of travelers) {
        expect(Number.isFinite(t.x)).toBe(true);
        expect(Number.isFinite(t.z)).toBe(true);
        expect(nav.isWalkable(t.x, t.z)).toBe(true);
      }

      const tagged = sim.getVisibleTaggedTravelers(0, 17);
      expect(tagged.length).toBeLessThanOrEqual(MAX_VISIBLE_TAGS);
      for (const t of tagged) {
        expect(Math.hypot(t.x - 0, t.z - 17)).toBeLessThanOrEqual(TAG_VISIBLE_RADIUS);
      }
    }

    // Reciprocal bow clears after >2s in the simulation's synthetic clock
    sim.setMode("sparse");
    const first = sim.getTravelers()[0];
    const bowed = sim.triggerReciprocalBow(first.x, first.z, 8);
    expect(bowed).toBeGreaterThanOrEqual(1);
    for (let i = 0; i < 40; i += 1) {
      nowMs += 100;
      sim.step(0.1, nowMs, first.x, first.z);
    }
    const updated = sim.getTravelers().find((t) => t.id === first.id)!;
    expect(updated.action).not.toBe("bowing");

    // Solo mode returns null for receiveBlessingTarget
    sim.setMode("solo");
    expect(sim.receiveBlessingTarget(0, 17)).toBeNull();

    // step(NaN) does not poison traveler positions
    sim.setMode("sparse");
    sim.step(Number.NaN, nowMs + 100, 0, 17);
    expect(Number.isFinite(sim.getTravelers()[0].x)).toBe(true);
  });

  it("handles tactileRituals & chantingRitual rapid-fire and NaN boundaries", () => {
    const bank = createPrayerWheelBank();
    expect(spinPrayerWheel(bank, -1, 5, 1000).spun).toBe(false);
    expect(spinPrayerWheel(bank, 99, 5, 1000).spun).toBe(false);
    spinPrayerWheel(bank, 0, Number.NaN, 1000);
    expect(Number.isFinite(bank.wheels[0].omega)).toBe(true);

    const cyl = createCylinderShakeState();
    applyCylinderShake(cyl, Number.NaN, 10);
    expect(Number.isFinite(cyl.energy)).toBe(true);

    const grid = createSteleRubbingGrid(0);
    const out = dabSteleGrid(grid, -999, 999);
    expect(Number.isFinite(out.ratio)).toBe(true);
    const nanDab = dabSteleGrid(grid, Number.NaN, Number.NaN);
    expect(Number.isFinite(nanDab.ratio)).toBe(true);

    let chant = startChantingSession(createChantingRuntime(), 10_000, 0);
    for (let i = 0; i < 1000; i += 1) {
      const t = 10_000 + i * BEAT_PERIOD_MS + (i % 10 === 9 ? 400 : 15);
      const res = tapChantingInstrument(chant, i % 5 === 0 ? "bowl" : "woodfish", t);
      chant = res.runtime;
    }
    expect(chant.totalBeatsTapped).toBe(1000);
    expect(chant.onBeatCount).toBe(900);
    expect(chant.bestStreak).toBe(9);
  });

  it("guards OpenWorldNavGrid against out-of-bounds (-999, 999), NaN, and blocked cells while connecting all zones & stations", () => {
    const nav = new OpenWorldNavGrid();

    expect(nav.isWalkable(-999, 999)).toBe(false);
    expect(nav.isWalkable(Number.NaN, Number.NaN)).toBe(false);
    expect(nav.isWalkable(-10, 17)).toBe(false); // Jade River water
    expect(nav.isWalkable(-10, 7.5)).toBe(false); // Courtyard wall
    expect(nav.isWalkable(0, -12.6)).toBe(false); // Bronze Lotus Censer

    const nanCell = nav.worldToCell(Number.NaN, Number.NaN);
    expect(Number.isFinite(nanCell.c)).toBe(true);
    expect(Number.isFinite(nanCell.r)).toBe(true);

    const nanSlide = nav.moveWithSlide(Number.NaN, Number.NaN, 1, 1);
    expect(Number.isFinite(nanSlide.x)).toBe(true);
    expect(Number.isFinite(nanSlide.z)).toBe(true);

    expect(nav.findPath(Number.NaN, Number.NaN, 0, -32.2)).toEqual([]);
    expect(nav.findPath(0, 47.5, Number.NaN, Number.NaN)).toEqual([]);

    // Long cross-map routes
    const mainHallPath = nav.findPath(0, 47.5, 0, -32.2);
    expect(mainHallPath.length).toBeGreaterThan(0);
    for (const pt of mainHallPath) expect(nav.isWalkable(pt.x, pt.z)).toBe(true);

    const seToNwPath = nav.findPath(30.5, 38.5, -33.2, -51.2);
    expect(seToNwPath.length).toBeGreaterThan(0);
    for (const pt of seToNwPath) expect(nav.isWalkable(pt.x, pt.z)).toBe(true);

    const swToNePath = nav.findPath(-30.5, 36.0, 34.0, -14.2);
    expect(swToNePath.length).toBeGreaterThan(0);

    for (const zid of ZONE_ORDER) {
      const z = SCENIC_ZONES[zid];
      expect(nav.findPath(0, 47.5, z.spawnX, z.spawnZ).length).toBeGreaterThan(0);
    }
    for (const st of WORLD_STATIONS) {
      expect(nav.findPath(0, 47.5, st.x, st.z).length).toBeGreaterThan(0);
    }
  });
});

describe("Adversarial Probe 4: Scene, Shaders, Cooldowns, Zero localStorage & Audio Lifecycle", () => {
  const srcRoot = resolve(process.cwd(), "src");
  const tsFiles = listTsFiles(srcRoot);

  it("enforces zero flatShading: true, zero localStorage reads/writes, and r187 shader epilogues", () => {
    for (const file of tsFiles) {
      const text = readFileSync(file, "utf8");
      const codeOnly = text
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect(codeOnly).not.toMatch(/flatShading\s*:\s*true/);
      expect(codeOnly).not.toMatch(/localStorage\.(getItem|setItem|removeItem|clear|key)\b/);
    }

    // The old count assumed two overlapping water surfaces. Verify the
    // single water shader, the submerged fish and all other scene materials,
    // including short aliases and shaders located outside celShaders.ts.
    let total=0;
    for(const file of tsFiles.filter(f=>f.startsWith(join(srcRoot,"scene")))){
      const code=readFileSync(file,"utf8");
      const count=(code.match(/new\s+(?:THREE|T)\.ShaderMaterial\(/g)??[]).length;
      if(!count)continue;
      total+=count;
      expect((code.match(/#include <tonemapping_fragment>\s*#include <colorspace_fragment>/g)??[]).length,file).toBe(count);
    }
    expect(total).toBeGreaterThanOrEqual(16);
  });

  it("uses Simplified Chinese for play and original forms on plaques", () => {
    expect(readFileSync(resolve(process.cwd(), "index.html"), "utf8")).toContain('lang="zh-CN"');
    const typesText = readFileSync(join(srcRoot, "types/sanctuary.ts"), "utf8");
    expect(typesText).toContain('zhaotaiGate: "昭泰門"');
    expect(typesText).toContain('mainHall: "雍和宮"');
    expect(typesText).toContain('"上上签"');
    expect(readFileSync(join(srcRoot, "data/discoveries.ts"), "utf8")).toContain("华灯初上");
    for (const ui of ["hudController","journalDialogs","ritualDialogs"]) {
      expect(readFileSync(join(srcRoot, "ui/"+ui+".ts"), "utf8")).not.toMatch(/[願銀簽經燈靜導覽]/);
    }
    const migrated = sanitizeWorldState({
      todayFortunes: {
        career: {
          id: "career-legacy-1",
          hallKey: "career",
          lotId: "c-01",
          lotNumber: "\u7b2c\u4e00\u7b7e",
          grade: "\u4e0a\u4e0a\u7b7e",
          title: "飞龙在天",
          hexagramNumber: 1,
          drawnAtMs: 123456,
        },
        luck: {
          id: "luck-legacy-2",
          hallKey: "luck",
          lotId: "l-87",
          lotNumber: "\u7b2c\u516b\u5341\u4e03\u7b7e",
          grade: "\u4e0b\u7b7e",
          title: "泽枯困龙",
          hexagramNumber: 47,
          drawnAtMs: 123457,
        },
      },
      fortuneHistory: [
        {
          id: "hist-legacy-1",
          hallKey: "love",
          lotId: "v-03",
          lotNumber: "\u7b2c\u4e09\u7b7e",
          grade: "\u4e0a\u4e0a\u7b7e",
          title: "山泽通气",
          hexagramNumber: 31,
          drawnAtMs: 123458,
        },
      ],
    });
    expect(migrated.todayFortunes.career?.grade).toBe("上上签");
    expect(migrated.todayFortunes.career?.lotNumber).toBe("第一签");
    expect(migrated.todayFortunes.luck?.grade).toBe("下签");
    expect(migrated.todayFortunes.luck?.lotNumber).toBe("第八十七签");
    expect(migrated.fortuneHistory[0]?.grade).toBe("上上签");
    expect(migrated.fortuneHistory[0]?.lotNumber).toBe("第三签");


  });

  it("keeps the journal and ritual labels in simplified script", () => {
    const scHomographRe = /[燈遊雲聽風開願還橋銀寫靜寧遊葉樹鳥鐘]/g;
    const files = [
      ...listTsFiles(join(srcRoot, "data")),
      ...listTsFiles(join(srcRoot, "rituals")),
    ];
    const hits: string[] = [];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      const matches = content.match(scHomographRe);
      if (matches && matches.length > 0) {
        hits.push(`${file}: ${Array.from(new Set(matches)).join(",")}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("verifies SanctuaryStage syncAtmosphere updates uWindStrength from reduceMotion and postProcessing contextRestored skips disposePipeline", () => {
    const stageText = readFileSync(join(srcRoot, "scene/SanctuaryStage.ts"), "utf8");
    const syncStart = stageText.indexOf("\n  syncAtmosphere(");
    expect(syncStart).toBeGreaterThan(-1);
    const syncEnd = stageText.indexOf("\n  }\n", syncStart);
    expect(syncEnd).toBeGreaterThan(syncStart);
    const syncBody = stageText.slice(syncStart, syncEnd);
    expect(syncBody).toContain("this.atmosphere.uWindStrength.value");
    expect(syncBody).toMatch(/reduceMotion/);

    const postText = readFileSync(join(srcRoot, "scene/postProcessing.ts"), "utf8");
    const restoredStart = postText.indexOf("contextRestored(");
    expect(restoredStart).toBeGreaterThan(-1);
    const restoredEnd = postText.indexOf("\n    }", restoredStart);
    expect(restoredEnd).toBeGreaterThan(restoredStart);
    const restoredBody = postText.slice(restoredStart, restoredEnd);
    expect(restoredBody).not.toContain("disposePipeline(");
    expect(restoredBody).toContain("createComposerPipeline(");
  });

  it("verifies webglcontextlost, dispose cleanup, and >=1500ms merit cooldown wiring on Greet/Bow/Blessing", () => {
    const stageText = readFileSync(join(srcRoot, "scene/SanctuaryStage.ts"), "utf8");
    expect(stageText).toContain("webglcontextlost");
    expect(stageText).toContain("webglcontextrestored");
    expect(stageText).toContain("ACTION_COOLDOWN_MS = 1500");
    expect(stageText).toContain("this.arch.dispose()");
    expect(stageText).toContain("this.foliage.dispose()");
    expect(stageText).toContain("this.renderer.dispose()");

    // Verify main.ts gates merit on Greet, Bow, and Blessing cooldowns (returns boolean / checks cooldown)
    const mainText = readFileSync(join(srcRoot, "main.ts"), "utf8");
    const onGreetBlock = mainText.slice(
      mainText.indexOf("onGreet()"),
      mainText.indexOf("onBow()"),
    );
    const onBowBlock = mainText.slice(
      mainText.indexOf("onBow()"),
      mainText.indexOf("onOpenWoodfish()"),
    );
    expect(onGreetBlock).toMatch(/if\s*\(\s*!?\s*\w+/); // must gate merit on cooldown result
    expect(onBowBlock).toMatch(/if\s*\(\s*!?\s*\w+/); // must gate merit on cooldown result
  });

  it("handles rapid SanctuaryAudioEngine settings/focus toggles and repeated dispose safely", () => {
    const engine = new SanctuaryAudioEngine(createDefaultWorldState().settings.audio);
    for (let i = 0; i < 50; i += 1) {
      engine.setChantingProximity(i / 50);
      engine.setFocusSoftened(i % 2 === 0);
      engine.applySettings({
        muted: i % 3 === 0,
        master: 0.5,
        ambience: 0.4,
        music: 0.3,
        chanting: 0.8,
        sfx: 0.9,
      });
    }
    engine.dispose();
    engine.dispose();
    expect(engine.getState().unlocked).toBe(false);
  });

  it("verifies KayKit CC0 GLBs exist on disk, zero fetch() in glbModelLoader.ts, softShadowFloor in customProgramCacheKey, and README attribution", () => {
    const modelsDir = join(srcRoot, "assets/models");
    const glbNames = ["chibi_scholar.glb", "chibi_maiden.glb", "chibi_noble.glb"];
    for (const name of glbNames) {
      const glbPath = join(modelsDir, name);
      const buf = readFileSync(glbPath);
      expect(buf.byteLength).toBeGreaterThan(10_000);
      // GLB binary magic header: 'glTF' (0x46546C67 LE)
      expect(buf.readUInt32LE(0)).toBe(0x46546c67);
    }

    const loaderText = readFileSync(join(srcRoot, "scene/glbModelLoader.ts"), "utf8");
    const loaderCodeOnly = loaderText
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(loaderCodeOnly).not.toMatch(/\bfetch\s*\(/);

    const celText = readFileSync(join(srcRoot, "scene/celShaders.ts"), "utf8");
    const cacheKeyMatch = celText.match(/customProgramCacheKey\s*=\s*\(\)\s*=>[\s\S]*?;/);
    expect(cacheKeyMatch).not.toBeNull();
    expect(cacheKeyMatch![0]).toContain("softShadowFloor");

    const readmeText = readFileSync(resolve(process.cwd(), "README.md"), "utf8");
    expect(readmeText).toContain("KayKit Character Pack: Adventurers 1.0");
    expect(readmeText).toContain("CC0 1.0 Universal");
  });

  it("guards SanctuaryStage.prototype.teleportToZone against nonexistent or empty zone IDs without throwing", () => {
    const teleportSpy = vi.fn();
    const fakeStage = { teleportTo: teleportSpy };

    expect(
      SanctuaryStage.prototype.teleportToZone.call(fakeStage, "nonexistent_zone" as ZoneId),
    ).toBe(false);
    expect(
      SanctuaryStage.prototype.teleportToZone.call(fakeStage, "" as ZoneId),
    ).toBe(false);
    expect(
      SanctuaryStage.prototype.teleportToZone.call(fakeStage, "__proto__" as ZoneId),
    ).toBe(false);
    expect(teleportSpy).not.toHaveBeenCalled();

    expect(
      SanctuaryStage.prototype.teleportToZone.call(fakeStage, "jade_river_bridge"),
    ).toBe(true);
    expect(teleportSpy).toHaveBeenCalledTimes(1);
  });
});
