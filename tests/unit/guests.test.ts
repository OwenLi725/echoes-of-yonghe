import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { firstRoomLook, visitorNames } from "../../src/state/guestBook";
import { createDefaultPublicLook, isValidPublicLook } from "../../src/state/avatarStudio";
import { TempleSanctuaryStore } from "../../src/state/sanctuaryStore";

test("first-time guests get eight distinct validated looks, including simultaneous arrivals", () => {
  const beforeEveryoneHasChanged = Array.from({ length: 8 }, () => ({ look: createDefaultPublicLook() }));
  const looks = beforeEveryoneHasChanged.map((_, i) => firstRoomLook(beforeEveryoneHasChanged.slice(0, i)));
  expect(looks.every(isValidPublicLook)).toBe(true);
  expect(new Set(looks.map(v => JSON.stringify(v))).size).toBe(8);
  expect(new Set(looks.map(v => v.outfitColor)).size).toBe(6);
  const occupied = [{ look: looks[1] }];
  expect(firstRoomLook(occupied)).not.toEqual(looks[1]);
});

test("anonymous names are distinct even on collisions and consistent across viewers", () => {
  const ids = Array.from({length: 8}, (_, i) => "d35eaeab-2f8a-4042-9cc5-fffffffffff" + i);
  const roster = visitorNames(ids);
  expect(roster).toEqual(visitorNames(ids.reverse()));
  expect(new Set(roster.values()).size).toBe(8);
  for (const name of roster.values()) expect(name).toMatch(/^[\u3400-\u9fff]{2}$/);
});

test("old profiles including unchanged defaults are never issued a new outfit", async () => {
  for (const i of [0, 3]) {
    const owner = "test-returning-" + i;
    const original = new TempleSanctuaryStore(owner);
    const { firstVisit, world } = await original.load();
    expect(firstVisit).toBe(true);
    world.studio.look = firstRoomLook(Array.from({ length: i }, () => ({})));
    original.scheduleSave(world);
    expect(await original.flush()).toBe(true);
    original.close();
    const again = new TempleSanctuaryStore(owner);
    const restored = await again.load();
    expect(restored.firstVisit).toBe(false);
    expect(restored.world.studio.look).toEqual(world.studio.look);
    again.close();
  }
});
