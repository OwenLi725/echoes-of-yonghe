import {describe,expect,it} from "vitest";
import {Matrix4,Vector3} from "three";
import {createSharedAtmosphereUniforms} from "../../src/scene/celShaders";
import {pourFrame,teaHostAt} from "../../src/scene/atelier/tea";
import {TempleCatRig} from "../../src/scene/atelier/cat";
import {WalkingGaze,WalkTurn,Stride,softenRoute,stepLength,strideArc,walkFrame} from "../../src/world/walk";
import {OpenWorldNavGrid} from "../../src/world/navGrid";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import {gait,hipRise,solePhase} from "../../src/scene/atelier/steps";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {makeWalker} from "../../src/scene/atelier/figure";
import {OUTFIT_STYLE_OPTIONS,HAIR_STYLE_OPTIONS} from "../../src/state/avatarStudio";

describe("walking at a variable frame rate",()=>{
  it("integrates the same start, sustained walk and stop at 24, 30, 60 and 120 Hz",()=>{
    const positions=[24,30,60,120].map(hz=>{
      const stride=new Stride();
      let x=0;
      for(let i=0;i<hz*2;i++)x+=stride.step(i<hz?4.12:0,0,1/hz)[0]/hz;
      return x;
    });
    expect(Math.max(...positions)-Math.min(...positions)).toBeLessThan(.001);
    const v=new Stride();
    expect(v.step(4,0,1/60,true)).toEqual([4,0]);
    expect(v.step(0,0,1/60,true)).toEqual([0,0]);
  });

  it("starts turning on the first input, keeps the same arc across slow frames and finishes short taps",()=>{
    const across:number[][]=[];
    for(const hz of [15,24,30,60,120,165]){
      for(const sign of [-1,1]){
        const turn=new WalkTurn();
        let yaw=0;
        const line:number[]=[];
        for(let i=0;i<hz;i++){
          const next=turn.step(yaw,i<1?sign*Math.PI:undefined,1/hz);
          if(!i)expect(Math.abs(next)).toBeGreaterThan(0);
          expect((next-yaw)*sign).toBeGreaterThan(-.0001);
          expect(Math.abs(next-yaw)*hz).toBeLessThan(10.47);
          expect(Math.abs(turn.lead)).toBeLessThanOrEqual(1);
          yaw=next;line.push(yaw*sign);
        }
        expect(yaw).toBeCloseTo(sign*Math.PI,8);
        expect(line[Math.ceil(.4*hz)-1]).toBeGreaterThan(3.1);
        across.push([1/3,2/3].map(t=>line[Math.round(t*hz)-1]));
      }
    }
    const a=across.map(x=>x[0]);
    expect(Math.max(...a)-Math.min(...a)).toBeLessThan(.008);
  });

  it("brakes into a turn before accelerating in the new direction",()=>{
    const turn=new WalkTurn();
    expect(turn.pressure(0)).toBe(1);
    expect(turn.pressure(.48)).toBe(1);
    expect(turn.pressure(Math.PI)).toBeCloseTo(.211,6);
    let previous=1;
    for(let i=0;i<80;i++){
      const d=Math.PI*i/79;
      expect(turn.pressure(d)).toBeLessThanOrEqual(previous+.00001);
      expect(turn.pressure(d)).toBeCloseTo(turn.pressure(2*Math.PI-d),8);
      previous=turn.pressure(d);
    }
  });

  it("keeps a half-turn stable across the angle seam and discards a pending turn on a cut",()=>{
    const turn=new WalkTurn();
    let yaw=0;
    for(let i=0;i<14;i++){
      const target=i%2?Math.PI+.017:Math.PI-.017;
      const next=turn.step(yaw,target,1/60);
      expect(next).toBeGreaterThan(yaw);
      yaw=next;
    }
    expect(turn.step(-1.12,undefined,1/60)).toBe(-1.12);
    expect(turn.lead).toBe(0);
    yaw=turn.step(-1.12,2,1/60);
    turn.clear();
    expect(turn.step(yaw,undefined,1/60)).toBe(yaw);
    expect(turn.step(0,-2.61,1/24,true)).toBe(-2.61);
    expect(turn.lead).toBe(0);
    const step=turn.step(Math.PI-.01,-Math.PI+.011,1/30);
    expect(step).toBeGreaterThan(Math.PI-.01);
    expect(step).toBeLessThan(Math.PI+.011);
  });

  it("carries residual distance through turns and overshoots only as far as the goal",()=>{
    const pts=[{x:.1,z:0},{x:.15,z:0},{x:.15,z:2}];
    const p=walkFrame(0,0,pts,.19);
    expect(p.x).toBe(.15);expect(p.z).toBeCloseTo(.04);
    expect(pts).toHaveLength(1);
    expect(walkFrame(p.x,p.z,pts,5)).toEqual({x:.15,z:2});
    expect(pts).toHaveLength(0);
  });

  it("keeps curved paths off the water, piers, lions, and terrace walls",()=>{
    const grid=new OpenWorldNavGrid();
    let p={x:0,z:47.5};
    for(const [x,z] of [[31.5,40.5],[-20.5,9.4],[0,3.416],[0,-2.31],[4.5,-4],[-4.5,-4],[0,-31.8],[-32,-28],[0,47.5]]){
      const route=grid.findPath(p.x,p.z,x,z);
      expect(route.length).toBeGreaterThan(0);
      const queue=softenRoute(grid,p,route);
      let frames=0;
      let stalled=false,unsafe=false;
      while(queue.length&&frames++<9000){
        const next=walkFrame(p.x,p.z,queue,5.14/(frames%17?60:26));
        if(queue.length&&Math.hypot(next.x-p.x,next.z-p.z)<.000001)stalled=true;
        if(!grid.isWalkable(next.x,next.z))unsafe=true;
        p=next;
      }
      expect(unsafe).toBe(false);expect(stalled).toBe(false);
      expect(Math.hypot(p.x-x,p.z-z)).toBeLessThan(.01);
    }
  });
});

