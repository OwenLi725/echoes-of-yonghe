import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import { SanctuaryAudioEngine } from "../../src/audio/SanctuaryAudio";
import { computeChantingProximityGain } from "../../src/audio/ChantingSynth";
import {
  getBeijingClockSnapshot,
  getSeasonForMonth,
  getShichenForHour,
  getTimeOfDayForHour,
} from "../../src/calendar/beijingCalendar";
import { DISCOVERIES, DISCOVERY_BY_ID } from "../../src/data/discoveries";
import { KING_WEN_HEXAGRAMS } from "../../src/data/hexagrams";
import {
  BEAT_PERIOD_MS,
  ON_BEAT_TOLERANCE_MS,
  createChantingRuntime,
  startChantingSession,
  tapChantingInstrument,
} from "../../src/rituals/chantingRitual";
import { HALL_VERSES, createFortuneState, drawFortuneTicket } from "../../src/rituals/fortuneHalls";
import {
  KEEPSAKE_ITEMS,
  analyzeBirthChart,
  claimAndEquipKeepsake,
  createBespokeKeepsake,
  sanitizeEngraving,
} from "../../src/rituals/keepsakeCatalog";
import {
  BEAD_MATERIALS,
  BEAD_ROUND_TOTAL,
  advancePrayerBead,
  createPrayerBeadsRuntime,
  setBeadMaterial,
  stepBreathCycle,
} from "../../src/rituals/prayerBeads";
import {
  PRAYER_WHEEL_COUNT,
  STELE_COMPLETE_RATIO,
  advanceIncenseBow,
  advanceIncenseIgnite,
  advanceIncenseTake,
  advanceIncenseWave,
  advanceTeaSipBreath,
  advanceTeaSteep,
  advanceTeaWarm,
  applyCylinderShake,
  computeBellStrikePower,
  countSpinningWheels,
  createCylinderShakeState,
  createIncenseCeremony,
  createPrayerWheelBank,
  createSteleRubbingGrid,
  createTeaRitualState,
  dabSteleGrid,
  lightButterLampAt,
  spinPrayerWheel,
  stepPrayerWheelBank,
} from "../../src/rituals/tactileRituals";
import {
  EXPRESSION_OPTIONS,
  HAIR_STYLE_OPTIONS,
  OUTFIT_STYLE_OPTIONS,
  createDefaultPublicLook,
  createInitialStudioState,
} from "../../src/state/avatarStudio";
import {
  HumanAvatarRig,
  createChibiSeatedMonkParts,
  lookForNpcKind,
} from "../../src/scene/avatarRig";
import {
  getMaidenGlbTemplate,
  getNobleGlbTemplate,
  getScholarGlbTemplate,
  isCharacterGlbsReady,
  preloadSanctuaryCharacterGlbs,
} from "../../src/scene/glbModelLoader";
import type { AvatarAction, NpcRigKind } from "../../src/types/sanctuary";
import {
  CO_PRESENCE_MODE_COUNTS,
  MAX_VISIBLE_TAGS,
  TAG_VISIBLE_RADIUS,
  createCoPresenceSim,
} from "../../src/state/coPresenceSim";
import {
  createPresenceSync,
  isValidHelloOrLeavePacket,
  isValidPosePacket,
} from "../../src/state/presenceSync";
import {
  COIN_CAP,
  COIN_REGEN_MS,
  COIN_START,
  TempleSanctuaryStore,
  WISH_FLOAT_MS,
  addWorldMerit,
  countDiscoveries,
  createDefaultWorldState,
  createPrivateWish,
  getWorldRank,
  pruneExpiredWishes,
  sanitizeWishText,
  sanitizeWorldState,
  unlockDiscovery,
} from "../../src/state/sanctuaryStore";
import {
  OpenWorldNavGrid,
  isInsideMainHallCutaway,
  sampleGroundElevation,
} from "../../src/world/navGrid";
import {
  SCENIC_ZONES,
  WORLD_NPCS,
  WORLD_CATS,
  WORLD_PRAYER_WHEELS,
  WORLD_PROPS,
  WORLD_STATIONS,
  ZONE_ORDER,
  resolveZoneAt,
  worldToMapPct,
} from "../../src/world/worldLayout";

