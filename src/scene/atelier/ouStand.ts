import * as T from "three";
import {Carver,tau,smooth,type P} from "./carver";
import {base,bowlY} from "./yue";
import {tones} from "../../rituals/waterMusic";

const brass="#d39946",silver="#e6c590",red="#711f1e",wood="#67221b",edge="#281716",jade="#429b8b";
export const well=.191;
// A sliding, gilt lacquer stand. The low well vents through the back.
// Five petals cradle five separate bowls, each on a fitted foot ring.
function carving(){
  const g=new Carver();
  const post=.102;
  const outline=(a:number)=>{
    const x=Math.sin(a),z=Math.cos(a);
    const r=1-.016*Math.cos(10*a+.17);
    return [x*r*.892,z*(z>0?.791:.216)*r+.034];
  };
  const border=(color:string,k:number,course:number[][])=>{
    g.patch(224,course.length-1,color,k,(u,v,_i,j)=>{
      const [x,z]=outline(u*tau),[y,scale]=course[j];
      return [x*scale,y,z*scale,.72+.278*v,u,v];
    },true);
  };
  function spin(x:number,z:number,color:string,k:number,rows:number[][],petals=0,depth=0){
    g.patch(112,rows.length-1,color,k,(u,v,_i,j)=>{
      const [y,r]=rows[j],a=tau*u,d=r+depth*Math.cos(a*petals);
      return [x+d*Math.sin(a),y,z+d*Math.cos(a),.895+.105*v,u,v];
    },true);
  }
  for(const s of [-1,1]){
    for(const [x,z] of [[.675,.113],[.279,.551]]){
      spin(s*x,z,red,0,[[.004,.054],[.023,.081],[.056,.082],[.083,.062],[.12,.061]]);
      spin(s*x,z,brass,1,[[.019,.079],[.027,.085],[.038,.086],[.043,.081]]);
    }
  }
  // A low turned foot lifts the lacquer clear of the stone border.
  for(let i=1;i<g.positions.length;i+=3)g.positions[i]-=post*(1-smooth(.026,.084,g.positions[i]));
  border(edge,0,[[.068,.748],[.079,.926],[.088,.958],[.094,.972]]);
  border(brass,1,[[.094,.972],[.101,.982],[.109,.981]]);
  border(wood,2,[[.109,.981],[.122,.977],[.134,.979],[.142,.992]]);
  border(brass,1,[[.142,.992],[.148,.998],[.157,1]]);
  border(red,0,[[.157,1],[.169,.996],[.177,.979],[.17,.958]]);
  border(silver,1,[[.17,.958],[.169,.954],[.169,.946]]);
  border(edge,0,[[.169,.946],[.167,.932]]);
  border(brass,1,[[.167,.932],[.166,.925]]);
  border(wood,2,[[.166,.925],[.166,.002]]);
  for(let i=0;i<5;i++){
    const {x,z}=base(i);
    spin(x,z,edge,0,[[.165,.159],[.169,.151],[.172,.132]],12,.009);
    spin(x,z,brass,1,[[.167,.154],[.17,.147]],12,.009);
    spin(x,z,red,0,[[.172,.132],[.176,.126],[.18,.118]]);
    spin(x,z,brass,1,[[.18,.118],[.181,.113]]);
    spin(x,z,edge,3,[[.181,.113],[bowlY,.001]]);
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      g.dome(j%3?silver:jade,[x+.139*Math.sin(a),.172,z+.139*Math.cos(a)],[.006,.004,.006],1,8,5);
    }
  }
  // The pierced bronze well is slightly higher than the lacquer. A
  // stream landing in the well must not be visible under the wood.
  spin(0,0,brass,1,[[.17,.208],[.184,.199],[.19,.176]],16,.005);
  spin(0,0,jade,4,[[.19,.176],[.2,.166],[.199,.153],[.187,.147]]);
  spin(0,0,silver,1,[[.188,.148],[.196,.139],[.197,.134],[.188,.127]]);
  spin(0,0,edge,5,[[.188,.127],[.189,.001]]);
  for(let j=0;j<16;j++){
    const a=tau*j/16,c=Math.cos(a),s=Math.sin(a);
    g.patch(17,4,j%2?silver:brass,1,(u,v)=>{
      const d=.025+u*.103,k=a+Math.sin(u*Math.PI)*(v-.5)*.303;
      return [d*Math.sin(k),.19+.005*Math.sin(Math.PI*v),d*Math.cos(k)];
    });
    g.dome(brass,[.181*s,.193,.181*c],[.005,.004,.005],1,9,6);
  }
  spin(0,0,brass,1,[[.187,.025],[.192,.02],[.19,.001]]);
  // Pierced sprigs curl towards the spaces between the porcelain.
  for(let j=-1.5;j<=1.5;j++){
    const a=.694*j,p=(r:number,h:number,t:number):P=>[r*Math.sin(a+t),h,r*.919*Math.cos(a+t)];
    const tendril:P[]=[];
    for(let n=0;n<32;n++){
      const t=n/31;
      tendril.push(p(.203+.345*t,.169,.069*Math.sin(t*7)));
    }
    g.line(brass,tendril,.0034,1,6);
    for(let n=0;n<6;n++){
      const r=.26+.042*n,s=n%2?1:-1,d=.063*Math.sin((r-.203)/.345*7);
      g.patch(16,6,n%3?brass:jade,n%3?1:4,(u,v)=>{
        const k=.061*Math.sin(Math.PI*u)*(2*v-1);
        const point=p(r+.064*u,.168+.005*Math.sin(Math.PI*v),d+s*(.126*u+k));
        return [...point,.59+.41*Math.sin(Math.PI*v)];
      });
    }
  }
  // Two small glazed lamps stand on the dry side of the water lips.
  // Eight ribs, a perforated hood, double rim and an open brass handle.
  for(const s of [-1,1]){
    const x=s*1.019,z=-.013;
    spin(x,z,edge,0,[[-post,.106],[-.086,.129],[-.041,.127],[.012,.107],[.071,.076]]);
    spin(x,z,brass,1,[[-.074,.13],[-.055,.128],[-.04,.119]]);
    spin(x,z,jade,4,[[.071,.076],[.092,.078],[.117,.041],[.198,.042],[.212,.067]]);
    spin(x,z,brass,1,[[.14,.043],[.154,.047],[.163,.044]]);
    spin(x,z,red,0,[[.212,.067],[.222,.087],[.262,.136],[.277,.142]]);
    spin(x,z,silver,1,[[.254,.13],[.263,.141],[.275,.139],[.283,.122]]);
    const lamp=[[.283,.1],[.294,.126],[.313,.133],[.354,.147],[.428,.152],[.502,.147],[.548,.132],[.563,.117],[.58,.096]];
    spin(x,z,"#ffd677",6,lamp,8,.004);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      const path=lamp.map(([h,r])=>[x+(r+.005)*Math.sin(a),h,z+(r+.005)*Math.cos(a)] as P);
      g.line(red,path,.0068,0,6);
      g.dome(brass,[path[4][0],.428,path[4][2]],[.009,.017,.009],1,8,7);
    }
    spin(x,z,brass,1,[[.563,.118],[.581,.119],[.598,.158],[.611,.149]]);
    spin(x,z,red,0,[[.611,.148],[.624,.129],[.667,.083],[.689,.04]],8,.008);
    spin(x,z,silver,1,[[.637,.124],[.644,.107],[.667,.088],[.674,.076]],8,.008);
    spin(x,z,brass,1,[[.685,.052],[.695,.055],[.702,.023],[.72,.026],[.723,.006]]);
    g.patch(36,8,brass,1,(u,v)=>{
      const r=.041+.005*Math.cos(tau*v);
      return [x+r*Math.sin(tau*u),.76+r*Math.cos(tau*u),z+.005*Math.sin(tau*v)];
    },true);
  }
  return g.geometry();
}

