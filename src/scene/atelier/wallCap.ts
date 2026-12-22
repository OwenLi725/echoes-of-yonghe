import {COMPOUND_CORNERS,COMPOUND_PANELS,COURTYARD_WALLS as court} from "../../world/worldLayout";
import {Model,Studio,pair} from "./studio";
import {finish as F} from "./patina";

// These courses are part of the upper wall. They follow the same cut
// when the camera backs through the perimeter, leaving the foot visible.
const lead="#a29f91",sand="#dccdb1",indigo="#184051",cedar="#501e15",ochre="#c89d51";

function post(g:Model,x:number,z:number,corner:boolean){
  g.place([x,0,z],0,()=>{
    g.bevel(F.slate,[0,.423,0],1.321,.152,1.321,.013,lead);
    g.bevel(F.marble,[0,.509,0],1.379,.066,1.379,.009,sand);
    g.cube(F.slate,[0,.572,0],[1.285,.074,1.285],lead);
    // Square abacus, then a short octagon reaching into the tiled roof.
    g.drum(F.lacquer,[0,4.177,0],.744,.372,cedar,8);
    g.bevel(F.lacquer,[0,3.719,0],1.397,.092,1.397,.014,cedar);
    g.cube(F.painted,[0,3.788,0],[1.465,.064,1.465],ochre);
    g.bevel(F.painted,[0,3.925,0],1.431,.224,1.431,.023,indigo);
    g.bevel(F.lacquer,[0,4.093,0],1.494,.154,1.494,.012,cedar);
    for(const s of pair){
      const angle=s>0?0:Math.PI;
      for(const a of [angle,s*Math.PI/2]){
        g.place([0,0,0],a,()=>{
          g.panel(F.lotusBand,[0,3.925,.721],1.363,.171);
          const outside=a===angle?Math.sign(z)===s:Math.sign(x)===s;
          if(!corner||!outside)return;
          g.bevel(F.slate,[0,2.426,.628],.838,.838,.077,.016,lead);
          g.bevel(F.marble,[0,2.426,.649],.793,.785,.072,.016,sand);
          g.panel(F.lotus,[0,2.426,.689],.726,.726);
          g.bevel(F.marble,[0,1.991,.647],.914,.072,.168,.011,sand);
        });
      }
    }
  });
}

export function finishEnclosure(studio:Studio){
  const g=new Model();
  for(const [x,z] of COMPOUND_CORNERS)post(g,x,z,true);
  for(const z of [court.westMoonGateMinZ,court.westMoonGateMaxZ])post(g,court.westX,z,false);
  for(const z of [court.eastGateMinZ,court.eastGateMaxZ])post(g,court.eastX,z,false);
  for(const [x,z,u,v,height] of COMPOUND_PANELS){
    const len=Math.hypot(u-x,v-z);
    if(len<2)continue;
    g.place([(x+u)*.5,0,(z+v)*.5],Math.atan2(u-x,v-z),()=>{
      for(const side of pair){
        if(z===court.southZ&&z===v&&side<0)continue;
        // A slender shadow under the eave and a single return course
        // frame the long stretches of uninterrupted red limewash.
        g.cube(F.slate,[.427*side,height-.131,0],[.124,.152,len],lead);
        g.cube(F.marble,[.457*side,height-.212,0],[.12,.047,len],sand);
        g.cube(F.painted,[.424*side,height-.039,0],[.209,.057,len],indigo);
        g.bevel(F.slate,[.42*side,.396,0],.089,.209,len,.008,lead);
        g.cube(F.marble,[.431*side,.52,0],[.113,.049,len],sand);
      }
    });
  }
  const mesh=studio.mesh("Precinct / coping and post caps",g,true,studio.root,studio.workshop.masonry());
  studio.limit(mesh,0,-21.65,78);
}
