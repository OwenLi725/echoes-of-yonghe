import * as T from "three";
import {Model,Studio,white,gold,pair} from "./studio";
import {tau,type P} from "./carver";
import {finish as F} from "./patina";
import {windPin,chimeScale,breath} from "../../rituals/fourSounds";

const silks=["#118c86","#db371b","#415ea6"];
const gems=["#42f4c8","#ff5630","#769dff"];
const thread="#982413";

// The metal shell pivots at a ring. Its tongue and the light ginkgo sail
// hang freely from the inside, a separate pendulum with a different period.
function hook(g:Model,i:number){
  const [x,y,z]=windPin(i);
  g.place([x,y,z],0,()=>{
    g.turned(F.lacquer,[0,0,0],[[-.026,.134],[.007,.198],[.098,.211],[.127,.103]],white,24);
    g.torus(F.brass,[0,-.02,0],.137,.014,gold,false,28);
    g.dome(gold,[0,-.024,0],[.081,.047,.081],F.gilded,12,6);
    g.place([0,-.073,0],Math.PI/2,()=>g.torus(F.brass,[0,0,0],.054,.013,gold,true,22,7));
    for(const s of pair){
      g.line(gold,[[s*.081,-.021,0],[s*.147,-.055,0],[s*.204,-.062,0],
        [s*.238,-.011,0],[s*.234,.028,0]],[.014,.031,.028,.023,.01],F.brass,6,4);
      g.dome(gems[i],[s*.146,-.067,0],[.026,.021,.03],F.glaze,8,5);
    }
  });
}

function body(g:Model,i:number){
  const simple=g.simple;
  g.torus(F.brass,[0,-.039,0],.055,.0136,gold,true,22);
  const cap:[number,number][]=[[-.205,.131],[-.178,.142],[-.145,.089],[-.14,.05],[-.112,.035],[-.077,.049],[-.061,.009]];
  g.turned(F.gilded,[0,0,0],cap,gold,simple?12:35);
  g.drum(F.glaze,[0,-.124,0],.05,.022,gems[i]);
  const n=simple?16:48;
  // Rolled lip, dark inner lining, flared bronze skirt and cloisonne shoulder.
  g.turned(F.bronze,[0,0,0],[[-.595,.292],[-.562,.269],[-.506,.243],[-.413,.214],[-.248,.195],[-.174,.105],[-.165,.001]],white,n);
  g.turned(F.painted,[0,0,0],[[-.592,.268],[-.556,.245],[-.397,.199],[-.263,.178],[-.201,.117],[-.199,.002]],"#3d231a",n);
  g.turned(F.cloisonne,[0,0,0],[[-.475,.238],[-.386,.217],[-.292,.208],[-.233,.197]],white,n);
  g.turned(F.gilded,[0,0,0],[[-.603,.26],[-.616,.282],[-.597,.303],[-.581,.3],[-.568,.266]],gold,n);
  g.turned(F.bell,[0,0,0],[[-.572,.281],[-.518,.256],[-.472,.241]],gold,n);
  g.torus(F.brass,[0,-.379,0],.219,.0081,gold,false,n);
  g.torus(F.gilded,[0,-.247,0],.2,.016,gold,false,n);
  if(simple)return;
  for(const [y,r] of [[-.56,.275],[-.532,.264],[-.481,.243],[-.46,.232],[-.284,.211],[-.161,.115]]){
    g.torus(F.brass,[0,y,0],r,.0074,gold,false,48);
  }
  for(let j=0;j<10;j++)g.place([0,0,0],tau*j/10,()=>{
    g.line(gold,[[-.066,-.252,.19],[-.034,-.211,.188],[0,-.159,.119],
      [.034,-.211,.188],[.066,-.252,.19]],[.008,.012,.009,.012,.008],F.gilded,6,3);
    g.dome(silks[i],[0,-.218,.185],[.027,.024,.019],F.glaze,10,6);
    // Lozenge fret around a small fired enamel cabochon.
    g.line(gold,[[0,-.285,.205],[-.063,-.362,.219],[0,-.458,.241],
      [.063,-.362,.219],[0,-.285,.205]],.0061,F.brass,6);
    g.dome(gold,[0,-.364,.221],[.042,.061,.021],F.gilded,10,7);
    g.dome(gems[i],[0,-.364,.238],[.032,.047,.019],F.glaze,10,7);
    for(const s of pair)g.dome(gold,[s*.035,-.504,.255],[.013,.013,.011],F.gilded,6,4);
    g.dome(gold,[0,-.592,.297],[.014,.017,.014],F.brass,8,5);
  });
}

