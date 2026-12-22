// Walk through the actual gate while a second visitor lifts the camera.
// Project the bronze bell and the independently moving sail on every step.
// Their lower silhouette must stay above the centre of the passage.
import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";

await visit("clearChimes","1432,391,568",async({p,width,shot})=>{
  const result=await p.evaluate(()=>{
    const game=window.__yongheSanctuary,s=game.stage,sim=game.sim;
    game.setCoPresenceMode("festive");
    game.setAtmosphere("noon","sunny");
    const tick=s.tick.bind(s),move=sim.step.bind(sim),c=s.camera,v=c.position.clone();
    s.tick=sim.step=s.postProcessing.render=()=>{};
    const ornaments=[];
    s.arch.root.traverse(o=>{
      if(o.isMesh&&/^(Ginkgo bell|Cast sail)/.test(o.name))ornaments.push(o);
    });
    let time=performance.now();
    const rows=[];
    for(const [x,pitch,d,pace,direction,hz] of [
      [1,.155,9.37,1,1,60],[0,.155,9.37,1,1,60],[-1,.155,9.37,1,1,60],
      [.98,.202,7.44,.65,-1,30],[0,.614,10.48,.78,1,60],[0,.072,5.08,.46,1,30],
      [-.934,.155,9.4,.797,1,24],[.457,.162,10.6,1,1,90]
    ]){
      const step=1/hz;
      game.teleportTo(x,direction<0?27.49:48.2);
      game.setOrbit(direction<0?Math.PI:0,pitch,d);
      s.joystickVec.x=s.joystickVec.z=0;
      for(let j=0;j<90;j++)tick(1/60);
      let samples=0,close=0,clear=10,nearest=10,last=c.position.y,speed=0;
      let first=false,through=false,seen=false;
      for(let j=0;j<Math.ceil((26/pace+5)*hz/3.35);j++){
        move(step,time+=step*1000,s.playerX,s.playerZ);
        s.syncCoPresence(sim.getTravelers());
        s.joystickVec.x=0;s.joystickVec.z=-pace;
        tick(step);
        const forward=direction*(c.position.z-37.717);
        if(forward>3.2)first=true;
        const change=Math.abs(c.position.y-last)*hz;
        last=c.position.y;
        if(forward< -3.2){through=true;break}
        if(!first||forward>6)continue;
        speed=Math.max(speed,change);
        if(forward<=3.2)samples++;
        if(forward<=1.4)close++;
        for(const bell of ornaments){
          bell.updateWorldMatrix(true,false);
          const pos=bell.geometry.attributes.position;
          for(let k=0;k<pos.count;k++){
            v.fromBufferAttribute(pos,k).applyMatrix4(bell.matrixWorld).project(c);
            if(v.z< -1||v.z>1||Math.abs(v.x)>.7)continue;
            if(v.y<1&&v.y> -1)seen=true;
            if(forward<=3.2)clear=Math.min(clear,v.y);
            if(forward<=1.4)nearest=Math.min(nearest,v.y);
          }
        }
      }
      rows.push({x,pitch,d,pace,direction,hz,samples,close,clear,nearest,speed,first,through,seen});
    }
    return {count:ornaments.length,rows};
  });
  assert.equal(result.count,6);
  for(const test of result.rows){
    const {x,pitch,hz,clear,nearest,speed,samples}=test;
    console.log("Clearance",width,x,pitch,hz,samples,clear.toFixed(3),nearest.toFixed(3),speed.toFixed(3));
  }
  assert.deepEqual(result.rows.filter(q=>!q.first||!q.through||q.samples<12||q.close<4||
    q.nearest<.73||q.clear<.387||q.speed>7.72),[]);
  assert(result.rows.some(q=>q.seen));
},true);