describe("anthropomorphic sculpture and cloth",()=>{
  it("counter-moves the planted shoe and caps the beat rate at both paces",()=>{
    for(const speed of [1.4,2.2,2.76,4.12,5.14,6.32,8.1]){
      const cycle=2*stepLength(speed)/speed;
      expect(strideArc(speed/60,1/60)*60/Math.PI).toBeLessThanOrEqual(3.621);
      const a=solePhase(0,1,speed);
      const b=solePhase(a.stance*Math.PI,1,speed);
      expect((a.z-b.z)*.83).toBeCloseTo(speed*cycle*a.stance*.5,3);
      for(const sign of [-1,1]){
        const poses=Array.from({length:97},(_,i)=>{
          const phase=Math.PI*2*i/96;
          const result=gait(phase,sign,speed,1,.988+hipRise(phase,speed),.023,1);
          return [result.upper,result.lower,result.ankle,result.footY,result.footZ,result.kneeZ];
        });
        expect(poses.flat().every(Number.isFinite)).toBeTruthy();
        expect(Math.max(...poses.map(p=>p[5]))).toBeLessThan(.46);
        // A swing sample may be faster than a very slow walk, but never
        // outrun either the swing envelope or a reversed stance step.
        const maxTravel=Math.max(.042,2*stepLength(speed)/(.83*96));
        expect(Math.max(...poses.slice(1).map((p,i)=>Math.abs(p[4]-poses[i][4])))).toBeLessThanOrEqual(maxTravel+.00001);
        poses.at(-1)!.forEach((v,i)=>expect(v).toBeCloseTo(poses[0][i],5));
      }
    }
  });
  it("takes smaller steps uphill without sliding the planted foot",()=>{
    for(const width of [.93,1.015,1.05]){
      for(const speed of [1.35,2.71,4.12,5.45]){
        const flat=solePhase(0,1,speed,width);
        for(const slope of [-.46,-.23,.23,.46]){
          const start=solePhase(0,1,speed,width,slope);
          const end=solePhase(1.8*Math.PI*start.stance,1,speed,width,slope);
          expect(start.reach).toBeLessThan(flat.reach);
          expect(start.stance).toBeLessThan(flat.stance);
          expect((start.z-end.z)*.83*width).toBeCloseTo(1.8*stepLength(speed)*start.stance,5);
          expect(end.lift).toBe(0);
        }
      }
    }
  });
  it("uses the same rising hem in sunlight and the coloured pass",()=>{
    const rig=new HumanAvatarRig(createDefaultPublicLook(),undefined,false);
    const source=()=>({vertexShader:"#include <skinbase_vertex>\n#include <begin_vertex>",fragmentShader:"",uniforms:{}});
    const light=source(),shade=source();
    const depth=rig.body.customDepthMaterial!;
    const renderer={} as Parameters<typeof depth.onBeforeCompile>[1];
    rig.body.material.onBeforeCompile(light as Parameters<typeof depth.onBeforeCompile>[0],renderer);
    depth.onBeforeCompile(shade as Parameters<typeof depth.onBeforeCompile>[0],renderer);
    expect(light.vertexShader).toContain("transformed=dressLegs(transformed)");
    expect(shade.vertexShader).toEqual(light.vertexShader);
    expect(light.vertexShader.match(/getBoneMatrix/g)).toHaveLength(2);
    expect(light.vertexShader).not.toMatch(/skinIndex\.[zw]/);
    for(const k of ["uLimbs","uFloor","uFeet","uGait"] as const){
      const uniforms=light.uniforms as Record<string,unknown>;
      expect(uniforms[k]).toBeTruthy();
      expect((shade.uniforms as Record<string,unknown>)[k]).toBe(uniforms[k]);
    }
    rig.dispose();
  });
  it("keeps the broom tip near the paving even as the attendant bows and walks",()=>{
    const rig=new HumanAvatarRig(createDefaultPublicLook(),undefined,true,"sweeping_monk");
    const tool=rig.body.skeleton.getBoneByName("handle")!,palm=rig.body.skeleton.bones[24];
    const {position,skinIndex,skinWeight}=rig.body.geometry.attributes;
    const straw:number[]=[];
    for(let i=0;i<position.count;i++){
      if(skinIndex.getY(i)===35&&skinWeight.getY(i)>.995)straw.push(i);
    }
    expect(straw.length).toBeGreaterThan(100);
    const tip=new Vector3(),heights:number[]=[];
    let gap=0,min=1,extra=0;
    const original=rig.grasp.bind(rig);
    rig.grasp=(...args)=>{
      const error=original(...args);
      extra=Math.max(extra,error);
      return error;
    };
    for(let i=0;i<240;i++){
      rig.animate(i<60?"still":i<120?"walking":i<180?"bowing":"still",i*.157,i/60,false,1/60,2.2);
      tip.set(0,-.828,0);
      tool.localToWorld(tip);
      heights.push(tip.y);
      tool.worldToLocal(palm.getWorldPosition(tip));
      gap=Math.max(gap,Math.hypot(tip.x,tip.z));
      rig.group.updateMatrixWorld(true);
      for(const j of straw){
        rig.body.getVertexPosition(j,tip).applyMatrix4(rig.body.matrixWorld);
        min=Math.min(min,tip.y);
      }
    }
    expect(gap).toBeLessThan(.0001);
    expect(extra).toBeLessThan(.001);
    expect(min).toBeGreaterThan(-.0001);
    expect(min).toBeLessThan(.006);
    expect(Math.min(...heights)).toBeGreaterThan(.005);
    expect(Math.max(...heights)).toBeLessThan(.19);
    rig.dispose();
  });
  it("checks every garment and hairstyle on both detailed and distant rigs",()=>{
    for(const simple of [false,true]){
      for(let i=0;i<HAIR_STYLE_OPTIONS.length;i++){
        const outfit=OUTFIT_STYLE_OPTIONS[i%OUTFIT_STYLE_OPTIONS.length].id;
        const g=makeWalker({...createDefaultPublicLook(),outfit,hairStyle:HAIR_STYLE_OPTIONS[i].id},simple);
        const q=g.getAttribute("surface"),w=g.getAttribute("skinWeight"),p=g.getAttribute("position");
        let face=0,hems=0,maxError=0;
        for(let j=0;j<q.count;j++){
          if(Math.floor(q.getZ(j))===10||Math.floor(q.getZ(j))===11)face++;
          if((q.getZ(j)%1)>.2)hems++;
          maxError=Math.max(maxError,Math.abs(w.getX(j)+w.getY(j)-1));
        }
        expect(face).toBeGreaterThan(500);
        expect(hems).toBeGreaterThan(300);
        expect(maxError).toBeLessThan(.000001);
        expect(p.array.every(Number.isFinite)).toBe(true);
        expect(q.array.every(Number.isFinite)).toBe(true);
        g.dispose();
      }
    }
  })
})

