import {Carver,tau,type P} from "./carver";
import {GOLD,HAIR,JEWEL,THREAD,SILK} from "./wardrobe";

const sides=[-1,1] as const;
const brass="#dc9b4d",honey="#ffd794";
type Section=(u:number,v:number)=>{x:number,y:number,z:number};

// Follow the actual cheek and upper lip instead of the picture plane.
// Lift the ends of the silver whiskers, keeping the smile in view even
// as the cheek rises for a word or rolls downward in a bow.
export function whiskers(g:Carver,skull:Section){
  const n=g.simple?5:9;
  for(const s of sides){
    const at=(x:number,v:number,raise:number):P=>{
      let a=.5,b=.659;
      for(let j=0;j<12;j++){
        const f=(a+b)*.5;
        if(skull(f,v).x<x)a=f;
        else b=f;
      }
      const p=skull((a+b)*.5,v);
      return [s*p.x,p.y+(.003*s*x/.116),p.z+raise];
    };
    const light="#ede2d6",mid="#bdb1ad";
    g.line("#796f75",[at(0,.222,-.002),at(.027,.229,.003),at(.055,.218,.001),at(.086,.208,-.003),at(.098,.201,.001)],
      [.003,.017,.018,.009,.002],HAIR,n,3);
    g.line(mid,[at(.002,.225,.002),at(.031,.229,.01),at(.063,.22,.015),at(.087,.211,.017),at(.11,.218,.014)],
      [.004,.018,.017,.01,.001],HAIR,n,3);
    g.line("#ded4cc",[at(.003,.229,.009),at(.032,.237,.024),at(.058,.223,.031),at(.089,.218,.026),at(.113,.225,.015)],
      [.002,.009,.009,.005,.0008],HAIR,n,3);
    g.line(mid,[at(.008,.23,.023),at(.032,.222,.026),at(.058,.212,.031),at(.074,.207,.03),at(.095,.201,.022)],
      [.002,.006,.007,.005,.001],HAIR,n,2);
    if(!g.simple){
      g.line(light,[at(.017,.241,.021),at(.036,.235,.033),at(.056,.225,.039),at(.086,.216,.031),at(.104,.218,.022)],
        [.0008,.0027,.0025,.0019,.0007],HAIR,5,3);
    }
  }
}

