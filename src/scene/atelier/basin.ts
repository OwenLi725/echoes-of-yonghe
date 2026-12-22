import {Model,pair,Studio,white} from "./studio";
import {type P,tau,mix,smooth} from "./carver";
import {finish as F} from "./patina";
import {WISHPOND_COVE as c} from "../../world/worldLayout";
import {SEAT,WELL} from "../../rituals/water";

const pi=Math.PI;
const yellow=F.gilded, worn=F.brass;
const shade="#ad9168",lake="#086b73";
const polar=(a:number,y:number,r:number):P=>[r*Math.sin(a),y,r*Math.cos(a)];

// A cash with a real through-hole. Interpolate between a square and a circle,
// keeping the same angular parameter on the impressed rim and the hole.
export function cash(g:Model,detail=true){
  const n=detail?40:16, height=.063;
  for(const side of pair){
    g.patch(n,2,'#ffd57e',worn,(u,v)=>{
      const sn=Math.sin(tau*u),cs=Math.cos(tau*u);
      const r=mix(.257/Math.max(Math.abs(sn),Math.abs(cs)),1,v);
      return [r*sn,side*height,r*cs,.7+.3*Math.sin(v*pi)];
    },true,side>0);
    g.torus(yellow,[0,side*height,0],.927,.054,'#fff0ab',false,n,4);
    if(detail)for(let j=0;j<4;j++){
      g.place([0,side*height,0],j*pi/2,()=>{
        g.cube(yellow,[0,0,.286],[.63,.081,.06],"#ffdc94");
        g.cube(yellow,[0,0,.585],[.076,.079,.39],"#ffe9b0");
        for(const s of pair)g.cube(yellow,[s*.136,0,.52],[.17,.087,.151],"#ffedb4",.71);
        g.cube(yellow,[0,0,.726],[.43,.083,.068],"#ffd98c");
      });
    }
  }
  for(const outer of [true,false])g.patch(n,1,"#d69449",worn,(u,v)=>{
    const sn=Math.sin(tau*u),cs=Math.cos(tau*u);
    const r=outer?1:.257/Math.max(Math.abs(sn),Math.abs(cs));
    return [sn*r,(2*v-1)*height,cs*r,.89];
  },true,!outer);
  return g;
}

