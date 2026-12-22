// Exercise a real tap first, including its portrait and close. Advance
// the same compiled rigs on a fixed clock for contact and interruptions.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("warmVisits","1276,391,568",async({p,width,touch,shot,wait})=>{
  const click=touch?"tap":"click";
  const ok=await p.evaluate(()=>{
    const game=window.__yongheSanctuary,s=game.stage;
    game.setCoPresenceMode("sparse");
    game.setAtmosphere("noon","sunny");
    const reply=s.callbacks.onCatReply;
    window.replies=[];
    s.callbacks.onCatReply=cat=>{window.replies.push(cat.id);reply(cat)};
    return s.findCat("suyou",false);
  });
  assert.ok(ok);
  const tag=p.locator('button[data-resident="suyou"]:visible');
  await tag[click]({timeout:3800});
  const btn=p.locator('dialog[open] [data-crouch="suyou"]');
  await btn.waitFor({timeout:3400});
  await wait(870);
  await shot("invitation");
  await btn[click]();
  await p.waitForFunction(()=>window.replies.length>0,undefined,{timeout:14500});
  await wait(459);
  await shot("cheek");
  await p.waitForFunction(()=>!window.__yongheSanctuary.stage.catVisit,undefined,{timeout:9800});
  assert.deepEqual(await p.evaluate(()=>window.replies),["suyou"]);

  await p.evaluate(()=>{
    const game=window.__yongheSanctuary,s=game.stage,q=game.sim;
    const tick=s.tick.bind(s),step=q.step.bind(q),post=s.postProcessing;
    s.tick=q.step=post.render=()=>{};
    let clock=performance.now();
    const next=hz=>{
      const dt=1/hz;
      step(dt,clock+=1000*dt,s.playerX,s.playerZ);
      tick(dt);
    };
    const position=(b,x,y,z)=>b.localToWorld(s.camera.position.clone().set(x,y,z));
    const b=s.playerRig.body.skeleton.bones;
    const outside=p=>{
      const {x,y}=p.project(s.camera);
      return Math.max(Math.abs(x),Math.abs(y));
    };

    window.invite=(id,mode)=>{
      if(s.companion)s.stopCatWalk();
      if(s.viewpoint.active)document.querySelector("#ys-view").click();
      game.setAtmosphere("noon",mode==="rain"?"rain":"sunny");
      s.reduceMotion=mode==="quiet";
      const cat=s.cats.find(c=>c.def.id===id);
      if(!s.findCat(id,false))throw Error(id);
      if(mode==="beside")s.walkBeside(cat.def);
      if(mode==="eye")document.querySelector("#ys-view").click();
      const seated=mode==="wait"||mode==="rise";
      for(let f=0;f<(seated?284:mode==="rain"?296:40);f++)next(45);
      if(seated&&cat.rig.seat.amount!==1)throw Error(id+" could not settle");
      window.replies.length=0;
      return game.snapshot().discoveries.includes(cat.def.discoveryId);
    };
    window.followHand=(id,mode,hz,stop,theta)=>{
      const cat=s.cats.find(c=>c.def.id===id),head=cat.rig.body.skeleton.bones[1];
      let frames=0,worst=0,edge=0,touch=0,peak=0,side=0,gone=0,peakRest=0;
      const start=s.catVisit;
      if(!start)throw Error("No visit "+id+" "+mode);
      let before,depart,heading,first=-1,reach=0,lift=0,clear=false;
      const frame=mode==="rise"?Math.floor(hz*stop):-1;
      for(let j=0;j<hz*14;j++){
        const t=j/hz;
        const key=k=>window.dispatchEvent(new KeyboardEvent("keydown",{key:k,bubbles:true}));
        if(j===Math.floor(hz*.65)&&mode==="leave")s.setJoystickVector(.57,.713);
        if(j===frame){
          depart=s.playerRig.group.position.clone();
          heading=s.playerRig.group.rotation.y;
          s.setJoystickVector(Math.sin(theta),Math.cos(theta));
        }
        if(t>2.56&&t<=2.56+1/hz&&mode==="repeat")key("k");
        if(t>2.56&&t<=2.56+1/hz&&mode==="bow")key("1");
        next(hz);
        if(!s.catVisit&&(mode!=="rise"||j-frame>.65*hz))break;
        frames++;
        const hand=s.catVisit?.hand??start.hand;
        if(!start.visit.turn)continue;
        side=hand.side;
        const p=position(b[side>0?32:27],.0107*side,-.0972,.0007);
        const speed=before?p.distanceTo(before)*hz:0;
        if(depart){
          const body=s.playerRig.group;
          const cm=body.position.distanceTo(depart);
          if(first<0&&(cm>.0005||Math.abs(heading-body.rotation.y)>.0005))first=j-frame;
          if(j-frame<.35*hz)lift=Math.max(lift,speed);
          if(j-frame<.6*hz)reach=Math.max(reach,cm);
          if(!s.catVisit)clear=true;
        }
        before=p.clone();
        peak=Math.max(peak,speed);
        if(s.catVisit&&hand.touch){
          touch++;
          peakRest=Math.max(peakRest,speed);
          if(!s.playerRig.group.visible||!cat.rig.group.visible||s.playerRig.body.material.opacity<.85)gone++;
          // The middle finger pad lies on a moving cheek. The broad
          // forehead and both fur tufts can also be the nearest patch.
          head.worldToLocal(p);
          const x=Math.abs(p.x),y=p.y+.38,z=p.z+.202;
          const gap=Math.min((Math.hypot((x-.107)/.124,(y-.432)/.107,(z-.327)/.107)-1)*.107,
            (Math.hypot(x/.226,(y-.478)/.191,(z-.28)/.182)-1)*.182);
          worst=Math.max(worst,Math.abs(gap));
          edge=Math.max(edge,outside(position(b[3],0,.247,.323)),outside(position(head,0,.086,.16)),
            outside(s.playerRig.group.position.clone()),outside(cat.rig.group.position.clone()));
        }
      }
      s.setJoystickVector(0,0);
      for(let i=0;i<32;i++)next(24);
      const data=game.snapshot();
      return {id,mode,frames,hz,side,touch,peak,peakRest,gone,worst,edge,first,reach,lift,clear,active:!!s.catVisit||!!s.playerRig.greetingCat||
        s.catLens||s.viewpoint.active,companion:s.companion?.id,met:data.discoveries.includes(cat.def.discoveryId),
        replies:[...window.replies]};
    };
  });
  const trials=[
    ["yinxing","leave",60],["yinxing","eye",144],["xuanmo","quiet",30],
    ["suyou","rain",45],["yinxing","beside",15],["suyou","repeat",60],
    ["suyou","bow",60],["xuanmo","pace",5],["suyou","pace",120],
    ["xuanmo","wait",45],["suyou","wait",144],["yinxing","wait",15],
    ["suyou","rise",15,2.1,1.443],["yinxing","rise",60,3.719,-2.631],
    ["suyou","rise",144,1.57,.674],["suyou","rise",144,2.447,.674],
    ["suyou","rise",15,3.825,-2.631],
  ];
  let count=0,samples=0,gap=0,fastest=0;
  for(const [id,mode,hz,stop,theta] of trials){
    const met=await p.evaluate(t=>window.invite(...t),[id,mode]);
    await p.keyboard.press("k");
    const r=await p.evaluate(t=>window.followHand(...t),[id,mode,hz,stop,theta]);
    const note=JSON.stringify(r);
    assert.ok(!r.active&&r.frames>0&&!r.gone,note);
    if(mode==="leave"){
      assert.equal(r.touch,0,note);
      assert.equal(r.met,met,note);
      assert.deepEqual(r.replies,[],note);
    }else if(mode==="rise"){
      if(stop<2.15){
        assert.equal(r.touch,0,note);
        assert.equal(r.met,met,note);
        assert.deepEqual(r.replies,[],note);
      }else{
        assert.ok(r.met&&r.touch>0&&r.worst<.003,note);
        assert.deepEqual(r.replies,[id],note);
      }
      assert.ok(r.clear,note);
      assert.ok(r.first>=0&&r.first<=1&&r.reach>.4&&r.lift>0&&r.lift<10.5,note);
      fastest=Math.max(fastest,r.lift);
    }else{
      assert.ok(r.met&&r.worst<.003&&r.edge<.98&&r.touch>hz*(mode==="bow"?.13:2.33),note);
      assert.deepEqual(r.replies,mode==="repeat"?[id,id]:[id],note);
      if(mode==="beside")assert.equal(r.companion,id,note);
      if(mode==="pace"||mode==="eye")assert.ok(r.peak<4.2,note);
    }
    count+=r.frames;samples+=r.touch;gap=Math.max(gap,r.worst);
  }
  console.log(width,"PASS",trials.length+1,"visits",count,"frames",samples,"touches",+(gap*1000).toFixed(3),"mm",+fastest.toFixed(2),"m/s on departure");
},true);
