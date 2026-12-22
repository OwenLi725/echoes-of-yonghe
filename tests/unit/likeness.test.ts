import {describe,expect,it} from "vitest";
import {Matrix4,Vector3} from "three";
import {blinkAt} from "../../src/scene/atelier/acting";
import {likeness} from "../../src/scene/atelier/likeness";
import {FACE,HAIR} from "../../src/scene/atelier/wardrobe";
import {monkRole} from "../../src/scene/atelier/figure";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {
  createDefaultPublicLook,EXPRESSION_OPTIONS,HAIR_STYLE_OPTIONS,
  isValidPublicLook,sanitizePublicLook,
} from "../../src/state/avatarStudio";

function faceOf(rig:HumanAvatarRig){
  const material=rig.body.material;
  const shader={vertexShader:"",fragmentShader:"",uniforms:{}} as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader,undefined as never);
  return shader.uniforms;
}

describe("recognisable faces on the path and in conversation",()=>{
  it("uses the same drawing on the low and high resolution portrait of every resident",()=>{
    const faces=new Set(),profiles=new Set();
    for(const who of residents){
      const {look,role}=outfitOf(who);
      const drawing=likeness(look,role);
      const signature=[drawing.tilt,drawing.aperture,drawing.brow,drawing.mark];
      faces.add(JSON.stringify(drawing));
      profiles.add(drawing.profile.join(","));
      expect(drawing.profile.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)).toBe(true);
      for(const simple of [true,false]){
        const actor=new HumanAvatarRig(look,undefined,simple,role);
        const u=faceOf(actor);
        expect(u.features.value.toArray()).toEqual(signature);
        expect(u.drawing.value.toArray()).toEqual(drawing.profile);
        // The studio borrows compact and full rigs. A monastic robe with a
        // visitor's generic haircut can pass all numeric expression checks.
        const {surface,skinIndex}=actor.body.geometry.attributes;
        const isMonk=monkRole(role);
        let combed=0,painted=0;
        for(let i=0;i<surface.count;i++){
          if(skinIndex.getX(i)!==3)continue;
          const material=Math.floor(surface.getZ(i)+.001);
          if(material===HAIR)combed++;
          if(material>=FACE&&material<FACE+10)painted++;
        }
        expect(painted,who.id).toBeGreaterThan(1000);
        expect(combed>0,who.id).toBe(!isMonk);
        actor.address(true,who.greeting);
        for(let i=0;i<55;i++){
          actor.animate("still",0,i/30,false,1/30);
          expect(u.temperament.value.toArray().every(Number.isFinite)).toBe(true);
        }
        expect(u.features.value.toArray()).toEqual(signature);
        expect(u.drawing.value.toArray()).toEqual(drawing.profile);
        actor.dispose();
      }
    }
    expect(faces.size).toBe(residents.length);
    expect(profiles.size).toBe(residents.length);
  });

  it("switches every expression in place without changing another visitor or extending a public profile",()=>{
    const original=createDefaultPublicLook();
    const visitor=new HumanAvatarRig(original),second=new HumanAvatarRig(original);
    const self=faceOf(visitor),other=faceOf(second);
    const saved=other.features.value.clone(),seen=new Set();
    for(const {id:expression} of EXPRESSION_OPTIONS){
      const look={...original,expression};
      visitor.applyLook(look);
      const d=likeness(look);
      expect(self.features.value.toArray()).toEqual([d.tilt,d.aperture,d.brow,d.mark]);
      expect(other.features.value).toEqual(saved);
      expect(self.drawing.value.toArray()).toEqual([0,0,0,0]);
      expect(other.drawing.value.toArray()).toEqual([0,0,0,0]);
      seen.add(self.features.value.toArray().join(","));
      for(const {id:hairStyle} of HAIR_STYLE_OPTIONS){
        const next={...look,hairStyle};
        expect(isValidPublicLook(next)).toBe(true);
        const extra={...next,features:[.81,.23],memo:"private"};
        expect(sanitizePublicLook(extra)).toEqual(next);
      }
    }
    expect(seen.size).toBe(EXPRESSION_OPTIONS.length);
    expect(isValidPublicLook({...original,expression:"unlisted"})).toBe(false);
    expect(isValidPublicLook({...original,hairStyle:"unlisted"})).toBe(false);
    visitor.dispose();second.dispose();
  });

  it("fully shuts the eyelids between quick blinks at both low and high frame rates",()=>{
    for(const hz of [24,30,60,120]){
      for(let j=0;j<24;j++){
        let last=false,closures=0,complete=0;
        for(let i=0;i<21*hz;i++){
          const v=blinkAt(i/hz,j*.263);
          if(v>0&&!last){closures++;complete=0}
          if(v===1)complete++;
          if(!v&&last&&closures>1)expect(complete).toBeGreaterThan(0);
          last=v>0;
        }
        expect(closures).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it("does not pulse the lips each time a standing visitor blinks",()=>{
    const actor=new HumanAvatarRig({...createDefaultPublicLook(),expression:"bright"});
    const u=faceOf(actor);
    let closed=false;
    for(let i=0;i<330;i++){
      actor.animate("still",0,i/60,false);
      if(u.temperament.value.x>.93)closed=true;
      expect(u.articulation.value.z).toBe(0);
    }
    expect(closed).toBe(true);
    for(let i=0;i<34;i++)actor.animate("bowing",0,6+i/60,false);
    expect(u.articulation.value.z).toBeGreaterThan(.99);
    actor.animate("still",0,7,true);
    expect(u.articulation.value.z).toBe(0);
    actor.dispose();
  });

  it("keeps the hanging locks and tied ribbons outside both upper sleeves during a running glance",()=>{
    const local=new Vector3(),p=new Vector3();
    const joints=[5,6,8,9].map(j=>({bone:j,frame:new Matrix4()}));
    for(const hairStyle of ["braids","halfKnot","longFlow","ponytail"] as const){
      for(const simple of [false,true]){
        const actor=new HumanAvatarRig({...createDefaultPublicLook(),hairStyle,outfit:"hanfuCape"},undefined,simple);
        const mesh=actor.body,skin=mesh.geometry.getAttribute("skinIndex"),points=mesh.geometry.getAttribute("position");
        const samples=[];
        for(let j=0;j<skin.count;j++){
          if(skin.getX(j)===4&&points.getY(j)<1.52)samples.push(j);
        }
        expect(samples.length).toBeGreaterThan(80);
        let gap=1;
        for(let i=0;i<152;i++){
          actor.glance(.64*Math.sin(i*.171));
          actor.stepSideways(i<72?0:i<112?-1.57:1.57);
          actor.animate("walking",i*.45,i/24,false,1/24,i<72?5.41:2.51);
          actor.group.updateMatrixWorld(true);
          for(const {bone,frame} of joints){
            frame.copy(mesh.skeleton.bones[bone].matrixWorld).invert().multiply(mesh.matrixWorld);
          }
          for(const index of samples){
            mesh.getVertexPosition(index,p);
            for(const {bone,frame} of joints){
              const {x,y,z}=local.copy(p).applyMatrix4(frame);
              const upper=bone===5||bone===8,side=bone<7?1:-1;
              const h=upper?.32:.3,t=Math.min(1,Math.max(0,-y/h));
              const r=upper?.108:.10+.044*t;
              const d=Math.hypot(x-side*t*(upper?.057:.008),y+h*t,z-t*(upper?.01:.042));
              gap=Math.min(gap,d-r);
            }
          }
        }
        actor.dispose();
        expect(gap,hairStyle+(simple?" on path":" close up")).toBeGreaterThan(0);
      }
    }
  });
});