describe("OpenWorldNavGrid, 11 Scenic Zones & Elevation", () => {
  const nav = new OpenWorldNavGrid();

  it("defines 11 scenic zones, 20 NPCs, 3 cats, 7 prayer wheels, and procedural 3D props without v2 raster paths", () => {
    expect(ZONE_ORDER).toHaveLength(11);
    expect(WORLD_NPCS).toHaveLength(20);
    expect(WORLD_CATS).toHaveLength(3);
    expect(WORLD_PRAYER_WHEELS).toHaveLength(7);

    const teaStation = WORLD_STATIONS.find((s) => s.id === "st_tea_pavilion");
    expect(teaStation).toBeDefined();
    expect(teaStation?.kind).toBe("tea_ritual");

    for (const id of ZONE_ORDER) {
      const z = SCENIC_ZONES[id];
      expect(resolveZoneAt(z.spawnX, z.spawnZ)).toBe(id);
      const pct = worldToMapPct(z.spawnX, z.spawnZ);
      expect(pct.x).toBeGreaterThanOrEqual(8);
      expect(pct.x).toBeLessThanOrEqual(92);
      expect(pct.y).toBeGreaterThanOrEqual(10);
      expect(pct.y).toBeLessThanOrEqual(91);
    }

    for (const prop of WORLD_PROPS) {
      expect(prop.kind.length).toBeGreaterThan(0);
      expect("sprite" in prop).toBe(false);
    }
  });

  it("routes A* cleanly from South Ginkgo Avenue across Jinshui Bridge into Main Hall terrace", () => {
    expect(nav.isWalkable(-10, 17)).toBe(false);
    expect(nav.isWalkable(15, 17)).toBe(false);
    expect(nav.isWalkable(0, 17)).toBe(true);

    const path = nav.findPath(0, 47.5, 0, -32.2);
    expect(path.length).toBeGreaterThan(0);
    const end = path[path.length - 1];
    expect(Math.hypot(end.x - 0, end.z - -32.2)).toBeLessThan(1.2);
  });

  it("connects SE Pine Tea Grove via Stepping Stones to Tianji Garden, and West Moon Gate to Stele Garden", () => {
    const eastPath = nav.findPath(30.5, 38.5, 34.0, -14.2);
    expect(eastPath.length).toBeGreaterThan(0);
    const westPath = nav.findPath(0, 3.416, -34.5, -34.0);
    expect(westPath.length).toBeGreaterThan(0);
    const overlookPath = nav.findPath(-34.5, -34.0, -33.2, -51.2);
    expect(overlookPath.length).toBeGreaterThan(0);
  });

  it("samples Jinshui Bridge (y > 1.2), stepping stones, Main Hall terrace & live cutaway", () => {
    expect(sampleGroundElevation(0, 47.5)).toBe(0);
    expect(sampleGroundElevation(0, 17.0)).toBeGreaterThan(1.2);
    expect(sampleGroundElevation(29.4, 17.0)).toBeGreaterThan(0.2);
    expect(sampleGroundElevation(0, -35.0)).toBeCloseTo(1.15, 2);
    expect(isInsideMainHallCutaway(0, -10.0)).toBe(false);
    expect(isInsideMainHallCutaway(0, -32.2)).toBe(true);
  });

  it("slides safely along riverbanks without entering blocked cells", () => {
    const p1 = nav.moveWithSlide(-10, 23.2, 0, -4.0);
    expect(nav.isWalkable(p1.x, p1.z)).toBe(true);
    expect(p1.z).toBeGreaterThan(22.0);
  });
});

