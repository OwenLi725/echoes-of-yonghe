import {describe,it,expect} from "vitest";
import {NORTH,northLens,northFloor} from "../../src/world/northPlan";
import {lensLimit,portalClearance,shoulderAtDoor,bridgeEye,visitorClearance,guestInk} from "../../src/world/sightline";
import {ARCH_POSTS,SIDE_ARCH_X,SIDE_ARCH_Z} from "../../src/world/worldLayout";
import {OpenWorldNavGrid} from "../../src/world/navGrid";

const lens=(x:number,z:number,yaw:number,pitch:number,len=12)=>
  lensLimit(portalClearance,len,x,1.52,z,Math.sin(yaw)*Math.cos(pitch),
    pitch>.20?Math.sin(pitch):.041,Math.cos(yaw)*Math.cos(pitch));
describe("courtyard framing",()=>{
  it("passes under both central arches in both directions at walking height",()=>{
    for(const z of [7.40,37.5])for(const s of [-1,1]){
      expect(lens(0,z-6*s,s===1?0:Math.PI,.15,9)).toBe(9);
    }
  });
  it("catches a reverse view of the lintel, the glazed wall and each side arch",()=>{
    expect(lens(0,42,Math.PI,.62)).toBeLessThan(5.6);
    expect(lens(0,46,2.95,.47,18)).toBeLessThan(9);
    expect(lens(0,47,0,.15)).toBeLessThan(9.7);
    for(const s of [-1,1]){
      expect(lens(s*11,46,s*Math.PI/2,.6)).toBeLessThan(7);
      expect(lens(s*11,46,s*Math.PI/2,.15)).toBe(12);
    }
  });
  it("keeps the three openings clear while excluding each footing",()=>{
    const nav=new OpenWorldNavGrid();
    for(const s of [-1,1]){
      for(const p of ARCH_POSTS)expect(nav.isWalkable(s*SIDE_ARCH_X,SIDE_ARCH_Z+p)).toBe(false);
      for(const p of [-4,0,4])expect(nav.hasLineOfSight(s*14,46+p,s*20,46+p)).toBe(true);
    }
  });
});

describe("north doorways",()=>{
  const nav=new OpenWorldNavGrid();
  it("leaves the three midlines open through the doors and protects each altar and both handles",()=>{
    for(const h of NORTH){
      const desk=h.z+h.altarFront;
      expect(nav.hasLineOfSight(0,h.forecourt,0,desk+1.736)).toBe(true);
      expect(nav.isWalkable(0,desk)).toBe(false);
      for(const s of [-1,1]){
        expect(nav.isWalkable(s*(h.posts[0]-.35),h.z+h.front-1.521)).toBe(false);
        for(let i=0;i<h.rises;i++){
          expect(northFloor(s*.64,h.z+h.platform+(i+.5)*h.stairs/h.rises))
            .toBeCloseTo(h.floor*(h.rises-i)/h.rises,3);
        }
      }
    }
  });
  it("tracks through the gap while entering along an edge",()=>{
    const yaw=-.216,pitch=.137,reach=5.196;
    const x=-2.34,z=-72.54;
    const test=(a:number)=>lensLimit(northLens,reach,a,2.417,z,Math.sin(yaw)*Math.cos(pitch),
      .041,Math.cos(yaw)*Math.cos(pitch));
    expect(test(x)).toBeLessThan(2.44);
    expect(test(x+shoulderAtDoor(x,z,yaw,pitch,reach))).toBe(reach);
    for(const h of NORTH)for(const sign of [-1,1]){
      for(const yaw of [0,.12*sign,-.09*sign])for(let i=0;i<8;i++){
        const x=1.72*sign,z=h.z+h.front-.45*i;
        const shift=shoulderAtDoor(x,z,yaw,.162,9.43);
        expect(lensLimit(northLens,9.43,x+shift,h.floor+1.52,z,
          Math.sin(yaw),.041,Math.cos(yaw))).toBe(9.43);
      }
    }
  });
  it("never forces the camera through a wall because it is close to the player",()=>{
    expect(lensLimit([[0,1,2,.31]],8,0,1.5,0,0,.1,1)).toBeLessThan(.38);
    expect(shoulderAtDoor(-2,-72,1.55,.155,7)).toBe(0);
    expect(shoulderAtDoor(-2,-72,.32,.71,7)).toBe(0);
  });
});

describe("passing figures at the lens",()=>{
  const judge=(d:number,up=0,side=0,hidden=false,cover=0)=>
    visitorClearance(d,up,side,.41,16/9,8.9,cover,hidden);
  it("protects the foreground even at a wide door or high bridge",()=>{
    for(const s of [-1,1]){
      expect(judge(2.314,.027,1.43*s)).toBe(-1);
      expect(judge(4.13,.07,2.974*s)).toBeLessThan(1);
      expect(judge(5.13,-2.04,.575*s)).toBeLessThan(1);
      expect(judge(5.13,-1.382,.904*s)).toBe(1);
      expect(judge(8.75,-.6,s)).toBe(1);
    }
  });
  it("lets a guest emerge on either side of the walker without flicker",()=>{
    expect(judge(5,0,0,false,.995)).toBe(-1);
    expect(judge(5,0,.78,true,.31)).toBe(0);
    expect(judge(5,0,.78,false,.31)).toBe(1);
    expect(judge(5,0,1.22,true,.017)).toBe(1);
    expect(judge(3.816,0,1,true)).toBe(0);
    expect(judge(3.816,0,1,false)).toBe(1);
  });
  it("never holds a partial face at rest, even after reversing in mid-fade",()=>{
    for(const fps of [13,30,60,120,144])for(const state of [0,1]){
      let alpha=1-state;
      for(let i=0;i<fps*.143;i++){
        alpha=guestInk(alpha,state,1/fps,false);
        expect(alpha).toBeGreaterThanOrEqual(0);
        expect(alpha).toBeLessThanOrEqual(1);
      }
      expect(alpha).toBe(state);
      expect(guestInk(.413,state,1/fps,true)).toBe(state);
    }
    expect(guestInk(1,-1,.007,false)).toBe(0);
  });
});

it("coasts over the highest rail and settles before either doorway",()=>{
  for(const dir of [1,-1])for(const reach of [4.8,7.6,9.4,10.6]){
    let prior=1.7,change=0;
    for(let j=0;j<=1600;j++){
      const oz=9+.01*j;
      const y=Math.max(1.7,bridgeEye(.61,oz-dir*reach,.433,oz,.193));
      change=Math.max(change,Math.abs(y-prior));
      if(oz<10||oz>24)expect(y).toBeLessThan(2.18);
      if(Math.abs(oz-17)<.4&&reach>6)expect(y).toBeGreaterThan(5);
      prior=y;
    }
    expect(change).toBeLessThan(.012);
  }
});