export function spectacles(g:Carver,kind:"scribe"|"reader"|"oval"|"round",skull:Section){
  const bamboo=kind==="scribe",reader=kind==="reader",seated=kind==="round";
  const wire=bamboo?"#6e5636":reader?"#7c4228":"#bd8240";
  const radius=bamboo?.0069:reader?.0098:seated?.0063:.0078;
  const h=bamboo?.071:reader?.092:seated?.089:.082;
  const center=bamboo?1.943:reader?1.951:seated?1.982:1.947;
  const shape=(v:number)=>bamboo?Math.sign(v)*Math.pow(Math.abs(v),.638):v;
  // Measure the actual nose and orbital rim. A lower bridge on the
  // reader's broad cheeks and a higher one on a narrow face need
  // different pads, even with the same width of wire.
  const surface=(x:number,y:number)=>{
    let a=0,b=1;
    for(let i=0;i<11;i++){
      const m=(a+b)*.5;
      if(skull(.5,m).y<y)a=m;else b=m;
    }
    const v=(a+b)*.5;
    a=.5;b=.75;
    for(let i=0;i<11;i++){
      const m=(a+b)*.5;
      if(skull(m,v).x<x)a=m;else b=m;
    }
    return skull((a+b)*.5,v).z;
  };
  const arc=(a:number):P=>{
    const x=.161+(bamboo?.108:reader?.105:.114)*shape(Math.sin(a));
    const dy=h*shape(Math.cos(a))+.019*(x-.161);
    return [x,center+dy,-.987*x*x-(seated?.132:.024)*dy];
  };
  const bridge=center+.014;
  let depth=surface(0,bridge)+radius+.009;
  // Bind the near and far versions to the very same fitting.
  for(let i=0;i<48;i++){
    const [x,y,z]=arc(tau*i/48);
    depth=Math.max(depth,surface(x,y)+radius+.009-z);
  }
  const temple=skull(.75,.424).x;
  const segments=g.simple?20:36;
  const [inner,innerY,innerZ]=arc(1.5*Math.PI+.139);
  const nose=surface(.037,center-.011);
  for(const s of sides){
    const ring:P[]=[];
    for(let j=0;j<=segments;j++){
      const [x,y,z]=arc(tau*j/segments);
      ring.push([s*x,y,depth+z]);
    }
    g.line(wire,ring,radius,GOLD,6);
    // Each temple runs from its rivet around the upper rim of the ear.
    const tip=ring[Math.round(segments*.223)],hinge=tip[1],front=tip[2];
    const arm:P[]=[tip,[s*.311,hinge,front-.016],[s*.359,hinge+.001,.242],
      [s*(temple+.003),1.974,.119],[s*(temple+.009),1.978,-.011],
      [s*(temple-.012),1.960,-.086],[s*(temple-.041),1.903,-.086]];
    g.line(wire,arm,[radius,.007,.0065,.0058,.007,.008,.005],GOLD,6,2);
    g.dome(brass,tip,[.015,.009,.011],GOLD,8,5);
    g.dome(honey,[tip[0]+s*.005,hinge+.001,front+.009],[.005,.004,.004],JEWEL,6,4);
    if(bamboo){
      g.line("#557863",arm.slice(1,3),[.0115,.0085],JEWEL,7);
      g.line(honey,[arm[1],[s*.316,hinge,front-.021]],.0125,GOLD,7);
    }
    // A small amber pad rests beside the bridge. Only the inner
    // surface of the pad meets the skin, never the metal rim.
    const seat:P=[s*.037,center-.011,nose+.00415];
    g.line(wire,[[s*inner,innerY,depth+innerZ],[s*.035,center+.009,depth-.008],seat],.0042,GOLD,6,2);
    g.dome("#cb985d",seat,[.007,.014,.006],JEWEL,7,5,-s*.24);
  }
  g.line(wire,[[-inner,innerY,depth+innerZ],[0,bridge+.007,depth+.003],
    [inner,innerY,depth+innerZ]],reader?.008:.0062,GOLD,6,4);
}

// The merchant wears three of the same stones he strings in the shop.
// A narrow brocade band supports them and disappears behind the ears.
export function stringOfJade(g:Carver){
  const n=g.simple?18:32;
  const point=(u:number,v:number,raise:number):P=>{
    const a=3.46*(u-.5),f=Math.cos(a);
    return [(.458+raise)*Math.sin(a),2.16+.036*f-.032*Math.cos(3*a)+.035*v,
      (.438+raise)*f-.011];
  };
  g.patch(n,4,"#153f56",THREAD,(u,v)=>[...point(u,v*2-1,0),.858+v*.188,u,v]);
  for(const s of sides){
    const edge:P[]=[];
    for(let i=0;i<=n;i++)edge.push(point(i/n,s,.001));
    g.line(brass,edge,.005,GOLD,5);
    const q=point(.5+.049*s,0,.01);
    g.dome(honey,q,[.024,.022,.021],GOLD,9,6);
    g.dome("#65aa90",[q[0],q[1],q[2]+.011],[.017,.017,.016],JEWEL,9,6);
  }
  g.dome(brass,[0,2.164,.432],[.047,.063,.022],GOLD,13,9);
  g.dome("#36a599",[0,2.164,.451],[.036,.051,.021],JEWEL,13,9);
  g.dome("#9eebcf",[-.01,2.179,.47],[.009,.013,.004],JEWEL,7,5,-.4);
}

