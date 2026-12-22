import {Carver,mix,smooth,tau,type P} from "./carver";
import {bambooFeet} from "../../world/bamboo";

const {sin,cos,PI}=Math;
const greens=["#90ad52","#799e56","#49834a","#589447","#8eb061","#3e794f"];
const tones=["#739043","#678c48","#5f8b44","#3d7852","#548847","#81a65d"];
const around=([x,y,z]:P,a:number,d:number,h:number):P=>[x+sin(a)*d,y+h,z+cos(a)*d];

// The two lips of a node sit above a recessed sheath scar. A very
// slight groove follows the dominant branch on alternate internodes.
const profile=[
  [.000,1.019,.803],[.011,1.146,1.188],[.028,1.102,1.219],[.041,1.001,.642],
  [.060,1.087,1.035],[.094,1.064,1.18],[.229,.993,1.01],[.638,.968,.948]
];
const blade=[.042,.617,1,.938,.711,.392,.012];

export function bambooBed(){
  const far:number[]=[],tree=new Carver(false,false,far);
  let seed=105771;
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  let leaves=0,pairs=0;
  const leaders:{height:number,nodes:P[],foot:number,tip:number}[]=[];

  // A lanceolate blade bends along its midrib. Roll, twist, fold and
  // gravity act in the local frame of the twig. The narrow end remains
  // connected to exactly the same joint at both viewing distances.
  function leaf(p:P,yaw:number,angle:number,length:number){
    const s=sin(yaw),c=cos(yaw);
    const fall=.426+.974*rnd(),roll=(rnd()-.5)*1.311,twist=(rnd()-.5)*1.585;
    const wave=length*(rnd()-.5)*.371,width=length*(.059+.052*rnd());
    const hue=greens[Math.floor(rnd()*greens.length)];
    const phase=rnd(),gain=.841+.284*rnd();
    const [x,y,z]=p;
    tree.patch(2,6,hue,3+phase*.918,(u,v,_i,j)=>{
      const h=angle-.607*fall*v,r=length*v;
      const t=roll+twist*v;
      const f=blade[j]*width;
      const edge=2*u-1;
      const side=edge*f*cos(t)+wave*v*v;
      const up=edge*f*sin(t)+edge*edge*f*(.228+.329*v);
      const forward=r*cos(h)-sin(h)*up;
      return [x+s*forward+c*side,y+r*sin(h)+up*cos(h),z+c*forward-s*side,
        gain*(.612+.427*v+.136*edge),u,v];
    },false,true,[1,3]);
    leaves++;
  }
  function tuft(point:P,a:number,angle:number,size:number){
    leaf(point,a,angle,size);
    const side=rnd()<.5?1:-1;
    leaf(point,a+side*(.42+.662*rnd()),angle-.237,size*.802);
    if(rnd()<.84)leaf(point,a-side*(.34+.521*rnd()),angle+.287,size*.863);
  }
  function spray(anchor:P,azimuth:number,len:number,up:number,primary:boolean,young:boolean){
    const s=sin(azimuth),c=cos(azimuth),sag=(.119+.381*rnd())*len;
    const bow=.369*len*(rnd()-.5),r=primary?.0092:.006;
    const n=primary?5:3;
    const branch=Array.from({length:n+1},(_,i):P=>{
      const v=i/n,l=bow*sin(PI*v);
      return [anchor[0]+s*len*v+c*l,anchor[1]+up*v+sag*v*(1-v),anchor[2]+c*len*v-s*l];
    });
    // The branch carries a cupped scale out of the parent groove.
    // Follow the actual first internode so the cut never floats above it.
    const delta=branch[1];
    const collar=Math.min(.761,.064/Math.hypot(delta[0]-anchor[0],delta[2]-anchor[2]));
    const tone=young?"#9ea14b":primary?"#a8a15b":"#9d8542";
    tree.patch(7,5,tone,1.251,(u,v)=>{
      const t=collar*(.137+.824*v);
      const a=tau*u;
      const soft=1-.77*v**5;
      const lip=1+.482*sin(v*PI)+.147*cos(a)+.246*sin(a)*v;
      const across=r*cos(a)*lip*soft,h=r*sin(a)*lip*soft;
      const q=t+.183*collar*v**3*(1.-sin(a));
      const x=mix(anchor[0],delta[0],q),y=mix(anchor[1],delta[1],q),z=mix(anchor[2],delta[2],q);
      return [x+c*across-s*h*.36,y+h,z-s*across-c*h*.36,.458+.532*v+.074*sin(a)];
    },true,false,[0,0]);
    tree.patch(primary?7:5,n,"#698c42",2,(u,v,_i,j)=>{
      const [x,y,z]=branch[j];
      const f=r*(1-.833*v)*(1.04+.127*sin(u*tau));
      const side=f*cos(u*tau),height=f*sin(u*tau);
      return [x+c*side-s*height*.34,y+height,z-s*side-c*height*.34,.521+.461*v+.103*sin(u*tau)];
    },true,false,[3,n]);
    for(let i=1;i<=n;i++){
      const sign=i%2?-1:1;
      const a=azimuth+sign*(.39+rnd()*.974);
      const rise=rnd()*.389-.103;
      const stem=(young?.074:.105)+rnd()*.112;
      const from=branch[i],bud=around(from,a,stem,rise*.46);
      const colour=i%2?"#93975a":"#71804a";
      tree.patch(3,1,colour,2,(u,v)=>{
        const [x,y,z]=v?bud:from;
        const f=.0029-.0015*v;
        return [x+cos(a)*f*cos(u*tau),y+f*sin(u*tau),z-sin(a)*f*cos(u*tau)];
      },true,false,[3,1]);
      const size=(young?.101:.185)+.104*rnd();
      tuft(bud,a-sign*.426,rise+.155+rnd()*.481,size);
      if(i===n)tuft(from,azimuth,.181+rise,size*.857);
    }
  }

  for(const [k,{a,young,x,z}] of bambooFeet.entries()){
    const height=young?1.048+rnd()*1.514:k===0?8.707:5.72+2.787*rnd();
    const r=young?.012+.014*rnd():.028+.017*rnd();
    const n=Math.ceil(height/(young?.163:.294));
    const bend=.115*(rnd()-.5);
    const phase=.398+rnd()*.851;
    const nodes=Array.from({length:n+1},(_,i):P=>{
      // Bend the grove by height so a young stem cannot swing into
      // its taller neighbour where their diameters are still large.
      const t=i/n;
      const h=height*(t-.042*sin(t*tau));
      const s=smooth(2.07,9.41,h);
      const spread=1+1.56*s+.046*sin(h*.852);
      return [x*spread+.47*s+.062*sin(h*1.04)+bend*sin(t*PI),h-.052,
        z*spread+.261*s+.038*sin(.647*h)-bend*sin(t*tau)];
    });
    const radius=(v:number)=>r*(1-.912*v**2.134);
    const hue=tones[Math.floor(tones.length*rnd())];
    const sides=young?8:14;
    const foot=tree.count;
    tree.patch(sides,n*profile.length,hue,phase*.69,(u,_v,_i,j)=>{
      const l=j%profile.length;
      const m=Math.min(n-1,Math.floor(j/profile.length));
      const [step,lip,dye]=profile[l];
      const t=j===n*profile.length?1:step;
      const v=(m+t)/n;
      const A=nodes[m],B=nodes[m+1];
      const axis=a+.117*sin(v*7.);
      const roll=tau*u+axis;
      const groove=Math.max(0,cos(tau*u+(m%2)*PI))**16;
      const radial=radius(v)*lip*(1-.124*groove*sin(PI*t));
      const light=(.648+.462*smooth(.0,.47,v))*(.932+.128*phase)*dye;
      return [mix(A[0],B[0],t)+sin(roll)*radial,mix(A[1],B[1],t),
        mix(A[2],B[2],t)+cos(roll)*radial,light,u,m+t];
    },true,false,[young?5:7,n]);
    leaders.push({height,nodes,foot,tip:tree.count-sides-1});
    // A curled remnant of last season's sheath and the smaller, closed
    // sheaths low down on a fresh shoot. One edge unwinds as it dries.
    const sheaths=young?6:((k*13)%7<4?1+(k%3):0);
    for(let i=1;i<=sheaths;i++){
      const side=a+PI*i;
      const length=young?1.372:.68+.456*cos(1.37*k);
      const shift=sin(k*.54+i*.91);
      const tint=young?(i%2?"#b69c58":"#8c8345"):(i%2?"#96703c":"#795230");
      const [x0,y0,z0]=nodes[i];
      tree.patch(10,6,tint,1.41,(u,v)=>{
        const e=u-.5,broad=1-.97*v**3;
        const arc=side+e*broad*(young?6.905:3.413)+.621*v;
        const r0=radius(i/n);
        const radial=r0*(.981+.022*e+.162*sin(PI*v)+.143*v+.091*sin(11.*u));
        const lean=length*v*v*v*(young?.039:.068)*(.83+.29*shift);
        const h=length*v*(nodes[i+1][1]-y0);
        const flap=.015*e*sin(v*6.+a);
        const x=x0+v*length*(nodes[i+1][0]-x0)+sin(arc)*radial+sin(side)*lean;
        const z=z0+v*length*(nodes[i+1][2]-z0)+cos(arc)*radial+cos(side)*lean;
        const light=.381+.512*v+.173*e+.069*sin(38.*u);
        return [x,y0+h-.276*lean+flap,z,light];
      },false,false,[4,3]);
    }

    // One long branch and a shorter partner at a node. Their sides
    // reverse at the next joint, all the way to a fine drooping crown.
    const bottom=Math.floor(n*(young?.318:.173+.194*rnd()));
    for(let i=bottom;i<n;i++){
      if(i<n-4&&rnd()<.114)continue;
      const v=i/n,hemi=v**.938;
      const yaw=a+(i%2)*PI+.481*(rnd()-.5);
      const open=sin(PI*(i-bottom+.5)/(n+1-bottom))**.596;
      const reach=(young?.38:1)*(.249+open*(.69+.512*rnd()));
      const up=(.107+.421*rnd()+.237*hemi)*(young?.43:.87);
      spray(nodes[i],yaw+.374,reach,up,true,young);
      spray(nodes[i],yaw-.711,reach*.576,up*.86,false,young);
      pairs++;
    }
    tuft(nodes[n],a,.783,young?.136:.218);
  }
  return {tree,far,leaders,pairs,leaves};
}