describe("temple cats",()=>{
  it("keeps the head and tail continuous as a hand meets and leaves the fur",()=>{
    const cat=new TempleCatRig("suyou","calico",createSharedAtmosphereUniforms());
    const bones=cat.body.skeleton.bones;
    for(let i=0;i<260;i++){
      const tail=bones[4].rotation.z,head=bones[1].rotation.x;
      cat.animate(137+i/60,i%38<12?.98:0,false,1/60);
      if(!i)continue;
      expect(Math.abs(bones[4].rotation.z-tail)).toBeLessThan(.05);
      expect(Math.abs(bones[1].rotation.x-head)).toBeLessThan(.061);
    }
    cat.dispose();
  });
  it("keeps animated paws grounded and inside the culling sphere through a gait cycle",()=>{
    const light=createSharedAtmosphereUniforms();
    for (const [id,coat] of [["suyou","calico"],["yinxing","ginger"],["xuanmo","obsidian"]] as const){
      const cat=new TempleCatRig(id,coat,light);
      const body=cat.body,p=new Vector3();
      const shape=body.geometry,c=shape.boundingSphere!;
      const position=shape.getAttribute("position");
      const skeleton=body.skeleton.bones;
      for(let i=0;i<45;i++){
        cat.group.position.set(6,0,41+Math.min(36,i)*2.48/30);
        cat.onPaving();
        cat.animate(i/30,i>36?.9:0,i<36,1/30,false,Math.cos(i/3),1);
        cat.group.updateMatrixWorld(true);
        let minY=1,maxR=0;
        for(let j=0;j<position.count;j+=9){
          body.getVertexPosition(j,p);
          maxR=Math.max(maxR,p.distanceTo(c.center));
          minY=Math.min(minY,p.y);
        }
        expect(minY).toBeGreaterThan(-.0002);
        expect(minY).toBeLessThan(.006);
        expect(maxR).toBeLessThan(c.radius);
        // The first contact closes the lids over two frames at 30 Hz.
        if(i===37){
          expect(skeleton[13].scale.y).toBeGreaterThan(.2);
          expect(skeleton[13].scale.y).toBeLessThan(.68);
        }
        if(i>=38)expect(skeleton[13].scale.y).toBeLessThan(.13);
      }
      cat.dispose();
    }
  });
});

