import {KEEPSAKE_ITEMS} from "../../rituals/keepsakeCatalog";
import {Carver,gradient,mix,smooth,tau,type P} from "./carver";
import {BROCADE,ENAMEL,GOLD,JEWEL,THREAD} from "./wardrobe";

// The wardrobe knows only public pigments. Use a dye index, never a visitor
// record, an inscription or a private design ID, to choose the worn pattern.
const swatches=(kind:string)=>KEEPSAKE_ITEMS.filter(x=>x.slot===kind).map(x=>x.primaryHex.toLowerCase());
const pouches=swatches("pouch"),plaques=swatches("talisman");
export const pouchPanel=(hex:string)=>Math.max(0,pouches.indexOf(hex.toLowerCase()));
export const platePanel=(hex:string)=>Math.max(0,plaques.indexOf(hex.toLowerCase()));
export const gold="#f0b654",light="#ffe3a3",bronze="#9e5718",red="#af1b17",cord="#681624";
const both=[-1,1];
const count=(n:number,point:(i:number)=>P)=>Array.from({length:n},(_,i)=>point(i));

export function halo(g:Carver,x:number,y:number,z:number,r:number,t:number,tint:string,ratio=1,side=0){
  const n=g.simple?14:40;
  const path=count(n+1,i=>{
    const a=tau*i/n,c=r*Math.cos(a);
    return [x+c*Math.cos(side),y+ratio*r*Math.sin(a),z-c*Math.sin(side)];
  });
  g.line(tint,path,t,GOLD,g.simple?5:9);
}

export function knot(g:Carver,x:number,y:number,z:number,r:number,tint:string){
  const w=g.simple?1:2;
  for(const d of both){
    const loops:P[]=[[0,-.62,0],[.71,.084,.26],[.33,.723,0],[-.34,1.02,.03],
      [-.90,-.03,-.19],[.11,-1.024,-.08],[.36,-.36,.19],[.06,.27,.27]];
    const points=loops.map(([a,b,h]):P=>[x+d*r*a,y+r*b,z+r*h]);
    g.line(tint,points,r*.173,THREAD,g.simple?5:9,w*2);
    if(!g.simple)g.line(light,points.map(([a,b,c])=>[a,b,c+r*.153]),r*.029,GOLD,5,4);
  }
  g.dome(gold,[x,y,z+.34*r],[.356*r,.36*r,.25*r],GOLD,10,7);
}

function bell(g:Carver,x:number,y:number,z:number,r:number){
  g.dome(gold,[x,y,z],[r,1.01*r,r],GOLD,g.simple?9:22,g.simple?7:14,0,.42);
  halo(g,x,y+r*.968,z,r*.226,r*.061,light);
  if(g.simple)return;
  for(const side of both){
    const point=(a:number):P=>[x+r*Math.sin(a),y+r*(.032-.43*Math.sin(a)**2),z+side*r*Math.cos(a)];
    g.line("#68330d",count(21,i=>point((i-10)*.057)),r*.034,0,6);
    for(const s of both)g.dome("#612709",point(.591*s),[r*.101,r*.105,r*.102],0,8,6);
  }
  g.line(light,count(37,i=>[x+r*Math.sin(tau*i/36),y+.221*r,z+r*Math.cos(tau*i/36)]),r*.053,GOLD,7);
}

