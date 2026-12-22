// Pose the real rig through the full lift and measure the paper, ribs and finials.
import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

await visit("paper","391,1260,320,844,360,430,568",async({p,width,wait,shot})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","rain");g.teleportTo(.21,46.6);
    g.setOrbit(-2.797,.168,4.84);
  });
  await p.waitForFunction(()=>window.__yongheSanctuary.stage.paperOverhead>.91);
  await wait(591);
  await shot("street");
  const results=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,hero=s.playerRig,lens=s.camera;
    const item=s.arch.shelter.rolls.get(hero).item;
    const {position:p,surface}=item.mesh.geometry.attributes;
    const point=lens.position.clone(),q=lens.matrixWorld.clone();
    const results={};
    const look={...hero.getLook()};
    for(const body of ["balanced","slim","petite","tall"]){
      hero.applyLook({...look,body});
      for(const open of [1,.894,.791,.694,.611,.571,.536,.495,.443,.39,.306,.23,.112]){
        const rec=results[open===1?"above":"folding"]??={n:0,samples:0,edge:1,top:1,base:1,crop:0,sky:0,min:2,max:0,where:null,heights:{},lateral:{},baseGap:{}};
        hero.animate("still",1.24,2.4,false,1/60,0);
        // Bring the runner up with a limited opening, just as on the
        // approach to a doorway. Reduced motion snaps fully open.
        hero.carry(item,true,1/60,true);
        item.display=0;item.wrist=0;
        hero.carry(item,true,open/1.511,false,open);
        hero.group.updateMatrixWorld(true);
        const points=new Float32Array(p.count*3);let cursor=0;
        for(let i=0;i<p.count;i++){
          const k=surface.getZ(i);
          if(k===4)continue;
          point.fromBufferAttribute(p,i);
          if(k>.5&&k<4.5&&item.spread<1){
            const r=Math.hypot(point.x,point.z),y=1.954-point.y;
            const roll=1-item.spread;
            if(k>2.5&&k<3.5&&r<.128)point.y-=.561*roll;
            else{
              const reach=Math.hypot(r,y);
              const angle=roll*1.497+(1-roll)*Math.atan2(y,Math.max(.00001,r));
              const f=reach*Math.cos(angle)/Math.max(.00001,r);
              point.x*=f;point.z*=f;
              point.y=1.954-reach*Math.sin(angle);
            }
          }
          point.applyMatrix4(item.mesh.matrixWorld);
          point.toArray(points,cursor);cursor+=3;
        }
        for(const [tilt,d] of [[.07,4.8],[.168,4.8],[.318,4.8],[.52,4.8],[.72,4.8],[.914,4.8],[.168,6.12],[.168,8.52],[.348,9.17]])for(let j=0;j<24;j++){
          const a=j*Math.PI/12;
          s.setOrbit(a,tilt,d);
          if(s.effectiveCamDist<d-.166)continue;
          q.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
          const m=q.elements;
          let edge=1,top=1,base=1;
          for(let i=0;i<cursor;i+=3){
            const x=points[i],y=points[i+1],z=points[i+2];
            const w=1/(x*m[3]+y*m[7]+z*m[11]+m[15]);
            const u=(x*m[0]+y*m[4]+z*m[8]+m[12])*w;
            const v=(x*m[1]+y*m[5]+z*m[9]+m[13])*w;
            edge=Math.min(edge,1-Math.abs(u));
            top=Math.min(top,1-v);base=Math.min(base,1+v);
          }
          const h=point.copy(hero.group.position).project(lens).y;
          const size=(point.copy(hero.group.position).setY(hero.group.position.y+2.37*hero.pose.scale.y).project(lens).y-h)/2;
          const hit=d+"-"+tilt;
          rec.heights[hit]=Math.min(rec.heights[hit]??1,size);
          rec.baseGap[hit]=Math.min(base,rec.baseGap[hit]??1);
          rec.lateral[hit]=Math.min(rec.lateral[hit]??1,edge);
          if(edge<rec.edge){rec.where=[body,open,tilt,d,j,item.spread,lens.projectionMatrix.elements[0],lens.projectionMatrix.elements[8],lens.projectionMatrix.elements[5]];rec.edge=edge}
          rec.top=Math.min(rec.top,top);rec.base=Math.min(rec.base,base);
          if(edge<0)rec.crop++;if(top<0||base<0)rec.sky++;
          rec.n++;rec.samples+=cursor/3;
          rec.min=Math.min(rec.min,size);rec.max=Math.max(rec.max,size);
        }
      }
    }
    return results;
  });
  for(const [name,value] of Object.entries(results))console.log(width,name,JSON.stringify(value,(_,v)=>typeof v==="number"?+v.toFixed(5):v));
  for(const rec of [results.above,results.folding]){
    assert(rec.n>=760&&rec.samples>=3e6);
    assert.equal(rec.crop,0,"side of frame");
    assert.equal(rec.sky,0,"vertical edge");
    assert(rec.edge>.017&&rec.top>.036&&rec.base>.032);
    assert(rec.heights["4.8-0.168"]>.167,"must still be able to see the visitor");
  }
});