describe("Tactile Rituals (Wheels, Incense, Butter Lamps, Stele, Bell, Tea Pavilion)", () => {
  it("spins 7 Tibetan prayer wheels and triggers 七轮齐转 resonance", () => {
    const bank = createPrayerWheelBank();
    expect(bank.wheels).toHaveLength(PRAYER_WHEEL_COUNT);
    let resonated = false;
    for (let i = 0; i < PRAYER_WHEEL_COUNT; i += 1) {
      const res = spinPrayerWheel(bank, i, 6.0, 1000 + i * 30);
      expect(res.spun).toBe(true);
      if (res.justResonated) resonated = true;
    }
    expect(resonated).toBe(true);
    expect(bank.resonanceActive).toBe(true);
    expect(countSpinningWheels(bank)).toBe(7);

    for (let t = 0; t < 50; t += 1) stepPrayerWheelBank(bank, 0.1);
    expect(bank.resonanceActive).toBe(false);
    expect(countSpinningWheels(bank)).toBe(0);
  });

  it("enforces 3-step incense etiquette (take -> ignite -> wave -> 3 bows)", () => {
    let st = createIncenseCeremony();
    expect(st.step).toBe("take");
    st = advanceIncenseTake(st);
    expect(st.step).toBe("ignite");
    st = advanceIncenseIgnite(st, 0.5);
    expect(st.step).toBe("ignite");
    st = advanceIncenseIgnite(st, 0.6);
    expect(st.step).toBe("wave");
    st = advanceIncenseWave(st, 1.0);
    expect(st.step).toBe("bow_plant");

    let r = advanceIncenseBow(st);
    expect(r.justCompleted).toBe(false);
    r = advanceIncenseBow(r.next);
    expect(r.justCompleted).toBe(false);
    r = advanceIncenseBow(r.next);
    expect(r.justCompleted).toBe(true);
    expect(r.next.step).toBe("complete");
    expect(r.next.completedCount).toBe(1);
  });

  it("lights all 7 butter lamps for 七星长明 without double counting", () => {
    let lamps = [true, false, false, true, false, false, false];
    const dup = lightButterLampAt(lamps, 0);
    expect(dup.justLit).toBe(false);

    let allLit = false;
    for (let i = 0; i < lamps.length; i += 1) {
      const r = lightButterLampAt(lamps, i);
      lamps = r.next;
      if (r.allLit) allLit = true;
    }
    expect(allLit).toBe(true);
    expect(lamps.every(Boolean)).toBe(true);
  });

  it("completes 乌金拓 stele ink rubbing threshold", () => {
    const grid = createSteleRubbingGrid(0);
    let completed = false;
    let ratio = 0;
    for (let y = 0.05; y <= 0.95; y += 0.15) {
      for (let x = 0.05; x <= 0.95; x += 0.15) {
        const res = dabSteleGrid(grid, x, y, 0.22, 0.6);
        ratio = res.ratio;
        if (res.justCompleted) completed = true;
      }
    }
    expect(ratio).toBeGreaterThanOrEqual(STELE_COMPLETE_RATIO);
    expect(completed).toBe(true);
  });

  it("completes Pine-Wind Tea Pavilion brewing and 3-breath cycle", () => {
    let tea = createTeaRitualState(0);
    expect(tea.step).toBe("warm");
    tea = advanceTeaWarm(tea);
    expect(tea.step).toBe("steep");
    tea = advanceTeaSteep(tea, 1.0);
    expect(tea.step).toBe("sip");
    let res = advanceTeaSipBreath(tea);
    expect(res.justCompleted).toBe(false);
    res = advanceTeaSipBreath(res.next);
    expect(res.justCompleted).toBe(false);
    res = advanceTeaSipBreath(res.next);
    expect(res.justCompleted).toBe(true);
    expect(res.next.completedCount).toBe(1);
  });

  it("shakes bamboo fortune cylinder & scales bell strike power monotonically", () => {
    const shake = createCylinderShakeState();
    let ejected = false;
    for (let i = 0; i < 12; i += 1) {
      const r = applyCylinderShake(shake, 80 * (i % 2 === 0 ? 1 : -1), 30);
      if (r.ejected) ejected = true;
    }
    expect(ejected).toBe(true);
    expect(computeBellStrikePower(1.0)).toBeGreaterThan(computeBellStrikePower(0.3));
  });
});

