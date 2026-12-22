import {Carver,gradient,mix,smooth,tau,type P} from "./carver";
import {JEWEL,THREAD,GOLD} from "./wardrobe";

const gold="#ffd382",light="#fff0b4",bronze="#b37b35";
const both=[-1,1] as const;
type Dyes={
  print:number;silk:string;lower:string;knot:string;trim:string;dawn:string;
  fitted:boolean;cloud:boolean;imperial:boolean;
};

function clasp(g:Carver,p:Dyes){
  // Two folded loops with a darker reverse and a gold picot edge.
  // Keep an opening behind the central stone so the light catches it.
  const n=g.simple?12:22;
  for(const s of both){
    const point=(u:number,t:number,extra=0):[...P,number,number,number]=>{
      const a=tau*t,open=.5-.5*Math.cos(a);
      const q=u-.5,ahead=Math.sin(a);
      const x=.013+.151*open+.024*q*open+.008*extra;
      const h=.038+.068*open;
      return [x*s,1.132+q*h+.025*open+.016*ahead-.036*open*open,
        -.252-.052*ahead-.026*open+.008*Math.cos(9*u)*open-extra,
        .874+.158*ahead+.075*Math.sin(8*u)*open,u,t];
    };
    g.patch(g.simple?6:10,n,p.silk,p.print,(u,t)=>point(u,t));
    for(const edge of [.014,.904]){
      g.patch(1,n,gold,THREAD,(u,t)=>point(edge+.078*u,t,.004));
    }
    g.patch(2,n,p.lower,0,(u,t)=>point(.454+.097*u,t,.004));
    g.line(gradient(p.silk,p.lower,.357),[[s*.014,1.146,-.24],[s*.053,1.177,-.271],
      [s*.105,1.167,-.267],[s*.119,1.128,-.24]],[.018,.018,.014,.007],0,7,2);
  }
  g.dome(bronze,[0,1.13,-.289],[.063,.059,.034],GOLD,12,8);
  for(let k=0;k<8;k++){
    const a=tau*k/8;
    g.dome(k%2?gold:light,[.044*Math.sin(a),1.13+.04*Math.cos(a),-.316],
      [.016,.014,.009],GOLD,g.simple?6:9,5,a);
  }
  g.dome(gold,[0,1.13,-.322],[.037,.036,.012],GOLD,12,7);
  const gem=p.print===21?"#b74035":p.print===23?"#2969ab":"#23a198";
  g.dome(gem,[0,1.131,-.331],[.029,.029,.014],JEWEL,12,7);
  g.dome(light,[.011,1.145,-.342],[.007,.006,.003],JEWEL,7,4);
}

// A pair of woven tails follows the outermost fold of the dress. All of
// the bullion, piping and tassel fringe travel with the underlying cloth.
export function silkBow(g:Carver,p:Dyes,length:number,bell:number){
  const low=g.simple,layered=p.cloud||p.fitted;
  const tone=gradient(p.knot,p.lower,p.cloud?.192:.069);
  const bright=gradient(p.trim,light,.27);
  const back=(x:number,y:number)=>{
    const a=Math.max(0,(1.129-y)/length);
    const width=.229+a*bell+.022*Math.sin(a*Math.PI)+.027*a;
    const w=width+(layered?.014+.027*a:.006);
    const d=.193+a*(bell*.806+.037)+.017*Math.sin(a*Math.PI)+(layered?.026:.018)*a;
    const layers=layered?.018+.027*a:.007;
    const curve=Math.sqrt(Math.max(0,1-(x/w)**2));
    return -((d+layers)*curve+.031*a+.039+(low?.033:.009)*smooth(.029,.317,a)+.017*smooth(.68,.95,a));
  };
  g.joint=19;
  const start=g.count;
  for(const s of both){
    const size=s===1?.452:.567;
    const tie=(u:number,v:number,push=0):[...P,number,number,number]=>{
      const side=u-.5,spread=.097-.023*Math.cos(4.37*v);
      const x=s*(.051+.126*v+.017*Math.sin(5.36*v))+side*spread;
      const y=1.118-size*v+.027*Math.abs(side)*Math.pow(v,5)+.021*side*s;
      const fold=.007*Math.cos(u*8.16+v*1.513);
      return [x,y,back(x,y)-.013*Math.sin(Math.PI*v)-fold-push,.93+.104*fold/.007,u,v];
    };
    const m=low?14:25;
    g.patch(low?6:10,m,tone,p.print,(u,v)=>tie(u,v));
    for(const a of [.015,.906]){
      g.patch(1,m,gold,THREAD,(u,v)=>tie(a+.079*u,v,.004));
    }
    for(const v of [.861,.96]){
      g.patch(6,1,gold,THREAD,(u,t)=>tie(.072+.856*u,v+t*.016,.005));
    }
    // Each wound tassel has a cabochon, neck thread and a split skirt
    // of individual filaments. Vary their length and twist very slightly.
    const [x,y,z]=tie(.5,.983,.016);
    g.dome(bronze,[x,y,z],[.03,.032,.02],GOLD,low?8:12,6);
    g.dome(gold,[x,y,z-.012],[.025,.026,.018],GOLD,low?8:12,6);
    g.dome(p.silk,[x,y,z-.029],[.015,.016,.006],JEWEL,low?7:9,5);
    const knot=(d:number,r=0,t=0):P=>{
      const a=t+.57*d;
      const px=x+s*(.009*d+.01*d*d)+r*Math.sin(a);
      const py=y-.141*d-.029;
      return [px,py,back(px,py)-.028+r*Math.cos(a)];
    };
    g.line(gold,[[x,y,z],knot(.016),knot(.21)],[.009,.014,.011],GOLD,7,2);
    g.dome(bright,knot(.203),[.022,.019,.021],THREAD,low?7:10,6);
    g.line(p.trim,[knot(.22),knot(.56),knot(.96)],[.014,.025,.028],0,9,2);
    const n=low?8:15;
    for(let i=0;i<n;i++){
      const a=tau*i/n,tip=1+.042*Math.sin(5*a+.82);
      g.line(i%3?bright:gold,[knot(.275,.012,a),knot(.455,.021,a),knot(.768,.029,a),knot(tip,.033,a)],
        [.006,.007,.006,.003],i%3?0:THREAD,low?4:5);
    }
    g.line(gold,[knot(.269),knot(.34)],[.021,.021],GOLD,10);
  }
  for(let i=start;i<g.count;i++)g.surface[3*i+2]+=.375;
  g.joint=0;
  clasp(g,p);
}
