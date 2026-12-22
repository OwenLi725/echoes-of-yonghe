// Drive the compiled courtyard with repeated taps, reversals, greetings
// and interrupted photographs. Measure the leather in world space, not
// a requested mark or the inferred contact phase.
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import {visit} from "./compiledCourt.mjs";

await visit("turnFeet","391",async({p,width,dir,wait})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","rain");
    g.teleportTo(.21,46.6);g.setOrbit(-2.797,.168,4.84);
  });
  await p.waitForFunction(()=>window.__yongheSanctuary.stage.paperOverhead>.91);
  await wait(591);
  const extended=process.argv.includes("more");
  for(const plan of ["corners","taps","interrupt","pose","slalom",...extended?["uneven"]:[]]){
    const results=await p.evaluate(plan=>{
      const s=window.__yongheSanctuary.stage,hero=s.playerRig;
      const item=s.arch.shelter.rolls.get(hero).item;
      const now=s.camera.position.clone(),point=now.clone(),look={...hero.getLook()};
      const take=(dt,keys,quick)=>{
        s.keys.clear();if(quick)s.keys.add("shift");
        for(const key of keys)s.keys.add(key);
        s.elapsed+=dt;
        const n=Math.ceil(dt/.034),step=dt/n;
        for(let i=0;i<n;i++){
          s.updatePlayer(step,i===n-1?dt:0);
          s.updateCamera(step,i===n-1);
        }
        hero.carry(item,true,dt,false);
        s.paperLens.advance(true,dt,false);
        hero.group.updateMatrixWorld(true);
      };
      const cases={
        corners:[["w",.014],["",.653],["s",.488],["w",.523],["a",.418],["d",.447],["aw",.357],["sd",.398],["d",.31],["",.765]],
        taps:[["a",.031],["",.122],["d",.048],["",.155],["a",.064],["",.063],["s",.212],["",.221],["d",.25],
          ["",.238],["as",.383],["",.182],["w",.046],["",.515],["w",.208],["",.698]],
        interrupt:[["w",.47],["",.517,"bowing"],["d",.316],["",.406,"offering"],["a",.34],["",.684,"greeting"],
          ["ad",.131],["w",.471],["",.248,"petting"],["s",.327],["",.137],["",1.33,"catch"],["a",.318,"escape"],["",1.223]]
      };
      const arcs=[.178,.262,.315,.383,.442,.505,.594,.716,.833,.932,1.023,1.237];
      const turns=["w","sd","a","","w","","d","a","s","wd","","wa","sd","d","s","a","d","w","s","wa","w","","wd","wa","s","d",""];
      const lengths=[.199,.187,.222,.153,.332,.419,.173,.263,.421,.214,.057,.225,.129,.332,.11,.08,.056,.142,.054,.034,.02,.275,.34,.363,.116,.098,.548];
      const slalom=plan==="slalom",uneven=plan==="uneven";
      const rates=slalom?[25,30,50,73,90,144]:uneven?[24,30,47,59,86,120]:[60,24,120];
      const headings=slalom?14:uneven?31:12;
      // Test routes stay on the southern forecourt. The curb is higher
      // than the running surface on either side. Each vertex sees its own
      // ground on both frames, independent of the height below the hips.
      const support=(p,r=0)=>{
        const x=Math.abs(p.x),z=Math.abs(p.z-40.5);
        if(x>3.38+r&&x<3.66-r&&z<16.7-r)return .12;
        return x<3.4-r&&z<16.75-r?.055:0;
      };
      const data={};
      // The centre-to-centre distance misses a turned toe. Project both
      // oblong soles along the same axes to find a separating direction.
      function apart(a,b,facing){
        if(Math.abs(a[13]-b[13])>=.177)return 1;
        const dz=a[14]-b[14],dx=a[12]-b[12];
        let space=-1;
        for(let j=0;j<20;j++){
          const th=j*Math.PI/20+facing,u=Math.cos(th),v=-Math.sin(th);
          const f=a[8]*u+a[10]*v,g=b[8]*u+b[10]*v;
          const d=Math.abs(dx*u+dz*v+.067*(f-g));
          const ra=Math.sqrt((.11*(a[0]*u+a[2]*v))**2+(.194*f)**2);
          const rb=Math.sqrt((.11*(b[0]*u+b[2]*v))**2+(.194*g)**2);
          space=Math.max(space,d-ra-rb);
        }
        return space;
      }
      for(const body of ["balanced","slim","petite","tall"]){
        hero.applyLook({...look,body});
        const {geometry:g,skeleton:b}=hero.body,idx=g.attributes.skinIndex,w=g.attributes.skinWeight;
        const feet=[13,16].map(k=>{
          const sole=[];
          for(let i=0;i<idx.count;i++)if(idx.getX(i)===k&&w.getX(i)>.999){
            point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(b.boneInverses[k]);
            if(point.y<-.073)sole.push([point.clone(),point.clone()]);
          }
          if(!sole.length)throw Error("Missing sole");
          return {sole,bone:b.bones[k],last:now.clone(),turn:hero.group.quaternion.clone(),q:hero.group.quaternion.clone()};
        });
        for(const hz of rates)for(const quick of [false,true]){
          const dt=1/hz,key=[body,hz,+quick].join("/");
          const rec=data[key]={hz,frames:0,under:0,gap:5,peak:0,spin:0,hang:0,slip:0,held:0,fast:0,leaps:0,longest:0,badFacing:0};
          for(let i=0;i<headings;i++){
            const angle=slalom?(i+.3145791)*2*Math.PI/headings*1.637:uneven?i*.661+2.691:i*2*Math.PI/headings;
            let seed=1631321*i+31575;
            const draw=()=>((seed=(seed*16807)%2147483647)/2147483647);
            s.playerActionTimer=0;s.playerAction="still";s.endPose();
            s.teleportTo(.21,46.6);s.playerYaw=Math.PI;s.playerWalkPhase=angle;
            s.setOrbit(angle,.168,4.8);
            hero.entry=hero.speed=hero.velocity=0;
            take(dt,"",false);
            let frame=0,air=0;
            const run=cases[plan]??(slalom?turns.map((key,j)=>[key,lengths[j]]):uneven?
              Array.from({length:26},(_,j)=>j<25?[turns[Math.floor(turns.length*draw())],.019+.224*draw(),
                draw()>.614?draw()*1.7-.85:null]:["",.481,draw()>.614?draw()*1.7-.85:null]):
              [["w",.471],["",.115],["",arcs[i],"catch"],["a",.201,"escape"],["",.137],["",2.5,"again"],["sd",.375,"leave"],["",.698]]);
            for(const [keys,sec,event] of run){
              if(event==="catch"||event==="again"){
                s.playerAction="still";s.playerActionTimer=0;s.clearInput();
                s.catchPose.open(s.playerYaw,angle+(event==="again"?.763:.071));
              }else if(event==="escape"||event==="leave"){
                if(event==="leave"&&Math.abs(Math.sin(.5*(hero.group.rotation.y-angle-.811)))>.01)rec.badFacing++;
                s.catchPose.release();s.clearInput();
              }else if(typeof event==="string"){
                s.playerAction=event;s.playerActionTimer=.792;
              }
              const snap=typeof event==="number";
              if(snap)s.setOrbit(angle+event,.168,4.8);
              for(let j=0;j<Math.max(1,Math.round(sec*hz));j++){
                take(dt,keys,quick!==snap);
                let landed=false;
                for(const foot of feet){
                  const {bone,sole,q,turn,last}=foot;
                  let gap=1,inner=1,standing=0,slip=0;
                  now.setFromMatrixPosition(bone.matrixWorld);
                  bone.getWorldQuaternion(q).normalize();
                  if(frame){
                    rec.peak=Math.max(rec.peak,last.distanceTo(now)*hz);
                    rec.spin=Math.max(rec.spin,q.angleTo(turn)*hz);
                  }
                  last.copy(now);turn.copy(q);
                  for(const [pos,old] of sole){
                    point.copy(pos).applyMatrix4(bone.matrixWorld);
                    gap=Math.min(gap,point.y-support(point));
                    inner=Math.min(inner,point.y-support(point,.009));
                    if(frame&&old.y-support(old)<.009&&point.y-support(point)<.009){
                      standing++;
                      slip+=Math.hypot(old.x-point.x,old.z-point.z)*hz;
                    }
                    old.copy(point);
                  }
                  if(standing>=3){
                    slip/=standing;rec.slip+=slip;rec.held++;
                    if(slip>1.3)rec.fast++;
                    if(slip*dt>.052)rec.leaps++;
                    rec.longest=Math.max(rec.longest,slip*dt);
                  }
                  if(gap<=.012)landed=true;
                  if(inner<-.006)rec.under++;
                }
                air=landed?0:air+dt;
                rec.hang=Math.max(rec.hang,air);
                rec.gap=Math.min(rec.gap,apart(feet[0].bone.matrixWorld.elements,feet[1].bone.matrixWorld.elements,s.playerYaw));
                rec.frames++;frame++;
              }
            }
          }
        }
      }
      return data;
    },plan);
    writeFileSync(join(dir,width+"-"+plan+".json"),JSON.stringify(results));
    const rows=Object.values(results);
    const total=k=>rows.reduce((n,r)=>n+r[k],0),max=k=>Math.max(...rows.map(r=>r[k]));
    const average=total("slip")/total("held"),space=Math.min(...rows.map(r=>r.gap));
    console.log("Feet",width,plan,total("frames"),"contacts",total("held"),"average",average.toFixed(4),
      "late",total("fast"),"long",total("leaps"),"clearance",space.toFixed(4),"air",max("hang").toFixed(3),
      "ankle",max("peak").toFixed(2),"spin",max("spin").toFixed(2));
    assert(total("frames")>62000&&total("held")>total("frames")*.34);
    assert.equal(total("badFacing"),0,"second portrait facing");
    assert.equal(total("under"),0,"below paving");
    assert(space>0&&max("peak")<14.5&&max("spin")<23&&max("hang")<.46,plan);
    assert(average<.25&&total("fast")<.012*total("held"),plan+" planted soles");
    assert.equal(total("leaps"),0,plan+" sustained slide over 52 mm");
    assert(max("longest")<=.052,plan+" sustained pressure");
  }
});
