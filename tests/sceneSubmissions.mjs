// Run the ordinary courtyard draw with and without a populated shadow
// cache. A screenshot taken between lighting updates can hide most of
// the cost of walking into another court.
import {visit} from "./compiledCourt.mjs";
import {join} from "node:path";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";

await visit("draws","1440",async({p,width,touch,dir})=>{
  if(!touch)await p.setViewportSize({width,height:900});
  const full=process.argv.includes("full");
  const frames=await p.evaluate((full)=>{
    const g=window.__yongheSanctuary,s=g.stage,r=s.renderer,sun=s.sunLight.shadow;
    const original=r.renderBufferDirect;
    let eye=0,light=0;
    r.renderBufferDirect=function(camera){
      const n=r.info.render.calls;
      original.apply(this,arguments);
      const count=r.info.render.calls-n;
      if(camera===s.camera)eye+=count;
      if(camera===sun.camera)light+=count;
    };
    const lens=[[0,.15,9.4],[-1.35,.17,9.2],[1.35,.16,9.3],[Math.PI,.17,7.92],[0,.91,23.87]];
    const walk=[[0,47.5],[1,38],[0,20],[0,15],[0,8.5],[0,3.8],[0,2.5],[0,0],[0,-5],[0,-10],
      [3,-12],[9,-19.8],[0,-24.4],[2,-31],[0,-38],[0,-51],[0,-63],[0,-71],[0,-86],[3,-94],
      [0,-107],[0,-119],[0,-130],[0,-136],[19,-136.48],[25.5,-136.6],[0,-145],[0,-153]];
    const output=[];
    try{
      for(const [time,weather] of [["noon","sunny"],["dusk","snow"],["night","rain"],["dawn","mist"]]){
        g.setAtmosphere(time,weather);
        for(const tier of ["high","balanced","mobile"]){
          s.qualitySetting=tier;s.applyQualityTier();s.lowFpsAccum=-5000;
          for(const [x,z] of full?walk:walk.filter((_,i)=>[0,3,4,6,12,16,24].includes(i))){
            g.teleportTo(x,z);s.tick(.1);
            for(const [yaw,pitch,dist] of full?lens:[lens[0]]){
              g.setOrbit(yaw,pitch,dist);s.tick(.1);
              s.arch.studio.shadows.depth.source=undefined;
              light=eye=0;
              sun.needsUpdate=true;
              s.tick(1/60);
              output.push({tier,actual:s.activeTier,time,weather,x,z,yaw,pitch,dist,light,eye,calls:s.lastDrawCalls});
            }
          }
        }
      }
    }finally{r.renderBufferDirect=original}
    return output;
  },full);
  writeFileSync(join(dir,width+"-draws.json"),JSON.stringify(frames));
  for(const tier of ["high","balanced","mobile"]){
    const sample=frames.filter(o=>o.tier===tier).sort((a,b)=>b.calls-a.calls);
    const heavy=sample.filter(o=>o.calls>220);
    console.log(width,tier,"updates",sample.length,"over budget",heavy.length,"peak",JSON.stringify(sample[0]));
    assert.equal(sample.length,full?560:28);
    assert.ok(sample.every(o=>o.actual===tier&&o.light>0&&o.eye>0&&o.calls===o.light+o.eye));
    assert.equal(heavy.length,0);
  }
});
