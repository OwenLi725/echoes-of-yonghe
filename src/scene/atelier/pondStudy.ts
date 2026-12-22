import {detachGraphics} from "../graphics";
import * as T from "three";
import {Course,sizeFor} from "../../world/shoal";
import type {KoiRecord} from "../../types/sanctuary";
import {createSharedAtmosphereUniforms} from "../celShaders";
import {PortraitPlate} from "./portraitPlate";
import {KoiFishRig} from "./koi";
import garden from "../../assets/palace/pondStudy.webp?inline";

const pi=Math.PI;
const width=2.079,height=width/1.5;
const tilt=.578;
const vertex=`
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=vec4(position.xy,.997,1.);
  }
`;

const substrate=`
  varying vec2 st;
  uniform sampler2D bed;
  uniform float now;
  uniform float ready;
  void main(){
    vec2 p=st*vec2(29.,19.);
    float phase=.367*now;
    p+=.94*sin(p.yx*.68+phase)+.34*sin(p.xy*1.47-phase);
    float u=sin(p.x+1.4*sin(p.y+.831*phase)+phase)+sin(p.y+.91*sin(p.x+.916*phase)-phase*1.22);
    u+=.48*sin(1.88*p.y-2.36*p.x+.61*phase)+.35*sin(1.91*p.x+1.543*p.y-1.392*phase);
    float glints=pow(max(0.,1.-abs(.56*u)),6.);
    float ripple=.26+.5*sin(.36*p.y+phase*.82)+.52*sin(.572*p.x-.473*p.y-phase*.56);
    vec3 rock=mix(vec3(.011,.148,.118),texture2D(bed,st).rgb,ready);
    rock+=vec3(.028,.046,.029)*glints*smoothstep(.11,1.31,ripple);
    rock*=.907+.106*sin(.198*p.x+.228*p.y+.713*phase);
    gl_FragColor=vec4(rock,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const surface=`
  varying vec2 st;
  uniform vec3 stroke;
  uniform vec3 breath;
  uniform float now;
  vec2 ring(vec3 where){
    float life=now-where.z;
    vec2 v=(st-where.xy)*vec2(1.5,1.102);
    float d=length(v);
    float x=d-.34*life-.032;
    float k=1.-smoothstep(0.,1.27,life);
    float y=sin(x*120.);
    float value=k*smoothstep(-.166,-.001,x)*(1.-smoothstep(-.004,.047,x));
    float light=pow(max(.0,y),5.)+.61*pow(max(.0,-y),4.);
    return value*vec2(.173+.827*light,step(.0,y));
  }
  void main(){
    vec2 rip=ring(stroke)+ring(breath);
    vec3 colour=mix(vec3(.02,.13,.127),vec3(.86,1.,.787),min(1.,rip.y*1.95));
    gl_FragColor=vec4(colour,.639*min(1.,rip.x));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Same model, scale, pigmentation and articulated fins as the free swimmers.
// The portrait never receives text from the journal, including the fish's name.
export class PondStudy{
  private readonly plate=new PortraitPlate();
  private readonly scene=new T.Scene();
  private readonly camera=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,.05,8);
  private readonly atmosphere=createSharedAtmosphereUniforms();
  private readonly stroke=new T.Vector3(0,0,-50);
  private readonly breath=new T.Vector3(0,0,-50);
  private readonly nibs=new T.InstancedMesh(new T.SphereGeometry(.0155,10,7),new T.MeshStandardMaterial({color:0xefad56,roughness:.69}),9);
  private readonly grains=new T.Object3D();
  private readonly ready={value:0};
  private readonly map=new T.TextureLoader().load(garden,()=>{this.ready.value=1;this.last=-1});
  private readonly plane=new T.PlaneGeometry(2,2);
  private readonly stones=new T.ShaderMaterial({
    uniforms:{bed:{value:this.map},now:this.atmosphere.uTime,ready:this.ready},
    depthWrite:false,depthTest:false,vertexShader:vertex,fragmentShader:substrate,
  });
  private readonly waves=new T.ShaderMaterial({
    uniforms:{now:this.atmosphere.uTime,stroke:{value:this.stroke},breath:{value:this.breath}},
    depthWrite:false,depthTest:false,transparent:true,vertexShader:vertex,fragmentShader:surface,
  });
  private readonly school=new Map<number,KoiFishRig>();
  private selected?:KoiFishRig;
  private motion=new Course(0);
  private canvas:HTMLCanvasElement|null=null;
  private last=-1;
  private time=0;
  private settle=0;
  private food=-50;
  private index=-1;
  private side=-1;
  private angle=0;
  private crest=0;
  private bite=new T.Vector3();
  private float=new T.Vector3();
  private turn=new T.Euler();
  private stride=0;
  private peck=false;
  private scale=1;

  constructor(){
    this.map.colorSpace=T.SRGBColorSpace;
    const bottom=new T.Mesh(this.plane,this.stones);
    bottom.frustumCulled=false;bottom.renderOrder=-10;
    const lens=new T.Mesh(this.plane,this.waves);
    lens.frustumCulled=false;lens.renderOrder=9;
    this.camera.position.set(0,4*Math.cos(tilt),4*Math.sin(tilt));
    this.camera.lookAt(0,0,0);
    const key=new T.DirectionalLight(0xffe1ac,2.55);
    key.position.set(-2,4,-1);
    this.nibs.frustumCulled=false;
    this.nibs.visible=false;
    this.scene.add(bottom,lens,this.nibs,key,new T.HemisphereLight(0xfff7da,0x497779,1.66));
  }

  show(canvas:HTMLCanvasElement,index:number,record:Pick<KoiRecord,"variety"|"size">){
    const change=this.index!==index||this.canvas!==canvas;
    this.last=-1;
    this.scale=1.138+(sizeFor(record.size)-1)*.56;
    if(!change)return;
    if(this.selected)this.scene.remove(this.selected.group);
    this.canvas=canvas;this.index=index;
    this.motion=new Course(index);
    this.selected=this.school.get(index);
    if(!this.selected){
      this.selected=new KoiFishRig(record.variety,this.atmosphere,index);
      this.school.set(index,this.selected);
    }
    this.angle=this.crest=0;this.settle=0;this.food=-50;this.peck=false;
    this.breath.z=this.stroke.z=-50;
    this.side=index%2?1:-1;this.stride=0;
    this.scene.add(this.selected.group);
  }

  disturb(u:number,v:number){
    this.stroke.set(u,1-v,this.time);
    this.angle=(v-.5)*-1.18;
    this.crest=(u-.5)*.23;
    this.last=-1;
  }

  serve(){
    if(!this.canvas)return;
    this.food=this.time;
    this.peck=true;
    this.bite.set(this.side*.431*this.scale,.094,.217);
    this.project(this.stroke,this.bite);this.last=-1;
  }

  private project(ring:T.Vector3,p:T.Vector3){
    this.float.copy(p).project(this.camera);
    ring.set(.5+this.float.x*.5,.5+this.float.y*.5,this.time);
  }

  draw(renderer:T.WebGLRenderer,t:number,reduced:boolean){
    const c=this.canvas;
    if(!c||!this.selected)return;
    if(!c.isConnected){this.release();return}
    const first=this.last<0;
    const elapsed=t-this.last;
    if(!first&&elapsed<(reduced?.35:.029))return;
    const dt=first?1/60:Math.min(elapsed,.079);
    this.last=t;
    this.time+=reduced&&!first?.35:dt;
    const g=this.selected.group,m=this.motion;
    this.atmosphere.uTime.value=reduced?0:this.time;
    const age=this.time-this.food;
    const energy=Math.min(1,Math.max(0,1-Math.abs(age-.79)/.84));
    const feeding=reduced?0:energy;
    this.settle=Math.min(1,this.settle+dt*1.94);
    this.angle*=Math.exp(-dt*1.53);
    this.crest*=Math.exp(-dt*1.69);
    const phase=reduced?.56:this.time+this.index*2.27;
    this.stride+=dt*(3.73+energy*3.69);
    m.yaw=this.side*(1.196+.153*Math.sin(phase*.836)+(reduced?0:this.angle));
    m.yaw=T.MathUtils.lerp(m.yaw,this.side*1.192,feeding);
    m.bend=.599*Math.cos(phase*1.94)+this.angle;
    m.beat=reduced?1.387:this.stride+this.index*1.2;
    m.roll=.095*Math.cos(phase*1.32);
    m.lean=-.094-.181*feeding;
    m.flow=.68+energy*.57;
    m.x=this.side*(.046+.059*Math.sin(phase*.734)+.028*feeding)+(reduced?0:this.crest);
    m.y=-.127+.139*feeding+.014*Math.sin(phase*.987);
    m.z=.023+.064*Math.cos(phase*.822);
    if(!reduced)m.x-=this.side*.185*(1-this.settle)**3;
    g.scale.setScalar(this.scale);
    this.selected.animate(m,reduced?0:1);
    if(this.peck&&age>.66){
      this.peck=false;
      this.project(this.breath,this.bite);
    }
    this.nibs.visible=age<1.343;
    if(this.nibs.visible){
      this.float.set(0,-.022,.433).applyEuler(this.turn.set(m.lean,m.yaw,0,"YXZ")).multiplyScalar(this.scale).add(g.position);
      const o=this.grains;
      for(let i=0;i<this.nibs.count;i++){
        const a=i*2.39996,d=.041+.021*i;
        const ease=T.MathUtils.smoothstep(age,.186+.05*i,.521+.092*i);
        o.position.copy(this.bite);
        o.position.x+=d*Math.cos(a);
        o.position.z+=d*Math.sin(a);
        o.position.y+=.017*Math.cos(5*age+i)+.532*(1-Math.min(1,age*3.81)**2);
        o.position.lerp(this.float,ease);
        o.scale.setScalar((1-ease**3)*(1+.17*Math.cos(i)));
        o.updateMatrix();this.nibs.setMatrixAt(i,o.matrix);
      }
      this.nibs.instanceMatrix.needsUpdate=true;
    }
    this.plate.draw(renderer,this.scene,this.camera,c);
    if(this.ready.value===1&&!c.hasAttribute("data-lit"))c.setAttribute("data-lit","");
  }

  release(){
    this.canvas=null;this.plate.release();this.last=-1;
  }
  detachGraphics(){
    detachGraphics(this.scene);
    this.plate.detachGraphics();
    for(const fish of this.school.values())detachGraphics(fish.group);
    this.last=-1;
  }
  dispose(){
    this.release();this.plate.dispose();
    for(const fish of this.school.values())fish.dispose();
    this.map.dispose();this.plane.dispose();this.stones.dispose();this.waves.dispose();
    this.nibs.geometry.dispose();this.nibs.material.dispose();this.nibs.dispose();
  }
}
