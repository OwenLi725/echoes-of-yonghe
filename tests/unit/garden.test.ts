import {describe,it,expect} from "vitest";
import {adjustGarden,gardenLight} from "../../src/calendar/garden";
import {createDefaultSettings,createDefaultWorldState,sanitizeWorldState} from "../../src/state/sanctuaryStore";

describe("Seasons in the courtyards",()=>{
  it("preserves saved seasons and defaults older saves to the ginkgo avenue",()=>{
    const initial=createDefaultWorldState();
    expect(gardenLight(initial.settings)).toEqual({timeOfDay:"noon",weather:"sunny",season:"autumn"});
    for(const season of ["spring","summer","autumn","winter","unrecognised",undefined]){
      const restored=sanitizeWorldState({...initial,settings:{...initial.settings,season}});
      expect(gardenLight(restored.settings).season).toBe(!season||season==="unrecognised"?"autumn":season);
    }
  });
  it("changes at Beijing midnight, including the leap-year boundary",()=>{
    const s={...createDefaultSettings(),atmosphereMode:"live" as const};
    for(const [date,before,after] of [
      ["2028-02-29","winter","spring"],["2028-05-31","spring","summer"],
      ["2028-08-31","summer","autumn"],["2028-11-30","autumn","winter"]]){
      const turn=Date.parse(date+"T16:00:00Z");
      expect(gardenLight(s,turn-1).season).toBe(before);
      expect(gardenLight(s,turn).season).toBe(after);
    }
  });
  it("leaves the clock running through a shower, freezes the time on a manual season change",()=>{
    const at=Date.parse("2026-04-05T09:20:00Z");
    const rainy=adjustGarden({...createDefaultSettings(),atmosphereMode:"live"},{weather:"rain"},at);
    expect(rainy.atmosphereMode).toBe("live");
    expect(gardenLight(rainy,at)).toEqual({timeOfDay:"dusk",weather:"rain",season:"spring"});
    expect(gardenLight(rainy,at+4*3600_000).timeOfDay).toBe("night");
    const warm=adjustGarden(rainy,{season:"summer"},at);
    expect(warm.atmosphereMode).toBe("custom");
    expect(gardenLight(warm,at+4*3600_000)).toEqual({timeOfDay:"dusk",weather:"rain",season:"summer"});
  });
  it("starts a manual setting from what was shown",()=>{
    const prior=createDefaultSettings();
    prior.timeOfDay="night";prior.weather="snow";
    const spring=adjustGarden(prior,{season:"spring"});
    expect(spring.atmosphereMode).toBe("sunlit");
    expect(spring.weather).toBe("snow");
    expect(gardenLight(adjustGarden(spring,{weather:"mist"}))).toEqual({timeOfDay:"noon",weather:"mist",season:"spring"});
    expect(gardenLight(adjustGarden(spring,{timeOfDay:"dawn"}))).toEqual({timeOfDay:"dawn",weather:"sunny",season:"spring"});
  });
});