describe("hands at play scale",()=>{
  it("joins the fingertips below the chin with a narrow breathing space at the wrists",()=>{
    const tip=new Vector3(),butt=new Vector3();
    for(const [role,action] of [[undefined,"bowing"],["chorister","chanting"],["keeper","chanting"]] as const){
      const rig=new HumanAvatarRig(createDefaultPublicLook(),undefined,!!role,role);
      const b=rig.body.skeleton.bones;
      for(let i=0;i<103;i++){
        rig.animate(action,0,i/60,false);
        if(i<55)continue;
        // Measure in the chest frame so the test also covers a deep bow.
        const wrist=b[7];
        b[2].worldToLocal(wrist.localToWorld(tip.set(-.026,-.171,.049)));
        b[2].worldToLocal(wrist.localToWorld(butt.set(0,0,0)));
        expect(tip.x).toBeGreaterThan(0);
        expect(tip.x).toBeLessThan(.007);
        expect(tip.y).toBeLessThan(b[3].position.y-.018);
        expect(tip.z).toBeGreaterThan(.314);
        expect(butt.x).toBeGreaterThan(.049);
        expect(butt.x).toBeLessThan(.061);
      }
      rig.dispose();
    }
  });
  it("shows the palm through the full stride and swings a greeting from the elbow",()=>{
    const rig=new HumanAvatarRig(createDefaultPublicLook());
    const bones=rig.body.skeleton.bones;
    let spread=1;
    const tip=new Vector3(),wave:number[]=[];
    for(let i=0;i<180;i++){
      rig.animate(i<100?"walking":"greeting",i*.16,i/60,false,1/60,2.18);
      if(i>=25&&i<100){
        for(const arm of [7,10]){
          bones[arm].localToWorld(tip.set(0,-.113,.033));
          // The forward palm may cross the belt in projection. Check radial clearance.
          spread=Math.min(spread,Math.hypot(tip.x,tip.z));
        }
      }
      if(i>123){
        bones[10].localToWorld(tip.set(0,-.143,.038));
        wave.push(tip.x);
      }
    }
    expect(spread).toBeGreaterThan(.244);
    expect(Math.max(...wave)-Math.min(...wave)).toBeGreaterThan(.149);
    rig.dispose();
  });
  it("holds the broom clear of the hem while walking and sweeping",()=>{
    const rig=new HumanAvatarRig(createDefaultPublicLook(),undefined,true,"sweeping_monk");
    const broom=rig.body.skeleton.bones[20],tip=new Vector3();
    let closest=10;
    for(let i=0;i<360;i++){
      rig.animate(i<130?"walking":"still",i*.157,i/60,false,1/60,2.2);
      broom.localToWorld(tip.set(0,-.497,0));
      closest=Math.min(closest,Math.hypot(tip.x,tip.z));
    }
    expect(closest).toBeGreaterThan(.444);
    rig.dispose();
  });
});

