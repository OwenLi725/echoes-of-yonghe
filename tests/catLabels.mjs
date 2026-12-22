// Check the clickable label with a visitor at six depths on both sides
// of the cat. Use the same co-presence rig, label bounds and camera as play.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("catLabels","391,568,1276,320",async({p,width,touch,shot})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage,q=g.sim;
    g.setCoPresenceMode("solo");
    g.setAtmosphere("noon","sunny");
    const tick=s.tick.bind(s),step=q.step.bind(q),post=s.postProcessing;
    const paint=post.render.bind(post);
    const sync=s.syncCoPresence.bind(s);
    let clock=performance.now(),people=[];
    s.tick=q.step=post.render=()=>{};
    s.syncCoPresence=()=>sync(people);
    const next=()=>{
      sync(people);
      const dt=1/45;
      step(dt,clock+=1000*dt,s.playerX,s.playerZ);
      tick(dt);
    };
    window.stone=id=>{
      people=[];
      const cat=s.cats.find(v=>v.def.id===id);
      if(!s.findCat(id,false))throw Error("No cat "+id);
      cat.nextMove=s.elapsed+371;
      for(let i=0;i<220;i++)next();
      const a=s.camYaw,cos=Math.cos(a),sin=Math.sin(a);
      const visitor={id:"visitor",source:"sim",label:"清月",statusTag:"",x:0,z:0,yaw:a+1.57,action:"walking",
        look:{...s.playerRig.getLook(),hairStyle:"lowCoil",outfit:"hanfuCape"},lastBlessingAtMs:0};
      const tag=cat.tagEl;
      window.cross=(offset,batch,photo=false)=>{
        let missed=0,above=0,obscured=0,wrongSide=0,far=0,peak=0,spotted=0;
        let last;
        const dots=[];
        for(let i=batch*29;i<(batch+1)*29;i++){
          const x=-2.251+i/38;
          visitor.x=cat.x+cos*x-sin*offset;
          visitor.z=cat.z-sin*x-cos*offset;
          people=offset>8?[]:[visitor];
          if(photo&&i%29===28)post.render=paint;
          next();
          post.render=()=>{};
          const b=tag.getBoundingClientRect();
          const face=s.headroom.bounds(cat.rig.body);
          const pass=s.peerSlots.find(v=>v.inUse);
          const f=pass&&s.headroom.bounds(pass.rig.body);
          const cx=b.x+b.width*.5,cy=b.y+b.height*.5;
          if(tag.hidden||document.elementFromPoint(cx,cy)!==tag)missed++;
          if(f){
            spotted++;
            if(cx>=f.x0&&cx<=f.x1&&b.bottom<=f.y0&&f.y0<face.y0-10)above++;
            if(b.left<f.x1&&b.right>f.x0&&b.top<f.y1&&b.bottom>f.y0)obscured++;
          }
          if(!tag.dataset.flank||cy<face.y0-1||cy>face.y1+18)wrongSide++;
          const gap=tag.dataset.flank==="left"?face.x0-b.right:b.left-face.x1;
          if(gap<3||gap>23)far++;
          dots.push([cx,cy]);
          if(last)peak=Math.max(peak,Math.hypot(cx-last[0],cy-last[1]));
          last=[cx,cy];
        }
        return {missed,above,obscured,wrongSide,far,spotted,peak,start:dots[0],end:last};
      };
      return cat.rig.seat.amount;
    };
  });
  let count=0,worst=0;
  for(const id of ["suyou","yinxing","xuanmo"]){
    assert.equal(await p.evaluate(id=>window.stone(id),id),1);
    for(const d of [11,.94,1.73,2.4,3.8,5.3,-1.23]){
      let last,seen=0;
      for(let j=0;j<6;j++){
        const photo=d===1.73&&j===2;
        const part=await p.evaluate(args=>window.cross(...args),[d,j,photo]);
        const {missed,above,obscured,wrongSide,far,spotted,peak,start,end}=part;
        const step=last?Math.max(peak,Math.hypot(start[0]-last[0],start[1]-last[1])):peak;
        const note=JSON.stringify({width,id,d,j,step,part});
        assert.equal(missed+above+obscured+wrongSide+far,0,note);
        assert(step<23,note);
        if(photo)await shot(id);
        seen+=spotted;count+=29;last=end;worst=Math.max(worst,step);
      }
      if(d!==11)assert(seen===174,JSON.stringify({width,id,d,seen}));
    }
  }
  await p.evaluate(()=>window.cross(.94,2,true));
  const tag=p.locator('button[data-resident="xuanmo"]:visible');
  await tag[touch?"tap":"click"]({timeout:3800});
  await p.locator('dialog[open] [data-crouch="xuanmo"]').waitFor({timeout:3800});
  console.log(width,"PASS",count,"frames, largest step",worst.toFixed(2),"px");
},true);