// Silk folded over a narrow knot. The jade plaque on the printer's cap
// has an open square centre like the negative in a woodcut.
export function printerCap(g:Carver){
  const n=g.simple?14:24;
  const silk="#192c40",peacock="#187a78",ivory="#ffecc4";
  g.loft(silk,[[2.327,.228,.243,0,-.077],[2.419,.202,.221,0,-.071],
    [2.508,.182,.199,0,-.073],[2.561,.159,.18,0,-.076],[2.58,.103,.155,0,-.082],[2.583,.001,.002,0,-.079]],SILK+2,n,.016);
  for(const [y,x,z] of [[2.397,.23,.232],[2.521,.184,.198],[2.558,.165,.187]]){
    g.loft(brass,[[y,x,z,0,-.068],[y+.011,x-.004,z-.003,0,-.068]],GOLD,n);
  }
  g.line(brass,[[-.295,2.426,-.095],[.279,2.461,-.095]],[.006,.013],GOLD,8);
  g.dome(peacock,[.271,2.461,-.095],[.034,.03,.03],JEWEL,10,7);
  g.dome(honey,[.228,2.458,-.095],[.018,.027,.027],GOLD,9,6);
  for(const s of sides){
    const base:P=[0,2.396,.207];
    const edge:P[]=[base,[.052*s,2.424,.169],[.093*s,2.453,.138],[.138*s,2.48,.093],[.159*s,2.523,.016]];
    g.line(peacock,edge,[.042,.038,.033,.026,.008],THREAD,11,3);
    g.line(honey,edge.map(([x,y,z])=>[x,y+.012,z+.029]),.005,GOLD,5,3);
  }
  const jewel=(color:string,r:number,z:number,kind:number)=>{
    const rim:P[]=[];
    for(let i=0;i<=4;i++)rim.push([r*Math.sin(tau*i/4),2.476+r*Math.cos(tau*i/4),z]);
    g.line(color,rim,.011,kind,8);
  };
  g.dome(silk,[0,2.47,.177],[.081,.092,.03],THREAD,9,6);
  jewel(brass,.079,.208,GOLD);
  jewel(peacock,.06,.212,JEWEL);
  jewel(ivory,.039,.217,JEWEL);
  g.dome(peacock,[0,2.474,.214],[.018,.018,.01],JEWEL,8,6);
}

// A pigment maker pins her hair with the colours held on her tray.
// The other comb is white jade curved into a ruyi cloud.
export function hairToken(g:Carver,pigment:boolean,x:number,y:number,z:number){
  const n=g.simple?6:10;
  if(pigment){
    const at=(k:number,t:number):P=>[x+t*(k?.082:.15),y+.025+t*(k?.137:.086),z+.036*t-.073*t*t];
    for(const k of [0,1]){
      g.line("#633124",[at(k,-.8),at(k,-.08),at(k,.86)],[.006,.016,.013],THREAD,8,3);
      g.line(honey,[at(k,.634),at(k,.767)],.019,GOLD,8);
      g.line(k?"#5fc1b6":"#e9864e",[at(k,.768),at(k,.93),at(k,1.15)],[.02,.024,.002],JEWEL,n,3);
    }
    const p:P[]=[[x-.117,y-.096,z-.043],[x-.066,y-.04,z-.006],[x,y,z+.016],[x+.094,y+.035,z+.014],[x+.154,y+.078,z-.039]];
    g.line(brass,p,.017,GOLD,7,3);
    for(const [i,tone] of ["#d39131","#41aa97","#de4427","#50abaf","#17465e"].entries()){
      const [a,b,c]=p[i],r=i===2?.049:.031;
      g.dome(honey,[a,b,c],[r,r,r],GOLD,n,6);
      g.dome(tone,[a,b,c+.01],[r*.89,r*.91,r],JEWEL,n,6);
    }
  }else{
    const ivory="#f8efc7",jade="#72b79d";
    const line:P[]=[[x-.102,y-.062,z-.018],[x-.132,y-.012,z-.029],[x-.09,y+.038,z-.008],
      [x-.079,y+.084,z-.002],[x-.008,y+.115,z+.011],[x+.037,y+.073,z+.026],
      [x+.094,y+.09,z+.017],[x+.132,y+.04,z+.013],[x+.09,y,z+.031]];
    g.line(brass,line,.024,GOLD,n,3);
    g.line(ivory,line.map(([a,b,c])=>[a,b,c+.014]),.019,JEWEL,n,3);
    g.line(jade,[[x-.069,y-.066,z-.002],[x-.029,y-.013,z+.017],[x+.008,y+.019,z+.039],
      [x-.012,y+.06,z+.042],[x-.045,y+.025,z+.041]],[.018,.014,.017,.021,.009],JEWEL,n,4);
    g.dome(honey,[x-.072,y-.065,z+.006],[.046,.043,.039],GOLD,n,6);
    g.dome("#cb3c24",[x-.072,y-.065,z+.029],[.03,.034,.031],JEWEL,n,6);
  }
}
