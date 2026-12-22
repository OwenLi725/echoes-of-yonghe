import * as T from "three";
import type {AvatarPublicLook as Look} from "../../types/sanctuary";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import type {TeaService} from "../../rituals/teaService";
import {Carver,gradient,mix,smooth,tau,type P} from "./carver";
import {SKIN,JEWEL,THREAD,GOLD,wardrobe} from "./wardrobe";
import {skinPaint} from "./likeness";
import {around,jewelTone,sequence} from "./bracelet";
import {selectDyes} from "./tailor";
import {cupPosition} from "./teaLens";
import {waterline} from "./teaBowl";
import type {Studio} from "./studio";

const golden="#eaba5f",ivory="#ffedc6";
type Ring=[z:number,x:number,y:number,width:number,depth:number];

// In local bowl coordinates the drinker is along +Z. Both palms meet
// the wall just under the curve of the lip. The thumbs lie on the near
// side and the other fingers curve away around the far side.
export function receivingHand(look:Look,s:number){
  const g=new Carver(false);
  const shade=skinPaint(look,undefined,false);
  const tint=gradient(shade,"#cd613d",.083);
  const nail=gradient(shade,"#ffebe0",.328);
  const dyes=selectDyes(look,undefined,false);
  const ring=(rows:Ring[],tone:string,code:number)=>{
    g.patch(32,rows.length-1,tone,code,(u,v,_i,j)=>{
      const [z,x,y,w,d]=rows[j],a=tau*u;
      const silk=code>=20,sin=Math.sin(a);
      const wave=silk?.021*Math.cos(9*a+2.315*v):0;
      const r=1+wave;
      const x0=Math.cos(a)*r;
      const y0=sin*r;
      return [s*(x+w*x0),y+d*y0-.007*x0,z,.896+.117*y0+.122*wave,1.26*u,v];
    },true,s<0);
  };
  ring([
    [-.012,.101,.051,.002,.011],[-.006,.106,.055,.011,.03],
    [.004,.109,.056,.017,.04],[.018,.113,.056,.02,.042],
    [.036,.113,.055,.023,.039],[.049,.113,.056,.025,.039],
    [.067,.114,.059,.028,.04],[.084,.115,.06,.029,.041],
    [.101,.118,.061,.03,.037],[.122,.123,.063,.03,.033],
    [.139,.128,.064,.029,.032],[.154,.134,.063,.031,.032],
    [.19,.146,.066,.032,.032],[.228,.157,.067,.034,.036]
  ],tint,SKIN);

  for(let i=0;i<4;i++){
    const h=.081-.0194*i;
    const r=.0104-.00041*i;
    const a0=1.259+.035*i,a1=2.473-.049*i-.153*Number(i===3);
    const reach=[.10591,.09951,.09078,.07848][i];
    g.patch(16,34,tint,SKIN,(u,v)=>{
      const arc=mix(a0,a1,v);
      const a=tau*u;
      const pad=v>.899?Math.sqrt(Math.max(.0001,1-((v-.899)/.101)**2)):1;
      const swell=1+.056*Math.cos(5*Math.PI*v);
      const radius=r*pad*swell;
      const w=reach+.009*(1-smooth(.15,.441,v))+.002*Math.cos(v*2.114)+radius*Math.sin(a);
      const y=h+.003*Math.sin(v*2.1)-.0027*i*v;
      const skin=.873+.085*Math.sin(Math.PI*v)+.08*Math.sin(a);
      return [s*w*Math.sin(arc),y+radius*Math.cos(a),w*Math.cos(arc),skin,u,v];
    },true,s>0);
  }

  // The thenar pad merges into the palm. A small, slightly flattened
  // nail follows each distal thumb rather than facing the camera.
  const curve=new T.CatmullRomCurve3([
    [.128,.061,.123],[.112,.072,.107],[.094,.082,.093],
    [.081,.084,.085],[.069,.086,.087],[.0574,.086,.092],[.047,.084,.096],
  ].map(v=>new T.Vector3(...v)));
  const envelope=[.015,.022,.02,.0152,.0138,.0132];
  const digit=(v:number)=>{
    const p=curve.getPoint(v),t=curve.getTangent(v);
    const a=new T.Vector3(0,1,0);
    const b=new T.Vector3().crossVectors(a,t).normalize();
    a.crossVectors(t,b).normalize();
    const end=.817;
    const k=Math.min(4,Math.floor(5*v/end));
    const r=v<end?mix(envelope[k],envelope[k+1],5*v/end-k):
      .0132*Math.sqrt(Math.max(.00001,1-((v-end)/(1-end))**2));
    return {p,a,b,r};
  };
  const frame=Array.from({length:47},(_,j)=>digit(j/46));
  g.patch(24,46,tint,SKIN,(u,v,_i,j)=>{
    const {p,a,b,r}=frame[j];
    const d=tau*u;
    const q=p.clone().addScaledVector(a,.941*r*Math.cos(d)).addScaledVector(b,r*Math.sin(d));
    const creases=.136*Math.exp(-Math.pow((v-.557)*63,2))+.074*Math.exp(-Math.pow((v-.591)*89,2));
    return [s*q.x,q.y,q.z,.922+.074*Math.sin(d)-creases,u,v];
  },true,s>0);
  g.patch(21,14,nail,SKIN,(u,v)=>{
    const d=tau*u;
    const {p,a,b,r}=digit(.777+.103*v*Math.cos(d));
    const phi=.649+.675*v*Math.sin(d),r0=r+.001-.00071*v*v;
    const q=p.clone().addScaledVector(a,.942*r0*Math.cos(phi)).addScaledVector(b,r0*Math.sin(phi));
    return [q.x*s,q.y,q.z,.94+.068*(1-v)];
  },true,s>0);
  for(let j=0;j<g.count;j++){
    const i=j*3,x=Math.abs(g.positions[i]),y=g.positions[i+1],z=g.positions[i+2];
    const shade=.136*(1-smooth(.099,.149,x))+.101*(1-smooth(.028,.064,y))+
      .19*smooth(.124,.183,z)+.184*(1-smooth(.004,.057,z));
    g.tint[i]*=1-shade*.67;g.tint[i+1]*=1-shade;g.tint[i+2]*=1-shade*1.18;
  }
  const band=(z:number,r:number):Ring=>[z,.135+.473*(z-.164),.067+.03*(z-.15),.99*r,r];
  ring([band(.164,.027),band(.162,.041),band(.167,.047),band(.181,.048)],ivory,0);
  ring([band(.174,.044),band(.175,.053),band(.184,.061),band(.24,.066)],dyes.cuff,0);
  for(const [z,r] of [[.182,.061],[.201,.064],[.232,.067]]){
    ring([band(z,r),band(z+.003,r+.001)],golden,THREAD);
  }
  ring([band(.237,.065),band(.26,.067),band(.29,.072),band(.33,.073),band(.38,.081),
    band(.434,.083),band(.49,.08),band(.56,.089),band(.64,.092),band(.87,.135)],dyes.silk,dyes.print);
  if(look.braceletColor&&s<0){
    const {tone,thread}=jewelTone(look.braceletColor);
    const point=(j:number):P=>{
      const a=tau*j/around;
      return [s*(.127+.036*Math.sin(a)),.064+.037*Math.cos(a),.14-.008*Math.sin(a)];
    };
    g.line(thread,Array.from({length:around+1},(_,j)=>point(j)),.002,THREAD,8);
    for(let j=0;j<around;j++){
      const {tint,rim}=sequence(tone,j);
      g.dome(tint,point(j),[.0061,.0062,.0062],JEWEL,13,8);
      if(rim)g.dome(golden,point(j+.5),[.0027,.0027,.0027],GOLD,9,6);
    }
  }
  return g.geometry();
}