describe("Chanting Rhythm, 36 Fortune Lots, 64 Hexagrams & Zero-Charge Keepsakes", () => {
  it("scores wooden fish beats within 900ms ± 180ms window", () => {
    let rt = startChantingSession(createChantingRuntime(), 10_000, 0);
    const onBeat = tapChantingInstrument(
      rt,
      "woodfish",
      10_000 + BEAT_PERIOD_MS + ON_BEAT_TOLERANCE_MS - 10,
    );
    expect(onBeat.beatInfo.onBeat).toBe(true);
    expect(onBeat.beatInfo.streak).toBe(1);

    rt = onBeat.runtime;
    const offBeat = tapChantingInstrument(rt, "woodfish", 10_000 + BEAT_PERIOD_MS * 2 + 420);
    expect(offBeat.beatInfo.onBeat).toBe(false);
    expect(offBeat.beatInfo.streak).toBe(0);
  });

  it("provides 36 classical lots and 64 King Wen hexagrams with Wu Xing diagnosis", () => {
    expect(KING_WEN_HEXAGRAMS).toHaveLength(64);
    const total = HALL_VERSES.luck.length + HALL_VERSES.career.length + HALL_VERSES.love.length;
    expect(total).toBe(36);
    const drawn = drawFortuneTicket(createFortuneState(), "luck", () => 0.25);
    expect(drawn.ticket.verse.poem).toHaveLength(4);
    expect(drawn.ticket.verse.hexagram.number).toBeGreaterThanOrEqual(1);
    expect(drawn.ticket.verse.hexagram.number).toBeLessThanOrEqual(64);
    expect(["metal", "wood", "water", "fire", "earth"]).toContain(
      drawn.ticket.verse.wuxing.lacking,
    );
  });

  it("enforces zero currency/price strings in bilingual keepsakes & sanitizes XSS engravings", () => {
    const forbidden = /(\$|¥|￥|RMB|USD|CNY|价格|售价|购买|下单|购物车|\u4ef7\u683c|\u552e\u4ef7|\u8d2d\u4e70|\u4e0b\u5355|\u8d2d\u7269\u8f66|checkout)/i;
    expect(KEEPSAKE_ITEMS.length).toBeGreaterThanOrEqual(15);
    for (const item of KEEPSAKE_ITEMS) {
      const joined = `${item.nameZh} ${item.nameEn} ${item.storyZh} ${item.storyEn} ${item.craftZh} ${item.craftEn}`;
      expect(forbidden.test(joined)).toBe(false);
    }

    const chart = analyzeBirthChart(1995, 8, 4);
    expect(["metal", "wood", "water", "fire", "earth"]).toContain(chart.favorable);

    const clean = sanitizeEngraving("<script>长安顺遂啊</script>");
    expect(clean).not.toContain("<");
    expect(clean).not.toContain(">");
    expect(clean.length).toBeLessThanOrEqual(4);

    const bespoke = createBespokeKeepsake({
      year: 1995,
      month: 8,
      shichenIndex: 4,
      materialId: "mat-fire",
      spacerId: "sp-lotus",
      themeId: "calm",
      engraving: "长安",
    });
    expect(bespoke.titleZh.length).toBeGreaterThan(0);

    const lockedStudio = createInitialStudioState();
    expect(claimAndEquipKeepsake(lockedStudio, "hd-bagua").ok).toBe(false);
    expect(claimAndEquipKeepsake(lockedStudio, "xx-poju").ok).toBe(false);

    const unlockedStudio = { ...lockedStudio, hiddenUnlocked: true, xiexiuUnlocked: true };
    const equipped = claimAndEquipKeepsake(unlockedStudio, KEEPSAKE_ITEMS[0].id).state;
    expect(equipped.claimedIds).toContain(KEEPSAKE_ITEMS[0].id);
  });
});