// A dense core carries the silhouette. Fine silk threads flare out at the
// bottom and have slightly different lengths, inclinations and highlights.
export function fringe(g:Carver,x:number,y:number,z:number,length:number,r:number,dye:string,dx=0){
  const yb=y-length,tip=yb+.045*length;
  const lit=gradient(dye,light,.31),dark=gradient(dye,"#260a12",.40);
  g.loft(dye,[[tip,r,r*.8,x+dx,z],[y-length*.49,r*.76,r*.69,x+dx*.376,z],
    [y-length*.20,r*.57,r*.51,x+dx*.126,z],[y-length*.097,r*.65,r*.64,x,z],
    [y-length*.04,r*.44,r*.43,x,z],[y,r*.17,r*.14,x,z]],0,g.simple?9:32,.048);
  if(!g.simple){
    for(let j=0;j<59;j++){
      const a=tau*j/59,d=Math.sin(a),h=Math.cos(a);
      const width=r*1.14,tail=width*(1+.137*Math.sin(j*3.24));
      const pts:P[]=[
        [x+width*d*.4,y-length*.052,z+width*h*.42],
        [x+width*d*.57+dx*.13,y-length*.217,z+width*h*.51],
        [x+width*d*.698+dx*.41,y-length*.553,z+width*h*.676],
        [x+tail*d+dx,yb+Math.sin(18.63*j)*length*.037,z+tail*h*.784]
      ];
      g.line(j%7===0?gold:j%5===0?lit:j%3===0?dark:dye,pts,[r*.079,r*.064,r*.073,r*.029],0,5,4);
    }
  }
  for(const t of g.simple?[.19]:[.141,.182,.218]){
    g.line(t===.182?bronze:gold,count(21,i=>{
      const a=tau*i/20;
      return [x+dx*t*.62+r*.709*Math.sin(a),y-length*t,z+r*.66*Math.cos(a)];
    }),r*.086,GOLD,6);
  }
  g.dome(gold,[x,y-.021*length,z],[.417*r,.297*r,.417*r],GOLD,10,6);
}

function cordLoop(g:Carver,y:number,top:number,width:number,tint:string,d=.024){
  for(const s of both){
    const p:P[]=[[s*.03,y,0],[s*width*.86,top*.44+y*.56,.009],[s*width,top*.789+y*.211,.013],
      [s*width*.64,top-.033,0],[0,top,0]];
    g.line(tint,p,d,0,7,g.simple?2:6);
    if(!g.simple)g.line(light,p.map(([x,y,z])=>[x+d*.33*s,y,z+d*.86]),d*.161,THREAD,5,6);
  }
}

