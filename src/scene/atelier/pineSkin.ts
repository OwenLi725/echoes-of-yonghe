import * as T from "three";
import {mix,sat,smooth} from "./carver";
import {stream} from "./pineTree";

// A tile of overlapping plates with fine splits and patches of lichen.
// Keep relief, iron pigment and lichen separate so grazing light can
// change at dusk without repainting the red fissures as dark outlines.
const n=512;
export function pinePigment(){
  const data=new Uint8Array(4*n*n),rnd=stream(4920331);
  const field=new Float32Array(512*512);
  for(let i=0;i<field.length;i++)field[i]=rnd();
  const noise=(x:number,y:number,nx:number,ny:number)=>{
    const u=x*nx,v=y*ny,k=Math.floor(u),j=Math.floor(v);
    const a=k&(nx-1),b=(k+1)&(nx-1),c=(j&(ny-1))*512,d=((j+1)&(ny-1))*512;
    const dx=u-k,dy=v-j;
    return mix(mix(field[a+c],field[b+c],dx),mix(field[a+d],field[b+d],dx),dy);
  };
  const cell=(x:number,y:number,nx:number,ny:number)=>{
    const u=x*nx,v=y*ny;
    const k=Math.floor(u),j=Math.floor(v);
    let first=100,second=100,index=0;
    for(let i=k-1;i<=k+1;i++)for(let h=j-1;h<=j+1;h++){
      const m=(i&(nx-1))+((h&(ny-1))<<9);
      const dx=u-i-.163-.674*field[m],dy=v-h-.132-.736*field[m+64];
      const s=dx*dx+dy*dy+.173*Math.abs(dx*dy);
      if(s<first){second=first;first=s;index=m}
      else if(s<second)second=s;
    }
    return {f:Math.sqrt(second)-Math.sqrt(first),id:field[index+146]};
  };
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n,y=j/n;
    const c=noise(x,y,128,64),chip=noise(x,y,256,256);
    const u=x+.048*(noise(x,y,4,4)-.5)+.029*(noise(x,y,32,8)-.5)+.012*(c-.5)+.004*chip;
    const v=y+.079*(noise(y,x,8,8)-.5)+.068*(noise(x,y,64,16)-.5)+.028*(chip-.5);
    const scale=cell(u,v,16,2),flake=cell(u+.33,v,32,8);
    const grain=.677*noise(u,v,128,8)+.323*noise(u,v,256,32);
    const edge=smooth(.003,.128,scale.f+.026*chip);
    const high=smooth(.075,.236,scale.f);
    const ledge=smooth(.01,.17,flake.f+grain*.014);
    const split=1-smooth(.085,.402,grain);
    const speckle=.33*chip+.49*field[i+j*512]+.18*c;
    const relief=.288*edge+.146*high+.13*scale.id+(.338*ledge-.21*split)*edge;
    const slope=.394*grain+.256*flake.id+.196*scale.id+.412*speckle;
    const lichen=.473*noise(u,v,16,8)+.26*noise(u,v,32,16)+.13*c+.137*speckle;
    const pixel=(i+j*n)*4;
    data[pixel]=Math.round(255*sat(relief+.057*(speckle-.5)));
    data[pixel+1]=Math.round(255*sat(slope-.316*split-.31*(1-ledge)));
    data[pixel+2]=Math.round(255*smooth(.642,.736,lichen));
    data[pixel+3]=Math.round(255*sat(.419*chip+.497*grain+.084*speckle));
  }
  return data;
}

export function pineSkin(data=pinePigment()){
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}