describe("108 Prayer Beads & 4-2-6 Breathing State Machine", () => {
  it("advances 0..108, awards quarter milestones (27/54/81/108), wraps round, and switches materials", () => {
    let rt = createPrayerBeadsRuntime(0, 0, "sandalwood");
    expect(BEAD_MATERIALS).toHaveLength(4);

    rt = setBeadMaterial(rt, "jade");
    expect(rt.material).toBe("jade");

    let quarters = 0;
    let roundsCompleted = 0;
    for (let i = 1; i <= BEAD_ROUND_TOTAL; i += 1) {
      const res = advancePrayerBead(rt, 1000 + i * 250);
      rt = res.runtime;
      if (res.quarterMilestone) quarters += 1;
      if (res.completedRound) roundsCompleted += 1;
      if (i === 27 || i === 54 || i === 81) {
        expect(res.quarterMilestone).toBe(true);
        expect(res.completedRound).toBe(false);
        expect(rt.count).toBe(i);
      }
      if (i === 108) {
        expect(res.quarterMilestone).toBe(true);
        expect(res.completedRound).toBe(true);
        expect(rt.count).toBe(0);
        expect(rt.rounds).toBe(1);
      }
    }
    expect(quarters).toBe(4);
    expect(roundsCompleted).toBe(1);
  });

  it("cycles 4-2-6 breathing phases accurately (4s inhale / 2s hold / 6s exhale)", () => {
    let rt = createPrayerBeadsRuntime();
    let b = stepBreathCycle(rt, 2000);
    expect(b.phase).toBe("inhale");
    expect(b.cycleChanged).toBe(false);

    b = stepBreathCycle(b.runtime, 2500); // 4500ms -> hold
    expect(b.phase).toBe("hold");

    b = stepBreathCycle(b.runtime, 2500); // 7000ms -> exhale
    expect(b.phase).toBe("exhale");

    b = stepBreathCycle(b.runtime, 5500); // 12500ms -> wrapped to 500ms -> inhale
    expect(b.cycleChanged).toBe(true);
    expect(b.phase).toBe("inhale");
  });
});

describe("Co-Presence Simulator & Strict PresenceSync Packet Validation", () => {
  const nav = new OpenWorldNavGrid();

  it("supports sparse (12), festive (24), solo (0), MAX_VISIBLE_TAGS=10 within 22m, reciprocal bow & blessing", () => {
    expect(CO_PRESENCE_MODE_COUNTS).toEqual({ sparse: 12, festive: 24, solo: 0 });
    const sim = createCoPresenceSim(nav, "sparse", 42);
    expect(sim.getTravelers()).toHaveLength(12);

    sim.setMode("festive");
    expect(sim.getTravelers()).toHaveLength(24);

    // Step simulation and ensure every traveler stays inside valid walkable bounds
    for (let i = 0; i < 40; i += 1) {
      sim.step(0.1, 10_000 + i * 100, 0, 40);
    }
    for (const t of sim.getTravelers()) {
      expect(nav.isWalkable(t.x, t.z)).toBe(true);
    }

    const visibleTags = sim.getVisibleTaggedTravelers(0, 17);
    expect(visibleTags.length).toBeLessThanOrEqual(MAX_VISIBLE_TAGS);
    for (const t of visibleTags) {
      expect(Math.hypot(t.x - 0, t.z - 17)).toBeLessThanOrEqual(TAG_VISIBLE_RADIUS);
    }

    const target = sim.receiveBlessingTarget(0, 17);
    expect(target).not.toBeNull();
    expect(target?.lastBlessingAtMs).toBeGreaterThan(0);

    // Move player right next to first traveler and verify reciprocal bow
    const near = sim.getTravelers()[0];
    const bowed = sim.triggerReciprocalBow(near.x, near.z, 8);
    expect(bowed).toBeGreaterThanOrEqual(1);

    sim.setMode("solo");
    expect(sim.getTravelers()).toHaveLength(0);
    expect(sim.receiveBlessingTarget(0, 17)).toBeNull();
  });

  it("validates BroadcastChannel packets strictly and drops malformed / prototype-pollution payloads", () => {
    const validUuid = "11111111-1111-4111-8111-111111111111";
    const validPose = {
      type: "pose",
      presenceId: validUuid,
      seq: 1,
      x: 0,
      z: 17,
      face: 0.5,
      action: "walking",
      stage: "empty",
      look: createDefaultPublicLook("peer"),
    };
    expect(isValidPosePacket(validPose)).toBe(true);

    const protoPoison = JSON.parse(
      `{"type":"pose","presenceId":"${validUuid}","seq":2,"x":0,"z":17,"face":0,"action":"still","stage":"empty","__proto__":{"polluted":true}}`,
    );
    expect(isValidPosePacket(protoPoison)).toBe(false);
    expect(isValidPosePacket({ ...validPose, x: 999 })).toBe(false);
    expect(isValidPosePacket({ ...validPose, face: 4.5 })).toBe(false);
    expect(isValidPosePacket({ ...validPose, presenceId: "not-a-uuid" })).toBe(false);
    expect(isValidPosePacket({ ...validPose, extra: 1 })).toBe(false);
    expect(isValidHelloOrLeavePacket({ type: "hello", presenceId: validUuid, seq: 1 })).toBe(true);
    expect(isValidHelloOrLeavePacket({ type: "hello", presenceId: validUuid, seq: 0 })).toBe(false);

    const sync = createPresenceSync({ selfPresenceId: "22222222-2222-4222-8222-222222222222" });
    sync.receiveMessage(protoPoison, 1000);
    expect(sync.getPeers()).toHaveLength(0);
    sync.receiveMessage(validPose, 1000);
    expect(sync.getPeers()).toHaveLength(1);
    // Stale seq dropped
    sync.receiveMessage({ ...validPose, seq: 1, x: 10 }, 1100);
    expect(sync.getPeers()[0].toX).toBe(0);
    sync.close();
  });
});