const kit=[
  ["#163264","#123565","#4eb891","#efc66b"],
  ["#c8811b","#b22114","#f1c855","#d92912"],
  ["#a21432","#b63036","#f69a99","#d1495c"],
  ["#2b6158","#285c55","#904820","#dfc479"],
  ["#bf701c","#b23319","#eaac44","#aa2513"],
  ["#231c23","#8d1619","#bf2e1f","#e2281e"],
];
export function sachet(g:Carver,id:number){
  const [silk,string,bead,tail]=kit[id];
  // The centre of the embroidery stays on the broad front panel. The
  // selvedge rolls around the sides, gathering into a tightly pleated neck.
  const cut=(v:number,a:number):P=>{
    const low=Math.sin(Math.PI*.5*Math.min(1,Math.pow(v/.32,.51)));
    const neck=smooth(.54,1,v);
    const hang=Math.cos(a);
    const tuck=Math.sin(a*12+.23*Math.cos(v*5))+.341*Math.cos(a*17-v*1.7);
    const k=(.007+.052*neck*neck+.014*(1-low))*tuck;
    const w=(.86+.042*Math.sin(v*5)-.472*neck)*(.39+.61*low);
    const d=(.307+.087*Math.sin(v*Math.PI)-.162*neck)*(.16+.84*low);
    return [(w+k)*Math.sin(a),-.697+v*1.354+.017*Math.sin(a*10)*neck,hang*(d+k)];
  };
  const nx=g.simple?16:76,ny=g.simple?12:40;
  g.patch(nx,ny,"#ffffff",BROCADE+id,(u,v)=>{
    const a=tau*(u-.5),p=cut(v,a);
    const light=.887+.111*Math.cos(v*4.07-1.86)+.027*Math.cos(a*12)-.151*smooth(.852,.981,v);
    const s=Math.sin(a)*(.588+.412*Math.abs(Math.cos(.735*a)));
    const tx=Math.cos(a)>=0?s:-Math.sin(a)*(.588+.412*Math.abs(Math.cos(.735*(Math.PI-Math.abs(a)))));
    return [...p,light,.5+.515*tx,1.016-v*1.046];
  },true);
  for(const side of both){
    const edge=count(ny+1,j=>cut(j/ny,Math.PI*.5*side));
    g.line(gradient(silk,gold,.49),edge,.022,GOLD,g.simple?5:8);
    if(!g.simple)for(const d of both){
      const path=count(109,i=>{
        const [x,y,z]=cut(i/108,Math.PI*.5*side);
        return [x+.021*d*Math.cos(i*1.636),y,z+.02*d*Math.sin(i*1.636)];
      });
      g.line(light,path,.0064,THREAD,5,2);
    }
  }
  g.dome(silk,[0,-.681,0],[.394,.052,.112],0,15,7);
  const gather=(a:number,v:number):P=>{
    const fold=.72*Math.sin(a*12)+.51*Math.cos(a*17);
    const r=mix(.36,.609,v)+(.04+.047*v)*fold;
    return [Math.sin(a)*r,.623+.269*v+.041*fold*v,Math.cos(a)*r*.533];
  };
  g.patch(nx,7,silk,0,(u,v)=>[...gather(tau*u,v),.61+.371*v],true);
  g.line(gold,count(nx+1,i=>gather(tau*i/nx,1)),.016,THREAD,6);
  const cord=(a:number,y:number):P=>[.456*Math.sin(a),y+.027*Math.sin(a*3),.259*Math.cos(a)];
  for(let i=0;i<3;i++)g.line(i===1?gold:string,count(nx+1,j=>cord(tau*j/nx,.573+.034*i)),.032,0,8);
  cordLoop(g,.59,1.461,.221,string,.034);
  for(const side of both){
    const path:P[]=[[.39*side,.591,.155],[.641*side,.752,.159],[.8*side,.716,.15],
      [.737*side,.586,.242],[.429*side,.55,.303],[.16*side,.642,.33],[.042*side,.583,.363]];
    g.line(string,path,.032,0,g.simple?6:12,g.simple?2:6);
    if(!g.simple)g.line(gold,path.map(([x,y,z])=>[x,y,z+.03]),.0064,THREAD,5,7);
    g.dome(bead,[.527*side,.614,.224],[.077,.077,.079],JEWEL,g.simple?9:18,g.simple?6:12);
  }
  knot(g,0,.61,.356,.153,string);
  g.dome(bead,[0,.61,.437],[.066,.068,.036],JEWEL,14,10);
  const cats=id===4, lion=id===1;
  for(const j of cats?[-1,0,1]:lion?[0]:both){
    const start=j*(cats?.235:.169),x=j*(cats?.289:.211);
    const end=cats?(j?-.986:-1.154):j===1?-.912:-.952;
    g.line(string,[[start,-.644,0],[x,-.798,.022],[x,end,.051]],.021,0,7,3);
    g.dome(gold,[start,-.694,0],[.043,.05,.049],GOLD,10,7);
    g.dome(bead,[x,end+.059,.045],[.065,.065,.065],JEWEL,14,9);
    if(cats||lion)bell(g,x,end-(lion?.23:.177),.063,lion?.229:.162);
    else fringe(g,x,end,.042,j===1?.497:.561,.079,tail,.041*j);
  }
}

const ties=["#af261a","#235831","#aa1c15","#2c436f","#245e41","#c11e19"];
const studs=["#26987d","#c83924","#2f988f","#c03219","#e8d283","#bc2615"];

