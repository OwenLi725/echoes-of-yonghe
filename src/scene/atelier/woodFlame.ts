import * as T from "three";
import {Model,pair} from "./studio";
import {type P,tau} from "./carver";
import {bright,honey,old,red,verdigris,ochre,deep,pearl,
  LOW,HIGH,LEAF,CARVED,FIRE,STONE,MIRROR} from "./carvedLight";

const {sin,cos,PI,abs,pow}=Math;

// A folded, tapering ribbon. Its two lips stay on the actual edge of the
// curved leaf. The open spaces between ribbons show through at a slant.
export function ribbon(g:Model,knots:P[],w:number,col:string,kind:number,rim=false,n=11){
  const path=new T.CatmullRomCurve3(knots.map(p=>new T.Vector3(...p)));
  const steps=g.simple?Math.max(4,Math.round(n*.51)):n;
  const curve=path.getPoints(steps);
  const edges:P[][]=[[],[]];
  g.patch(g.simple?3:6,steps,col,kind,(u,v,i,k)=>{
    const a=curve[Math.max(0,k-1)],b=curve[Math.min(steps,k+1)];
    const s=2*u-1;
    const fall=pow(1-v,.719)*(.543+.898*sin(PI*pow(v,.737)));
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
    const r=w*fall,q=s*r;
    const x=curve[k].x+dy*q/d,y=curve[k].y-dx*q/d;
    const z=curve[k].z+r*(.497*(1-s*s)+.199*pow(1-abs(s),5)+.093*s);
    if(u===0||u===1)edges[u].push([x,y,z]);
    return [x,y,z,.783+.167*v+.143*s+.139*(1-abs(s))];
  });
  if(rim&&!g.simple)for(const e of edges)g.line(bright,e,e.map((_,k)=>w*.136*(1-k/steps*.89)),HIGH,5);
}

function mandorla(g:Model){
  const axis=4.107;
  const he=.973,wide=.796;
  const shape=(a:number,q:number,z:number):P=>{
    const y=cos(a),w=sin(a);
    return [q*wide*w*(1.281-.186*y+.113*cos(a*4)),axis+he*q*y*(2.683+.079*y),z];
  };
  const count=g.simple?44:88;
  g.patch(count,9,"#88391d",CARVED,(t,u)=>[...shape(t*tau,u,-.039+.11*u*u),.36+.61*u],true);
  const loop=(q:number,z:number,col:string,w:number,kind:number)=>{
    g.line(col,Array.from({length:count+1},(_,i)=>shape(i*tau/count,q,z)),w,kind,g.simple?5:9);
  };
  for(const [q,z,col,r,k] of [
    [1.172,.016,old,.039,LEAF],[1.114,.069,red,.062,FIRE],[1.12,.126,bright,.016,HIGH],
    [1.055,.092,ochre,.046,LEAF],[1.016,.129,bright,.018,HIGH],
    [.961,.113,verdigris,.038,STONE],[.915,.145,honey,.037,LEAF],[.876,.158,bright,.013,HIGH]
  ] as const)loop(q,z,col,r,k);
  // Ember-red undercut, golden return, fine bright vein and a curl. The
  // flames rise no matter which way the perimeter tangent points.
  for(const s of pair)for(let i=0;i<17;i++){
    const t=(i+.71)*PI/17.751,a=t*s;
    const [x,y]=shape(a,1.071,.01);
    const lift=.341+.218*sin(t)**2+.083*sin(i*1.774);
    const reach=.162+.158*sin(t)+.07*cos(i*2.031);
    const sx=s*reach;
    const path:P[]=[
      [x,y,.109],[x+sx*.7,y+.077,.102],
      [x+sx*.913,y+.467*lift,.129],[x+sx*1.318,y+.611*lift,.056],
      [x+sx*1.213,y+.894*lift,.048],[x+sx*1.378,y+lift,.084]
    ];
    ribbon(g,path,.127,"#d4551a",FIRE,true,16);
    ribbon(g,path.map(([u,v,w])=>[x+.864*(u-x),y+.969*(v-y),w+.067]),.084,honey,LEAF,false,14);
    if(!g.simple){
      g.line(bright,path.map(([u,v,w],i)=>[x+.86*(u-x),y+.93*(v-y),w+.101-.003*i]),
        [.025,.023,.018,.013,.007,.001],HIGH,6,3);
      ribbon(g,[[x,y,.113],[x+sx*.468,y+.131,.197],[x+sx*.452,y+.24,.089],[x+sx*.177,y+.342,.115]],.065,red,FIRE);
    }
  }
  for(let i=0;i<72;i++){
    const a=(i+.5)*tau/72;
    const [x,y]=shape(a,.961,.157);
    if(!g.simple||i%2===0)g.dome(i%3?bright:pearl,[x,y,.157],[.024,.026,.023],i%3?HIGH:STONE,7,4);
  }
}

// The outer repoussé segments are individually relieved. The centre is
// convex, allowing the reflected sky to travel across it as the lens moves.
function mirror(g:Model,large:boolean){
  const n=large?32:20;
  const contour=g.simple?44:96;
  g.patch(contour,14,large?"#e09b42":"#4a9b92",large?MIRROR:STONE,(t,u)=>{
    const a=tau*t;
    return [u*cos(a)*.664,u*sin(a)*.664,.146-.117*u*u,1.-.41*u*u,u,t];
  },true,true);
  for(const [r,w,t,col,k] of [
    [.543,.015,.075,old,LEAF],[.569,.017,.069,bright,HIGH],
    [.602,.019,.043,red,LOW],[.631,.032,.048,honey,LEAF],
    [.661,.009,.071,bright,HIGH],[.852,.031,.017,old,LEAF],
    [.881,.016,.03,bright,HIGH],[.92,.028,.00,red,FIRE]
  ] as const)g.torus(k,[0,0,t],r,w,col,true,contour,6);
  for(let j=0;j<n;j++){
    g.place([0,0,0],0,()=>{
      ribbon(g,[[0,.64,.056],[.039,.761,.081],[0,.873,.031]],large?.067:.089,j%2?ochre:honey,LEAF,!g.simple,7);
      g.dome(j%2?red:verdigris,[0,.755,.119],[.029,.042,.023],STONE,7,5,.14);
      if(!g.simple){
        g.dome(bright,[0,.58,.078],[.016,.016,.014],HIGH,7,4);
        g.dome(bright,[0,.91,.024],[.031,.035,.027],LEAF,7,4);
      }
      if(!large||j%2===0)ribbon(g,[[0,.919,0],[.063,1.034,.052],[.022,1.107,.026],[.037,1.18,.015]],.078,large?honey:old,LEAF);
    },1,0,tau*j/n);
  }
}

export function fireLight(g:Model){
  g.place([0,0,-1.977],0,()=>mandorla(g));
  g.place([0,5.614,-1.673],0,()=>mirror(g,true),.858);
  for(const s of pair){
    g.place([s*2.779,4.143,-.873],-.116*s,()=>mirror(g,false),.566);
  }
  ribbon(g,[[-.131,6.813,-1.971],[.034,7.129,-1.871],[0,7.292,-1.884],
    [.035,7.501,-1.94]],.171,bright,FIRE,true,17);
}