// The fingers open laterally to clear the far side before sliding back.
// Linear withdrawal would drag the fingertips through the bowl wall.
export function handApproach(reach:number){
  return [reach*(.337+1.61*Math.exp(-17*reach)),reach*(.044+.308*Math.exp(-13*reach)),reach*.791,reach*.269] as const;
}

// Keep a single pair, mounted only during a seated visit. Replacing the
// player's public look never leaves an old bracelet or sleeve in the room.
export function cradle(studio:Studio,atm:PainterlyAtmosphereUniforms){
  const mat=studio.track(wardrobe({value:new T.Vector4()},{value:[new T.Vector4(),new T.Vector4()]},atm));
  const root=new T.Group();
  root.name="Receiving the bowl";
  studio.root.add(root);
  let key="";
  const hands:T.Mesh[]=[];
  const clear=()=>{
    for(const h of hands){root.remove(h);h.geometry.dispose()}
    hands.length=0;
  };
  studio.track({dispose:clear});
  return {
    wear(look:Look){
      const k=[look.skinTone,look.outfitColor,look.outfit,look.braceletColor].join("|");
      if(k===key)return;
      clear();key=k;
      for(const s of [-1,1]){
        const mesh=new T.Mesh(receivingHand(look,s),mat);
        root.add(mesh);hands.push(mesh);
      }
    },
    pose(visit:TeaService|null,aspect:number){
      root.visible=!!visit&&visit.hands>0;
      if(!visit||!root.visible)return;
      root.position.set(...cupPosition(visit,aspect));
      root.rotation.x=Math.atan(waterline(visit.liquid,visit.tip,0).slope);
      const [open,raise,pull,yaw]=handApproach(1-visit.hands);
      for(let j=0;j<hands.length;j++){
        const side=j===0?-1:1;
        hands[j].position.set(side*open,raise,pull);
        hands[j].rotation.y=side*yaw;
      }
    }
  };
}