function petals(g:Model,up:boolean){
  for(let i=0;i<16;i++){
    const phi=tau*(i+(up?.5:0))/16;
    const pt=(s:number,t:number):P=>{
      const w=.186*(.58+.476*Math.sin(t*pi))*(1-.983*smooth(.54,1,t));
      const h=mix(.117,.367,t)-.058*s*s*Math.sin(t*pi);
      const d=mix(1.02,.66,smooth(.01,1,t))+.091*Math.sin(t*pi)-.06*s*s;
      return polar(phi+s*w,up?h:.766-h,d);
    };
    g.patch(9,8,up?"#0e746e":"#255269",F.glaze,(u,v)=>[
      ...pt(2*u-1,v),.59+.69*Math.sin(pi*u)*Math.sin(pi*v),
    ],false,!up);
    for(const side of pair){
      const points=Array.from({length:9},(_,k)=>pt(side,k/8));
      g.line(white,points,.0128,yellow,6);
    }
    const spine=Array.from({length:6},(_,j)=>pt(0,.09+j*.155));
    g.line("#ffe7b6",spine,[.004,.009,.009,.008,.006,.002],yellow,4);
  }
}
function handles(g:Model){
  // Two outward-facing scrolls with overlapping pierced rings.
  for(const s of pair)g.place([s*1.029,1.017,0],pi*s/2,()=>{
    for(const t of pair){
      const stem:P[]=[[.244*t,-.124,-.136],[.25*t,-.037,.024],[.196*t,.081,.078],
        [.129*t,.194,.089],[.117*t,.278,.161],[.086*t,.266,.227],[.079*t,.198,.238],[.083*t,.168,.194]];
      g.line(white,stem,[.074,.074,.06,.049,.042,.036,.036,.014],yellow,10,4);
      g.dome(white,[.232*t,-.027,.013],[.096,.11,.073],worn,12,8);
      g.dome("#25c1bf",[.239*t,-.025,.075],[.071,.084,.028],F.glaze,10,7);
    }
    g.line(white,[[.213,-.05,.06],[.154,.057,.08],[0,.067,.106],[-.154,.057,.08],[-.213,-.05,.06]],.039,yellow,8,4);
    g.place([0,.021,.152],pi/2,()=>g.torus(worn,[0,0,0],.101,.026,white,true,26));
    g.torus(yellow,[0,-.117,.194],.193,.032,white,true,34);
    g.dome("#d2361a",[0,.136,.136],[.055,.077,.059],F.glaze,14,8);
  });
}
function vessel(g:Model){
  const origin:P=[0,0,0],n=g.simple?36:80;
  // A ten-sided damp stone footing below two opposed tiers of enamel leaves.
  g.turned(F.slate,origin,[[-.81,1.16],[-.03,1.165],[.081,1.211],[.118,1.154],[.122,.001]],"#829a8b",12);
  g.turned(F.verdigris,origin,[[.092,.951],[.127,1.08],[.176,1.043],[.234,.811],
    [.35,.612],[.432,.612],[.565,.877],[.636,1.024],[.67,.99]],white,n);
  petals(g,true);petals(g,false);
  for(const [h,r,b] of [[.143,1.046,.036],[.343,.712,.026],[.386,.659,.024],[.438,.723,.018],[.632,1.016,.026]]){
    g.torus(yellow,[0,h,0],r,b,white,false,n);
  }
  g.turned(worn,origin,[[.585,.936],[.638,1.035],[.697,1.011],[1.151,1.12],
    [1.169,1.151],[1.202,1.148],[1.235,1.118],[1.235,1.044],[1.209,1.009],
    [1.187,1.005],[1.021,.978],[.984,.954],[.978,.004]],white,n);
  // 12 hand-wired plaques. A full flower always faces the terrace.
  const point=(u:number,v:number):P=>polar(tau*(u-1/24),mix(.659,1.143,v),
    mix(1.016,1.128,v)+.076*Math.sin(pi*v));
  g.patch(g.simple?72:144,g.simple?5:9,white,F.cloisonne,(u,v)=>[...point(u,v),.781+.341*v,u*12,v],true);
  for(let i=0;i<12;i++){
    g.line(white,Array.from({length:10},(_,j)=>point(i/12,j/9)),.0096,yellow,6);
  }
  g.patch(n,4,"#134e61",F.glaze,(u,v)=>[...polar(tau*u,mix(.994,1.187,v),.965+.036*v),.53+.36*v],true,true);
  for(let i=0;i<36;i++){
    const a=tau*(i+.5)/36;
    g.place(polar(a,1.09,.985),a,()=>{
      g.dome(white,[0,0,0],[.035,.061,.015],yellow,8,6,.17);
    });
  }
  for(const [h,r,b] of [[.676,1.03,.015],[1.14,1.125,.016],[1.172,1.15,.025],[1.214,1.089,.037],
      [1.196,1.013,.022],[.99,WELL,.017]]){
    g.torus(yellow,[0,h,0],r,b,white,false,n);
  }
  if(!g.simple)for(let i=0;i<84;i++){
    const a=tau*i/84;
    g.place(polar(a,1.199,1.152),a,()=>{
      g.dome(i%7===0?"#de3a20":i%2?lake:shade,[0,0,0],[.027,.028,.018],i%2||i%7===0?F.glaze:yellow,8,4);
    });
  }
  g.patch(n,g.simple?3:10,white,F.doubleFish,(u,v)=>{
    const a=tau*u,r=v*WELL;
    return [r*Math.sin(a),SEAT,-r*Math.cos(a),1.27-.452*v,.498-.476*v*Math.sin(a),.454+.459*v*Math.cos(a)];
  },true);
  handles(g);
  if(!g.simple)for(let k=0;k<17;k++){
    const a=k*2.372;
    g.place(polar(a,SEAT+.012+(k%3)*.003,.693+.151*Math.sin(k*4.15)),a,()=>cash(g,false),.083+.013*Math.sin(k),.022,Math.cos(k)*.067);
  }
}

export function lotusBasin(studio:Studio){
  const g=new Model();vessel(g);
  const bowl=studio.mesh("Cloisonne / double carp in a lotus cup",g);
  bowl.position.set(c.centerX,0,c.centerZ);
  studio.outline(bowl,c.centerX,c.centerZ,16,vessel);
  return studio.limit(bowl,c.centerX,c.centerZ,42);
}
