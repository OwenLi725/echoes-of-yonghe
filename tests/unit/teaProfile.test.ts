import {describe,it,expect} from "vitest";
import {PerspectiveCamera,Vector3} from "three";
import {TeaService,restoreTeaLeaves} from "../../src/rituals/teaService";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {sanitizeWorldState} from "../../src/state/sanctuaryStore";
import {waterline,teaBowl,saucer} from "../../src/scene/atelier/teaBowl";
import {teaLens,cupPosition} from "../../src/scene/atelier/teaLens";
import {receivingHand,handApproach} from "../../src/scene/atelier/teaHands";
import {SKIN} from "../../src/scene/atelier/wardrobe";

function profile(geometry:ReturnType<typeof teaBowl>,dish=false){
  const p=geometry.getAttribute("position");
  const edge=new Map<number,number>();
  for(let j=0;j<p.count;j++){
    const span=Math.round(1e6*Math.hypot(p.getX(j),p.getZ(j)))*1e-6;
    const x=dish?span:p.getY(j),y=dish?p.getY(j):span;
    edge.set(x,Math.max(y,edge.get(x)??-1));
  }
  const path=[...edge].sort((a,b)=>a[0]-b[0]);
  geometry.dispose();
  return (q:number)=>{
    if(q<0)return -1;
    for(let j=1;j<path.length;j++){
      const [start,u]=path[j-1],[end,v]=path[j];
      if(q<=end)return u+(q-start)*(v-u)/(end-start);
    }
    return -1;
  };
}

describe("hands and porcelain",()=>{
  it("does not invent dates on old saves or restore invalid leaves",()=>{
    expect(restoreTeaLeaves(undefined)).toEqual([0,0,0]);
    expect(restoreTeaLeaves([Number.POSITIVE_INFINITY,NaN,3e44])).toEqual([0,0,0]);
    expect(restoreTeaLeaves([0.9,"505",{}])).toEqual([0,0,0]);
    const t=Date.now();
    const old=sanitizeWorldState({teaBrewCount:73},t);
    expect(old.teaBrewCount).toBe(73);
    expect(old.teaLeaves).toEqual([0,0,0]);
    const rebuilt=sanitizeWorldState({...old,teaLeaves:[t,-1,t-1,124]},t);
    expect(rebuilt.teaLeaves).toEqual([t,0,t-1]);
  });
  it("closes both hands on the glaze and releases them clear of the wall and saucer",()=>{
    const radius=profile(teaBowl());
    const tray=profile(saucer(),true);
    for(const s of [-1,1]){
      const hand=receivingHand(createDefaultPublicLook(),s);
      const p=hand.getAttribute("position"),uv=hand.getAttribute("surface");
      let min=1,low=1,atRest=1;
      const test=(a:number,b:number,c:number,d:number)=>{
        const [open,raise,pull,yaw]=handApproach(d);
        const x=a*Math.cos(yaw)+c*Math.sin(yaw)+open;
        const y=b+raise,z=c*Math.cos(yaw)-a*Math.sin(yaw)+pull;
        const r=Math.hypot(x,z);
        if(r>.14)return;
        const gap=r-radius(y);
        low=Math.min(low,y+.012-tray(r));
        min=Math.min(min,gap);
        if(d===0)atRest=Math.min(atRest,Math.abs(gap));
      };
      for(let j=0;j<p.count;j++){
        if(uv.getZ(j)!==SKIN)continue;
        for(let i=0;i<=20;i++)test(s*p.getX(j),p.getY(j),p.getZ(j),i/100);
      }
      const i=hand.getIndex()!.array;
      for(let k=0;k<i.length;k+=3){
        const a=i[k],b=i[k+1],c=i[k+2];
        test(s*(p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getY(a)+p.getY(b)+p.getY(c))/3,
          (p.getZ(a)+p.getZ(b)+p.getZ(c))/3,0);
      }
      expect(low).toBeGreaterThan(.0006);
      expect(min).toBeGreaterThan(.0001);
      expect(atRest).toBeLessThan(.0008);
      hand.dispose();
    }
  });
  it("protects the lip in motion and the level surface at each sip",()=>{
    const sizes=[[320,480],[320,568],[360,800],[390,844],[673,836],[768,1024],[1024,768],[1280,740],
      [844,390],[568,320],[2560,1080],[980,930],[1280,500],[600,375],[480,612],[3456,1700]];
    const n=new Vector3(1,0,0);
    for(const [w,h] of sizes){
      const visit=new TeaService(0,false);
      visit.tap();visit.tap();visit.tap();
      const aspect=w/h,cam=new PerspectiveCamera(42,aspect,.075,50);
      let top=h,bottom=h,left=w,depth=1,spill=.3;
      const p=new Vector3();
      for(let j=0;j<300;j++){
        visit.tick(1/30);
        if(visit.step!=="sip"&&visit.step!=="complete")continue;
        if(visit.canAct)visit.tap();
        const {slope}=waterline(visit.liquid,visit.tip,0);
        for(const z of [-1,1]){
          const water=waterline(visit.liquid,visit.tip,z);
          spill=Math.min(spill,.103-water.y);
          if(visit.tip)expect(water.y-water.r*z*slope).toBeCloseTo(.025+.06*visit.liquid,7);
        }
        if(visit.flight>0)expect(visit.hands).toBe(1);
        const {from,to,angle}=teaLens(visit,aspect);
        cam.position.set(...from);cam.lookAt(...to);
        cam.fov=angle;cam.updateMatrixWorld();cam.updateProjectionMatrix();
        const v=new Vector3(...cupPosition(visit,aspect));
        for(let k=0;k<12;k++){
          const foot=visit.flight===0?[.013,.13]:[0,.05];
          for(const [height,r] of [foot,[.022,.068],[.104,.099]]){
            p.set(r*Math.sin(k*Math.PI/6),height,r*Math.cos(k*Math.PI/6));
            p.applyAxisAngle(n,Math.atan(slope)).add(v).project(cam);
            const x=(1+p.x)*.5*w,y=(1-p.y)*.5*h;
            top=Math.min(top,y);bottom=Math.min(bottom,h-y);
            left=Math.min(left,x,w-x);
            depth=Math.min(depth,1-p.z,1+p.z);
          }
        }
      }
      expect(visit.finish).toBe(1);
      expect(spill).toBeGreaterThan(.009);
      expect(top/h).toBeGreaterThan(.094);
      expect(bottom/h).toBeGreaterThan(.269);
      expect(left/w).toBeGreaterThan(.076);
      expect(depth).toBeGreaterThan(.04);
    }
  });
});