const vertex=`
attribute vec3 surface;
varying vec3 eye,face,art,local,tint;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  eye=-p.xyz;face=normalMatrix*normal;art=surface;
  local=position;tint=color;
  gl_Position=projectionMatrix*p;
}`;
const fragment=`
varying vec3 eye,face,art,local,tint;
uniform float time,dim,ready,beat;
uniform vec4 under[5];
void main(){
  vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(eye),r=reflect(-v,n);
  float q=local.x+local.z*.753;
  float k=sin(local.z*17.+sin(q*14.15))*1.56;
  float line=sin(q*137.+k+2.*sin(q*87.+k*1.83));
  float light=dot(n,normalize(vec3(-.338,.816,.598)));
  float sheen=1.-clamp(dot(n,v),0.,1.);
  vec3 colour=tint*(.526+.58*max(light,0.));
  float code=art.z;
  if(code>1.5&&code<2.5)colour*=1.+line*.192+.16*cos(q*13.);
  if(code>4.5)colour+=vec3(.081,.109,.106)*(.68+.32*sin(time*15.+length(local.xz)*184.));
  float sun=pow(max(0.,dot(r,normalize(vec3(-.68,.54,.886)))),24.);
  float fire=pow(max(0.,dot(r,normalize(vec3(.735,.122,.736)))),17.);
  float gold=code>.5&&code<1.5?1.:0.;
  float shine=.179*pow(sheen,3.)+sun*.271+.114*fire;
  colour+=vec3(1.,.817,.62)*shine+gold*tint*(shine*2.7+.23);
  float shade=1.,notes=0.;
  for(int i=0;i<5;i++){
    vec2 d=local.xz-under[i].xy;
    float s=dot(d,d);
    shade*=1.-under[i].z*(.562*exp(-s*66.)+.254*exp(-s*21.));
    if(under[i].w>.001){
      float a=atan(d.x,d.y+.000001);
      float rim=abs(sqrt(s)-.165-.009*cos(a*12.));
      notes+=under[i].w*(.76*exp(-124.*rim)+.341*exp(-25.*rim));
    }
  }
  float glow=exp(-19.*abs(length(local.xz)-.182));
  colour*=max(.17,shade)*(1.-dim*.243);
  float nearLamp=length(vec3(abs(local.x)-1.019,local.y-.423,local.z+.013));
  float wick=exp(-6.3*nearLamp);
  colour+=vec3(.973,.47,.104)*wick*(.32+dim*.43);
  if(abs(local.x)>.798){
    vec2 side=vec2(abs(local.x)-1.019,local.z+.013);
    float phi=atan(side.x,side.y+.000001);
    float rib=.5+.5*cos(phi*8.);
    float cap=(1.-smoothstep(.011,.046,abs(local.y-.642)));
    float stud=(1.-smoothstep(.002,.011,abs(local.y-.642-.019*rib)))*cap;
    float vent=(1.-smoothstep(.038,.112,abs(.5+.5*cos(16.*phi)-.904)))*cap;
    colour=colour*(1.-.34*cap)+vec3(1.,.716,.217)*(.89*stud+.52*vent);
    float knot=cos(phi*16.+4.*local.y);
    float foot=1.-smoothstep(.006,.039,abs(local.y+.015));
    colour+=vec3(.17,.091,.022)*foot*pow(.5+.5*knot,4.);
  }
  colour+=vec3(1.,.534,.106)*notes;
  if(code>5.5){
    float angle=art.x*50.2655;
    float height=art.y;
    float card=.356+.644*sin(height*3.14159);
    float woven=.946+.054*cos(height*153.6);
    float detail=abs(cos(angle*.5));
    float stem=1.-smoothstep(.031,.083,abs(height-.283-.245*detail));
    float gold=smoothstep(.647,.699,1.-abs(detail-.472))*(1.-smoothstep(.05,.178,abs(height-.599)));
    float filigree=1.-.313*stem-.124*gold;
    float breath=1.+.017*sin(time*6.28+.731*local.x)+.013*sin(time*10.1);
    colour=vec3(.704,.33,.06)*mix(vec3(1.32,.642,.186),vec3(2.35,1.87,1.419),card*card)*woven*filigree*breath;
    colour+=vec3(.416,.46,.491)*pow(sheen,4.);
  }
  colour+=vec3(1.,.506,.093)*glow*(.147*ready+.462*beat);
  gl_FragColor=vec4(colour,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function makeStand(){
  const uniforms={
    time:{value:0},dim:{value:0},ready:{value:0},beat:{value:0},
    under:{value:tones.map(()=>new T.Vector4())},
  };
  const root=new T.Mesh(carving(),new T.ShaderMaterial({
    uniforms,vertexColors:true,side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment,
  }));
  const shade=new T.Mesh(new T.PlaneGeometry(2.81,1.63),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=uv.xy-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    void main(){
      vec2 pos=p*vec2(2.81,1.63);
      float d=length(pos*vec2(1.122,1.91));
      float side=length(vec2(abs(pos.x)-1.019,pos.y-.269));
      float density=.763*(1.-smoothstep(.567,1.18,d))+.79*(1.-smoothstep(.09,.273,side));
      gl_FragColor=vec4(.008,.003,.001,min(.903,density));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  shade.position.set(0,-.091,.256);shade.rotation.x=-Math.PI*.5;shade.renderOrder=2;
  root.add(shade);
  return {uniforms,root};
}
