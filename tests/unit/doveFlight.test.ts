import {expect,it} from "vitest";
import {advanceDove,gardenFlock,ringDoves} from "../../src/world/doveFlight";
import {magnolias} from "../../src/world/magnolias";
import {Object3D,Vector3} from "three";
import {magnoliaTree,magnoliaLeaves,magnoliaBlossoms,winterMagnolias,magnoliaFrame} from "../../src/scene/atelier/yulan";
import {gateLens} from "../../src/world/gatePlan";
import {portalClearance} from "../../src/world/sightline";
import {OpenWorldNavGrid} from "../../src/world/navGrid";

it.each([24,60,120])("sends a wave from the belfry into the court once at %i Hz",hz=>{
  const birds=gardenFlock(),dt=1/hz;
  const lifts=birds.map(()=>[] as number[]);
  for(let j=0;j<=hz*9;j++){
    const t=j/hz;
    if(j===0||j===Math.round(hz*.664))ringDoves(birds,t);
    for(const [i,b] of birds.entries())
      if(advanceDove(b,i,t,dt,11.82,1.2,false))lifts[i].push(t);
  }
  for(const [i,b] of birds.entries()){
    expect(b.flight).toBe(0);
    if(!b.perch&&b.patch!=="court")expect(lifts[i]).toEqual([]);
    else{
      expect(lifts[i]).toHaveLength(1);
      expect(lifts[i][0]).toBeGreaterThanOrEqual(b.lag);
      expect(lifts[i][0]).toBeLessThanOrEqual(b.lag+dt);
    }
  }
  const first=(zone:string)=>Math.min(...birds.flatMap((b,i)=>b.patch===zone?lifts[i]:[]));
  expect(first("rail")).toBeLessThan(first("court"));
});

it("lets a visitor stand under the gate without causing repeated takeoffs",()=>{
  const flock=gardenFlock(),starts=flock.map(()=>0);
  for(let i=0;i<60*10;i++)flock.forEach((b,j)=>{
    if(advanceDove(b,j,i/60,1/60,0,41,false))starts[j]++;
  });
  expect(starts).toEqual(flock.map(b=>Number(b.patch==="avenue")));
  expect(flock.filter(b=>b.flight===1)).toHaveLength(5);
  for(let i=600;i<960;i++)flock.forEach((b,j)=>advanceDove(b,j,i/60,1/60,0,31,false));
  expect(flock.filter(b=>b.patch==="avenue").every(b=>b.flight===0)).toBe(true);
});

it("cancels a queued departure in reduced motion and does not play it on return",()=>{
  const birds=gardenFlock();
  ringDoves(birds,0);
  let launches=0;
  for(let j=1;j<=100;j++)for(const [i,b] of birds.entries()){
    if(advanceDove(b,i,j/30,1/30,13,0,j<17))launches++;
  }
  expect(launches).toBe(0);
  expect(birds.every(b=>!b.away&&b.launch===Infinity&&b.spread===0)).toBe(true);
});

it("keeps outstretched wings clear of a lion, gate, lamp and roof on both legs",()=>{
  const barriers=[...gateLens,...portalClearance,
    [-6.2,42.6,.41,.41,0,2.95],[6.2,42.6,.41,.41,0,2.95],
    [21.5,0,.77,7,0,3.329],[16.2,1.2,4.,4.,7.105,10.25],[16.2,1.2,3.95,3.95,3.244,4.087]];
  const grid=new OpenWorldNavGrid(),birds=gardenFlock();
  for(const [i,b] of birds.entries()){
    expect(grid.isWalkable(b.x+b.dx,b.z+b.dz)).toBe(true);
    let clearance=100,peak=0;
    b.launch=0;
    for(let frame=0;frame<9*180;frame++){
      advanceDove(b,i,frame/180,1/180,0,49,false);
      const {px:x,py:y,pz:z}=b;
      const r=b.size*(.34+.303*b.spread);
      peak=Math.max(peak,b.flight);
      for(const [a,g,w,d,lo=0,hi=20] of barriers){
        const gap=Math.hypot(Math.max(0,Math.abs(x-a)-w),Math.max(0,Math.abs(z-g)-d),
          Math.max(0,y+.152*b.size-hi,lo-y-.152*b.size));
        clearance=Math.min(clearance,gap-r);
      }
      if(b.perch)clearance=Math.min(clearance,Math.hypot(x-26.2,z+2)-3-r);
    }
    expect(peak).toBe(1);
    expect(b.flight).toBe(0);
    expect(clearance,b.patch+" "+i).toBeGreaterThan(.045);
  }
});

