import * as T from "three";
import type {KoiVariety} from "../../types/sanctuary";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {type Course} from "../../world/shoal";
import {Model,pair,white} from "./studio";
import {type P,tau} from "./carver";
const pi=Math.PI;
const colours:Record<KoiVariety,number>={kohaku:0,sanke:1,ogon:2,showa:3};

export function carp(){
  const g=new Model();
  // Sections run from the caudal peduncle to the mouth. The seam follows
  // the belly. The eye sockets and gill line stay in front of the scales.
  const shape=[
    [-.391,.021,.052,.016],[-.346,.033,.057,.012],[-.273,.049,.071,.019],
    [-.156,.083,.099,.018],[-.065,.105,.119,.012],[.044,.117,.136,.013],
    [.148,.124,.142,.011],[.215,.119,.134,.004],[.293,.106,.104,-.004],
    [.351,.081,.075,-.017],[.394,.059,.049,-.022],[.427,.032,.028,-.029],[.438,.001,.002,-.03],
  ];
  const spline=new T.CatmullRomCurve3(shape.map(([z,w,h])=>new T.Vector3(z,w,h)));
  const offset=new T.CatmullRomCurve3(shape.map(([z,,,y])=>new T.Vector3(z,y,0)));
  const rings=38;
  const sample=spline.getPoints(rings),spine=offset.getPoints(rings);
  g.patch(32,rings,white,0,(u,v,i,j)=>{
    const {x:z,y:w,z:h}=sample[j],a=(u-.5)*tau;
    return [Math.sin(a)*w,Math.cos(a)*h+spine[j].y,z,.73+.27*Math.cos(a),u,(z+.391)/.829];
  },true);
  for(const s of pair){
    g.dome("#edbc73",[.088*s,.028,.312],[.0235,.023,.029],1,12,8);
    g.dome("#181f28",[.098*s,.036,.314],[.017,.018,.019],1,12,7);
    g.dome("#fffef9",[.1*s,.05,.317],[.006,.005,.005],1,6,4);
    g.line("#d79664",[[.065*s,.087,.258],[.104*s,.05,.243],[.119*s,-.008,.207],
      [.106*s,-.059,.246],[.065*s,-.083,.279]],[.001,.002,.003,.002,.001],1,4,2);
    for(let i=0;i<2;i++){
      g.line(i?"#f1c08b":"#ffead3",[[.026*s,-.032,.425],[.05*s,-.036,.432],
        [(.067+.017*i)*s,-.051,.4],[.079*s,-.069,.389-.052*i]],
        [.005,.0048,.003,.0004],1,5,3);
    }
    // Swept pectorals and smaller paired ventral fins, mobile at the roots.
    for(let j=0;j<2;j++){
      const w=j?.081:.161,z=j?-.087:.174;
      g.patch(18,9,"#fff9eb",2,(u,v)=>{
        const phi=u*pi,reach=(.26+.77*Math.sin(pi*(.831*u+.05))**.671);
        const d=w*reach*v;
        return [s*((j?.059:.091)+d*(.561+.658*Math.cos(1.65*u))) ,
          (j?-.071:-.021)+.045*v*v-.03*v+.009*Math.sin(phi),
          z-.039*u-d*(.097+1.36*Math.sin(phi*.414)),1-.311*v,u,v];
      },false,s<0);
    }
    // The caudal membrane is continuous through its central fork.
    // Rays fan toward the two lobes. Never leave daylight at their roots.
    g.patch(28,14,"#fff1d8",3,(u,v)=>{
      const tip=Math.sin(pi*.684*u)**1.58;
      const reach=.193+.082*tip+.017*u-.019*u**4;
      const flute=.0019*Math.cos(12*pi*u)*v;
      return [s*u*v**1.48*(.006+.002*u)+.008*v*v+flute,.014+s*u*(.034+(.109+.045*tip)*v)+.009*v,
        -.337-v*reach+.0041*Math.sin(37.7*u)*v**3,1-.117*v,u,v];
    },false,s>0);
  }
  g.patch(24,5,"#ffe4c9",4,(u,v)=>{
    const z=.154-.448*u;
    const h=.129-.084*u**1.9;
    return [-.039*v*v,h+v*(.104*Math.sin(pi*u)**.57*(1.12-.722*u)+.018),z-.045*v,1,u,v];
  });
  g.dome("#e6a47c",[0,-.033,.425],[.046,.019,.023],5,13,7);
  g.dome("#633624",[0,-.03,.441],[.026,.008,.007],5,11,5);
  return g.geometry();
}

