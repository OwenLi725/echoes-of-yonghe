import * as T from "three";
import {Carver,smooth,tau} from "./carver";
import type {HumanAvatarRig} from "./walker";
import {sweep,type Windfall} from "../../world/windfall";

// Only the few slabs around the feet come into focus. Their fading edge
// leaves the real view through the gate visible around the visitor.
function sandstone(){
  const sheet=document.createElement("canvas");
  sheet.width=768;sheet.height=576;
  const ctx=sheet.getContext("2d")!,w=sheet.width,h=sheet.height;
  const image=ctx.createImageData(w,h);
  let seed=26;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const grit=Float32Array.from({length:128*128},()=>random()-.5);
  const at=(x:number,y:number)=>grit[(x&127)+128*(y&127)];
  const vein=(x:number,y:number,r:number)=>{
    const u=x/r,v=y/r,a=Math.floor(u),b=Math.floor(v),s=u-a,t=v-b;
    return (1-t)*(at(a,b)*(1-s)+at(a+1,b)*s)+t*(at(a,b+1)*(1-s)+at(a+1,b+1)*s);
  };
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const course=(y+31)/168,k=Math.floor(course);
    const stretcher=(x+67+(k%2)*138)/277,j=Math.floor(stretcher);
    const u=(stretcher-j)*277,v=(course-k)*168;
    const dx=Math.min(u,277-u),dy=Math.min(v,168-v);
    const chips=vein(x,y,3)*2.665+vein(x,y,17)*2.71;
    const groove=Math.min(dx,dy)+chips;
    const noise=vein(x,y,51)*22+vein(x,y,11)*14+(random()-.5)*37+at(k,j)*23;
    const inset=groove<2.28?-56:groove<4.36?(dy<dx?v<84:u<138)?-23:22:0;
    const light=127+inset+noise;
    const i=(x+y*w)*4;
    const d=Math.hypot((x-364)/366,(y-296)/275);
    image.data[i]=light*.868;image.data[i+1]=light*.917;image.data[i+2]=light*.986;
    image.data[i+3]=255*(1-smooth(.491,.979,d))*.956;
  }
  ctx.putImageData(image,0,0);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const stone=new T.Mesh(new T.PlaneGeometry(3.27,2.4525).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map,transparent:true,roughness:.966,depthWrite:false}));
  // At the nearest edge a metre of flagstone is wider than the
  // portrait canvas. Fade by the projected edge as well as the grain.
  stone.material.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec2 plateEdge;\n"+shader.vertexShader.replace(
      "#include <project_vertex>","#include <project_vertex>\nplateEdge=gl_Position.xw;");
    shader.fragmentShader="varying vec2 plateEdge;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "diffuseColor.a*=1.-smoothstep(.632,.998,abs(plateEdge.x/plateEdge.y));\n#include <opaque_fragment>");
  };
  stone.receiveShadow=true;
  stone.position.set(0,-.003,.197);
  stone.name="Avenue / sandstone in focus";
  return stone;
}
function copperFan(){
  const g=new Carver();
  const angle=(u:number)=>2.534*(u-.5);
  const radius=(u:number)=>.092*(.981-.217*Math.exp(-((u-.5)**2)/.0014)+.026*Math.sin(12*tau*u));
  g.patch(28,5,"#ffd049",0,(u,t)=>{
    const a=angle(u),r=.003+t*radius(u);
    return [Math.sin(a)*r,t*(.009+.009*Math.cos(a*3.5)+.003*Math.cos(a*17)),Math.cos(a)*r-.042,
      .571+.363*t+.145*Math.cos(34*a)];
  },false,true);
  g.line("#ce902b",[[.002,.003,-.076],[0,0,-.039]],.0021,0,5);
  for(let i=0;i<8;i++){
    const u=(i+.5)/8,a=angle(u),r=radius(u);
    g.line("#fff2ac",[[.001,.001,-.042],[Math.sin(a)*r,.011+.009*Math.cos(a*3.5),Math.cos(a)*r-.042]],.00067,0,3);
  }
  return g.geometry(true);
}

export class SweptStone{
  readonly root=new T.Group();
  private readonly ground=sandstone();
  private readonly litter=new T.InstancedMesh(copperFan(),
    new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.774}),23);
  private readonly leaf=new T.Object3D();
  private readonly tip=new T.Vector3();
  private readonly last=new T.Vector3();
  private readonly bed:Windfall[]=[];
  private ready=false;
  constructor(){
    this.root.add(this.ground,this.litter);
    this.litter.frustumCulled=false;this.litter.castShadow=true;this.litter.receiveShadow=true;
    this.litter.name="Avenue / fallen ginkgo fans";
    this.litter.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(let i=0;i<this.litter.count;i++){
      this.litter.setColorAt(i,new T.Color(["#fff0c1","#fcc5a1","#ffda75","#ed9350"][i%4]));
    }
    this.reset();
  }
  reset(){
    this.ready=false;
    this.bed.length=0;
    for(let i=0;i<this.litter.count;i++){
      const drift=i<14;
      this.bed.push({x:drift?-.241+.402*Math.cos(i*2.399):.694*Math.cos(i*1.464),
        y:.016+(i%5)*.003,z:drift?.675+.11*Math.sin(i*1.513):.174+.499*Math.sin(i*4.231),
        vx:0,vy:0,vz:0,spin:3.276*i,settled:true});
    }
  }
  frame(actor:HumanAvatarRig,dt:number,quiet:boolean){
    actor.broomTip(this.tip);
    if(this.ready&&!quiet)sweep(this.bed,this.last,this.tip,dt);
    this.last.copy(this.tip);this.ready=true;
    const step=quiet?0:Math.min(.085,dt);
    for(const [i,l] of this.bed.entries()){
      const base=.016+(i%5)*.003;
      if(!l.settled){
        l.vy-=5.866*step;
        l.vx*=Math.exp(-2.324*step);l.vz*=Math.exp(-2.324*step);
        l.x+=step*l.vx;l.z+=step*l.vz;l.y+=step*l.vy;
        if(l.y<base){l.y=base;l.settled=true}
      }
      const obj=this.leaf;
      obj.position.set(l.x,l.y,l.z);
      obj.rotation.set((l.y-base)*4.713,l.spin+2.44*l.x,.061+2.17*(l.y-base));
      const edge=1-smooth(.941,1.36,Math.hypot(l.x,(l.z-.197)*1.42));
      obj.scale.setScalar((.914+.226*Math.cos(i*24.71))*edge);
      obj.updateMatrix();this.litter.setMatrixAt(i,obj.matrix);
    }
    this.litter.instanceMatrix.needsUpdate=true;
  }
  dispose(){
    this.ground.material.map?.dispose();this.ground.material.dispose();this.ground.geometry.dispose();
    this.litter.material.dispose();this.litter.geometry.dispose();this.litter.dispose();
  }
}
