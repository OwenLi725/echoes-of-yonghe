import {it,expect} from "vitest";
import {Vector3,Matrix4} from "three";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {EXPRESSION_OPTIONS,createDefaultPublicLook} from "../../src/state/avatarStudio";
import {smooth} from "../../src/scene/atelier/carver";
import {greeting,Salutation} from "../../src/scene/atelier/greeting";

it("can expose every posed smile, including when motion and blinking are disabled",()=>{
  const roster=[...residents.map(outfitOf),...EXPRESSION_OPTIONS.map(({id:expression})=>
    ({look:{...createDefaultPublicLook(),expression},role:undefined}))];
  const blocked:string[]=[];
  for(const {look,role} of roster){
    const rig=new HumanAvatarRig(look,undefined,false,role);
    const gaze=(rig as unknown as {expression:{value:{x:number}}}).expression.value;
    for(const still of [true,false]){
      let longest=0,run=0,moments=0;
      const n=still?1:120;
      for(let f=0;f<n;f++){
        rig.animate("greeting",0,.45+f/30,still,1/30,0,.321,{amount:1,waveHand:-1});
        if(!rig.eyesClear){longest=Math.max(longest,++run);continue}
        run=0;moments++;
        const prior=gaze.x;
        const restore=rig.openForPhoto();
        const eyes=gaze.x;
        restore();
        if(gaze.x!==prior)throw Error("Changed expression after the exposure");
        if(still&&eyes!==prior)blocked.push([role,look.expression,"lost smile",prior,eyes].join(" "));
      }
      if(!moments||longest>=9)blocked.push([role,look.expression,still?"still":"animated",longest].join(" "));
    }
    rig.dispose();
  }
  expect(blocked).toEqual([]);
},25000);

// Anatomical directions in chest space. A local +X points through
// one palm, a -X through the other. The palms should face the viewer
// through the stroke and the thumb must stay clear of the cheek.
const wide=process.env.YONGHE_CROWDS==="full";
const profiles=[...EXPRESSION_OPTIONS.map(({id:expression})=>
  ({look:{...createDefaultPublicLook(),expression},role:undefined,id:expression as string})),
  ...residents.filter(q=>["novice_yuan","lin_uncle","abbot_huiming"].includes(q.id))
    .map(q=>({id:q.id,...outfitOf(q)}))];

for(const {id,look,role} of profiles){
  it("raises either hand without a wrist flip or fingers inside the face for "+id,()=>{
    const v=new Vector3(),tip=new Vector3(),p=new Vector3(),toHead=new Matrix4();
    const corners=[new Vector3(),new Vector3(),new Vector3()];
    const rig=new HumanAvatarRig(look,undefined,false,role,"formal"),skin=rig.body;
    const {position,skinIndex}=skin.geometry.attributes;
    const b=skin.skeleton.bones;
    let gap=99,speed=0,turn=0,up=1,forward=1,samples=0;
    for(const s of [-1,1] as const){
      const arm=s>0?5:8;
      const hand=b[arm+2];
      const pts:number[]=[];
      for(let i=0;i<position.count;i++){
        const bone=skinIndex.getX(i);
        if((bone===arm+2||bone===arm+1)&&position.getY(i)<1.02)pts.push(i);
      }
      for(const seat of wide?[0,1,2,3,4,5,6,7]:[2,5])for(const hz of wide?[15,60,144]:[30]){
        const d=seat%2?1.39:2.33;
        rig.animate("still",0,0,true);
        for(let f=-6;f<hz*(d+.728);f++){
          const t=f/hz,k=smooth(0,.556,t)*(1-smooth(d,d+.467,t));
          rig.glance(s*[-.13,.14,.545,-.53,.1,0,0,.26][seat]);
          rig.animate(k>0?"greeting":"still",0,t+2,false,1/hz,0,.46+.823*seat,{waveHand:s,phase:seat*2.412,amount:k});
          rig.group.updateMatrixWorld(true);
          v.set(0,-.116,.016).applyMatrix4(hand.matrixWorld);
          if(f>=0)speed=Math.max(speed,v.distanceTo(tip)*hz);
          tip.copy(v);
          for(let i=0;i<3;i++){
            p.set(0,0,0).setComponent(i,1).transformDirection(hand.matrixWorld);
            if(f>=0)turn=Math.max(turn,p.angleTo(corners[i])*hz);
            corners[i].copy(p);
          }
          if(k===1){
            up=Math.min(up,-corners[1].y);
            forward=Math.min(forward,-s*corners[0].z);
          }
          if(k<.51)continue;
          toHead.copy(b[3].matrixWorld).invert().multiply(skin.matrixWorld);
          for(let n=0;n<pts.length;n+=wide&&hz===60?1:13){
            const i=pts[n];
            const {x,y,z}=skin.applyBoneTransform(i,p.fromBufferAttribute(position,i)).applyMatrix4(toHead);
            gap=Math.min(gap,(x/.447)**2+((y-.375)/.42)**2+((z-.004)/.403)**2);
            samples++;
          }
        }
      }
    }
    rig.dispose();
    expect(samples).toBeGreaterThan(10000);
    expect(gap).toBeGreaterThan(1.02);
    expect(speed).toBeLessThan(3.75);
    expect(turn).toBeLessThan(12);
    expect(forward).toBeGreaterThan(.94);
    expect(up).toBeGreaterThan(.56);
  },30000);
}
it("keeps a recognisable lift, sweep and smile even with the same timing",()=>{
  const move=new Salutation();
  const poses=new Set<string>(),smiles=new Set<number>(),arcs=new Set<number>();
  for(const {look,role} of profiles){
    const g=greeting(look,role);
    const arm=g.arms[0].arm,axis=new Vector3(-.057,-.32,.018).applyQuaternion(arm);
    poses.add([axis.y,axis.x].map(v=>v.toFixed(2)).join("/"));
    move.sample(g,1,1.3,1,true);
    smiles.add(Math.round(move.smile*10));
    arcs.add(Math.round(g.pace*5));
    expect(Math.abs(move.fingers)).toBe(0);
  }
  expect(poses.size).toBeGreaterThanOrEqual(10);
  expect(smiles.size).toBeGreaterThanOrEqual(7);
  expect(arcs.size).toBeGreaterThanOrEqual(8);
});
