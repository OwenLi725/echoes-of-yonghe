import {Carver,mix,smooth,tau,type P} from "./carver";
import {GOLD,REED,THREAD} from "./wardrobe";

const straw=["#d69d56","#daa15b","#f1c47b","#b67a46","#e8b66c","#a36b40"];
const cord="#922421",knot="#5a2719",twine="#edb35a";
const x=-.275,y=.742,z=.089;

// The stalks fan out from a small bound head into flat, overlapping
// bunches. Loose fibres leave each bunch just below the last binding.
export function broom(g:Carver){
  g.joint=20;
  const n=g.simple?12:22;
  g.line("#ac6537",[[x,y-.539,z],[x,y+.411,z]],.0185,REED,n);
  g.dome("#cb8845",[x,y+.407,z],[.019,.024,.019],0,n,6);
  for(const node of [-.373,-.079,.397]){
    g.loft("#985829",[[y+node-.007,.019,.019,x,z],[y+node,.022,.022,x,z],[y+node+.007,.019,.019,x,z]],0,n);
    g.line("#e2a35a",[[x,y+node-.003,z],[x,y+node+.001,z]],.0225,0,n);
  }
  for(const t of [.353,.362,.371,.38])g.line(cord,[[x,y+t,z],[x,y+t+.009,z]],.02,THREAD,n);

  const width=(h:number)=>.023+.348*(h-.454);
  const thickness=(h:number)=>.022+.086*(h-.454);
  const at=(a:number,h:number,bias=0):P=>[x+(width(h)+bias)*Math.sin(a),y-h,z+(thickness(h)+bias)*Math.cos(a)];
  const stalks=g.simple?34:88;
  g.patch(stalks,5,"#d69b58",0,(u,v)=>{
    const t=tau*u,h=mix(.641,.454,v);
    const fold=Math.sin(t*13+.63)+.49*Math.sin(t*29);
    return [...at(t,h,.001*fold),.69+.22*fold];
  },true);
  g.loft(knot,[[y-.48,.033,.026,x,z],[y-.46,.028,.026,x,z],[y-.454,.022,.022,x,z],[y-.452,.018,.018,x,z]],0,n);
  for(let i=0;i<5;i++){
    const color=i%2?knot:cord;
    const h=.472+.005*i;
    g.patch(n,1,color,THREAD,(u,v)=>[...at(tau*u,h-.005*v,.003),.6+.32*v],true);
  }
  // Alternate over and under the dark lashing. Recess each return of
  // the lighter cord into the bundle instead of floating above it.
  for(const h of [.525,.579,.613]){
    const radius=h===.525?.006:.008;
    g.patch(n+8,4,cord,THREAD,(u,v)=>{
      const bump=.0034+.0014*Math.sin(Math.PI*v);
      return [...at(tau*u,h+radius*(1-2*v),bump),.62+.38*Math.sin(Math.PI*v)];
    },true);
    for(const dir of [-1,1]){
      g.patch(g.simple?48:112,1,dir===1?twine:"#c87837",THREAD,(u,v)=>{
        const a=tau*u,t=a*12;
        const b=.0046+.0013*dir*Math.sin(t);
        return [...at(a,h+dir*.82*radius*Math.cos(t)+.0033*(.5-v),b),.787+.213*v];
      },true);
    }
    for(const off of [-1,1])g.patch(n+6,1,knot,0,(u,v)=>at(tau*u,h+(radius+.0006)*off+.0029*(.5-v),.005),true);
  }
  g.joint=(_x,H)=>[20,35,smooth(.625,.815,y-H)];
  const sheaves=7;
  for(let i=0;i<sheaves;i++){
    const f=i/(sheaves-1)-.5;
    const waves=g.simple?10:20;
    g.patch(waves,8,straw[(i*5+2)%straw.length],0,(u,v)=>{
      const a=tau*u,t=1-v;
      const h=mix(.62,.821-.034*f*f,t)+t**5*(.004*Math.sin(7*a+i));
      const size=.914-.361*t**6;
      const wedge=mix(.016,.039,t)*size;
      const thickness=.031*size*(1-.98*f*f);
      const shiver=Math.sin(a*7+i*2.83)+.42*Math.sin(a*16+.96);
      const turn=f*mix(.144,.305,t)+.008*t*t;
      return [x+turn+Math.sin(a)*wedge,y-h,z+Math.cos(a)*(thickness+.0019*shiver)+.014*t*t,
        (.742+.194*shiver)*(.62+.37*t)];
    },true);
  }
  const ends=g.simple?68:148;
  for(let i=0;i<ends;i++){
    const f=i/(ends-1)-.5,s=i%2===0?1:-1;
    const bend=Math.sin(i*3.89),wander=Math.sin(i*8.116);
    const reach=.8357-.031*f*f-.012*(.5+.5*Math.cos(i*4.11));
    const spread=.366+.022*bend;
    const radius=(g.simple?.0038:.00265)*(1+.166*wander);
    const path=Array.from({length:6},(_,j):P=>{
      const t=j/5;
      const h=mix(.619,reach,t);
      const lift=.809+.183*Math.sin(i*24.334);
      const loft=mix(.032,.026+.012*bend,t)*(1-1.42*f*f)*lift;
      return [x+mix(.148,spread,t)*f+.0075*t*t*(wander+1),y-h,
        z+s*loft+.014*t*t+.0043*bend*t];
    });
    g.line(straw[(i*5+Math.floor(i*.337))%straw.length],path,
      [radius*.73,radius,radius*1.12,radius,radius*.812,radius*.218],0,g.simple?3:4);
  }
  g.joint=20;
}
