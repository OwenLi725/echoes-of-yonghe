import {it,expect,describe} from "vitest";
import {PerspectiveCamera,Vector3} from "three";
import {RitualView} from "../../src/scene/ritualView";
import {voices,breath,shower,windPin,chimeScale,rainPin} from "../../src/rituals/fourSounds";
import {BELL,WATER,WOOD,arrangeEcho,echoPhrase} from "../../src/audio/echoScore";

describe("four sounds in the courtyard",()=>{
  it("keeps the three wind bells and rain flowers in separate touch lanes",()=>{
    for(const [w,h,top,bottom] of [
      [1280,748,89,224],[391,844,87,232],[320,568,88,246],[844,390,42,123],
      [568,320,41,112],[1024,1024,101,211],[1366,667,95,227]
    ]){
      const eye=new PerspectiveCamera(47,w/h,.25,280);
      const lens=new RitualView();
      for(const which of voices.slice(0,2)){
        lens.open(which,false,true);
        lens.frame(top,bottom,h);
        lens.apply(eye,1/60,true);
        const project=(i:number)=>{
          const [x,y,z]=which==="wind"?windPin(i):rainPin(i);
          const p=new Vector3(x,y+(which==="wind"?-.117-.386*chimeScale(i):.147),z).project(eye);
          const sx=(1+p.x)*w/2,sy=(1-p.y)*h/2;
          expect(sx).toBeGreaterThan(30);
          expect(sx).toBeLessThan(w-30);
          expect(sy).toBeGreaterThan(top);
          expect(sy).toBeLessThan(h-bottom);
          return sx;
        };
        const [a,b,c]=[0,1,2].map(project);
        expect(b-a).toBeGreaterThan(67);
        expect(c-b).toBeGreaterThan(67);
        expect(Math.abs(b-w*.5)).toBeLessThan(w*.02);
        const before=eye.fov;
        lens.frame(top,bottom-58,h,true);
        lens.apply(eye,1/60,false);
        expect(Math.abs(before-eye.fov)).toBeLessThan(3);
      }
    }
  });
  it("keeps a hanging pivot still and the rain dry in reduced motion",()=>{
    for(let frame=0;frame<180;frame++){
      const t=frame/60;
      const silent=breath(t,2*t,0);
      expect(Math.abs(silent.lean)+Math.abs(silent.swing)+Math.abs(silent.turn)+Math.abs(silent.pendulum)).toBe(0);
      expect(shower(t,0).active).toBe(false);
      expect(shower(t,0).settle).toBeCloseTo(0);
      expect(Math.abs(breath(t,2*t,1).swing)).toBeLessThan(.43);
    }
    expect(breath(0,0,0).light).toBe(1);
    expect(shower(.098,1).height).toBeCloseTo(0);
    expect(shower(.098,0).light).toBe(1);
    expect(shower(.74,1).active).toBe(false);
  });
  it("retains all three strokes as accompaniment changes",()=>{
    for(let i=0;i<27;i++){
      const order=echoPhrase(i);
      const {notes,length}=arrangeEcho([i,i,i,i]);
      for(const v of [0,WATER,BELL,WOOD]){
        const lead=notes.filter(n=>n.voice===v);
        expect(lead.slice(0,3).map(n=>n.pitch)).toEqual(order);
      }
      expect(notes.filter(n=>n.breath).length).toBeGreaterThan(8);
      for(const n of notes){
        expect(n.time+(n.breath??0)).toBeLessThan(length);
        expect(n.gain).toBeGreaterThan(0);
      }
    }
  });
});
