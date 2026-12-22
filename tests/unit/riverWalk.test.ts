import {describe,it,expect} from "vitest";
import {OpenWorldNavGrid,sampleGroundElevation as ground,type WorldPoint} from "../../src/world/navGrid";
import {WILLOW_DECK as pier,STEPPING_STONES_BOUNDS as f,WISHPOND_COVE as pond,RIVER_MIN_Z,RIVER_MAX_Z} from "../../src/world/worldLayout";
import {fordHeight,fordSlabs,onFord} from "../../src/world/ford";
import {incline,paving} from "../../src/world/footing";

const grid=new OpenWorldNavGrid();

describe("river walks",()=>{
  it("aligns the outside slabs, the slope and every open cell in the water",()=>{
    const rows=fordSlabs();
    expect(rows).toHaveLength(11);
    const covers=(x:number,z:number)=>rows.some(row=>row.some(q=>q.every(({x:a,z:b},j)=>{
      const d=q[(j+1)%4];
      return (x-a)*(d.z-b)-(d.x-a)*(z-b)>=-1e-9;
    })));
    let wet=0,expected=0,grade=0;
    for(let i=0;i<55;i++)for(let j=0;j<65;j++){
      const x=26.27+j*.1,z=RIVER_MIN_Z+i*.2;
      const dry=grid.isWalkable(x,z);
      if(dry)wet++;
      if(x>=27&&x<32)expected++;
      // The outer .04 is a bevel dropping down into the water.
      const onStone=covers(x,z);
      const edge=x<27&&x>=26.96||x>=32&&x<=32.04;
      if(dry!==onFord(x,z)||dry&&!onStone||!dry&&onStone&&!edge||dry&&Math.abs(paving(x,z)-fordHeight(z))>1e-7)
        throw Error("disconnected channel "+x+","+z);
      if(dry){
        if(ground(x,z)<.075)throw Error("submerged ford");
        grade=Math.max(grade,Math.abs(incline(x,z,0).forward));
      }
    }
    expect(grade).toBeLessThan(.08);
    expect(wet).toBe(expected);
    expect(fordHeight(f.minZ)).toBe(0);
    expect(fordHeight(f.maxZ)).toBeCloseTo(0);
    expect(fordHeight((RIVER_MIN_Z+RIVER_MAX_Z)*.5)).toBeCloseTo(f.peakY);
    for(const x of [27.1,28.5,29.34,30.625,31.9])
      expect(grid.hasLineOfSight(x,f.minZ-1,x,f.maxZ+1)).toBe(true);
  });
  it("holds the full width of the inked terrace open through both flanks",()=>{
    for(const reverse of [-1,1]){
      let p:WorldPoint={x:pond.standX-7.46*reverse,z:pond.standZ};
      let jump=0;
      for(let i=0;i<287;i++){
        const next=grid.moveWithSlide(p.x,p.z,reverse*.052,0);
        jump=Math.max(jump,Math.abs(ground(next.x,next.z)-ground(p.x,p.z)));
        p=next;
      }
      expect(reverse*(p.x-pond.standX)).toBeGreaterThan(7.411);
      expect(p.z).toBe(pond.standZ);
      expect(jump).toBeLessThan(.057);
    }
    expect(ground(pond.standX,pond.standZ)).toBeCloseTo(.24);
    for(const x of [-25.5,-23.13,-17.78,-15.01]){
      expect(grid.isWalkable(x,10.94)).toBe(true);
      expect(ground(x,10.94)).toBeCloseTo(.24);
      expect(grid.isWalkable(x,11.13)).toBe(false);
    }
    expect(grid.hasLineOfSight(-25.5,10.683,-15.01,10.683)).toBe(true);
    expect(grid.isWalkable(pond.standX,10.94)).toBe(true);
    expect(grid.isWalkable(pond.standX,11.52)).toBe(false);
  });
  it("leaves a continuous side approach to both ends of the double carp",()=>{
    for(const hz of [12,15,24,30,60])for(const side of [-1,1]){
      const stride=4.61/hz;
      let peak=0;
      for(let i=0;i<151;i++)for(const z of [8.44,9.072,9.805,10.226,10.96]){
        const x=pond.centerX+side*(5.32+i*.008);
        peak=Math.max(peak,Math.abs(ground(x,z)-ground(x+stride*side,z)));
      }
      expect(peak).toBeLessThan(.414*stride);
    }
  });
  it("crosses every mitre of the landing at passing speed without a full riser in one frame",()=>{
    const step=4.61/15;
    let peak=0;
    for(const side of [-1,1])for(let i=-32;i<=70;i++){
      const x=-30+side*(1.8+i*.025);
      for(let j=-36;j<=70;j++){
        const z=25.597+j*.025;
        for(let a=0;a<32;a++){
          const u=x+step*Math.cos(a*Math.PI/16),v=z+step*Math.sin(a*Math.PI/16);
          peak=Math.max(peak,Math.abs(paving(x,z)-paving(u,v)));
        }
      }
    }
    expect(peak).toBeLessThan(.084);
    expect(paving(-30,25.597+pier.ramp*.5)).toBeCloseTo(.14);
    expect(paving(-28.2+pier.ramp*.5,25)).toBeCloseTo(.14);
    for(const s of [-1,1]){
      const x=pier.x+s*(pier.halfWidth+pier.ramp);
      expect(paving(x,25)).toBeCloseTo(0,6);
      expect(paving(x-.015*s,25)).toBeGreaterThan(0);
    }
    const end=pier.z+pier.front+pier.ramp;
    expect(paving(-30,end)).toBeCloseTo(0,6);
    expect(paving(-30,end-.015)).toBeGreaterThan(0);
  });
  it("lets visitors reach the tip of the jetty without entering the water or rails",()=>{
    expect(grid.hasLineOfSight(-30,26,-30,22.16)).toBe(true);
    for(const z of [22.15,22.83,23.27,23.93,24.2]){
      expect(ground(-30,z)).toBeCloseTo(.28);
      expect(grid.isWalkable(-31.72,z)).toBe(false);
      expect(grid.isWalkable(-28.28,z)).toBe(false);
    }
    expect(grid.isWalkable(-30,21.935)).toBe(false);
  });
});
