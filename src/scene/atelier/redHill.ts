import * as T from "three";
import woodcut from "../../assets/palace/redSandal.webp?inline";
import {HILL_H as H,HILL_W as W,HILL_SCALE as S,scenes} from "../../rituals/lanternHill";
import {CARVED_HILL} from "../../world/northPlan";
import {Model,Studio,white} from "./studio";
import {type P,tau} from "./carver";
import {PortraitPlate} from "./portraitPlate";
import {luohan} from "./luohan";
import {hillSymbols} from "./hillSymbols";
import {mountainVisitors,rockDepth,type Pilgrim} from "./sandalwood";

// Inlaid metal responds to the visitor's lamp and to the two paper
// lanterns beside the carving. Coordinates here are in the drawing's
// space, including the non-uniform depth along the face of the mountain.
const vertex=`
  attribute vec3 surface;
  varying vec3 p,n,eye,dye,uvk;
  void main(){
    vec4 q=vec4(position,1.);
    vec3 normalHere=normal;
    dye=color;
    uvk=surface;
    #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      normalHere=normalize(mat3(instanceMatrix)*normalHere);
      #ifdef USE_INSTANCING_COLOR
        dye*=mix(instanceColor,vec3(1.),step(.5,surface.z));
      #endif
    #endif
    p=q.xyz;
    n=normalHere;
    vec4 v=modelViewMatrix*q;
    eye=normalize(-v.xyz*mat3(modelViewMatrix));
    gl_Position=projectionMatrix*v;
  }
`;
const fragment=`
  uniform sampler2D carving,shade;
  uniform vec3 flame;
  uniform float light,twilight,tide;
  varying vec3 p,n,eye,dye,uvk;
  float sat(float a){return clamp(a,0.,1.);}
  float bell(float x,float d){return exp2(-x*x*d);}
  float tannin(vec3 c){return dot(c,vec3(.28,.56,.16));}
  float glean(vec3 d,vec3 norm,vec3 view,float r){
    float q=sat(dot(norm,normalize(d+view)));
    return pow(q,r);
  }
  float goldDust(vec2 uv){
    vec3 p3=fract(uv.xyx*vec3(.1198,.1322,.1375));
    p3+=dot(p3,p3.yzx+43.11);
    return fract((p3.x+p3.y)*p3.z);
  }
  void main(){
    vec3 norm=normalize(n);
    vec3 view=normalize(eye);
    if(!gl_FrontFacing)norm=-norm;
    vec3 torch=flame-p;
    float size=flame.z-76.;
    float power=light*(.862+.028*sin(tide*3.7)+.019*sin(tide*5.8+.116));
    float lamp=power*pow(1.+dot(torch.xy,torch.xy)/(size*size),-1.75);
    vec3 ray=normalize(torch);
    vec3 key=normalize(vec3(-.57,.73,.51));
    vec3 rim=normalize(vec3(.66,.34,.637));
    vec2 uv=vec2(p.x/${W}.,1.-p.y/${H}.);
    float occlusion=texture2D(shade,uv).r;
    float noise=goldDust(floor(vec2(p.x-.246*p.y,p.y)*3.82));
    float grain=(noise-.49)*.126;
    float kind=uvk.z;
    bool metal=kind<.5;
    bool face=kind>1.5;
    vec3 c;
    vec3 fire=vec3(1.0,.719,.393);
    float edge=pow(1.-sat(dot(view,norm)),3.);
    float room=(1.-twilight*.29)*(1.-.43*light);
    float bounce=.327+.069*norm.y+.184*sat(dot(norm,rim));
    if(metal){
      float v=.458+.542*smoothstep(49.,73.,p.z);
      vec3 ref=reflect(-view,norm);
      float horizon=bell(ref.y-.237,.79e2);
      float strip=bell(ref.y-.464,95.)+bell(ref.y+.591,247.)*.42;
      float crossbar=.69+.31*cos(5.7*atan(ref.x,ref.z));
      float window=pow(.15+.85*abs(cos(4.63*atan(ref.x,ref.z))),2.);
      float skyLight=.241+.221*ref.y+1.17*horizon*window;
      float sun=sat(dot(norm,key));
      float bounceLight=bounce+.104*sat(dot(-norm,key));
      vec3 env=vec3(.957,.833,.656)*(bounceLight*.317+.216*sun+skyLight*.541+strip*crossbar*.692);
      env+=vec3(1.1,.882,.661)*(.367*glean(key,norm,view,12.)+1.34*glean(key,norm,view,94.));
      env+=vec3(.96,.821,.774)*(.337*glean(rim,norm,view,14.)+.58*glean(rim,norm,view,83.));
      env+=vec3(.958,.794,.54)*.19*edge;
      vec3 metalDust=mix(dye,dye*vec3(.83,.96,.907),(.411+.43*sin(.53*p.y+.14*p.x))*noise);
      float narrow=glean(ray,norm,view,53.);
      float wax=.177+.391*sat(dot(norm,ray))+.248*glean(ray,norm,view,6.)+1.61*narrow;
      wax+=.562*strip*crossbar+.764*horizon*window;
      c=metalDust*(env*room*(1.+grain)+lamp*fire*wax);
      c+=(.071*room*(sun+edge)+lamp*.384*narrow)*sqrt(max(vec3(0.),dye))*vec3(1.,.833,.543);
      float micro=.94+.048*sin(p.x*3.542+p.z*2.18)*sin(p.y*2.461+p.z*5.184)+.071*noise;
      c*=micro*v*(.811+.189*occlusion)*(.932+.156*norm.y);
      c=c/(1.+c*.188);
    }else{
      vec3 raw=texture2D(carving,uv).rgb;
      vec3 timber=mix(vec3(.239,.083,.043),raw,.376)*dye;
      float spec=glean(key,norm,view,27.)+.62*glean(rim,norm,view,24.);
      float glow=glean(ray,norm,view,24.);
      if(face){
        float value=tannin(raw);
        float lip=clamp(5.2*(dFdx(value)+dFdy(value)),-1.,1.);
        timber=raw*vec3(.86,.677,.551)*(1.+lip*.068);
        float distribution=.754+.246*sat(dot(key,norm));
        float finish=.107+.78*smoothstep(.012,.32,value);
        c=timber*(distribution*room+.063+grain+lamp*fire*(.832+1.064*sat(dot(ray,norm))));
        c+=vec3(.18,.104,.049)*finish*(spec*room*.137+.324*lamp*glow);
        c*=.163+.837*occlusion;
      }else{
        float bands=.883+.097*cos(.314*p.x+1.46*p.y+.196*p.z)+grain;
        float hollow=0.;
        #ifdef USE_INSTANCING
          hollow=bell(uvk.y-.87,63.)*bell(uvk.x-.5,52.);
        #else
          vec3 local=vec3(uvk.x,uvk.y,p.z-78.);
          if(kind<1.09)hollow=bell(abs(local.x)-37.,.0033)*bell(local.z,.006)+.8*bell(local.x,.015)*bell(local.z-9.,.017);
          else if(kind<1.18)hollow=bell(local.x,.0027)*bell(local.z,.005)+.82*bell(local.x+43.,.012)*bell(local.z-8.,.011)+bell(local.x-56.,.0063)*bell(local.z,.008);
          else if(kind<1.28)hollow=.78*bell(local.x,.00031)*bell(local.z,.0031);
          else if(kind<1.38)hollow=bell(local.x+28.,.0033)*bell(local.z,.0054)+.81*bell(local.x-26.,.0071)*bell(local.z,.006);
          else hollow=.78*bell(local.x,.00037)*bell(local.z,.004);
        #endif
        bands*=.917-.672*sat(hollow);
        c=timber*bands*(.688+.312*occlusion);
        c*=((bounce+.339*sat(dot(norm,key)))*room+fire*lamp*(.63+.97*sat(dot(ray,norm))));
        c+=vec3(.078,.033,.017)*(.584*spec*room+lamp*glow*.712);
      }
    }
    gl_FragColor=vec4(max(vec3(.0001),c),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const alloys=["#ffcd67","#e0edfb","#de9567","#a6b6c3","#f2ece4"].map(c=>new T.Color(c));
const bronze=["#c4a678","#ded5c2","#b88151","#6f7377","#d0c3b6"].map(c=>new T.Color(c));
const ledge=1,rock=2;
function seat(g:Model,width:number,depth:number,h:number,seed:number,detail:boolean){
  const lip=detail?32:10;
  const offsets=[-.973,-.72,-.49,-.34,-.208,-.159,-.021,.088,.191,.222];
  const widths=[.342,.678,.698,.824,.976,1.011,1,.976,.875,.042];
  const lengths=[.72,.777,.858,.91,.928,.977,1,1,.984,.116];
  g.patch(lip,9,white,detail?ledge+(seed-10)*.1:ledge,(u,v,i,j)=>{
    const a=(u-.5)*tau;
    const twist=Math.cos(4*a+seed)*.055+.042*Math.cos(7*a-seed)+.034*Math.sin(13*a+seed);
    const front=lengths[j]*depth;
    const x=Math.sin(a)*width*(widths[j]+twist*.783);
    const y=h*(offsets[j]+twist*(1.537-1.528*v))*(detail&&j>=7?.51:1);
    const z=front*Math.cos(a)-.635*depth+twist*.69*depth;
    return [x,y,z,.756+.259*v-.265*Math.cos(7*a)+.43*twist,detail?x:u,detail?y:v];
  },true);
  if(!detail)return;
  for(let k=-5;k<=5;k++){
    const v=(k+.31*Math.sin(seed+k))/6;
    const path:P[]=Array.from({length:6},(_,i)=>{
      const t=i/5;
      return [v*width*(.452+.473*t)+3.14*Math.cos(t*5-seed),h*(-1.18+1.221*t),
        -.634*depth+depth*(.665+.344*t)*Math.sqrt(1-v*v*.822)];
    });
    g.line("#e1a495",path,[.065,5.812,6.136,3.239,2.89,.021],1.41,7,2);
  }
}

// Bake contact shade behind each ledge, with separate impressions for
// the head and folded knees. Sampling stays independent of frame rate.
function recesses(people:Pilgrim[]){
  const w=W/2,h=H/2,data=new Uint8Array(w*h).fill(255);
  const smudge=(x:number,y:number,a:number,b:number,k:number)=>{
    const y0=Math.max(0,Math.floor((y-b)*.5)),y1=Math.min(h,Math.ceil((y+b)*.5));
    const x0=Math.max(0,Math.floor((x-a)*.5)),x1=Math.min(w,Math.ceil((x+a)*.5));
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
      const d=Math.max(0,1-((2*i-x)/a)**2-((2*j-y)/b)**2);
      data[j*w+i]*=1-k*d*d;
    }
  };
  for(const {x,y,size:m} of people){
    smudge(x+.073*m,y-.319*m,.79*m,.927*m,.909);
    smudge(x+.068*m,y-.729*m,.376*m,.48*m,.714);
    smudge(x+.134*m,y+.026*m,.827*m,.417*m,.894);
  }
  for(const a of scenes){
    smudge(a.x+3,a.y-.24*a.h,.721*a.w,.584*a.h,.907);
    smudge(a.x,a.y,.631*a.w,37,.942);
  }
  const texture=new T.DataTexture(data,w,h,T.RedFormat);
  texture.generateMipmaps=true;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipMapLinearFilter;
  texture.needsUpdate=true;return texture;
}

function alluvium(g:Model){
  g.patch(212,283,white,rock,(u,v)=>[u*W,v*H,rockDepth(W*u,H*(1-v)),1,u,1-v]);
}
function bronzeFigurine(g:Model,p:Pilgrim){
  const first=g.tint.length,dye=alloys[p.metal];
  g.place([p.x,H-p.y,p.depth],p.yaw,()=>luohan(g,p.stance),p.size*.01);
  for(let j=first;j<g.tint.length;j+=3){
    g.tint[j]*=dye.r;g.tint[j+1]*=dye.g;g.tint[j+2]*=dye.b;
  }
}

// The near study and the normal walk share these objects, including the
// instanced residents. Their local positive Z faces the rear passage.
export class RosewoodMountain{
  readonly root=new T.Group();
  readonly lamp=new T.Vector3(.5*W,.5*H,373);
  private readonly beam={value:0};
  private readonly evening={value:0};
  private readonly clock={value:0};
  studying=false;
  constructor(studio:Studio){
    const visitors=mountainVisitors(),{root}=this;
    root.name="Five hundred figures on a mountain";
    root.position.set(CARVED_HILL.x+.5*W*S,CARVED_HILL.y,CARVED_HILL.z);
    root.rotation.y=Math.PI;root.scale.setScalar(S);
    const grain=studio.painting(woodcut);
    grain.colorSpace=T.SRGBColorSpace;grain.flipY=false;grain.anisotropy=4;
    const matt=studio.track(recesses(visitors));
    const bronzeWork=studio.track(new T.ShaderMaterial({
      name:"Sandalwood and five metals",vertexColors:true,side:T.DoubleSide,
      uniforms:{carving:{value:grain},shade:{value:matt},flame:{value:this.lamp},
        light:this.beam,twilight:this.evening,tide:this.clock},
      vertexShader:vertex,fragmentShader:fragment
    }));
    const add=(name:string,g:Model)=>{
      const object=new T.Mesh(studio.track(g.geometry(true)),bronzeWork);
      object.name=name;root.add(object);
    };
    const wood=new Model();alluvium(wood);
    add("The carved cliffs",wood);
    for(let i=0;i<6;i++){
      const crowd=visitors.filter(f=>f.scene<0&&f.stance===i);
      const cast=new Model();
      luohan(cast,i,false);
      seat(cast,51,118,37,i,false);
      const mesh=studio.track(new T.InstancedMesh(studio.track(cast.geometry(true)),bronzeWork,crowd.length));
      mesh.name="A gathering on the mountain / "+i;
      const m=new T.Matrix4();
      for(const [j,p] of crowd.entries()){
        m.makeRotationY(p.yaw).scale(new T.Vector3().setScalar(p.size/100)).setPosition(p.x,H-p.y,p.depth);
        mesh.setMatrixAt(j,m);
        mesh.setColorAt(j,bronze[p.metal]);
      }
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
    for(const [i,s] of scenes.entries()){
      const m=new Model();
      for(const person of visitors)if(person.scene===i)bronzeFigurine(m,person);
      m.place([s.x,H-s.y,78],0,()=>{
        hillSymbols(m,i);
        seat(m,s.w*[.451,.503,.458,.448,.419][i],84,i===2||i===4?31:25,10+i,true);
      });
      add("A story in miniature / "+s.name,m);
    }
    studio.root.add(root);
    root.visible=false;
    studio.onMove((t,air,x,z)=>{
      root.visible=this.studying||(z<CARVED_HILL.z+2.14&&z>CARVED_HILL.z-6.5&&Math.abs(x)<12.51);
      this.evening.value=studio.workshop.afterglow;
      this.clock.value=t*air;
    });
  }
  illuminate(x:number,y:number,radius:number,strength:number){
    this.lamp.set(x,H-y,radius+76);
    this.beam.value=strength;
  }
  // Isolate the sculpture for a keepsake. Closed captions, nearby
  // visitors and any personal content stay out of the off-screen pass.
  prints(renderer:T.WebGLRenderer,indices:number[]){
    const plate=new PortraitPlate();
    const cam=new T.PerspectiveCamera(34,1,.027,7);
    const aim=new T.Vector3();
    const light=this.lamp.clone(),power=this.beam.value,menu=this.root.visible;
    const day=this.evening.value,t=this.clock.value;
    this.evening.value=0;this.clock.value=0;
    this.root.visible=true;
    try{
      return indices.map(index=>{
        const image=document.createElement("canvas");
        const s=scenes[index],x=s?s.x:W*.5,y=s?s.y-s.h*(index===3?.321:.409):H*.5;
        image.width=s?1176:1200;image.height=s?784:1600;
        cam.aspect=image.width/image.height;
        const h=s?Math.max(s.h*1.059,s.w*1.197/cam.aspect):H*.973;
        const d=h*S*.5/Math.tan(cam.fov*Math.PI/360);
        const drift=s?[.089,-.131,-.129,.136,.097][index]:0;
        const p=s?.046:0;
        aim.set(CARVED_HILL.x+(W*.5-x)*S,CARVED_HILL.y+(H-y)*S,CARVED_HILL.z-S*(s?78:29));
        cam.position.set(-Math.sin(drift)*Math.cos(p),Math.sin(p),-Math.cos(drift)*Math.cos(p))
          .multiplyScalar(d).add(aim);
        cam.far=d+1.636;
        cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld();
        this.illuminate(x,y,s?137:690,s?.753:.247);
        plate.expose(renderer,this.root,cam,image);
        return image;
      });
    }finally{
      this.root.visible=menu;this.lamp.copy(light);this.beam.value=power;
      this.evening.value=day;this.clock.value=t;
      plate.dispose();
    }
  }
  close(){
    this.studying=false;
    this.beam.value=0;
  }
}
