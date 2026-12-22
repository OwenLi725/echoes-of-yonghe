import {Color} from "three";
import {Carver,tau,type P} from "./carver";

import type {YulanTip as Tip} from "./yulanFlowers";
const greens=["#517827","#759f31","#457944","#629323","#9ab747","#528937","#32704a"].map(c=>new Color(c));

// Each row carries the position of the rib and a separate edge on
// either side. The wide shoulder turns into a short tip. Far blades
// share the stalk, both shoulders and the tip with the near mesh.
const profile=[
  [0,.036],[.154,.329],[.349,.652],[.574,.944],[.731,1],[.87,.871],[.949,.551],[.972,.212]
];
const fan=(out:number[],i:number,j:number)=>{
  out.push(i,j,i+1,i+1,j,j+1,i+1,j+1,i+2,i+2,j+1,j+2);
};

// A curved aggregate fruit with spiralling woody follicles. A few have
// split enough for the red aril to show. The shader ripens the cluster
// in place, keeping the woody axis and the leaves attached in summer.
function fruit(g:Carver,tip:P,angle:number,rnd:()=>number){
  const [x,y,z]=tip;
  const s=Math.sin(angle),c=Math.cos(angle);
  const reach=.047+.084*rnd(),height=.13+.028*rnd();
  const centre=(v:number):P=>[x+s*v*v*reach,y+v*height*(1.12-.336*v*v),z+c*v*v*reach];
  const spine=Array.from({length:6},(_,i)=>centre(i*.2));
  g.line("#94663b",spine,[.005,.009,.014,.014,.012,.008],1,5);
  for(let k=0;k<23;k++){
    const a=angle+k*2.39996,u=Math.sin(a),w=Math.cos(a);
    const v=.176+.816*k/22;
    const spread=.73+.231*Math.sin(v*Math.PI)+.176*rnd();
    const [x0,y0,z0]=centre(v);
    const r=spread*.015;
    const point:P=[x0+u*r,y0,z0+w*r];
    const start=g.count,far=g.distanceIndex!,mark=far.length;
    g.dome(k%2?"#ab4a2d":"#862e22",point,[.011*spread,.0187*spread,.0121*spread],6.1,6,4,-.418*u);
    if(k%5===3)g.dome("#f02f1d",[x0+u*r*1.72,y0+.0017,z0+w*r*1.72],[.0073,.009,.0083],6.8,7,5);
    // Keep the husk in the silhouette even when its exposed seed is
    // subpixel. The poles and equator come from the same 6 x 4 dome.
    far.length=mark;
    for(let i=0;i<6;i+=2){
      const a=start+14+i,b=start+14+(i+2)%6;
      far.push(start,b,a,start+28,a,b);
    }
  }
}

export function magnoliaLeaves(tips:readonly Tip[]){
  const far:number[]=[],leaf=new Carver(false,false,far);
  const {positions,tint,surface,index}=leaf;
  let seed=752;
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function blade([x,y,z]:P,yaw:number,tilt:number,length:number,sun:number){
    const stalk=.014+.01*rnd();
    const half=length*(.281+.085*rnd()),wave=(rnd()-.5)*.11;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const cup=.059+.194*rnd(),roll=(rnd()-.5)*1.32,twist=(rnd()-.5)*.82;
    const droop=.217+rnd()*.583;
    const shade=greens[Math.floor(rnd()*greens.length)];
    const phase=5.03+.917*rnd();
    const light=sun*(.822+.334*rnd());
    const start=leaf.count;
    positions.push(x,y,z);
    tint.push(.171,.104,.024);
    surface.push(.5,-stalk/length,phase);
    for(let i=0;i<profile.length;i++){
      const v=profile[i][0],w=profile[i][1]*half;
      const a=tilt-droop*v*.63;
      const flow=stalk*Math.cos(tilt)+length*v*Math.cos(a);
      const rise=stalk*Math.sin(tilt)+length*v*Math.sin(a);
      const lateral=wave*length*v*v;
      const t=roll+twist*v;
      const across=w*Math.cos(t),lift=w*Math.sin(t);
      const gain=light*(.634+.419*v);
      for(let j=-1;j<=1;j++){
        const side=j*across+lateral;
        const fold=Math.abs(j)*w*cup;
        positions.push(x+s*flow+c*side,y+rise+j*lift+fold,z+c*flow-s*side);
        const intensity=gain*(1+.074*j);
        tint.push(shade.r*intensity,shade.g*intensity,shade.b*intensity);
        surface.push(.5+.5*j,v,phase);
      }
    }
    const tip=leaf.count;
    const u=tilt-droop*.65;
    const reach=stalk*Math.cos(tilt)+length*Math.cos(u);
    positions.push(x+s*reach+c*wave*length,y+stalk*Math.sin(tilt)+length*Math.sin(u),z+c*reach-s*wave*length);
    tint.push(shade.r*light,shade.g*light,shade.b*light);
    surface.push(.5,1,phase);
    const base=start+1;
    index.push(start,base,base+1,start,base+1,base+2);
    for(let i=base;i<tip-3;i+=3)fan(index,i,i+3);
    index.push(tip-3,tip,tip-2,tip-2,tip,tip-1);
    // Retain every shoot in the silhouette, including those seen
    // through the upper crown against the sky.
    const left=base+6,wide=base+12,end=base+18;
    far.push(start,base,base+2,base,left,base+2,base+2,left,left+2);
    for(const i of [left,wide])far.push(i,i+6,i+2,i+2,i+6,i+8);
    far.push(end,tip,end+2);
  }

  for(const {point,angle,size,sun,spur} of tips){
    const count=spur?1:rnd()<.42?3:4;
    const phase=angle+rnd()*.51;
    for(let k=0;k<count;k++){
      const a=phase+tau*k/count+.341*rnd();
      const f=Math.sin(a),q=Math.cos(a);
      const up=spur?.116:.136+.224*rnd();
      const reach=(spur?.166:.253+.147*rnd())*(.767+.225*size);
      const spread=(rnd()-.5)*.136;
      const nodes=spur?5:7+Math.floor(3*rnd());
      const shoot=(v:number):P=>{
        const across=spread*Math.sin(Math.PI*v);
        return [point[0]+v*f*reach+across*q,point[1]+up*v-.053*Math.sin(Math.PI*v),point[2]+q*v*reach-across*f];
      };
      // The centre of every petiole sits on the current year's twig.
      // Use the very same nodes for bending, attachment and shadow.
      const joints=Array.from({length:nodes},(_,j)=>shoot(j/(nodes-1)));
      leaf.patch(3,nodes-1,"#846036",1,(u,v,_i,j)=>{
        const [x,y,z]=joints[j],r=.0058-.0038*v;
        const across=Math.sin(tau*u)*r,h=Math.cos(tau*u)*r;
        return [x+q*across-h*.43*f,y+h,z-f*across-h*.43*q,.778+.239*v];
      },true,false,[3,2]);
      let yaw=a+.75+rnd()*.82;
      for(let j=0;j<nodes;j++){
        yaw+=2.39996+.39*(rnd()-.5);
        const r=j/(nodes-1);
        const elevation=.01+.55*rnd()+r*.36;
        const length=(.129+.051*rnd())*(.9+.126*Math.sin(Math.PI*r));
        blade(joints[j],yaw,elevation,length,sun*(.829+.297*r));
      }
    }
  }
  for(const {point,angle,open,spur} of tips){
    if(spur||open<.624||rnd()<.728)continue;
    fruit(leaf,point,angle+.861,rnd);
  }
  return {tree:leaf,far};
}