const vertex=`
  attribute vec3 surface;
  attribute vec3 color;
  varying vec3 shape;
  varying vec3 tint;
  varying vec3 world;
  varying vec3 axis;
  uniform float beat;
  uniform float bend;
  uniform float rush;
  void main(){
    vec3 p=position;
    shape=surface;
    tint=color;
    float section=clamp((.342-p.z)*1.019,0.,1.);
    float amp=.124+.036*rush;
    float phase=beat-section*4.637;
    float curvature=amp*sin(phase)+.149*bend;
    float travel=section*section*curvature;
    float slope=2.*section*curvature-amp*4.637*section*section*cos(phase);
    // Bending is continuous across the body, dorsal and forked tail.
    float c=inversesqrt(1.+slope*slope);
    p.x+=travel+(c-1.)*p.x+.017*sin(beat+1.864);
    p.z+=slope*position.x*c+.526*travel*travel;
    if(surface.z==3.){
      float flutter=sin(beat-3.418-1.771*surface.y);
      p.x+=.035*flutter*surface.y*surface.y;
      p.y+=.009*cos(beat-2.3)*surface.y;
    }
    if(surface.z==2.){
      p.y+=.072*surface.y*(sin(beat*.61-.661*surface.x)-.227);
      p.z+=.046*surface.y*cos(beat*.61);
    }
    if(surface.z==5.)p.y+=position.y*.16*cos(beat*1.3);
    world=(modelMatrix*vec4(p,1.)).xyz;
    vec3 N=vec3(normal.x-normal.z*slope,normal.y,normal.z+slope*normal.x);
    axis=normalize(mat3(modelMatrix)*N);
    vec4 eye=viewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*eye;
  }
`;
const fragment=`
  varying vec3 shape;
  varying vec3 tint;
  varying vec3 world;
  varying vec3 axis;
  uniform float breed;
  uniform float time;
  uniform float variation;
  uniform vec3 weather;
  uniform vec3 mist;
  float dotMark(vec2 pt,vec2 centre,vec2 radius){
    float d=length((pt-centre)/radius);
    return 1.-smoothstep(.936,1.04,d);
  }
  void main(){
    float night=weather.z;
    float u=shape.x,v=shape.y,part=shape.z;
    vec3 pearl=vec3(1.275,1.222,1.023);
    vec3 saffron=vec3(1.541,.735,.058);
    vec3 red=vec3(1.293,.054,.014);
    vec3 black=vec3(.014,.027,.043);
    vec3 eye=normalize(cameraPosition-world);
    vec3 n=normalize(axis);
    float rim=1.-abs(dot(n,eye));
    vec3 coat=tint;
    float opacity=1.;
    float reflectance=.0;
    float sibling=step(8.8,variation);
    if(breed==2.){
      saffron=mix(saffron,vec3(1.637,.51,.034),sibling);
      if(variation>18.)saffron=vec3(1.724,.327,.028);
    }
    if(part<.5){
      vec2 a=vec2(u-.5,v);
      a.x+=.013*sin(36.*v+variation)+.012*sin(57.*v+.163);
      a.y+=.018*sin(57.*u+.629*variation)+.008*sin(106.*v+132.*u);
      float scarlet=dotMark(a,vec2(.019,.799),vec2(.153,.107))+
        dotMark(a,vec2(-.105,.572+.041*cos(variation)),vec2(.206,.169))+
        dotMark(a,vec2(.041,.437),vec2(.122,.083))+
        dotMark(a,vec2(.083,.249),vec2(.158,.107));
      float ink=dotMark(a,vec2(.146,.614),vec2(.109,.115))+
        dotMark(a,vec2(-.08,.38),vec2(.103,.087))+
        dotMark(a,vec2(-.151,.259),vec2(.143,.108))+
        dotMark(a,vec2(.019,.167),vec2(.129,.071));
      if(breed==0.&&sibling>.5){
        scarlet=dotMark(a,vec2(-.012,.814),vec2(.092,.097))+
          dotMark(a,vec2(.127,.531),vec2(.143,.106))+
          dotMark(a,vec2(-.115,.414),vec2(.106,.074))+
          dotMark(a,vec2(.006,.267),vec2(.074,.072));
        red=vec3(1.154,.029,.043);
      }
      if(breed==1.&&sibling>.5){
        scarlet*=smoothstep(.49,.57,v);
        ink+=dotMark(a,vec2(-.04,.714),vec2(.062,.064));
        pearl*=vec3(.935,.998,1.096);
      }
      if(breed==3.){
        ink+=dotMark(a,vec2(.034,.821),vec2(.108,.082))+.76*step(.202,abs(a.x));
        ink+=dotMark(a,vec2(-.146,.631),vec2(.112,.148));
        if(sibling>.5){
          ink*=smoothstep(.37,.543,v);
          scarlet*=1.-smoothstep(.52,.634,v);
          pearl*=vec3(.96,1.04,1.21);
        }
      }
      coat=mix(pearl,red,min(1.,scarlet));
      if(breed==1.||breed==3.)coat=mix(coat,black,min(1.,ink));
      if(breed==2.)coat=saffron*mix(1.067,.877,smoothstep(.51,.86,v));
      vec2 scale=vec2((u-.5)*27.,v*26.);
      scale.y+=floor(scale.x)*.5;
      float x=fract(scale.x)-.5;
      float y=fract(scale.y);
      float d=length(vec2(1.394*x,y-.066));
      float resolve=1.-smoothstep(.62,1.56,length(fwidth(scale)));
      float l=(1.-smoothstep(.034,.104,abs(d-.72)))*resolve;
      float ridge=smoothstep(.081,.64,d)*(1.-smoothstep(.6,.75,d))*resolve;
      float back=(1.-smoothstep(.093,.272,abs(u-.5)))*(1.-smoothstep(.655,.794,v));
      coat*=tint*(1.+(.243*ridge-.283*l)*back);
      reflectance=(.091+.218*ridge)*back;
    }else if(part>=2.&&part<=4.){
      float ray=pow(.5+.5*cos(u*(part==3.?60.316:81.681)+.57*v),5.);
      coat*=mix(pearl,saffron,breed==2.?.82:.112);
      if(part==3.)coat*=1.15-.156*v+.124*ray;
      if(breed==3.&&part==2.)coat=mix(black,coat,smoothstep(.121,.639,v));
      opacity=clamp(.887+.315*ray-.456*v,.361,.971);
      if(part==3.)opacity*=.763+.187*u+.122*ray;
      reflectance=.171*ray;
    }
    vec2 uv=world.xz*18.;
    float shine=sin(uv.x+2.*sin(.668*uv.y+time))+sin(uv.y+sin(uv.x-time*.45));
    float focal=pow(max(0.,1.-abs(shine)),4.);
    vec3 light=normalize(vec3(.264,.91,-.44)+eye);
    float glint=pow(max(0.,dot(n,light)),38.);
    coat*=.652+.394*max(.0,n.y)+focal*.153;
    coat+=reflectance*(.71*glint+.53*rim*rim+.76*focal);
    coat=mix(coat,vec3(.039,.216,.195),clamp(.04-world.y*.39,.031,.28));
    coat*=vec3(1.-night*.681,1.-night*.62,1.-night*.487);
    coat=mix(coat,mist,.205*smoothstep(13.,29.,distance(cameraPosition,world)));
    gl_FragColor=vec4(coat,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class KoiFishRig {
  readonly group=new T.Group();
  private readonly skin:T.ShaderMaterial;
  private readonly mesh:T.Mesh;
  private readonly shade:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  constructor(variety:KoiVariety,atm:PainterlyAtmosphereUniforms,seed=0){
    this.skin=new T.ShaderMaterial({
      uniforms:{beat:{value:0},bend:{value:0},rush:{value:0},variation:{value:seed*2.31},
        breed:{value:colours[variety]},weather:atm.uClimate,time:atm.uTime,mist:atm.uMistColor},
      side:T.DoubleSide,transparent:true,depthWrite:true,vertexShader:vertex,fragmentShader:fragment,
    });
    this.mesh=new T.Mesh(carp(),this.skin);
    this.mesh.name="Carp / "+variety;
    this.mesh.renderOrder=1;
    this.shade=new T.Mesh(new T.PlaneGeometry(.652,1.493).rotateX(-pi/2),new T.ShaderMaterial({
      vertexShader:`varying vec2 st; void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st; void main(){
        float k=length((st-.5)*2.);
        gl_FragColor=vec4(.002,.019,.019,.63*(1.-smoothstep(.013,1.,k)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      transparent:true,depthWrite:false,
    }));
    this.shade.name="Carp / projected shade";
    this.group.add(this.mesh,this.shade);
  }
  animate(c:Course,amplitude:number){
    const u=this.skin.uniforms;
    u.beat.value=c.beat;
    u.bend.value=c.bend*amplitude;
    u.rush.value=c.flow*amplitude;
    this.group.position.set(c.x,c.y,c.z);
    this.group.rotation.y=c.yaw;
    this.mesh.rotation.set(c.lean,0,c.roll);
    this.shade.position.set(.083,(-.714-c.y)/this.group.scale.x,-.113);
  }
  dispose(){
    this.mesh.geometry.dispose();this.skin.dispose();
    this.shade.geometry.dispose();this.shade.material.dispose();
  }
}
