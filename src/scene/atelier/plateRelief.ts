import type {BufferGeometry} from "three";
import {finish as F} from "./patina";

// The four buffers already belong to the running hall. They are never
// transformed or written back. An impression remains independent of the
// walking camera, atmospheric controls, travellers and the player's text.
export interface HallCarvings {
  arm:BufferGeometry;
  stone:BufferGeometry;
  frieze:HTMLCanvasElement;
  ring:BufferGeometry;
  mirror:BufferGeometry;
}
type Face="arms"|"ceiling"|"foot";
export interface Plate {
  width:number;
  height:number;
  ink:Uint8ClampedArray;
}
export interface HallPlates {
  dragon:Plate;
  cloud:Plate;
  petals:Plate;
}

const {max,min,cos,sin,abs,floor,ceil}=Math;
const interior=-1e5;
const stride=6;
class Relief implements Plate {
  ink:Uint8ClampedArray;
  private z:Float32Array;
  constructor(readonly width:number,readonly height:number){
    this.z=new Float32Array(width*height).fill(interior);
    this.ink=new Uint8ClampedArray(width*height);
  }
  *impress(geo:BufferGeometry,mode:Face,chisel?:Uint8ClampedArray){
    const {position,normal,color,surface}=geo.attributes;
    const ids=geo.index!.array;
    const {width:w,height:h,z,ink}=this;
    const chart=new Float32Array(position.count*stride);
    const scale=mode==="ceiling"?w/6.324:mode==="arms"?w/1.091:w/1.553;
    for(let i=0;i<position.count;i++){
      if(i%3072===0)yield;
      const x=position.getX(i),y=position.getY(i),d=position.getZ(i);
      const u=surface.getX(i),v=surface.getY(i);
      const raw=surface.getZ(i),k=Math.round(raw),shade=1-3.83*(raw-k);
      const red=color.getX(i),green=color.getY(i);
      let nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
      let tone=1;
      const j=i*stride;
      if(mode==="ceiling"){
        chart[j]=w*.5+x*scale;chart[j+1]=h*.5-d*scale;chart[j+2]=(6.854-y)*scale;
        const t=ny;ny=nz;nz=-t;
      }else if(mode==="arms"){
        chart[j]=w*.5+(x-.712)*scale;chart[j+1]=h*.5-(y+.165)*scale;chart[j+2]=d*scale;
      }else{
        // Roll eight of the sixteen carved stone petals onto the paper.
        // The seam lands in a groove and all 24 beads keep their round tops.
        const norm=1/Math.hypot(x,d),radial=(nx*x+nz*d)*norm;
        nx=(nx*d-nz*x)*norm;nz=radial;
        chart[j]=w*(u-4)/8;chart[j+1]=(.28-y)*scale;chart[j+2]=scale/norm;
      }
      if(nz<0){nx=-nx;ny=-ny;nz=-nz}
      const light=max(0,-nx*.466+ny*.648+nz*.60);
      const rim=1-nz;
      if(mode==="foot"){
        tone=.29+.43*light+.43*red;
      }else if(k===F.painted||k===F.lacquer){
        tone=min(.86,.114+1.06*green+.764*red)*(.42+.64*light+.36*rim);
      }else if(k===F.jade){
        tone=.57+.62*light;
      }else{
        tone=(.408+.662*light+.27*rim*rim)*(.724+.309*red);
      }
      chart[j+3]=min(1.13,shade*tone);
      chart[j+4]=u;chart[j+5]=v;
    }

    // Orthographic depth test. Interpolate the same scale rows and
    // chiselled relief coordinates that are present on the live meshes.
    for(let i=0;i<ids.length;i+=3){
      if(i%4608===0)yield;
      const a=ids[i]*stride,b=ids[i+1]*stride,c=ids[i+2]*stride;
      const ax=chart[a],ay=chart[a+1],bx=chart[b],by=chart[b+1],cx=chart[c],cy=chart[c+1];
      const l=max(0,ceil(min(ax,bx,cx))),r=min(w-1,floor(max(ax,bx,cx)));
      const t=max(0,ceil(min(ay,by,cy))),end=min(h-1,floor(max(ay,by,cy)));
      if(r<l||end<t)continue;
      const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
      if(abs(area)<1e-5)continue;
      const dbx=(cy-ay)/area,dby=(ax-cx)/area,dcx=(ay-by)/area,dcy=(bx-ax)/area;
      const key=Math.round(surface.getZ(ids[i]));
      const scale=key===F.raisedBronze||key===F.casting;
      const arm=key===F.casting;
      for(let y=t;y<=end;y++){
        let e=(l-ax)*dbx+(y-ay)*dby;
        let f=(l-ax)*dcx+(y-ay)*dcy;
        const line=y*w;
        for(let x=l;x<=r;x++,e+=dbx,f+=dcx){
          const g=1-e-f;
          if(e<-.00001||f<-.00001||g<-.00001)continue;
          const p=line+x;
          const depth=chart[a+2]*g+chart[b+2]*e+chart[c+2]*f;
          if(depth<z[p])continue;
          z[p]=depth;
          let strength=chart[a+3]*g+chart[b+3]*e+chart[c+3]*f;
          if(scale||chisel){
            const u=chart[a+4]*g+chart[b+4]*e+chart[c+4]*f;
            const v=chart[a+5]*g+chart[b+5]*e+chart[c+5]*f;
            if(scale){
              const sy=v*(arm?11:73),sx=u*(arm?7:12)+.5*(floor(sy)%2);
              const arc=2*(sx-floor(sx)) - 1;
              const delta=sy-floor(sy)-.233-.406*(1-arc*arc);
              if(abs(delta)<.059)strength*=.14;
              else if(abs(delta+.115)<.074)strength+=.194;
            }else if(chisel&&v>0){
              const xx=floor((u-floor(u))*768);
              const yy=501-floor(v*481);
              const q=chisel[(yy*768+xx)*4];
              strength*=.064+.936*q/128;
            }
          }
          ink[p]=255*strength;
        }
      }
    }
  }

