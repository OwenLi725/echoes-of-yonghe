import { describe, expect, it } from "vitest";
import { ECHO_STOPS, arrangeEcho, echoPhrase, readEchoScore } from "../../src/ui/echoJourney";
import { OpenWorldNavGrid } from "../../src/world/navGrid";

describe("Echo Journey", () => {
  it("keeps a playable prefix of four bounded base-three phrases", () => {
    expect(readEchoScore(null)).toEqual([]);
    expect(readEchoScore([1, 0, 25, 26, 5])).toEqual([1, 0, 25, 26]);
    for (const invalid of [null, undefined, false, -1, 27, 1.5, "3", Infinity, NaN]) {
      expect(readEchoScore([5, invalid, 9])).toEqual([5]);
    }
    for (let i = 0; i < 27; i++) {
      const [a, b, c] = echoPhrase(i);
      expect(9 * a + 3 * b + c).toBe(i);
    }
  });

  it("has walkable paths between the gate and all successive performance spots", () => {
    const nav = new OpenWorldNavGrid();
    let start = { x: 0, z: 47.5 };
    for (const target of ECHO_STOPS) {
      const path = nav.findPath(start.x, start.z, target.x, target.z);
      expect(path.length).toBeGreaterThan(0);
      const end = path[path.length - 1];
      expect(Math.hypot(end.x - target.x, end.z - target.z)).toBeLessThan(1.35);
      start = end;
    }
  });

  it("renders each saved musical choice, with a deterministic reprise", () => {
    const base = [5, 19, 8, 6];
    const song = arrangeEcho(base);
    expect(arrangeEcho(base.slice())).toEqual(song);
    expect(new Set(song.notes.map(n=>n.voice))).toHaveLength(5);
    for (let i = 0; i < 4; i++) {
      const variant = base.slice();
      variant[i] = 13;
      expect(arrangeEcho(variant)).not.toEqual(song);
    }
    for (const seq of [[0, 0, 0, 0], [26, 26, 26, 26]]) {
      const { notes, length } = arrangeEcho(seq);
      expect(length).toBeGreaterThan(20);
      expect(length).toBeLessThan(30);
      for (const n of notes) {
        expect(n.time).toBeGreaterThanOrEqual(0);
        expect(n.time).toBeLessThan(length);
        expect(n.pitch).toBeLessThan(5);
      }
    }
  });
});
