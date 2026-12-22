import {describe,expect,it} from "vitest";
import {PerspectiveCamera,Vector3} from "three";
import {EyeLevel,restingGaze} from "../../src/scene/EyeLevel";
import {prayerHands} from "../../src/scene/atelier/joinedHands";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";

describe("eye-level visits",()=>{
  it("recovers the exact original field after a pinch, even at a low refresh rate",()=>{
    for(const hz of [15,24,30,60,120]){
      const lens=new EyeLevel(),camera=new PerspectiveCamera(44,391/844,.25,260);
      lens.toggle(true,0,0,48,0);
      const frame=()=>{
        lens.step(1/hz,false,0,0,48,0);
        lens.apply(camera,0,48,0);
        return camera.fov;
      };
      const start=frame();
      lens.focus(2.946);
      for(let j=0;j<hz;j++)frame();
      expect(camera.fov).toBeLessThan(start/2);
      lens.reset();
      for(let j=0;j<Math.ceil(.32*hz);j++){
        const last=camera.fov;
        expect(frame()).toBeGreaterThanOrEqual(last);
        expect(camera.fov).toBeLessThanOrEqual(start);
      }
      expect(Math.abs(camera.fov-start)).toBeLessThan(.2);
      for(let j=0;j<Math.ceil(.15*hz);j++)frame();
      expect(camera.fov).toBe(start);
    }
  });
  it("looks up through the northern portals, with manual pitch and zoom overriding a new subject",()=>{
    const v=new EyeLevel(),cam=new PerspectiveCamera(44,1.63,.25,260),dir=new Vector3();
    const aim=(x:number,base:number,z:number,yaw:number,quiet=false)=>{
      v.step(.016,quiet,x,base,z,yaw);
      cam.position.set(x,2,z+9.4);cam.lookAt(x,1.5,z);
      cam.fov=44;
      v.apply(cam,x,z,yaw);
      return cam.getWorldDirection(dir).y;
    };
    v.toggle(true,0,0,41,0);
    expect(aim(0,0,41,0)).toBeCloseTo(Math.sin(.037),4);
    expect(aim(0,1.248,-152.79,0,true)).toBeGreaterThan(.57);
    expect(cam.position.distanceTo(new Vector3(0,2.831,-152.79))).toBeLessThan(.001);
    v.look(-1.161);
    const tilted=aim(0,1.248,-152.79,0,true);
    expect(tilted).toBeLessThan(-.26);
    v.focus(13);
    expect(aim(0,1.248,-153.19,.342,true)).toBeCloseTo(tilted,4);
    expect(cam.fov).toBeLessThan(27);
    v.focus(NaN);v.look(6);
    expect(aim(1,1.248,-154.19,.234,true)).toBeGreaterThan(.975);
    expect(Number.isFinite(cam.fov)).toBe(true);
    v.reset();expect(aim(0,1.248,-153.19,Math.PI,true)).toBeCloseTo(Math.sin(.037),4);
    expect(cam.fov).toBeGreaterThan(60);
    expect(restingGaze(0,2.31,-71.9,0)).toBeGreaterThan(.283);
    v.toggle(true,0,0,0,0);
    expect(v.weight).toBe(0);
  });
  it("uses a continuous reversible transition, follows stair height and remains still after settling",()=>{
    const v=new EyeLevel(),cam=new PerspectiveCamera(44,1.68,.25,260);
    const sample=(base=0)=>{
      v.step(1/60,false,0,base,44,0);
      cam.position.set(0,1.82,53.4);cam.lookAt(0,2.25,44);cam.fov=44;
      v.apply(cam,0,44,0);return v.weight;
    };
    v.toggle(false,0,0,44,0);
    let before=0;
    for(let j=0;j<15;j++){
      const t=sample();
      expect(t).toBeGreaterThan(before);expect(t-before).toBeLessThan(.052);
      before=t;
    }
    v.toggle(false,0,0,44,0);
    for(let j=0;j<16;j++){
      const t=sample();expect(t).toBeLessThanOrEqual(before);
      before=t;
    }
    expect(before).toBe(0);
    v.toggle(false,0,0,44,0);
    for(let j=0;j<46;j++)sample();
    expect(v.weight).toBe(1);
    sample(.26);
    expect(cam.position.y).toBeGreaterThan(1.583);
    expect(cam.position.y).toBeLessThan(1.64);
    for(let i=0;i<70;i++)sample(.26);
    expect(cam.position.y).toBeCloseTo(1.843,5);
  });
  it("makes the ten fingers from two opposing halves and keeps the bracelet on the wearer's left",()=>{
    const look=createDefaultPublicLook("local");
    const bare=prayerHands(look);
    const adorned=prayerHands({...look,braceletColor:"#229981"});
    const pos=bare.getAttribute("position"),bone=bare.getAttribute("skinIndex");
    const stone=adorned.getAttribute("surface"),side=adorned.getAttribute("skinIndex");
    let beads=0,lowest=0,closest=1;
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
      if(!Number.isFinite(x+y+z))throw Error("missing fingertip");
      if(y>.015)closest=Math.min(closest,x*(bone.getX(j)<2?-1:1));
      lowest=Math.min(lowest,y);
    }
    for(let j=0;j<stone.count;j++)if(stone.getZ(j)===3){
      if(side.getX(j)!==1)throw Error("misplaced stone");
      beads++;
    }
    expect(closest).toBeGreaterThan(-.0011);
    expect(lowest).toBeLessThan(-.378);
    expect(beads).toBeGreaterThan(2000);
    bare.dispose();adorned.dispose();
  });
});