  *finish():Generator<void,Plate>{
    const {width:w,height:h,z,ink}=this;
    // A cut on the far edge and a fine highlight on the near one.
    // The dry comb follows the rise of each individual carving.
    for(let y=1;y<h-1;y++){
      if(y%24===0)yield;
      for(let x=1;x<w-1;x++){
        const i=y*w+x,v=z[i];
        if(v===interior)continue;
        const high=max(z[i-1],z[i+1],z[i-w],z[i+w]);
        const low=min(z[i-1],z[i+1],z[i-w],z[i+w]);
        let value=ink[i]/255;
        const burr=min(.56,max(0,(high-v-1.11)*.12));
        const edge=min(.62,max(0,(v-low-1.062)*.23));
        value=max(0,min(1,value+edge-burr));
        const cut=sin(x*1.14+y*.822+.213*v+.604*cos(.148*y));
        const cross=cos(x*.953-y*1.26-.26*v);
        const hatch=.181*cut+.073*cross;
        ink[i]=(value+(hatch+.067)*(1-abs(2*value-1)))*255;
      }
    }
    return {width:w,height:h,ink};
  }
}

function* engrave(p:HallCarvings):Generator<void,HallPlates>{
  const arms=new Relief(572,251);
  yield* arms.impress(p.arm,"arms");
  const cloud=yield* arms.finish();
  const drum=new Relief(1536,278);
  const stamp=p.frieze.getContext("2d")!.getImageData(0,384,768,512);
  yield* drum.impress(p.stone,"foot",stamp.data);
  const petals=yield* drum.finish();
  const well=new Relief(1536,1536);
  yield* well.impress(p.ring,"ceiling");
  yield* well.impress(p.mirror,"ceiling");
  return {dragon:yield* well.finish(),cloud,petals};
}

export async function platesFromHall(p:HallCarvings,signal:AbortSignal){
  const job=engrave(p);
  for(;;){
    if(signal.aborted)return;
    const end=performance.now()+4;
    do{
      const item=job.next();
      if(item.done)return item.value;
    }while(performance.now()<end);
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
  }
}