// The stepped rail wraps tightly round the enamel. All four corners are
// bent in the same operation, so the fillet remains round in profile.
function rectangle(w:number,h:number,r:number,steps:number){
  return count(steps*4+1,i=>{
    if(i===4*steps)return [w,h-r,0];
    const q=Math.floor(i/steps),a=(q+(i%steps)/(steps-1))*Math.PI*.5;
    return [(w-r)*(q===0||q===3?1:-1)+r*Math.cos(a),
      (h-r)*(q<2?1:-1)+r*Math.sin(a),0];
  });
}
export function tablet(g:Carver,id:number){
  const tie=ties[id],eye=studs[id],dark=id===5;
  const w=.666,h=.981;
  const side=dark?"#443339":"#b57428";
  const rail=(halfWidth:number,depth:number,r:number,tint:string)=>{
    const edge=rectangle(halfWidth,h+halfWidth-w,.073,g.simple?3:9);
    g.line(tint,edge.map(([x,y])=>[x,y,depth]),r,GOLD,g.simple?5:11);
  };
  const frame=[
    [.004,.105],[.027,.121],[.048,.121],[.083,.092],[.086,.066],
    [.079,.052],[.081,.018],[.081,-.058],[.062,-.087],[.037,-.108],[.008,-.109]
  ];
  const edges=frame.map(([x])=>rectangle(w+x,h+x,.063+x,g.simple?3:8));
  g.patch(edges[0].length-1,frame.length-1,side,GOLD,(_u,_v,i,j)=>{
    const [x,y]=edges[j][i];return [x,y,frame[j][1],.51+j*.047];
  },true,true);
  rail(w+.017,.099,.029,gold);rail(w+.064,.104,.012,light);
  rail(w+.056,-.092,.018,gold);
  if(!g.simple){
    rail(w+.084,.066,.013,gold);rail(w+.08,.004,.011,light);
    rail(w+.016,-.107,.019,light);
    for(const d of both){
      for(let j=-14;j<=14;j++)g.dome(gold,[d*(w+.046),.065*j,.123],[.021,.022,.013],GOLD,7,5);
      for(let j=-9;j<=9;j++)g.dome(gold,[.065*j,d*(h+.046),.123],[.021,.022,.013],GOLD,7,5);
    }
  }
  for(const sign of both){
    // The reverse is polished metal surrounding an inset seal.
    g.patch(g.simple?3:21,g.simple?5:36,sign>0?"#ffffff":side,sign>0?ENAMEL+id:GOLD,(u,v)=>{
      const bump=sign>0?.012*Math.sin(Math.PI*u)*Math.sin(Math.PI*v):0;
      return [(u-.5)*(2*w+.019)*sign,(v-.5)*(2*h+.016),(.104+bump)*sign,1,u,1-v];
    });
  }
  if(!g.simple){
    for(const r of [.577,.541,.496,.258])halo(g,0,0,-.119,r,.013,r>.55?bronze:gold);
    for(let i=0;i<16;i++){
      const theta=tau*i/16;
      g.line(i%2?gold:light,count(17,j=>{
        const a=tau*j/16,r=.374-.127*Math.cos(a),b=theta+.135*Math.sin(a);
        return [r*Math.sin(b),r*Math.cos(b),-.128+.013*Math.cos(2*a)];
      }),.012,GOLD,7);
    }
    for(const i of both){
      g.block(tie,[0,.749*i,-.113],[1.214,.143,.029],0);
      for(const d of both)g.block(light,[0,.749*i+.095*d,-.111],[1.214,.024,.022],GOLD);
      for(let j=-4;j<=4;j++){
        g.block(gold,[j*.133,.749*i,-.137],[.076,.076,.013],GOLD,0,0,.785);
        g.dome(eye,[j*.133,.749*i,-.146],[.027,.027,.014],JEWEL,8,5);
      }
    }
  }
  for(const d of both)halo(g,0,d*1.097,0,.092,.027,light);
  cordLoop(g,1.157,1.531,.097,tie,.022);
  knot(g,0,1.26,.008,.12,tie);
  g.dome(eye,[0,1.27,.047],[.067,.071,.042],JEWEL,14,9);
  g.line(tie,[[0,-1.153,0],[0,-1.322,0]],.024,0,8);
  g.dome(eye,[0,-1.235,.003],[.068,.071,.064],JEWEL,16,11);
  fringe(g,0,-1.297,0,.321,.063,tie);
}

export function hang(g:Carver,kind:"pouch"|"talisman",tint:string,[x,y,z]:P,k:number,lean:number){
  const piece=new Carver(false,true);
  if(kind==="pouch")sachet(piece,pouchPanel(tint));
  else tablet(piece,platePanel(tint));
  const [a,b,w]=typeof g.joint==="number"?[g.joint,0,0]:g.joint(x,y,z);
  const offset=g.count;
  for(const index of piece.index)g.index.push(index+offset);
  const cos=Math.cos(lean),sin=Math.sin(lean);
  const {positions:p,surface:s,tint:c}=piece;
  for(let i=0;i<p.length;i+=3){
    const h=p[i+1],d=p[i+2];
    g.positions.push(x+p[i]*k,y+(cos*h-sin*d)*k,z+(sin*h+cos*d)*k);
    // Let the tassels follow the skirt when a knee lifts.
    g.surface.push(s[i],s[i+1],s[i+2]+(kind==="pouch"?.25:0));
    g.tint.push(c[i],c[i+1],c[i+2]);
    g.bones.push(a,b,0,0);g.weights.push(1-w,w,0,0);
  }
}