describe("a freshly poured cup",()=>{
  it("keeps the live iris positions inside the eyelids at 24, 60 and 120 Hz over repeated serving cycles",()=>{
    const host=new HumanAvatarRig(createDefaultPublicLook());
    const material=host.body.material;
    const shader={vertexShader:"",fragmentShader:"",uniforms:{}} as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader,undefined as never);
    const face=shader.uniforms.temperament.value;
    for(const hz of [24,60,120]){
      let vertical=0,horizontal=0,drift=0;
      for(let i=0;i<45*hz;i++){
        const t=i/hz;
        host.animate("still",0,t,false,1/hz);
        host.focusHands(pourFrame(t).lift);
        vertical=Math.max(vertical,Math.abs(face.z));
        horizontal=Math.max(horizontal,Math.abs(face.y));
        if(pourFrame(t).lift===0)drift=Math.max(drift,Math.abs(face.z));
      }
      expect(vertical).toBeLessThan(.9);
      expect(horizontal).toBeLessThan(.82);
      expect(drift).toBeLessThan(.01);
    }
    host.dispose();
  });
  it("turns the serving hands with the pot, landing on the cap and clearing the cloth",()=>{
    const host=new HumanAvatarRig({...createDefaultPublicLook(),body:"balanced"},undefined,false,"tea_host");
    const {body}=host,bones=body.skeleton.bones;
    const [x,y,z]=teaHostAt;
    const {skinIndex,surface}=body.geometry.attributes;
    const fingers:number[]=[];
    for(let j=0;j<skinIndex.count;j++)if(skinIndex.getX(j)===23&&surface.getZ(j)===4)fingers.push(j);
    expect(fingers.length).toBeGreaterThan(400);
    const point=new Vector3(),local=new Matrix4(),centre=new Vector3();
    let gap=0,air=0,through=0,excess=0,cloth=1,touch=0;
    for(let i=0;i<327;i++){
      const time=i/30;
      const {grip,lid,lift,angle}=pourFrame(time);
      host.animate("still",0,time,false,1/30);
      host.focusHands(lift);
      point.set(grip[0]-x,grip[1]-y,grip[2]-z);
      centre.set(lid[0]-x,lid[1]-y,lid[2]-z);
      excess=Math.max(excess,host.holdKettle(point.x,point.y,point.z,angle),
        host.supportLid(centre.x,centre.y,centre.z,angle,lift));
      host.group.updateMatrixWorld(true);
      gap=Math.max(gap,bones[24].getWorldPosition(new Vector3()).distanceTo(point));
      local.makeRotationZ(angle).setPosition(centre).invert();
      let min=Infinity;
      for(const j of fingers){
        body.getVertexPosition(j,point).applyMatrix4(body.matrixWorld);
        cloth=Math.min(cloth,point.y+y-1.031);
        point.applyMatrix4(local);
        const d=(Math.hypot(point.x/.034,point.y/.03,point.z/.034)-1)*.031;
        min=Math.min(min,d);
      }
      if(lift>.81){air=Math.max(air,min);touch++}
      through=Math.max(through,-min);
    }
    expect(touch).toBeGreaterThan(120);
    expect(air).toBeLessThan(.0005);
    expect(through).toBeLessThan(.0003);
    expect(excess).toBeLessThan(.001);
    expect(gap).toBeLessThan(.001);
    expect(cloth).toBeGreaterThan(0);
    host.dispose();
  });
  it("holds the handle within reach and pours through the cup opening over the whole cycle",()=>{
    const host=new HumanAvatarRig({...createDefaultPublicLook(),body:"balanced"},undefined,false,"pilgrim");
    const hand=host.body.skeleton.bones[10];
    const point=new Vector3();
    let closest=5,worst=0,pouring=0;
    for(let i=0;i<657;i++){
      const time=i/60;
      const {angle,grip,lip,stream}=pourFrame(time);
      host.animate("still",0,time,false,1/60);
      const at=new Vector3(...grip).sub(new Vector3(...teaHostAt));
      host.grasp(-1,at.x,at.y,at.z,angle*.64);
      hand.localToWorld(point.set(0,-.106,.016));
      worst=Math.max(worst,at.distanceTo(point));
      if(stream>0){
        closest=Math.min(closest,lip[1]-1.145);
        expect(Math.abs(lip[0]-.123)).toBeLessThan(.07);
        pouring++;
      }
    }
    expect(pouring).toBeGreaterThan(96);
    expect(closest).toBeGreaterThan(.075);
    expect(worst).toBeLessThan(.0175);
    host.dispose();
  });
});

