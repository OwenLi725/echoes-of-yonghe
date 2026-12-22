import {SignVisibility} from "./signVisibility";
import {setRoof,type RidgeMark} from "./ridgeMarks";
import {Treads} from "./treads";
import {Gallery} from "../castingDistance";
import {SunCasts} from "./sunCasts";
import {embeddedArt} from "../embeddedArt";
import * as T from 'three';
import {Carver,type P, type Section, tau} from './carver';
import {finish as F,type Finish,PalaceWorkshop} from './patina';

export const white='#ffffff';
export const gold='#f9e9cf';
export const jade='#206050';
export const blue='#1d3b52';
export const rose='#761c18';
export const chalk='#dfdecd';
export const pair=[-1,1] as const;
type Disposal=<A extends {dispose:()=>void}>(value:A)=>A;

export class Model extends Carver{
  // Downhill points of exposed pan tiles, before place() turns the eave.
  readonly outlets:number[]=[];
  readonly mouths:number[]=[];
  readonly crests:RidgeMark[]=[];
  override geometry(pack=false){
    const geo=super.geometry(pack);
    if(this.crests.length)geo.userData.crests=this.crests;
    if(this.outlets.length)geo.userData.outlets=this.outlets.slice();
    if(this.mouths.length)geo.userData.mouths=this.mouths.slice();
    return geo;
  }
  // Far versions use the same plans and UVs. Only contours smaller than
  // the width of a roof tile get fewer segments.
  override line(col:string,path:P[],r:number|number[],kind=0,n=8,detail=1){
    if(this.simple){
      const width=typeof r==="number"?r:Math.max(...r);
      n=Math.min(n,width>.122?8:width>.047?6:4);
      detail=1;
    }
    return super.line(col,path,r,kind,n,detail);
  }
  override dome(col:string,center:P,r:P,kind=0,n=16,m=9,tilt=0,shade=.36){
    if(this.simple){
      const w=Math.max(...r);
      n=Math.min(n,w>.15?9:w>.063?6:4);m=Math.min(m,w>.15?6:w>.069?4:3);
    }
    return super.dome(col,center,r,kind,n,m,tilt,shade);
  }
  override loft(c:string,ring:Section[],kind=0,n=20,fold=0,shift=0,scale=1){
    if(this.simple){
      let r=0;
      for(const v of ring)r=Math.max(r,v[1],v[2]);
      n=Math.min(n,r>1?20:r>.381?14:r>.155?10:7);
    }
    return super.loft(c,ring,kind,n,fold,shift,scale);
  }
  // Every part can be composed about a local axis. Transform just the newly
  // carved vertices, before normals are generated and before batching.
  place([x,y,z]:P,angle:number,create:()=>void,scale=1,rx=0,rz=0,reflect=false){
    const mark=this.count, first=this.index.length,firstCrest=this.crests.length;
    create();
    const rotation=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,angle,rz,"YXZ"));
    setRoof(this.crests,firstCrest,rotation,x,y,z,scale,reflect);
    const v=new T.Vector3(),p=this.positions;
    for(let i=mark*3;i<p.length;i+=3){
      v.set((reflect?-1:1)*p[i],p[i+1],p[i+2]).multiplyScalar(scale).applyMatrix4(rotation);
      p[i]=x+v.x;p[i+1]=y+v.y;p[i+2]=z+v.z;
    }
    if(reflect)for(let i=first;i<this.index.length;i+=3){
      const a=this.index[i];
      this.index[i]=this.index[i+1];this.index[i+1]=a;
    }
    return this;
  }
  cube(kind:Finish,center:P,dimensions:P,hue=white,turn=0,rx=0,rz=0){
    return this.block(hue,center,dimensions,kind,turn,rx,rz)
  }
  panel(kind:Finish,[x,y,z]:P,w:number,h:number,turn=0,hue=white,lip=0){
    // A carver's square tile and a painter's 4:1 frieze have different grain.
    // Turn a tall band onto its end, but keep reliefs upright. Give each bay
    // separate UVs so the last pixel never samples the next print in the atlas.
    const band=kind===F.lotusBand||kind===F.phoenixBand||kind===F.beam;
    const square=kind===F.dragon||kind===F.carving||kind===F.lotus||kind===F.lotusWood||kind===F.blueDragon||
      kind===F.brocade||kind===F.satin||kind===F.blue||kind===F.red;
    const vertical=h>w,grain=band?(kind===F.phoenixBand?4.78:4.19):1;
    const span=vertical?h:w,cross=vertical?w:h;
    const steps=(square||band)&&cross>0?Math.max(1,Math.round(span/(cross*grain))):1;
    const a=Math.cos(turn),b=Math.sin(turn);
    for(let i=0;i<steps;i++){
      this.patch(lip?10:1,lip?10:1,hue,kind,(u,v)=>{
        const dx=((vertical?u:(i+u)/steps)-.5)*w,dy=((vertical?(i+v)/steps:v)-.5)*h;
        const dz=lip*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
        const along=vertical&&band?v:u,across=vertical&&band?1-u:v;
        return [x+a*dx+b*dz,y+dy,z-b*dx+a*dz,.94+.06*(dy/(h||1)+.5),along,across];
      });
    }
    return this;
  }
  turned(kind:Finish,[x,y,z]:P,levels:[number,number][],shade=white,n=16){
    return this.loft(shade,levels.map(([dy,r])=>[y+dy,r,r,x,z] as Section),kind,n);
  }
  drum(kind:Finish,[x,y,z]:P,r:number,h:number,shade=white,n=18){
    const yh=h/2;
    return this.turned(kind,[x,y,z],[[-yh,.001],[-yh,r],[-yh+.001,r],[yh-.001,r],[yh,r],[yh,.001]],shade,n);
  }
  torus(kind:Finish,[x,y,z]:P,R:number,r:number,tone=white,vertical=false,n=24,m=6){
    if(this.simple){n=Math.min(n,R>.39?17:9);m=Math.min(m,4)}
    return this.patch(n,m,tone,kind,(u,v)=>{
      const a=tau*u,b=tau*v,dis=R+r*Math.cos(b);
      return vertical?[x+Math.sin(a)*dis,y+Math.cos(a)*dis,z-r*Math.sin(b),.82+.18*Math.cos(b)]:
        [x+Math.sin(a)*dis,y+r*Math.sin(b),z+Math.cos(a)*dis,.82+.18*Math.cos(b)];
    },true)
  }
  shaft(kind:Finish,p:P,d:P,r:number,tone=white,n=12){
    return this.line(tone,[p,d],r,kind,n)
  }
  bevel(kind:Finish,[x,y,z]:P,w:number,h:number,d:number,r:number,c=white){
    if(this.simple&&r<.038)return this.cube(kind,[x,y,z],[w,h,d],c);
    // Rectangular stepped ledge with continuous bevel faces on top and below.
    const outline=[[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]];
    const profile=[[-h*.5,r],[-h*.5+r,0],[h*.5-r,0],[h*.5,r]];
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      this.patch(1,1,c,kind,(_u,_v,k,l)=>{
        const [dy,b]=profile[j+l],a=outline[i+k];
        return [x+a[0]*(w-2*b),y+dy,z+a[1]*(d-2*b),.64+.138*(j+l)]
      });
    }
    for(const s of pair)this.patch(1,1,c,kind,(u,v)=>[x+(u-.5)*(w-2*r),y+s*h*.5,z-s*(v-.5)*(d-2*r),s<0?.72:1.03]);
    return this;
  }
}