describe("Dual IndexedDB SanctuaryStore, Coin Regen, 3-Day Wishes & Audio Engine", () => {
  it("never touches localStorage and persists dual IndexedDB stores cleanly", async () => {
    const getItemSpy = vi.fn();
    const setItemSpy = vi.fn();
    (globalThis as unknown as { localStorage?: unknown }).localStorage = {
      length: 0,
      getItem: getItemSpy,
      setItem: setItemSpy,
    };

    const store = new TempleSanctuaryStore();
    const { world } = await store.load();
    world.merit = 42;
    world.currentZone = "main_hall_sutra";
    world.visitedZones.push("main_hall_sutra");
    world.beadCount = 27;
    world.beadRounds = 1;

    const wish = createPrivateWish("<b>愿平安</b>", "gold", "jade_river_bridge", Date.now());
    expect(wish.text).toBe("愿平安");
    expect(wish.expiresAtMs - wish.createdAtMs).toBe(WISH_FLOAT_MS);
    expect(sanitizeWishText("  心灯常明\u0000 ")).toBe("心灯常明");

    store.scheduleSave(world, [wish]);
    await store.flush();
    store.close();

    const store2 = new TempleSanctuaryStore();
    const reloaded = await store2.load();
    expect(reloaded.world.merit).toBe(42);
    expect(reloaded.world.currentZone).toBe("main_hall_sutra");
    expect(reloaded.world.beadCount).toBe(27);
    expect(reloaded.world.beadRounds).toBe(1);
    expect(reloaded.wishes).toHaveLength(1);
    expect(reloaded.wishes[0].text).toBe("愿平安");

    await store2.clearPrivateWishes();
    store2.close();

    const store3 = new TempleSanctuaryStore();
    const afterClear = await store3.load();
    expect(afterClear.wishes).toHaveLength(0);
    expect(afterClear.world.merit).toBe(42);
    store3.close();

    expect(getItemSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it("sanitizes corrupted state, regenerates coins every 45s up to 12, and prunes 3-day wishes", () => {
    const nowMs = 10_000_000;
    const raw = {
      merit: -50,
      coins: 5,
      lastActiveAtMs: nowMs - COIN_REGEN_MS * 10,
      beadCount: 999,
      coPresenceMode: "invalid",
      currentZone: "unknown",
    };
    const sanitized = sanitizeWorldState(raw, nowMs);
    expect(sanitized.merit).toBe(0);
    expect(sanitized.coins).toBe(COIN_CAP);
    expect(sanitized.beadCount).toBe(BEAD_ROUND_TOTAL);
    expect(sanitized.coPresenceMode).toBe("sparse");
    expect(sanitized.currentZone).toBe("south_ginkgo_avenue");

    const def = createDefaultWorldState("2026-12-07", nowMs);
    expect(def.coins).toBe(COIN_START);
    expect(DISCOVERIES).toHaveLength(40);
    expect(countDiscoveries(def)).toBe(1);

    const disc = unlockDiscovery(def, "seven_wheels", nowMs);
    expect(disc.unlocked).toBe(true);
    expect(disc.reward).toBe(DISCOVERY_BY_ID.seven_wheels.meritReward);
    addWorldMerit(def, 300, nowMs);
    expect(def.koi.length).toBe(9);
    expect(getWorldRank(def.merit).current.level).toBeGreaterThanOrEqual(5);

    const expired = createPrivateWish("过期愿望", "ivory", "jade_river_bridge", 1_000);
    const fulfilled = {
      ...createPrivateWish("已圆满", "gold", "jade_river_bridge", 1_000),
      fulfilledAtMs: 5_000,
    };
    const fresh = createPrivateWish("新愿", "pink", "jade_river_bridge", 1_000 + WISH_FLOAT_MS);
    const kept = pruneExpiredWishes([expired, fulfilled, fresh], 2_000 + WISH_FLOAT_MS);
    expect(kept.map((w) => w.text)).toEqual(["已圆满", "新愿"]);
  });

  it("computes Beijing calendar parts and initializes SanctuaryAudioEngine safely", () => {
    const snap = getBeijingClockSnapshot(Date.UTC(2026, 11, 7, 10, 0, 0)); // 18:00 Beijing -> dusk
    expect(snap.timeOfDay).toBe("dusk");
    expect(getSeasonForMonth(12)).toBe("winter");
    expect(getTimeOfDayForHour(6)).toBe("dawn");
    expect(getShichenForHour(23).index).toBe(0);

    expect(computeChantingProximityGain(0, -38.5, false)).toBeGreaterThan(
      computeChantingProximityGain(0, 47.5, false),
    );

    const audio = new SanctuaryAudioEngine(createDefaultWorldState().settings.audio);
    audio.unlock();
    audio.setFocusSoftened(true);
    expect(audio.getState().focusSoftened).toBe(true);
    expect(audio.getState().unlocked).toBe(false); // headless Node has no window.AudioContext
    audio.dispose();
  });
});

describe("Route 2 CC0 GLB Assets, AvatarRig Outfits/Hair/Expressions & Monk Baking", () => {
  it("preloads and parses all 3 KayKit CC0 GLBs with expected meshes and 9 curated animations on chibi_scholar.glb", async () => {
    await preloadSanctuaryCharacterGlbs();
    expect(isCharacterGlbsReady()).toBe(true);

    const scholar = getScholarGlbTemplate();
    const maiden = getMaidenGlbTemplate();
    const noble = getNobleGlbTemplate();
    expect(scholar).not.toBeNull();
    expect(maiden).not.toBeNull();
    expect(noble).not.toBeNull();

    expect(scholar!.scene.getObjectByName("Scholar_Body")).toBeDefined();
    expect(scholar!.scene.getObjectByName("Scholar_Head")).toBeDefined();
    expect(scholar!.scene.getObjectByName("Monk_Head")).toBeDefined();

    expect(maiden!.scene.getObjectByName("Maiden_Body")).toBeDefined();
    expect(maiden!.scene.getObjectByName("Maiden_Head")).toBeDefined();

    expect(noble!.scene.getObjectByName("Noble_Body")).toBeDefined();
    expect(noble!.scene.getObjectByName("Noble_Head")).toBeDefined();

    expect(scholar!.animations).toHaveLength(9);
    const clipNames = scholar!.animations.map((a) => a.name).sort();
    expect(clipNames).toEqual([
      "Cheer",
      "Idle",
      "Interact",
      "PickUp",
      "Running_A",
      "Sit_Floor_Down",
      "Sit_Floor_Idle",
      "Walking_A",
      "Walking_B",
    ]);
  });

  it("supports all 5 outfits, all 12 hair styles, and all 8 expressions on HumanAvatarRig without throwing in Node", async () => {
    await preloadSanctuaryCharacterGlbs();

    const baseLook = createDefaultPublicLook("local");
    const rig = new HumanAvatarRig(baseLook);
    expect(rig.group.children.length).toBeGreaterThan(0);

    const outfitIds = OUTFIT_STYLE_OPTIONS.map((o) => o.id);
    expect(outfitIds).toEqual([
      "newChinese",
      "hanfuCape",
      "zenRobe",
      "trenchCoat",
      "imperialBroca",
    ]);
    for (const outfit of outfitIds) {
      rig.applyLook({ ...baseLook, outfit });
      expect(rig.getLook().outfit).toBe(outfit);
    }

    expect(HAIR_STYLE_OPTIONS).toHaveLength(12);
    for (const hair of HAIR_STYLE_OPTIONS) {
      rig.applyLook({ ...baseLook, hairStyle: hair.id });
      expect(rig.getLook().hairStyle).toBe(hair.id);
    }

    expect(EXPRESSION_OPTIONS).toHaveLength(8);
    for (const expr of EXPRESSION_OPTIONS) {
      rig.applyLook({ ...baseLook, expression: expr.id });
      expect(rig.getLook().expression).toBe(expr.id);
    }

    const actions: AvatarAction[] = [
      "still",
      "walking",
      "greeting",
      "bowing",
      "chanting",
      "woodfish",
      "sitting",
    ];
    let t = 0;
    for (const act of actions) {
      t += 0.05;
      rig.animate(act, t, t, false, 0.016);
    }
    rig.dispose();

    const npcKinds: NpcRigKind[] = [
      "sweeping_monk",
      "pilgrim_lady",
      "pilgrim_gentleman",
      "abbot_master",
      "player_scholar",
    ];
    for (const kind of npcKinds) {
      const npcRig = new HumanAvatarRig(lookForNpcKind(kind), undefined, true);
      npcRig.animate("still", 0, 0.1, false, 0.016);
      npcRig.dispose();
    }

    const monkParts = createChibiSeatedMonkParts();
    expect(monkParts.bodyGeo.getAttribute("position").count).toBeGreaterThan(100);
    expect(monkParts.headGeo.getAttribute("position").count).toBeGreaterThan(50);
    expect(monkParts.cushionGeo.getAttribute("position").count).toBeGreaterThan(30);
    monkParts.bodyGeo.computeBoundingBox();
    expect(monkParts.bodyGeo.boundingBox!.min.y).toBeCloseTo(0, 3);
    monkParts.bodyGeo.dispose();
    monkParts.headGeo.dispose();
    monkParts.cushionGeo.dispose();
    monkParts.paletteTex.dispose();
  });

  it("prevents cumulative bone-rotation drift across 120 frames of bowing, chanting & petting and restores upright pose on still", async () => {
    await preloadSanctuaryCharacterGlbs();

    for (const reduceMotion of [false, true]) {
      const rig = new HumanAvatarRig(createDefaultPublicLook("local"));
      const hips = rig.group.getObjectByName("hips");
      const spine = rig.group.getObjectByName("spine");
      const head = rig.group.getObjectByName("head");
      expect(hips).toBeDefined();
      expect(spine).toBeDefined();
      expect(head).toBeDefined();

      let elapsed = 0;
      for (const action of ["bowing", "chanting", "petting"] as const) {
        for (let frame = 0; frame < 120; frame += 1) {
          elapsed += 0.016;
          rig.animate(action, elapsed, elapsed, reduceMotion, 0.016);
          expect(Math.abs(hips!.rotation.x)).toBeLessThan(0.45);
          expect(Math.abs(spine!.rotation.x)).toBeLessThan(0.55);
          expect(Math.abs(head!.rotation.x)).toBeLessThan(0.55);
        }

        // Transition back to "still" and verify upright rest pose is restored
        elapsed += 0.016;
        rig.animate("still", elapsed, elapsed, reduceMotion, 0.016);
        expect(Math.abs(hips!.rotation.x)).toBeLessThan(0.05);
        expect(Math.abs(spine!.rotation.x)).toBeLessThan(0.15);
        expect(Math.abs(head!.rotation.x)).toBeLessThan(0.15);
      }

      rig.dispose();
    }
  });
});