it("keeps all 17 round trips clear of the trunk and the widest crown in any season",()=>{
  // Bound each 10 cm world slice by the largest radius in the adjacent
  // slices. The river tree leans away from the tiles, so a scaled copy
  // of the vertical silhouette is insufficient.
  const wood=magnoliaTree(),frame=new Object3D(),q=new Vector3();
  const shapes=[wood,magnoliaBlossoms(wood.tips),magnoliaLeaves(wood.tips),winterMagnolias(wood.tips)];
  const trees=magnolias.map(row=>{
    const rings:number[]=[],[x,z]=row;
    const matrix=magnoliaFrame(frame,row);
    for(const {tree} of shapes){
      const p=tree.positions;
      for(let i=0;i<p.length;i+=3){
        q.fromArray(p,i).applyMatrix4(matrix);
        const k=Math.floor(q.y*10),r=Math.sqrt((q.x-x)**2+(q.z-z)**2);
        for(let j=Math.max(0,k-1);j<=k+1;j++)rings[j]=Math.max(rings[j]??0,r);
      }
    }
    return {x,z,rings};
  });
  expect(Math.max(...trees.map(t=>t.rings.length))).toBeGreaterThan(50);
  let nearest=100;
  const flock=gardenFlock();
  expect(flock.length).toBe(17);
  for(const [i,b] of flock.entries()){
    b.launch=0;
    for(let frame=0;frame<9*180;frame++){
      advanceDove(b,i,frame/180,1/180,0,49,false);
      const wing=b.size*(.34+.303*b.spread);
      const level=b.py+.152*b.size;
      for(const {x,z,rings} of trees){
        const dist=Math.hypot(b.px-x,b.pz-z);
        if(dist>6.493)continue;
        const low=Math.max(0,Math.floor((level-wing-.087)*10));
        const high=Math.min(rings.length-1,Math.floor((level+wing+.087)*10));
        for(let j=low;j<=high;j++)nearest=Math.min(nearest,dist-wing-rings[j]);
      }
    }
  }
  expect(nearest).toBeGreaterThan(.153);
});

it("leaves space between the birds when approached from either side or under the arch",()=>{
  let shortest=10;
  for(const [x,z,vx,vz] of [
    [0,47.5,0,-1],[0,36.16,0,1],[0,35.9,0,-1],[0,25.86,0,1],
    [4.7,41.05,-1,0],[-4.7,41.05,1,0],[0,6.8,0,-1],[-6.8,.72,1,0],[6.8,.72,-1,0]
  ]){
    const birds=gardenFlock();
    ringDoves(birds,0);
    for(let j=0;j<840;j++){
      const t=j/60,d=t*4.12;
      for(const [i,b] of birds.entries()){
        advanceDove(b,i,t,1/60,x+d*vx,z+d*vz,false);
        for(let k=0;k<i;k++){
          const a=birds[k];
          if(a.patch!==b.patch||a.flight+b.flight===0)continue;
          shortest=Math.min(shortest,Math.hypot(b.px-a.px,b.py-a.py,b.pz-a.pz));
        }
      }
    }
  }
  expect(shortest).toBeGreaterThan(.68);
});