function vane(g:Model,i:number){
  const c=silks[i];
  g.shaft(F.brass,[0,0,0],[0,-.464,0],.013,gold,7);
  g.turned(F.brass,[0,-.459,0],[[-.06,.022],[-.041,.053],[-.014,.068],[.017,.068],[.052,.04],[.071,.008]],gold);
  g.line(thread,[[0,-.459,0],[0,-.717,0]],.0064,F.painted,6);
  g.dome(gems[i],[0,-.571,0],[.033,.047,.033],F.glaze);
  for(const y of [-.614,-.538])g.drum(F.brass,[0,y,0],.023,.019,gold,9);
  const at=(u:number,v:number):P=>{
    const a=2*u-1;
    const t=.199+.006*Math.sin(13*a)+.009*Math.cos(5*a)-.037*Math.exp(-70*a*a);
    const h=v*(t+.043*a*a);
    return [h*Math.sin(a*1.046),-.651-h*Math.cos(a*1.046),.027*(1-2.261*a*a)*v+.006*Math.cos(7*a)*v];
  };
  g.patch(g.simple?12:32,6,"#ffc86a",F.gilded,(u,v)=>[...at(u,v),.921+.076*Math.cos(u*tau*9)],false,true);
  if(!g.simple){
    for(let j=1;j<16;j++){
      const p=[.11,.39,.67,.92].map(k=>at(j/16,k));
      g.line("#ab4819",p,.0019,F.painted,4);
    }
    g.line(gold,Array.from({length:39},(_,k)=>at(k/38,1)),.0032,F.brass,5);
  }
  g.torus(F.brass,[0,-.833,.021],.021,.005,gold,true,15);
  g.dome(c,[0,-.879,.02],[.031,.037,.031],F.glaze,11,6);
  g.drum(F.brass,[0,-.909,.02],.029,.018,gold,11);
  const n=g.simple?5:24;
  for(let j=0;j<n;j++){
    const a=tau*j/n,x=Math.sin(a),z=Math.cos(a),spread=.043+.018*Math.cos(a*3);
    g.line(j%6===2?"#fed16f":c,[[.014*x,-.908,.02+.014*z],[.026*x,-.946,.02+.027*z],
      [spread*x+.016,-1.095+.014*Math.sin(a*3),.006+spread*z]],[.005,.009,.005],F.leaf,5,3);
  }
}

export function southWind(studio:Studio){
  const plate=new Model();
  let clock=0;
  const set=[0,1,2].map(i=>{
    const [x,y,z]=windPin(i);
    hook(plate,i);
    const hinge=new T.Group();
    hinge.position.set(x,y-.117,z);
    hinge.scale.setScalar(chimeScale(i));
    studio.root.add(hinge);studio.limit(hinge,x,z,40);
    const tint=studio.workshop.clone(studio.workshop.material());
    const part=(name:string,f:typeof body,at:P)=>{
      const key=name+" / "+i;
      const build=(g:Model)=>f(g,i);
      const m=studio.copy(key,studio.shape(key,build),at,0,1,false,hinge,tint);
      studio.outline(m,x,z,8.4,build);
      m.receiveShadow=false;
      return m;
    };
    part("Ginkgo bell",body,[0,0,0]);
    const blade=part("Cast sail",vane,[0,-.213,0]);
    return {hinge,tint,blade,at:-6};
  });
  studio.limit(studio.mesh("South gate / wind pins",plate,false),0,37.717,40);
  studio.onMove((time,air)=>{
    clock=time;
    for(let i=0;i<3;i++){
      const {hinge,blade,at,tint}=set[i];
      if(!hinge.visible)continue;
      const b=breath(Math.max(0,time-at),time*1.671+i*1.57,air);
      hinge.rotation.set(b.lean,b.turn*.277,b.swing);
      blade.rotation.set(-b.lean,b.turn,b.pendulum-b.swing);
      tint.color.setRGB(1+1.527*b.light,1+1.392*b.light,1+.714*b.light);
      tint.emissive.setRGB(.317*b.light,.132*b.light,.016*b.light);
    }
  });
  return {
    strike(i:number){set[i].at=clock},
    center(i:number,out:T.Vector3){
      return set[i].hinge.localToWorld(out.set(0,-.386,0));
    }
  };
}
