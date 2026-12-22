import * as T from "three";
import {Carver,mix,tau,type P} from "./carver";

const V=T.Vector3;
const {sin,cos}=Math;

// Local arclength keeps the skin in scale along the leaders. The cambium
// swells at a fork and flutes at the root. Consecutive rings share the
// transported normal, so the small ridges flow round a bend.
export function woodSkin(g:Carver,colour:string,path:P[],radius:number[],kind:number,n:number,detail=1){
  const tree=radius[0]>.3,leader=radius[0]>.106;
  const fork=path.length>3&&radius[0]>.034;
  const sides=tree?44:leader?24:fork?14:radius[0]>.014?8:6;
  const steps=detail+(leader?4:fork?3:2);
  const m=steps*(path.length-1);
  const curve=new T.CatmullRomCurve3(path.map(q=>new V(...q)));
  const points=curve.getPoints(m);
  const frames=curve.computeFrenetFrames(m,false);
  const across=new V();
  let length=0;
  const phase=g.count*.71531%1;
  const circumference=leader?2:1;
  const rings=points.map((p,j)=>{
    if(j)length+=p.distanceTo(points[j-1]);
    const v=j/steps,i=Math.min(Math.floor(v),path.length-2);
    const k=v-i;
    const r=mix(radius[i],radius[i+1],k+(.16-.32*k)*k*(1-k));
    const joint=tree?0:Math.exp(-((length-1.6*radius[0])**2)/(radius[0]*radius[0]*.97));
    const swell=(1+joint*.206)*(1+.036*cos(tau*k));
    const taper=tree?.041+.114*Math.max(0,1.14-p.y):leader?.056:.038;
    const side=frames.normals[j];
    const axis=j===0?points[1].clone().sub(p):j===m?p.clone().sub(points[j-1]):points[j+1].clone().sub(points[j-1]);
    axis.normalize();
    // Curve frames are sampled by distance, the growth nodes by knot.
    // Re-project onto the exact local tangent at a tight bend.
    const nrm=across.crossVectors(axis,side).normalize().clone();
    const tangent=new V().crossVectors(nrm,axis).normalize();
    return {p,tangent,nrm,r:r*swell,taper,light:1-.26*joint,length};
  });
  const slow=2.7+phase*2.7;
  const initial=phase*.814;
  return g.patch(sides,m,colour,kind,(u,_v,_i,j)=>{
    const {p,tangent:a,nrm:b,r,taper,light,length:h}=rings[j];
    const angle=u*tau;
    const base=angle+initial+.147*sin(slow*h+.81*cos(angle));
    const rib=sin(base*4.+.174*h)+.479*cos(7*base-.274*h)+.275*sin(9*angle+2.7*h);
    const reach=r*(1+taper*rib);
    const x=reach*cos(angle),y=reach*sin(angle);
    const duty=leader?.637:fork?.41:.329;
    const tone=light*(.966+.071*rib+.034*sin(17*angle+.762*h));
    return [p.x+a.x*x+b.x*y,p.y+a.y*x+b.y*y,p.z+a.z*x+b.z*y,
      tone,u*circumference,h/duty+phase];
  },true,false,[n,(path.length-1)*detail]);
}

// A repeating grey bark skin. Pigment and lichen are separate from the
// relief so the same furrows catch light in a different direction at dusk.
export function magnoliaBark(){
  const n=512,mask=n-1;
  let seed=383817;
  const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const field=new Float32Array(512*512);
  for(let i=0;i<field.length;i++)field[i]=random();
  const noise=(x:number,y:number,nx:number,ny:number)=>{
    const u=x*nx,v=y*ny;
    const px=Math.floor(u),py=Math.floor(v);
    const a=px&(nx-1),b=(px+1)&(nx-1),c=(py&(ny-1))*512,d=((py+1)&(ny-1))*512;
    const fx=u-px,fy=v-py;
    const s=fx*fx*(3-2*fx),t=fy*fy*(3-2*fy);
    return mix(mix(field[a+c],field[b+c],s),mix(field[a+d],field[b+d],s),t);
  };
  const relief=new Float32Array(n*n);
  const pixels=new Uint8Array(4*n*n);
  const byte=(x:number)=>Math.round(255*Math.min(1,Math.max(0,x)));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n;
    const k=j*n+i;
    const grit=field[k]-.5;
    const p=noise(u,v,8,4),fleck=noise(u,v,128,64);
    const x=u+.045*p+.014*noise(u,v,32,16)+.003*fleck+.00182*grit;
    const y=v+.024*noise(v,u,16,8)+.002*grit;
    const slab=noise(x,y,16,8),groove=noise(x,y,32,16);
    const line=noise(x,y,64,16),chip=noise(u,v,128,128);
    const crack=Math.max(0.,1.-Math.abs(.557*groove+.443*slab-.5)*18);
    const scar=Math.max(0.,noise(u,v,32,256)-.786)*Math.max(0,line-.19)*4.56;
    const cut=crack*crack*(.3+.7*line);
    const lichen=.66*noise(v,u,8,8)+.23*noise(v,u,64,32)+.157*chip+.057*grit;
    const tooth=grit*.088+chip*.119+.087*line-.103;
    relief[k]=.355*slab+.283*groove+.216*line+tooth-.247*cut+.251*scar;
    pixels[k*4+2]=byte(.172+.196*p+.229*slab+.247*groove+tooth-.287*cut+.429*scar);
    pixels[k*4+3]=byte(lichen);
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i;
    pixels[k*4]=byte(.5+1.068*(relief[j*n+((i-1)&mask)]-relief[j*n+((i+1)&mask)]));
    pixels[k*4+1]=byte(.5+1.013*(relief[((j-1)&mask)*n+i]-relief[((j+1)&mask)*n+i]));
  }
  const map=new T.DataTexture(pixels,n,n,T.RGBAFormat,T.UnsignedByteType);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}