describe("Glancing around while walking forward",()=>{
  it("keeps a returned glance on the same line across slow, uneven pointer samples",()=>{
    for(const heading of [0,3.009,-3.142,6.247]){
      for(const hz of [13,24,30,60,120]){
        const gaze=new WalkingGaze();
        let next=heading,yaw=heading,side=0;
        for(let k=0;k<4;k++){
          gaze.begin(heading,true);
          for(let n=0;n<2*hz;n++){
            const t=n/hz;
            next=heading+.359*Math.max(0,Math.sin(t*Math.PI));
            yaw+=(next-yaw)*-Math.expm1(-17/hz);
            const facing=gaze.course(yaw,next,t<1,true);
            side+=Math.sin(facing-heading)*4.12/hz;
          }
        }
        expect(Math.abs(side)).toBeLessThan(.008);
      }
    }
  });
  it("follows a new heading when released or turned, and never resists a sideways step",()=>{
    const g=new WalkingGaze();
    g.begin(0,true);
    expect(g.course(.22,.32,true,true)).toBe(0);
    expect(g.course(.27,.32,false,true)).toBe(.27);
    g.begin(0,true);
    const lead=g.course(.58,.62,true,true);
    expect(lead).toBeGreaterThan(.03);
    expect(lead).toBeLessThan(.54);
    expect(g.course(.91,1.27,true,true)).toBe(.91);
    g.begin(0,true);
    expect(g.course(.239,.251,true,false)).toBe(.239);
    g.begin(.3,false);
    expect(g.course(.264,.257,true,true)).toBe(.264);
    g.begin(.27,true);g.clear();
    expect(g.course(.305,.31,true,true)).toBe(.305);
  });
});
