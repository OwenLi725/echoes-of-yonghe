import {it,expect,describe} from "vitest";
import {createDefaultWorldState,sanitizeWorldState,scatterFeed,addWorldMerit} from "../../src/state/sanctuaryStore";
import {sizeFor} from "../../src/world/shoal";
import {KOI_HATCH_THRESHOLDS as at} from "../../src/data/koiNames";

const now=Date.UTC(2026,11,8,4);
describe("The carp below the bridge and in the journal share one record",()=>{
  it("counts only fish present when the food hit the water and restores each one at its actual size",()=>{
    const w=createDefaultWorldState("2026-12-08",now);
    expect(w.merit).toBe(0);
    for(let day=1;day<=246;day++){
      const prev=w.koi.map(k=>({meals:k.feedCount,size:k.size}));
      const arrived=scatterFeed(w,now);
      expect(w.stats.feedCount).toBe(day);
      expect(w.merit).toBe(day);
      expect(arrived).toBe(Number(at.includes(day)));
      expect(w.koi).toHaveLength(at.filter(v=>v<=day).length);
      for(const [i,k] of w.koi.entries()){
        expect(k.feedCount).toBe(day-at[i]);
        expect(k.size).toBeLessThanOrEqual(1.45);
        if(prev[i])expect(sizeFor(k.size)).toBeGreaterThanOrEqual(sizeFor(prev[i].size));
      }
      if(arrived)expect(sanitizeWorldState(w,now).koi).toEqual(w.koi);
    }
  });
  it("keeps earlier names and feeding records when an older profile has earned additional fish",()=>{
    const old=createDefaultWorldState("2026-12-08",now);
    old.koi[1].name="玉露";
    old.koi[1].size=1.5;
    old.koi[1].feedCount=233;
    const loaded=sanitizeWorldState({...old,merit:176},now);
    expect(loaded.koi.length).toBe(8);
    expect(loaded.koi.slice(0,3)).toEqual(old.koi);
    expect(loaded.koi[7].variety).toBe("showa");
    scatterFeed(loaded,now);
    expect(loaded.koi[1].size).toBe(1.5);
    addWorldMerit(loaded,70,now);
    expect(loaded.koi[8].feedCount).toBe(0);
    expect(sanitizeWorldState(loaded,now).koi).toEqual(loaded.koi);
  });
});
