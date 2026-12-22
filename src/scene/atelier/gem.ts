import * as T from "three";
import type {Studio} from "./studio";

export const stone={
  sandal:0, china:1, jade:2, obsidian:3, vermeil:4, aqua:5, jasper:6, amber:7, turquoise:8,
} as const;
export type Mineral=typeof stone[keyof typeof stone];
export interface Specimen {
  cut:Mineral;
  tint:string;
  seed:number;
  rim?:number;
}

// The light boxes are reflections of lattice windows and warm lanterns in
// the hall. Sample in world space while figuring in the stone's own frame,
// so turning a bead changes its grain without rolling the windows along.
const vertex=`
  attribute vec4 finish;
  varying vec4 sampleId;
  varying vec3 local,view,normalW,hue;
  void main(){
    vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
    normalW=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
    hue=instanceColor;
    local=position;
    view=cameraPosition-p.xyz;
    sampleId=finish;
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`;

const fragment=`
  varying vec4 sampleId;
  varying vec3 local,view,normalW,hue;
  float speck(vec3 x){
    vec3 p=fract(x*.1031);
    p+=dot(p,p.zxy+31.32);
    return fract((p.x+p.z)*p.y);
  }
  float cloud(vec3 x){
    vec3 i=floor(x),d=fract(x);
    d=d*d*(3.-d*2.);
    return mix(
      mix(mix(speck(i),speck(i+vec3(1,0,0)),d.x),
          mix(speck(i+vec3(0,1,0)),speck(i+vec3(1,1,0)),d.x),d.y),
      mix(mix(speck(i+vec3(0,0,1)),speck(i+vec3(1,0,1)),d.x),
          mix(speck(i+vec3(0,1,1)),speck(i+vec3(1,1,1)),d.x),d.y),d.z);
  }
  float windowLight(vec3 r,vec3 w){
    vec3 t=normalize(cross(w,vec3(0,1,0)));
    vec2 p=vec2(dot(t,r),dot(cross(w,t),r));
    vec2 d=abs(p);
    float shape=(1.-smoothstep(.267,.34,d.x))*(1.-smoothstep(.304,.41,d.y))*step(0.,dot(r,w));
    vec2 fine=abs(fract(p*vec2(5.,4.)+.5)-.5);
    return shape*(.25+.75*smoothstep(.043,.141,min(fine.x,fine.y)));
  }
  float spot(vec3 r,vec3 source,float sharp){
    return pow(max(0.,dot(r,normalize(source))),sharp);
  }
  void main(){
    vec3 n=normalize(normalW),v=normalize(view),r=reflect(-v,n),a=normalize(local);
    vec3 col=hue;
    float id=sampleId.x,z=sampleId.y,mark=sampleId.z;
    float pearl=sampleId.w;
    float cosV=clamp(dot(n,v),0.,1.);
    float edge=pow(1.-cosV,3.);
    float w=windowLight(r,normalize(vec3(-.65,.69,-.327)));
    float lantern=spot(r,vec3(.52,.7,.45),27.)+.8*spot(r,vec3(.52,.7,.45),174.);
    float u=dot(n,normalize(vec3(-.55,.84,-.47)));
    float fill=clamp(n.y*.5+.5,.0,1.);
    float key=.21+max(0.,u)*.76+fill*.388;
    float ao=smoothstep(-1.,.046,n.y)*.78+.22;
    float rough=.68,ice=.0;
    vec3 gold=vec3(1.,.581,.127);
    vec3 cool=vec3(.8,.931,1.);
    vec3 p=a+z*3.741;
    float b=cloud(p*2.31),d=cloud(p*8.3);
    float inclusions=speck(floor(p*51.));
    float grain=smoothstep(.994,1.,inclusions);
    float line=0.;
    if(id<.5){
      vec2 q=a.xz+vec2(.801-z*.3,-1.272+z*.7);
      float phase=length(q)*48.+b*3.67+.43*d+a.y*5.;
      float rings=.52*sin(phase)+.25*cos(2.1*phase)+.11*sin(5.*phase);
      float stria=cloud(p*vec3(19.,2.,19.));
      col*=.72+.292*rings+.417*b+.272*(stria-.5);
      col+=gold*pow(max(0.,stria),12.)*.16;
      rough=.296;
    }else if(id<1.5){
      col*=.817+.113*b+.118*d;
      col*=mix(vec3(1.),vec3(.94,.652,.391),smoothstep(.65,.842,b));
      col*=1.-.32*smoothstep(.954,.979,inclusions)*smoothstep(.58,.8,d);
      rough=.488;
      ice=.233;
    }else if(id<2.5||id>4.5){
      float vein=cloud(p*.973+vec3(b,d,b)*.352);
      float fracture=1.-smoothstep(.004,.035,abs(.46-vein));
      col*=.421+1.19*vein+.34*b;
      if(id>7.5){
        col=mix(col,vec3(.113,.063,.031),.78*fracture);
        ice=.183;
      }else{
        col+=sqrt(col)*(.051*fracture+.075*smoothstep(.633,.77,d));
        ice=id>5.5&&id<6.5?.426:.603;
      }
      rough=.811;
    }else if(id<3.5){
      float catEye=pow(max(0.,1.-abs(a.x*.81+a.y*.28-.234*(b-.4))),6.);
      col+=gold*(catEye*(.012+.085*inclusions)*(.72+.42*d)+grain*.47);
      rough=.91;
    }
    float t=abs(a.y);
    float ornate=abs(t-.691);
    float incised=max(1.-smoothstep(.018,.043,ornate),smoothstep(.884,.913,t));
    float metal=id>3.5&&id<4.5?1.:incised*mark;
    if(mark>.9){
      float l=atan(a.z,a.x)*7.+.179;
      float petals=abs(t-.294-.226*cos(l));
      line=1.-smoothstep(.022,.05,petals);
      metal=max(metal,line);
    }
    float through=pow(clamp(.5-.57*u,.0,1.),2.7);
    vec3 lit=col*key+ice*(sqrt(col)*.38+col*.71)*through+
      ice*col*(1.-cosV)*.325;
    vec3 alloy=gold*(.172+.388*key+1.23*smoothstep(-.18,.0,r.y)*(1.-smoothstep(.11,.3,r.y))
      +.6*spot(r,vec3(.66,.4,-.3),6.));
    lit=mix(lit,alloy,metal);
    lit+=mix(cool,gold,metal)*(
            w*rough*.84+spot(r,vec3(-.53,.87,-.375),79.)*rough*1.63+
            .053*rough*spot(r,vec3(-.53,.87,-.375),3.)+
            smoothstep(-.093,.12,-r.y)*(1.-smoothstep(.12,.36,-r.y))*.071*rough+
            edge*(.11+.23*rough));
    lit+=mix(vec3(1.,.64,.34),gold,metal)*lantern*.42*rough;
    lit*=ao*(1.-.566*smoothstep(.895,1.,t));
    lit+=pearl*(edge*1.04+.236)*gold;
    gl_FragColor=vec4(lit,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// A single draw contains the full sequence, even when every piece uses a
// different type of stone. The shader only runs on the visible surfaces.
export function jewels(studio:Pick<Studio,"track">,parent:T.Group,n:number,name:string,sides=28){
  const material=studio.track(new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment}));
  const geometry=studio.track(new T.SphereGeometry(1,sides,Math.ceil(sides*.69)));
  const finish=new T.InstancedBufferAttribute(new Float32Array(4*n),4);
  finish.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("finish",finish);
  const mesh=studio.track(new T.InstancedMesh(geometry,material,n));
  mesh.name=name;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);
  const color=new T.Color();
  const set=(i:number,m:Specimen)=>{
    mesh.setColorAt(i,color.set(m.tint));
    finish.setXYZW(i,m.cut,m.seed,m.rim||0,0);
  };
  const update=(dye=false)=>{
    if(dye&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.instanceMatrix.needsUpdate=true;
    finish.needsUpdate=true;
  };
  return {mesh,finish,set,update};
}
