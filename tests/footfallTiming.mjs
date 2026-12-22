import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
// The shoes and sound are measured on the same display frame. The final
// angle of a pivot doesn't have to be a multiple of the stride length.
await visit("beats","391",async({p,width,dir,wait})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","sunny");
    g.teleportTo(.21,46.6);g.setOrbit(0,.168,4.84);
  });
  await wait(322);
  for(const plan of ["advance","corner","cut","edge","retreat"]){
    const traces=await p.evaluate(plan=>{
      const s=window.__yongheSanctuary.stage,hero=s.playerRig;
      const point=s.camera.position.clone(),heel=point.clone(),toe=heel.clone(),look={...hero.getLook()};
      const support=p=>{
        const x=Math.abs(p.x),z=Math.abs(p.z-40.5);
        if(x>3.38&&x<3.66&&z<16.7)return .12;
        return x<3.4&&z<16.75?.055:0;
      };
      const snd=s.callbacks.onFootstep;let current=[];
      const data=[];
      try{
        s.callbacks.onFootstep=(inside,material,touch)=>current.push([inside,material,touch]);
        const take=(dt,keys,quick)=>{
          current=[];s.keys.clear();if(quick)s.keys.add("shift");
          for(const key of keys)s.keys.add(key);
          s.elapsed+=dt;
          const n=Math.ceil(dt/.034),step=dt/n;
          for(let i=0;i<n;i++){
            s.updatePlayer(step,i===n-1?dt:0);
            s.updateCamera(step,i===n-1);
          }
          hero.group.updateMatrixWorld(true);
        };
        for(const body of ["balanced","slim","petite","tall"]){
          hero.applyLook({...look,body});
          const {geometry:g,skeleton:b}=hero.body,idx=g.attributes.skinIndex,w=g.attributes.skinWeight;
          const feet=[13,16].map(k=>{
            const sole=[];
            for(let i=0;i<idx.count;i++)if(idx.getX(i)===k&&w.getX(i)>.999){
              point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(b.boneInverses[k]);
              if(point.y<-.073)sole.push(point.clone());
            }
            if(!sole.length)throw Error("Missing sole");
            return {sole,bone:b.bones[k],side:k===13?1:-1};
          });
          for(const hz of [24,60,120])for(const quick of [false,true])for(let q=0;q<5;q++){
            const dt=1/hz;
            const key=[body,hz,+quick,q].join("/");
            const seq=plan==="advance"?[["w",2.32]]:plan==="corner"?[["w",.421],["d",.35],["s",.406],["a",.323],["w",.328],["s",.466]]:
              plan==="cut"?[["w",.238],["",.03],["as",.274],["",.16],["d",.077],["sd",.33],["a",.45],["",.17],["s",.146],["w",.493]]:
              plan==="edge"?[["w",.476],["d",.423],["wa",.626],["d",.532],["a",.429],["w",.351]]:
              [["w",.371],["s",.43],["w",.329],["s",.55],["w",.634],["",.363]];
            s.playerActionTimer=0;s.playerAction="still";s.endPose();
            s.teleportTo(plan==="edge"?3.512:.21,46.6);s.playerYaw=Math.PI;s.playerWalkPhase=.867*q;
            s.setOrbit(q*.438,.168,5.84);
            hero.entry=hero.speed=hero.velocity=0;
            for(let f=0;f<Math.ceil(.247*hz);f++)take(dt,"",false);
            const trace=[];
            for(const [keys,sec] of [...seq,["",.384]]){
              for(let i=0;i<Math.round(sec*hz);i++){
                take(dt,keys,quick);
                const pads=feet.map(({bone,sole,side})=>{
                  let gap=1;
                  for(const u of sole){
                    point.copy(u).applyMatrix4(bone.matrixWorld);
                    gap=Math.min(gap,point.y-support(point));
                  }
                  hero.soleContact(side,heel,toe);
                  return [Math.round(gap*1000),Math.round(heel.x*1000),Math.round(heel.z*1000)];
                });
                trace.push([Math.round(s.playerSpeed*100),hero.soleCycle==null?null:Math.round(hero.soleCycle*1000),
                  ...pads,...current]);
              }
            }
            data.push([key,trace]);
          }
        }
        hero.applyLook(look);
      }finally{s.keys.clear();s.callbacks.onFootstep=snd}
      return data;
    },plan);
    writeFileSync(join(dir,plan+".json"),JSON.stringify(traces));
    const total={n:0,events:0,wrong:0,air:0,both:0,tooSoon:0,fastest:500,stopped:0,drift:0,peak:0,long:0,skips:0};
    for(const [key,trace] of traces){
      let last=-1,sideBefore=0,continuous=true;
      const hz=+key.split("/")[1];
      total.n+=trace.length;
      for(let t=0;t<trace.length;t++){
        const [speed,phase,a,b,...beats]=trace[t];
        if(!phase||speed<153)continuous=false;
        for(const [inside,surface,contact] of beats){
          total.events++;
          const delay=(t-last)/hz*1000;
          if(last!==-1){
            total.fastest=Math.min(total.fastest,delay);
            if(delay<129)total.tooSoon++;
            if(delay>510)total.long++;
          }
          last=t;
          if(phase===null||speed<19)total.stopped++;
          if(phase!==null){
            const offset=Math.abs(phase*.001-Math.round(phase*.001));
            total.drift+=Math.round(offset*1000);
            if(offset>.228)total.wrong++;
          }
          assert(contact&&Math.abs(contact.pan)<=.516&&contact.brush>=0&&contact.brush<=1);
          const side=contact.side;
          if(continuous&&side===sideBefore)total.skips++;
          sideBefore=side;continuous=true;
          const hi=(side===1?a:b)[0];
          if(hi>24)total.air++;
          total.peak=Math.max(total.peak,hi);
          if(Math.min(a[0],b[0])>24)total.both++;
        }
      }
    }
    total.drift=Math.round(total.drift/total.events);
    console.log(width,plan,JSON.stringify(total));
    assert(total.events>790&&total.peak<=14);
    assert(total.fastest>=150&&total.drift<68);
    assert.equal(total.stopped+total.skips+total.wrong+total.air+total.both,0);
  }
  // Drive the normal foreground tick. A single slow browser frame can
  // span multiple movement slices, even when the scenery clock is capped.
  // A draw is unnecessary to sample the player's real ankle transforms.
  const pacing=await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    const render=s.postProcessing.render,hear=s.callbacks.onFootstep,quiet=s.reduceMotion;
    const cases=[];
    let events=[],frame=0;
    try{
      g.setAtmosphere("noon","snow");
      s.postProcessing.render=()=>{};
      s.callbacks.onFootstep=(_inside,_material,{side})=>{
        const rig=s.playerRig;
        events.push({frame,side,landed:rig.landed(side),phase:rig.soleCycle,at:s.strideTime});
      };
      for(const reduced of [false,true])for(const quick of [false,true])
        for(const hz of [4,5,7,10,12,15,20,24,30,48,60,90,120,144,"uneven"]){
          s.reduceMotion=reduced;
          g.teleportTo(.381,48.75);g.setOrbit(0,.641,6.12);
          s.keys.clear();
          for(let i=0;i<16;i++)s.tick(.03);
          events=[];frame=0;
          s.keys.add("w");
          if(quick)s.keys.add("shift");
          while(s.playerZ>35.33&&frame<900){
            const dt=hz==="uneven"?[.016,.163,.017,.041,.117,.009,.232][frame%7]:1/hz;
            frame++;
            s.tick(Math.min(.236,dt));
          }
          cases.push({hz,quick,reduced,frames:frame,phase:s.playerWalkPhase/Math.PI,events});
        }
    }finally{
      s.keys.clear();s.callbacks.onFootstep=hear;s.postProcessing.render=render;s.reduceMotion=quiet;
    }
    return cases;
  });
  const errors=[];
  for(const {hz,quick,reduced,frames,phase,events} of pacing){
    // Include every completed beat, allowing the last landing until the
    // end of its .219-cycle window. Test each side and pose separately.
    if(frames>=900||events.length<Math.floor(phase-.219)+1||events.some((hit,i)=>
      !hit.landed||Math.round(hit.phase)!==i||hit.side!==(i%2?-1:1)||i&&hit.at-events[i-1].at<.152))
      errors.push({hz,quick,reduced,frames,phase,events});
  }
  writeFileSync(join(dir,"pacing.json"),JSON.stringify(pacing));
  console.log(width,"pacing",pacing.length,"failed",errors.length,"contacts",pacing.reduce((n,x)=>n+x.events.length,0));
  assert.equal(errors.length,0,JSON.stringify(errors[0]));
});
