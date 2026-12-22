import {describe,it,expect} from "vitest";
import {HALL_VERSES,drawFortuneTicket} from "../../src/rituals/fortuneHalls";
import {LotCasting,stickPose,LOT_COUNT,LOT_LENGTH,LIP,LIP_RADIUS,WIDTH,type Stick} from "../../src/rituals/lotMotion";
import {LOT_TABLES,WORLD_STATIONS} from "../../src/world/worldLayout";
import {OpenWorldNavGrid} from "../../src/world/navGrid";

const height=(p:Stick)=>p.y+LOT_LENGTH*Math.cos(p.lean);
const x=(p:Stick,y:number)=>p.x+Math.sin(p.angle)*(y-p.y)*Math.tan(p.lean);
const z=(p:Stick,y:number)=>p.z+Math.cos(p.angle)*(y-p.y)*Math.tan(p.lean);
const testHall=["love","career","luck"] as const;
const noop=()=>{};
describe("bamboo slips on three desks",()=>{
  it("gives every original poem an individual numbered slat in the right vessel",()=>{
    const nav=new OpenWorldNavGrid(),all=new Set<string>();
    for(const hall of testHall){
      const desk=LOT_TABLES[hall],verses=HALL_VERSES[hall];
      const spot=WORLD_STATIONS.find(s=>s.kind==="fortune"&&s.hallKey===(hall==="luck"?"main":hall))!;
      expect(spot).toBeDefined();
      expect(nav.isWalkable(desk.x,desk.z)).toBe(false);
      expect(nav.isWalkable(spot.x,spot.z)).toBe(true);
      expect(nav.findPath(0,-18,spot.x,spot.z).at(-1)).toMatchObject({x:spot.x,z:spot.z});
      expect(verses).toHaveLength(LOT_COUNT);
      for(const [i,v] of verses.entries()){
        all.add(v.id);
        const {ticket}=drawFortuneTicket({ticket:null},hall,()=>i);
        expect(ticket.verse).toBe(v);
        expect(v.poem.length).toBe(4);
        for(const line of v.poem)expect([...line.replace(/[，。！？]/gu,"")].length,v.id).toBeLessThanOrEqual(8);
      }
    }
    expect(all.size).toBe(36);
  });
  it("keeps both rings inside the lip and clears every other piece on pickup",()=>{
    let widest=0,min=Infinity;
    for(let selected=0;selected<LOT_COUNT;selected++){
      for(let j=-54;j<=171;j++){
        const t=j/171,energy=j<0?1:0;
        const sticks=Array.from({length:LOT_COUNT},(_,i)=>stickPose(i,energy,t*4.85,i===selected?t:0));
        const a=sticks[selected];
        if(a.y<=LIP&&t<.6)widest=Math.max(widest,Math.hypot(x(a,LIP),z(a,LIP))+.011);
        for(const b of sticks)if(b!==a){
          const lo=Math.max(a.y,b.y),hi=Math.min(height(a),height(b));
          if(lo>hi)continue;
          for(let k=0;k<=4;k++){
            const h=lo+(hi-lo)*k/4;
            min=Math.min(min,Math.hypot(x(a,h)-x(b,h),z(a,h)-z(b,h)));
          }
        }
      }
    }
    expect(widest).toBeLessThan(LIP_RADIUS);
    expect(min).toBeGreaterThan(Math.hypot(WIDTH,.014));
  });
  it("treats one continuous slow drag like a set of firm strokes",()=>{
    const fine=new LotCasting(),coarse=new LotCasting();
    for(let i=0;i<238;i++)expect(fine.drag(i%2?-1:1,0,noop)).toBe(false);
    expect(fine.drag(-3,0,noop)).toBe(true);
    expect(coarse.drag(Infinity,4,noop)).toBe(false);
    expect(coarse.drag(-1194,0,noop)).toBe(false);
    expect(coarse.drag(123,0,noop)).toBe(false);
    expect(coarse.drag(-21,0,noop)).toBe(true);
    expect(coarse.state.energy).toBe(fine.state.energy);
    expect(coarse.draw(-1)).toBe(false);
    expect(coarse.draw(12)).toBe(false);
    expect(coarse.draw(1.3)).toBe(false);
    expect(coarse.draw(11)).toBe(true);
    expect(coarse.draw(3)).toBe(false);
    expect(coarse.drag(128,0,noop)).toBe(false);
    expect(coarse.selected).toBe(11);
  });
  it("settles once in two seconds and does not start up again on resume",()=>{
    for(const hz of [13,30,60,90,144]){
      const app=new LotCasting(),ticks:number[]=[];
      const play=(n:number)=>ticks.push(n);
      app.step(NaN,play);
      app.step(Infinity,play);
      app.draw(6);
      while(app.time<2.13&&!app.ready)app.step(1/hz,play);
      expect(app.ready).toBe(true);
      expect(app.pick).toBe(1);
      expect(app.sway).toBeCloseTo(0);
      expect(app.bounce).toBeCloseTo(0);
      expect(ticks.length).toBeGreaterThan(4);
      expect(ticks.length).toBeLessThan(8);
      const before=ticks.length;
      app.step(70,play);
      expect(ticks).toHaveLength(before);
    }
    const still=new LotCasting();
    still.draw(3,true);
    expect(still.ready).toBe(true);
    expect(still.sway).toBe(0);
  });
});

import {poemWalk,recallLot} from "../../src/rituals/lotWalk";
import {KING_WEN_HEXAGRAMS} from "../../src/data/hexagrams";

it("leads from all 36 poems to a real reachable station in the garden",()=>{
  const nav=new OpenWorldNavGrid(),lines=new Set<string>(),places=new Set<string>();
  for(const hall of testHall){
    const start=WORLD_STATIONS.find(s=>s.kind==="fortune"&&s.hallKey===(hall==="luck"?"main":hall))!;
    for(const v of HALL_VERSES[hall]){
      const walk=poemWalk(v);
      lines.add(walk.line);places.add(walk.station);
      const next=WORLD_STATIONS.find(s=>s.id===walk.station)!;
      expect(next,v.id).toBeDefined();
      const path=nav.findPath(start.x,start.z,next.x,next.z),arrival=path.at(-1)!;
      expect(arrival,v.id).toBeDefined();
      expect(Math.hypot(arrival.x-next.x,arrival.z-next.z),v.id).toBeLessThan(next.radius);
      expect(nav.isWalkable(arrival.x,arrival.z)).toBe(true);
      const record={id:"example",hallKey:hall,lotId:v.id,lotNumber:v.number,grade:v.grade,
        title:"changed",hexagramNumber:v.hexagram.number,drawnAtMs:1000};
      expect(recallLot(record)?.verse).toBe(v);
      expect(recallLot({...record,lotId:"other"})).toBeNull();
      expect(recallLot({...record,drawnAtMs:NaN})).toBeNull();
    }
  }
  expect(lines.size).toBe(36);
  expect(places.size).toBeGreaterThanOrEqual(12);
});

it("keeps all six lines in order, starting with the first line at the foot",()=>{
  expect(KING_WEN_HEXAGRAMS[0].name).toBe("乾为天");
  expect(new Set(KING_WEN_HEXAGRAMS.map(x=>x.lines.join(""))).size).toBe(64);
  expect(KING_WEN_HEXAGRAMS[2].lines).toEqual([1,0,0,0,1,0]);
});
