import {describe,it,expect} from "vitest";
import {sections,journeys,activeSeal} from "../../src/data/album";
import {DISCOVERIES} from "../../src/data/discoveries";
import {WORLD_STATIONS,SCENIC_ZONES,resolveZoneAt} from "../../src/world/worldLayout";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {collectKeepsakes,createDefaultWorldState,sanitizeWorldState} from "../../src/state/sanctuaryStore";
import type {DiscoveryId} from "../../src/types/sanctuary";
describe("five scrolls of seals",()=>{
  it("uses every design once and reopens to the last impression",()=>{
    const all:DiscoveryId[]=sections.flatMap(s=>s.list);
    expect(new Set(all).size).toBe(40);
    expect([...all].sort()).toEqual(DISCOVERIES.map(d=>d.id).sort());
    for(const [page,s] of sections.entries()){
      expect(s.list).toHaveLength(8);
      for(const seal of s.list){
        const next=activeSeal({realm_archway:10,[seal]:20});
        expect(next).toEqual({page,seal});
      }
    }
    expect(activeSeal({})).toEqual({page:0,seal:"realm_archway"});
  });
  it("collects old sound and bead accomplishments once, without extra points or private data",()=>{
    const t=Date.now();
    const prev=createDefaultWorldState("2026-12-07",t);
    prev.echoScore=[8,13,0,26];prev.beadRounds=4;prev.teaBrewCount=32;
    const game=sanitizeWorldState({...prev,discoveries:{realm_archway:99,first_snow_crane:1e29}},t);
    expect(game.merit).toBe(prev.merit);
    expect(game.discoveries).toEqual({realm_archway:99,strand:t,listening:t});
    expect(game.teaBrewCount).toBe(32);
    game.teaLeaves=[12,0,13];collectKeepsakes(game,t+110);
    expect(game.discoveries.three_teas).toBeUndefined();
    game.teaLeaves[1]=t+200;collectKeepsakes(game,t+200);
    const again=sanitizeWorldState(game,t+4000);
    expect(again.merit).toBe(prev.merit);
    expect(again.discoveries).toEqual({realm_archway:99,strand:t,listening:t,three_teas:t+200});
    expect(again.teaLeaves).toEqual([12,t+200,13]);
  });
  it("leads from all eleven entries to a clear stop within reach of the intended action",()=>{
    const nav=new OpenWorldNavGrid();
    let checked=0;
    for(const [key,v] of Object.entries(journeys)){
      expect(nav.isWalkable(v.x,v.z),key).toBe(true);
      expect(resolveZoneAt(v.x,v.z),key).toBe(v.zone);
      for(const z of Object.values(SCENIC_ZONES)){
        const message=z.id+" to "+key;
        const end=nav.findPath(z.spawnX,z.spawnZ,v.x,v.z).at(-1)!;
        expect(end,message).toBeDefined();
        expect(Math.hypot(end.x-v.x,end.z-v.z),message).toBeLessThan(1.51);
        if(v.station){
          const dist=(s:{x:number;z:number})=>Math.hypot(end.x-s.x,end.z-s.z);
          const near=WORLD_STATIONS.filter(s=>dist(s)<=s.radius).sort((a,b)=>dist(a)-dist(b))[0];
          expect(near?.id,message).toBe(v.station);
        }
        checked++;
      }
    }
    expect(checked).toBe(440);
  });
});
