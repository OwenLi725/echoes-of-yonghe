// Greet, interrupt, then wave and offer in the rain using the public controls.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("hello","320,391,568,844,1260",async({p,width,touch,wait,shot})=>{
  const press=locator=>touch?locator.tap():locator.click();

  const dock=name=>press(p.getByTestId("dock-"+name+"-btn"));
  const start=async (x,z,angle,distance,sky="sunny")=>{
    await p.evaluate(([x,z,a,d,sky])=>{
      const g=window.__yongheSanctuary,s=g.stage;
      g.setCoPresenceMode("festive");
      g.setAtmosphere("noon",sky);
      g.teleportTo(x,z);g.setOrbit(a,.168,d);
      if(!window.lens){
        const samples=window.lens={};
        const tick=()=>{
          const t=s.elapsed;
          const people=[...s.npcs.map(r=>[r.def.id,r.rig]),...s.peerSlots.filter(v=>v.inUse).map(v=>[v.peerId,v.rig])];
          for(const [id,r] of people){
            if(!r.courtesy)continue;
            const plan=r.courtesy;
            const c=samples[id]??={first:t,age:0,turn:0,back:0,glance:0,lean:0,fold:0,start:-1,
              side:0,travel:0,bright:0,frames:0,seen:0,ref:r.group.rotation.y,kind:plan.kind};
            c.frames++;
            if(r.group.visible&&r.body.material.opacity>.34)c.seen++;
            const dt=t-c.age;
            const delta=r.group.rotation.y-c.ref;
            const speed=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/Math.max(.0001,dt);
            c.age=t;c.ref=r.group.rotation.y;
            if(plan.age<plan.back)c.turn=Math.max(c.turn,speed);
            else c.back=Math.max(c.back,speed);
            c.glance=Math.max(c.glance,Math.abs(plan.glance));
            if(c.start===-1&&r.gesture.hands>.127)c.start=t-c.first;
            c.lean=Math.max(c.lean,r.gesture.lean);
            c.fold=Math.max(c.fold,r.gesture.hands);
            c.bright=Math.max(c.bright,r.body.material.opacity);
            const left=r.body.skeleton.bones[7].matrixWorld.elements;
            const right=r.body.skeleton.bones[10].matrixWorld.elements;
            c.side=Math.max(c.side,left[13]-right[13]);
            c.travel=Math.max(c.travel,Math.abs(plan.yaw-plan.home));
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
      for(const k of Object.keys(window.lens))delete window.lens[k];
    },[x,z,angle,distance,sky]);
    await wait(sky==="rain"?1410:216);
  };
  const entry=async(name,offset)=>{
    await p.waitForFunction(time=>{
      const s=window.__yongheSanctuary.stage;
      return s.playerAction!=="still"&&s.playerActionTimer<time;
    },offset,{timeout:6000});
    await shot(name);
  };
  const checkShot=async(kind)=>{
    const view=await p.evaluate(()=>{
      const s=window.__yongheSanctuary.stage,g=s.greeting;
      const controls=[...document.querySelectorAll('#echo-open,#echo-pond,.ys-joystick,.ys-dock,.ys-photo,.ys-hall')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>0);
      const pos=rig=>{
        const {x,y,z}=rig.group.position,c=s.camera;
        const h=rig.standingEyes;
        const v=rig.group.position.clone().set(x,y+h,z).project(c);
        const zoom=innerHeight*c.projectionMatrix.elements[5]/(-2*rig.group.position.clone().set(x,y+h,z).applyMatrix4(c.matrixWorldInverse).z);
        const hand=k=>{
          const p=rig.body.skeleton.bones[k].getWorldPosition(v.clone()).project(c);
          return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
        };
        let gap=1e5,edge=1e5,lowest=-1;
        const actor=rig.body,joint=v.clone(),n=actor.geometry.attributes.position.count;
        actor.updateMatrixWorld(true);
        for(let i=0;i<n;i++){
          actor.getVertexPosition(i,joint).applyMatrix4(actor.matrixWorld).project(c);
          const x=(1+joint.x)*innerWidth/2,y=(1-joint.y)*innerHeight/2;
          for(const r of controls){
            const d=Math.max(r.left-x,r.top-y,x-r.right,y-r.bottom);
            gap=Math.min(gap,d);
          }
          edge=Math.min(edge,x,innerWidth-x,y,innerHeight-y);
          lowest=Math.max(lowest,y);
        }
        let brim=Infinity,ribs=0;
        const paper=rig===s.playerRig?s.arch.shelter.rolls.get(rig)?.item:undefined;
        if(paper?.mesh.visible&&paper.spread>.999){
          const {position:p,surface}=paper.mesh.geometry.attributes;
          for(let i=0;i<p.count;i++){
            if(surface.getZ(i)===4)continue;
            const q=joint.fromBufferAttribute(p,i).applyMatrix4(paper.mesh.matrixWorld).project(c);
            const x=(1+q.x)*innerWidth/2,y=(1-q.y)*innerHeight/2;
            brim=Math.min(brim,x,y,innerWidth-x,innerHeight-y);
            ribs++;
          }
        }
        return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2,.424*zoom,...hand(7),...hand(10),gap,edge,lowest,n,brim,ribs];
      };
      return {angle:g.orbit,bearing:s.playerYaw,w:g.weight,ray:s.camYaw,projection:s.camera.projectionMatrix.elements[8],active:g.active,
        hero:pos(s.playerRig),...Object.fromEntries([...s.npcs.map(n=>[n.def.id,n.rig]),...s.peerSlots.filter(w=>w.inUse).map(w=>[w.peerId,w.rig])]
        .filter(([,r])=>r.courtesy).map(([k,r])=>[k,pos(r)]))};
    });
    console.log("Frame",width,kind,JSON.stringify(view,(_,v)=>typeof v==="number"?+v.toFixed(3):v));
    return view;
  };
  const framed=(view,who)=>{
    for(const id of ["hero",...who]){
      const data=view[id];
      assert(data&&data[10]>10000,id+" is missing");
      assert(data[7]>3&&data[8]>5,id+" was clipped by a button or the edge "+data);
    }
    const actors=[view.hero,...who.map(id=>view[id])];
    for(const [i,a] of actors.entries())for(const b of actors.slice(i+1)){
      assert(Math.hypot(a[0]-b[0],a[1]-b[1])>.898*(a[2]+b[2]),"two faces overlap");
    }
  };
  const answered=(group,ids)=>{
    for(const id of ids){
      const guest=group[id];
      assert.equal(guest?.kind,"bowing");
      assert(guest.start>.239&&guest.start<1.949);
      assert(guest.lean>.82&&guest.fold>.983);
      assert(guest.frames>19&&guest.seen>guest.frames*.81);
      assert(guest.turn<4.42&&guest.back<4.45);
    }
  };
  const reset=(view,yaw)=>{
    assert(!view.active);
    assert.equal(view.w,0);
    assert.equal(view.projection,0);
    assert(Math.abs(view.ray-yaw)<.002);
    assert(Math.abs(view.hero[0]-width*.5)<.51);
  };
  const record=async(kind)=>{
    await wait(3638);
    const samples=await p.evaluate(()=>Object.fromEntries(Object.entries(window.lens).map(([k,v])=>[k,Object.fromEntries(
      Object.entries(v).map(([m,q])=>[m,typeof q==="number"?+q.toFixed(3):q]))])));
    console.log(width,kind,JSON.stringify(samples));
    return samples;
  };
  await start(-.647,47.294,-.284,touch?6.381:5.79);
  await dock("greet");
  await entry("first",1.002);
  await entry("pair",.242);
  const trio=await checkShot("avenue");
  const a=await record("avenue");
  const away=await checkShot("leave");
  const lane=["monk_mingchen","sim-pilgrim-1"];
  framed(trio,lane);answered(a,lane);
  assert(trio.active&&trio.w>.993);
  assert(Math.abs(a[lane[0]].start-a[lane[1]].start)>.098);
  assert(a[lane[1]].glance>.32&&a[lane[1]].turn>1.2&&a[lane[1]].back>1.2);
  reset(away,-.284);
  await shot("home");
  await start(32.891,-14.53,-.216,touch?5.689:5.36);
  await dock("greet");
  await entry("beads",.387);
  const stall=await checkShot("counter");
  const b=await record("counter");
  framed(stall,["keeper_shen"]);answered(b,["keeper_shen"]);
  assert(stall.active&&Math.abs(stall.angle)>.11);
  // A new walk interrupts the framing without borrowing the camera or
  // changing the saved orbit. Try it during the approach, not at rest.
  await dock("greet");
  await p.waitForFunction(()=>Math.abs(window.__yongheSanctuary.stage.greeting.orbit)>.064);
  await p.keyboard.down("s");
  await wait(379);
  await p.keyboard.up("s");
  await wait(758);
  const resumed=await checkShot("resumed");
  assert(!resumed.active&&resumed.projection===0&&Math.abs(resumed.ray+.216)<.002);
  // Face the avenue again before looking back at the front of the
  // umbrella. A teleport does not change the direction of the walk.
  await p.keyboard.down("w");await wait(425);await p.keyboard.up("w");
  await wait(693);
  await start(.21,46.6,-2.797,4.84,"rain");
  await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage;
    const hand=window.waveCrest={height:0,difference:0,fingers:-10,count:0,under:0,raised:0};
    // Time the return from the offering itself. A visitor can pause
    // between the blessing and the next tap.
    hand.offered=-1;
    hand.returned=-1;
    const measure=()=>{
      const rig=s.playerRig,b=rig.body.skeleton.bones;
      const start=rig.group.position.y;
      const above=b[7].matrixWorld.elements[13]-start;
      const diff=above+start-b[10].matrixWorld.elements[13];
      if(s.playerAction==="greeting"&&s.paperOverhead>.81){
        hand.count++;
        hand.height=Math.max(hand.height,above);
        const tip=rig.group.position.clone().set(0,-.106,0).applyMatrix4(b[27].matrixWorld);
        hand.fingers=Math.max(hand.fingers,tip.y-start-rig.standingEyes);
        hand.difference=Math.max(hand.difference,diff);
      }
      if(s.playerAction==="offering"&&s.paperOverhead<.08&&rig.gesture.hands>.96)hand.under++;
      if(hand.under&&hand.offered<0)hand.offered=s.elapsed;
      if(hand.under&&s.paperOverhead>.91){
        if(!hand.raised)hand.returned=s.elapsed-hand.offered;
        hand.raised++;
      }
      window.rainMeasure=requestAnimationFrame(measure);
    };
    window.rainMeasure=requestAnimationFrame(measure);
  });
  await dock("blessing");
  await entry("wave",.458);
  const wave=await checkShot("wave");
  await wait(width===391?2712:1301);
  await dock("greet");
  await entry("fold",1.469);
  await entry("offer",.228);
  const rain=await checkShot("rain");
  await p.waitForFunction(()=>window.waveCrest.under&&window.__yongheSanctuary.stage.paperOverhead>.91,
    null,{timeout:4600});
  await wait(495);await shot("rise");
  const afterRain=await checkShot("clear");
  for(const frame of [rain,wave,afterRain]){
    assert(!frame.active&&Math.abs(frame.ray+2.797)<.002);
    assert(Math.abs(frame.projection-wave.projection)<.003,"rain framing pulsed");
  }
  for(const frame of [wave,afterRain])assert(frame.hero[12]>4000&&frame.hero[11]>3,"umbrella cropped");
  framed(wave,[]);framed(rain,[]);framed(afterRain,[]);
  const stats=await p.evaluate(()=>{
    cancelAnimationFrame(window.rainMeasure);
    return window.waveCrest;
  });
  console.log("Hands",width,JSON.stringify(stats));
  assert(stats.count>=8&&stats.fingers>-.181&&stats.difference>.22&&stats.under>=5&&stats.raised>=3);
  assert(stats.returned>.1&&stats.returned<3.12,"umbrella did not rise after the offering");
  assert(wave.hero[3]>wave.hero[5]&&wave.hero[4]<wave.hero[6],"left hand free");
  assert(Math.hypot(rain.hero[4]-rain.hero[6],rain.hero[3]-rain.hero[5])<rain.hero[2]*.49,"palms apart");
  console.log(width,"complete");
});
