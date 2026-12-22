// A knee-height conversation can cross the back face of a doorway.
// Replace the distant sky with a distinctive clear colour for this pass.
// It must never be seen through the paving, including on the way back.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("nearPaving","391,1160,568",async({p,width})=>{
  await p.evaluate(()=>{
    const game=window.__yongheSanctuary,s=game.stage,sim=game.sim;
    game.setCoPresenceMode("sparse");
    game.setAtmosphere("noon","sunny");
    const tick=s.tick.bind(s),step=sim.step.bind(sim),c=s.camera,r=s.renderer;
    s.tick=sim.step=s.postProcessing.render=()=>{};
    let clock=performance.now();
    const advance=dt=>{
      step(dt,clock+=dt*1000,s.playerX,s.playerZ);
      tick(dt);
    };
    const sky=s.scene.getObjectByName("Cloud layers");
    const back=s.scene.background,alpha=r.getClearAlpha(),rgb=r.getClearColor(s.playerRig.body.material.color.clone());
    const dye=rgb.clone().setHex(0xfd01fc);
    const sheet=document.createElement("canvas");
    const w=sheet.width=Math.round(346*Math.min(1,innerWidth/innerHeight));
    const h=sheet.height=Math.round(346*Math.min(1,innerHeight/innerWidth));
    const ctx=sheet.getContext("2d",{willReadFrequently:true});
    ctx.imageSmoothingEnabled=false;
    const floor=()=>{
      const visible=sky.visible;
      try{
        sky.visible=false;
        s.scene.background=dye;
        r.render(s.scene,c);
        ctx.drawImage(r.domElement,0,0,w,h);
      }finally{
        sky.visible=visible;
        s.scene.background=back;
        r.setClearColor(rgb,alpha);
      }
      const top=Math.floor(h*.64);
      const data=ctx.getImageData(0,top,w,h-top).data;
      let hits=0;
      for(let j=0;j<data.length;j+=4){
        if(data[j]>193&&data[j+2]>188&&data[j+1]<48)hits++;
      }
      return hits;
    };

    window.walkLens=({id,stone,from,hz})=>{
      if(s.companion)s.stopCatWalk();
      s.teleportTo(.26,47,true);
      const cat=s.cats.find(t=>t.def.id===id);
      if(cat.walk)s.settleCat(cat);
      const {x,z}=cat.def;
      const a=from?from[0]*Math.PI/6:0;
      const [u,v,yaw]=stone??[x+from[1]*Math.sin(a),z+from[1]*Math.cos(a),a-.64+1.79*Math.cos(3*a)];
      cat.x=x;cat.z=z;cat.planned={x,z};cat.lane.place(x,z);cat.route=[];cat.speed=0;
      cat.yaw=a;cat.turn.clear();cat.nextMove=s.elapsed+18;cat.purrTimer=0;
      s.teleportTo(u,v,true);
      s.playerYaw=yaw-Math.PI;
      s.initialView(yaw,.215,6.2);
      if(stone){
        s.walkBeside(cat.def);
        const here=cat.walk.arrive(cat,{x:u,z:v},s.playerYaw);
        cat.x=here.x;cat.z=here.z;cat.planned=here;cat.route=[];
        cat.yaw=Math.atan2(u-here.x,v-here.z);
        cat.turn.clear();cat.lane.place(cat.x,cat.z);
      }
      for(let j=0;j<18;j++)advance(1/30);
      s.offerHand(cat.def);
      if(!s.catVisit)throw Error("No meeting at "+[u,v]);
      const times=[.019,.13,.257,.432,.571,.743,.896,1.193,1.556,2.733,4.633,5.225,5.55,5.8,6.094];
      let cuts=0,pictures=0,steps=0,gap=0,reply=false,origin,spin=0,speed=0,tilt=0,edge=0;
      const brow=s.playerRig.body.skeleton.bones[3],head=c.position.clone();
      const rotation=c.quaternion.clone(),position=c.position.clone();
      let y=c.projectionMatrix.elements[9];
      for(let i=0;i<16*hz;i++){
        advance(1/hz);
        const pair=s.catVisit;
        steps++;
        spin=Math.max(spin,rotation.angleTo(c.quaternion)*hz);
        speed=Math.max(speed,position.distanceTo(c.position)*hz);
        tilt=Math.max(tilt,Math.abs(y-c.projectionMatrix.elements[9])*hz);
        rotation.copy(c.quaternion);position.copy(c.position);
        y=c.projectionMatrix.elements[9];
        if(s.pathQueue.length){
          brow.localToWorld(head.set(0,.247,.323)).project(c);
          edge=Math.max(edge,Math.abs(head.x));
        }
        if(pair?.visit.replied)reply=true;
        if(pair?.view)origin??=i;
        const t=(i-origin)/hz;
        if(t>=times[0]||s.cutBack&&i%Math.max(1,Math.floor(hz*.301))===0){
          if(t>=times[0])times.shift();
          gap=Math.max(gap,floor());
          pictures++;
          if(s.cutBack)cuts++;
        }
        if(!pair)break;
      }
      return {id,stone,from,steps,cuts,pictures,spin,speed,tilt,gap,reply,edge,done:!s.catVisit};
    };
  });

  // Angle in twelfths of a turn, from the water side to the red wall.
  const shores=[[4,1.36,24],[9,1.36,24],[10,1.36,15],[9.31,2.34,15],[5.62,4.36,30],[6.62,4.36,45]];
  const places=[
    ["xuanmo",2.94,43,0],["yinxing",0,38.5,1.791],["suyou",0,9,1.791],
    ["yinxing",0,7.1,1.791],["xuanmo",0,-3,0],["suyou",0,-6.47,0],
    ["yinxing",0,-16,0],["yinxing",0,-53,0],["yinxing",6.2,-85,0],
  ];
  const trials=[
    ...shores.map(([angle,d,hz])=>({id:"yinxing",from:[angle,d],hz})),
    ...places.map(([id,...stone])=>({id,stone,hz:24})),
  ];
  const stats=[];
  for(const test of trials)stats.push(await p.evaluate(t=>window.walkLens(t),test));
  const sum=k=>stats.reduce((v,r)=>v+r[k],0);
  const max=k=>+Math.max(...stats.map(r=>r[k])).toFixed(3);
  const bad=stats.filter(r=>!r.done||!r.reply||r.gap>2||r.pictures<10||r.edge>=.813||r.spin>=3.55||r.tilt>=.44||r.speed>=19.1);
  console.log(width,"paving",sum("steps"),"frames",sum("pictures"),"pictures",sum("cuts"),"cuts",
    "gaps",max("gap"),"edge",max("edge"),"max",max("spin"),"rad/s",max("speed"),"m/s",max("tilt"),"shift/s");
  assert.deepEqual(bad,[]);
  assert.ok(sum("cuts")>65);
},true);