interface Cluster { object:T.Object3D,x:number,z:number,r2:number,radius:number,skyline:boolean }
export class Studio {
  readonly regions:Cluster[]=[];
  readonly signs=new SignVisibility();
  private readonly shapes=new Map<string,T.BufferGeometry>();
  painting(url:string,flip=false){
    return this.track(embeddedArt(url,flip));
  }
  private readonly animation:((time:number,air:number,px:number,pz:number)=>void)[]=[];
  onMove(tick:(time:number,air:number,px:number,pz:number)=>void){this.animation.push(tick)}
  readonly gallery=new Gallery();
  readonly treads=new Treads();
  readonly rainSites:number[]=[];
  // xyz holds the active mouth in world space. A negative height gives
  // all 26 streams back to the paving, including on an interrupted play.
  readonly rainBowl=new T.Vector4(0,0,0,-1);
  readonly shadows:SunCasts;
  constructor(readonly root:T.Group,readonly workshop:PalaceWorkshop,readonly track:Disposal){
    this.shadows=new SunCasts(track);
  }
  get floor(){return this.workshop.light}
  mesh(name:string,g:Model,shadow=true,parent:T.Object3D=this.root,material=this.workshop.material()){
    const geo=this.track(g.geometry(true));
    const object=new T.Mesh(geo,material);
    object.name=name;
    object.castShadow=shadow;
    object.receiveShadow=true;
    parent.add(object);
    return object;
  }
  shape(name:string,sketch:(g:Model)=>void,simple=false){
    let m=this.shapes.get(name);
    if(!m){
      const g=new Model(false,simple);
      sketch(g);
      m=this.track(g.geometry(true));this.shapes.set(name,m)
    }
    return m;
  }
  // Visibility follows where the walker is. Fine carving follows the
  // lens, which may be well in front of the walker or zoomed from afar.
  private lensX=0;
  private lensY=0;
  private lensZ=0;
  private scale2=1;
  distanceSquared(x:number,z:number,base=-Infinity,top=base===-Infinity?Infinity:base){
    const dy=Math.max(0,base-this.lensY,this.lensY-top);
    return ((this.lensX-x)**2+(this.lensZ-z)**2+dy*dy)*this.scale2;
  }
  outline(object:T.Mesh<T.BufferGeometry>,x:number,z:number,radius:number,build:(g:Model)=>void,range?:readonly [number,number]){
    const full=object.geometry,small=this.shape(object.name+" / distant",build,true);
    this.shadows.add(object,small);
    const enter=radius*radius,leave=(radius+(radius<=6?radius*.214:3.245))**2;
    this.onMove(()=>{
      const d=this.distanceSquared(x,z,range?.[0],range?.[1]);
      if(d<enter)object.geometry=full;
      else if(d>leave)object.geometry=small;
    });
    return object;
  }
  copy(name:string,geo:T.BufferGeometry,at:P,angle=0,s=1,shadow=true,parent:T.Object3D=this.root,material=this.workshop.material()){
    const item=new T.Mesh(geo,material);
    item.name=name;item.position.set(...at);
    item.rotation.y=angle;item.scale.setScalar(s);
    item.receiveShadow=true;item.castShadow=shadow;
    parent.add(item);
    return item;
  }
  landmark<TObject extends T.Object3D>(object:TObject,x:number,z:number,radius:number){
    return this.limit(object,x,z,radius,true);
  }
  limit<TObject extends T.Object3D>(object:TObject,x:number,z:number,radius:number,skyline=false){
    this.regions.push({object,x,z,r2:radius*radius,radius,skyline});
    return object;
  }
  update(x:number,z:number,time=0,air=1,eye?:T.PerspectiveCamera){
    this.lensX=eye?.position.x??x;
    this.lensY=eye?.position.y??1.64;
    this.lensZ=eye?.position.z??z;
    this.scale2=eye?Math.min(1,Math.tan(eye.fov*Math.PI/360)/(eye.zoom*Math.tan(22*Math.PI/180)))**2:1;
    // Looking over the eaves reveals the silhouette of the next courtyards.
    // Extend only the building envelopes, leaving interiors and furniture
    // on their regular paths. Street views keep their normal draw ranges.
    const extra=Math.min(172,Math.max(0,(this.lensY-7.42)*39));
    for(const r of this.regions){
      const dx=r.x-x,dz=r.z-z;
      const far=r.skyline&&extra>0?(r.radius+extra)**2:r.r2;
      r.object.visible=dx*dx+dz*dz<far;
    }
    this.signs.update();
    for(const move of this.animation)move(time,air,x,z);
  }
}
