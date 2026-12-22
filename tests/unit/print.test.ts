import {test,expect} from "vitest";
import {pressInk,restoreImpression,recoverPrint,createSteleRubbingGrid} from "../../src/rituals/tactileRituals";
import {OpenWorldNavGrid,sampleGroundElevation} from "../../src/world/navGrid";

test("ink positions persist when leaving the sheet or upgrading an older half-print",()=>{
  for(const base of [0,.316]){
    const initial=createSteleRubbingGrid(base),marks=[24530,24610,36012,40236,43312];
    let latest=0;
    for(const k of marks)latest=pressInk(initial,k).ratio;
    const stored=restoreImpression(JSON.parse(JSON.stringify({base,marks})));
    const replay=recoverPrint(latest,stored);
    expect([...replay.grid.cells]).toEqual([...initial.cells]);
    expect(replay.ratio).toBe(latest);
    expect(replay.impression.marks).not.toBe(stored!.marks);
  }
});
test("malformed marks cannot overwrite a valid percentage",()=>{
  for(const sample of [undefined,{},null,{base:1,marks:[]},{base:0,marks:[-1]},
    {base:.21,marks:[65536]},{base:0,marks:[NaN]},{base:.2,marks:new Array(999).fill(1)}])
    expect(restoreImpression(sample)).toBeUndefined();
  expect(recoverPrint(.42,{base:.2,marks:[19]}).impression).toEqual({base:.42,marks:[]});
});
test("moon gate has room on both sides of its centre and three stone treads",()=>{
  const nav=new OpenWorldNavGrid();
  for(const z of [-28.52,-27.5,-26.44]){
    expect(nav.hasLineOfSight(-18,z,-25,z)).toBe(true);
    expect(nav.hasLineOfSight(-25,z,-18,z)).toBe(true);
  }
  for(const z of [-29.2,-25.7])expect(nav.hasLineOfSight(-18,z,-25,z)).toBe(false);
  for(const [z,h] of [[-34.1,0],[-34.619,.106],[-34.98,.23],[-35.5,.335]]){
    expect(sampleGroundElevation(-34.6,z)).toBeCloseTo(h,3);
  }
});
