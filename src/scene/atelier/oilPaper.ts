import {foldAtDoor} from "./foldAtDoor";
import * as T from "three";
import {Carver,smooth,tau,type P} from "./carver";
import type {PainterlyAtmosphereUniforms} from "../celShaders";

import type {OilPaper as Paper} from "../../types/sanctuary";
const tints={
  vermilion:["#cc412c","#8b1f1c","#fff5cd","#fba18a","#eedcb3","#602728"],
  pine:["#389785","#174c4d","#fffadc","#ecb1a0","#ebb15f","#51372e"],
  honey:["#ffd784","#d07129","#eb6a4f","#b0332e","#ac5429","#633730"]
};
const count=24,cap=1.954,radius=1.269;
const droop=(t:number)=>.154*t+.242*t*t;

// A cross-section through a rotating bamboo rib. Used for swept-volume
// checks at the brim, including the interval before the canopy is open.
export function ribArc(t:number,open:number){
  const x=radius*t,y=droop(t);
  const length=Math.hypot(x,y);
  const angle=(1-open)*1.497+open*Math.atan2(y,x);
  return {r:length*Math.cos(angle),y:cap-length*Math.sin(angle)};
}
const spread=(t:number,a:number,y=0):P=>[radius*t*Math.sin(a),cap-droop(t)+y,radius*t*Math.cos(a)];

// The rice paper is laid out flat for the ink and gilt. Its branches cross
// the gores, but each pleat has a separate strip of light on the fabric.
function plum(paper:Paper){
  const [base,border,white,red,gilt,bark]=tints[paper];
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=768;
  const c=canvas.getContext("2d")!;
  c.translate(384,384);
  const wash=c.createRadialGradient(-72,-118,10,0,0,394);
  wash.addColorStop(0,base);wash.addColorStop(.72,base);wash.addColorStop(1,border);
  c.fillStyle=wash;c.fillRect(-384,-384,768,768);
  let seed=7097;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  c.globalAlpha=.079;
  for(let i=0;i<27000;i++){
    c.fillStyle=i%3?"#fff2d0":bark;
    c.fillRect(768*random()-384,768*random()-384,.7+random()*3,.88);
  }
  c.globalAlpha=1;
  function ellipse(x:number,y:number,w:number,h:number,a:number,ink:string){
    c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=ink;c.fill();
  }
  function ring(r:number,line:number,ink:string){
    c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=ink;c.lineWidth=line;c.stroke();
  }
  c.lineCap="round";
  // A ruyi border between the tips, pinpricks of foil at either end.
  for(let j=0;j<count;j++){
    c.save();c.rotate(tau*(j+.5)/count);
    c.strokeStyle=gilt;c.lineWidth=1.7;
    c.beginPath();
    c.moveTo(-38,350);c.bezierCurveTo(-3,348,-37,323,-12,326);
    c.bezierCurveTo(-4,325,-3,315,0,314);c.bezierCurveTo(3,315,4,325,12,326);
    c.bezierCurveTo(37,323,3,348,38,350);c.stroke();
    ellipse(0,335,4.45,10.32,0,gilt);
    for(const s of [-1,1]){
      ellipse(11*s,340,2.15,5.79,.819*s,gilt);
      ellipse(27*s,344,1.8,1.8,0,gilt);
    }
    c.restore();
  }
  const bud=(x:number,y:number,r:number,small=false)=>{
    c.save();c.translate(x,y);c.rotate(random()*tau);
    const ink=small||random()<.208?red:white;
    if(small){
      ellipse(0,0,r*.571,r,0,ink);ellipse(0,r*.621,r*.54,r*.387,0,bark);
    }else{
      for(let i=0;i<5;i++){
        c.rotate(tau/5);
        ellipse(0,-r*.529,r*(.321+.152*random()),r*.612,random()*.256,ink);
        ellipse(0,-r*.209,r*.159,r*.244,.08,red);
      }
      ellipse(0,0,r*.187,r*.187,0,bark);
      for(let i=0;i<8;i++){
        c.rotate(.785);
        ellipse(0,r*.297,r*.059,r*.069,0,"#ffca46");
      }
    }
    c.restore();
  };
  type Knot=[number,number,number];
  const branch=(points:Knot[])=>{
    for(let i=1;i<points.length;i++){
      const [x,y,r]=points[i-1],[u,v,k]=points[i];
      const d=Math.atan2(v-y,u-x),a=Math.sin(d),b=Math.cos(d);
      c.beginPath();c.moveTo(x+r*a,y-r*b);c.lineTo(u+k*a,v-k*b);
      c.lineTo(u-k*a,v+k*b);c.lineTo(x-r*a,y+r*b);c.closePath();
      c.fillStyle=bark;c.fill();
      ellipse(x,y,r,r,0,bark);
      c.beginPath();c.moveTo(x-r*a*.67,y+r*b*.67);c.lineTo(u-k*a*.617,v+k*b*.617);
      c.lineWidth=.7+r*.17;c.strokeStyle=gilt;c.stroke();
      if(k<5.06){
        const side=random()>.51?-1:1;
        bud(u+side*5,v-6,8+random()*12,k<1.56);
        if(k>2.4)bud(u-13*side,v+10,11+random()*9);
      }
    }
  };
  const spray=()=>{
    branch([[-327,195,10],[-249,201,9],[-214,158,7],[-122,157,5],[-59,128,4],[24,128,2],[57,98,1]]);
    branch([[-257,192,6],[-229,132,5],[-241,85,4],[-221,40,2],[-182,12,1]]);
    branch([[-158,159,4],[-134,114,3],[-142,88,2],[-120,55,1]]);
    branch([[-85,145,4],[-27,181,3],[21,166,2],[58,189,.8]]);
    branch([[-218,161,5],[-195,197,3],[-153,211,2],[-127,243,1]]);
    branch([[-240,85,3],[-269,49,2],[-264,10,1]]);
    branch([[7,130,2],[72,149,1.7],[115,126,1]]);
  };
  spray();
  c.save();c.rotate(Math.PI-.083);c.translate(-73,41);c.scale(.753,.753);spray();c.restore();
  for(let i=0;i<42;i++){
    const q=random()*tau,d=92+random()*224;
    ellipse(Math.cos(q)*d,Math.sin(q)*d,2+random()*3,4+random()*5,q+1.214*random(),i%4?white:red);
  }
  for(const [r,w] of [[57,3.1],[64,1],[77,1.5],[351,1.9],[357,1],[372,4]])ring(r,w,gilt);
  ring(380,10,border);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// One draw for the two sides of the paper, twenty-four oiled bamboo
// stretchers, brass ferrule, turned handle, silk knots and dripping tips.
export function paperCanopy(){
  const g=new Carver();
  const wood="#864322",rush="#e1ad62",silk="#9e271f",gold="#ffcf70";
  g.loft(wood,[[-.233,.002,.002],[-.228,.029,.029],[-.209,.032,.032],
    [-.192,.027,.027],[-.113,.026,.026],[-.072,.0185,.0185],
    [.062,.0185,.0185],[.117,.022,.022],[.144,.022,.022],
    [.15,.018,.018],[cap,.018,.018]],0,12);
  for(const y of [-.203,-.123,.105,.124,cap-.064]){
    g.line(gold,[[0,y,0],[0,y+.012,0]],y>1?.032:y<0?.029:.024,0,12);
  }
  for(const y of [-.17,-.15,.065,.083]){
    g.line(silk,[[0,y,0],[0,y+.018,0]],y<0?.027:.021,0,12);
  }
  g.loft(gold,[[cap-.04,.048,.048],[cap,.107,.107],[cap+.019,.09,.09],
    [cap+.038,.043,.043],[cap+.062,.032,.032],[cap+.081,.003,.003]],0,18);
  g.dome(silk,[0,cap+.077,0],[.038,.041,.038],0,10,7);
  g.dome(gold,[0,cap+.113,0],[.014,.017,.014],0,9,5);
  g.patch(count*6,9,"#ffffff",1,(u,t)=>{
    // Each paper panel sags between its tips. The borders coincide with
    // the bamboo below, including the final seam at one full revolution.
    const a=tau*u,d=Math.sin(Math.PI*u*count),rib=d*d;
    const [x,y,z]=spread(.032+.968*t,a);
    const scale=1-.00846*rib;
    return [x*scale,y-.019*rib*t,z*scale,.783+.18*rib+.071*Math.sin(tau*count*u),
      .5+.5*x/radius,.5+.5*z/radius];
  },true,true);
  const runner=cap-.673;
  g.loft(wood,[[runner-.092,.023,.023],[runner-.024,.054,.054],
    [runner+.021,.054,.054],[runner+.037,.023,.023]],3,20);
  for(let j=0;j<count;j++){
    const a=tau*j/count,b=tau*(j+1)/count;
    g.line(rush,Array.from({length:7},(_,k)=>spread(k/6,a,-.016)),[.011,.009,.009,.008,.007,.006,.005],2,5);
    g.line(wood,[spread(.031,a,-.673),spread(.472,a,-.024)],.0071,3,5);
    g.line(gold,[spread(.978,a,-.014),spread(1.021,a,-.014)],.012,2,6);
    g.line(silk,[spread(1,a),spread(1,b)],.0088,2,5);
    g.line(gold,[spread(.472,a,-.022),spread(.472,b,-.022)],.0037,2,4);
    // Every vertex of a drop must detach on the same frame. Even
    // adjacent vertices can straddle a quantised angular boundary.
    const tip=g.count;
    g.dome("#d5f4ec",spread(1.014,a,-.027),[.008,.016,.008],4,5,4);
    for(let i=tip;i<g.count;i++)g.surface[i*3]=j;
  }
  // A short knotted cord below the hand.
  const end:P=[-.024,-.296,.019];
  g.line(silk,[[0,-.215,0],[.03,-.26,.034],end,[-.063,-.259,0],[0,-.215,0]],.005,5,6,3);
  g.dome("#70b9a2",end,[.024,.026,.024],5,9,6);
  g.loft(silk,[[-.474,.037,.037,-.024,.019],[-.378,.021,.021,-.024,.019],
    [-.339,.013,.013,-.024,.019],[-.326,.02,.02,-.024,.019],
    [-.311,.004,.004,-.024,.019]],5,14,.137);
  g.dome(gold,[-.024,-.34,.019],[.017,.013,.017],5,9,5);
  const mesh=g.geometry(true);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.792,0),1.918);
  return mesh;
}

const vertex=`
attribute vec3 surface;
attribute vec3 color;
uniform float open,age,carrier,bundle;
varying vec3 tint,world,axis,mark;
varying float visibility;
void main(){
  float kind=surface.z;
  vec3 p=position,n=normal;
  float y=p.y-${cap};
  float fall=0.;
  visibility=1.;
  if(kind>.5 && kind<4.5){
    float r=length(p.xz);
    vec2 direction=p.xz/max(.00001,r);
    float roll=1.-open;
    if(kind>2.5 && kind<3.5 && r<.128){
      // Stretchers pivot on a runner that slides down the central stave.
      p.y-=.561*roll;
    }else{
      // Each tip moves along a circular arc about the metal ferrule.
      float reach=length(vec2(r,y));
      float incline=atan(-y,max(.00001,r));
      float angle=mix(incline,1.497,roll);
      p.xz=direction*reach*cos(angle);
      p.y=${cap}-reach*sin(angle);
      // Where the folded paper passes through the fingers the pleats
      // gather against the central stave. The ferrule stays rigid.
      if(bundle>.5){
        float knot=1.-smoothstep(.072,.239,abs(p.y-.635));
        float shell=.028*smoothstep(.0,.049,reach)+.075*reach;
        p.xz=direction*shell*(1.-.675*knot);
      }
      n=normalize(n+vec3(direction.x,0.,direction.y)*roll*1.9);
    }
    if(kind>3.5){
      float seed=fract(surface.x*.61803398875+.237);
      float pace=.612+.378*seed;
      float phase=fract(age*pace+seed*19.173);
      float drop=max(0.,(phase-.217)/pace);
      fall=4.905*drop*drop;
      visibility=(1.-smoothstep(.416,.597,drop))*open*smoothstep(.0,.146,phase);
    }
  }
  // In a closed canopy the pleats gather over the outermost brass
  // ring. Only the narrow end of the turned finial stays exposed.
  if(bundle>.5 && kind<.5 && p.y>1.896){
    p.xz*=.541;
  }
  if(kind>4.5){
    float len=max(-p.y-.215,0.);
    if(bundle>.5){
      // Keep the knot at the end of the inverted handle. Gravity now
      // points towards the ferrule and across the tilted shaft.
      p.y+=1.703*len;
      p.z-=.683*len;
      n.yz=mat2(-.715,.699,-.699,-.715)*n.yz;
    }
    p.x+=.28*len*sin(age*3.241+len);
    p.z+=.34*len*sin(2.616*age+len);
  }
  world=(modelMatrix*vec4(p,1.)).xyz;
  // Gravity stays vertical when the handle is held at an angle.
  world.y-=fall;
  world.x+=.043*fall;
  axis=normalize(mat3(modelMatrix)*n);
  tint=color;
  mark=surface;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  if(carrier>.5)${foldAtDoor}
}`;
const fragment=`
uniform sampler2D plum;
uniform float opacity,bundle;
uniform vec3 climate;
uniform vec3 mist;
uniform float density;
varying vec3 tint,world,axis,mark;
varying float visibility;
void main(){
  vec3 v=cameraPosition-world,n=normalize(axis);
  vec3 eye=normalize(v);
  float night=climate.z;
  float light=dot(n,normalize(vec3(.361,.858,.494)));
  vec3 paint=tint*(.739+light*.237);
  if(mark.z>.5 && mark.z<1.5){
    vec3 paper=texture2D(plum,mark.xy).rgb;
    if(bundle>.5){
      float distanceToBand=abs(length(mark.xy-.5)-.357);
      float edge=max(.001,min(.009,fwidth(distanceToBand)));
      float woven=1.-smoothstep(.013-edge,.013+edge,distanceToBand);
      float thread=1.-smoothstep(.001,.001+edge,abs(distanceToBand-.009));
      paper=mix(paper,mix(vec3(.108,.026,.007),vec3(.968,.64,.182),thread),woven);
    }
    float sun=max(0.,dot(eye,reflect(normalize(vec3(-.322,-1.,-.55)),n)));
    float glow=pow(max(0.,1.-abs(dot(n,eye))),3.);
    paint=tint*paper*(.921+.148*light);
    paint+=vec3(.891,.615,.304)*(.100*pow(sun,10.)+.081*glow);
    if(dot(eye,n)<0.)paint=paint*vec3(.997,.819,.713)+vec3(.038,.016,.003);
  }
  float d=length(v);
  float fog=1.-exp(-d*d*density*density*.457);
  paint*=mix(vec3(1.),vec3(.379,.424,.584),night);
  paint=mix(paint,mist,fog);
  float show=opacity*visibility;
  if(show<.002)discard;
  gl_FragColor=vec4(paint,show);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Umbrella {
  readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  readonly grip=new T.Vector3();
  readonly angle=new T.Quaternion();
  private readonly axis=new T.Euler();
  private display=0;
  private take=0;
  private wrist=0;
  private puttingAway=false;
  private time=0;
  private swing=0;
  private unfold=0;
  private readonly pivot=new T.Vector3();
  constructor(g:T.BufferGeometry,paint:T.Texture,sky:PainterlyAtmosphereUniforms){
    const material=new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment,
      uniforms:{carrier:{value:0},plum:{value:paint},bundle:{value:0},open:{value:0},age:{value:0},opacity:{value:0},
        mist:sky.uMistColor,density:sky.uMistDensity,climate:sky.uClimate}
    });
    material.forceSinglePass=true;
    this.mesh=new T.Mesh(g,material);
    this.mesh.visible=false;
    this.mesh.name="Oil paper · a spray of plum";
  }
  get inHand(){return this.take>0}
  get weight(){return smooth(0,1,this.take)}
  get raised(){return this.display>0}
  get spread(){return this.unfold}
  private folded=false;
  // Carry a furled umbrella point down while talking under the eaves.
  // The grip moves to the gathered folds. Turn the object in the hand,
  // keeping the wrist in a comfortable position.
  beside(time:number,quiet:boolean){
    this.folded=true;
    this.puttingAway=false;
    this.wrist=0;
    this.take=1;
    this.display=1;
    this.unfold=0;
    const lift=quiet?0:smooth(.248,1.017,time)*(1-smooth(1.785,2.717,time));
    const show=quiet?0:smooth(3.449,4.965,time)*(1-smooth(6.827,8.161,time));
    const wave=quiet?0:.008*Math.sin(2.16*time);
    this.grip.set(-.476+.039*show,1.139+.023*wave+.027*lift,.502+.057*show);
    this.angle.setFromEuler(this.axis.set(.774+.031*lift+.034*show+wave,.095*show,-.094-.056*lift+.075*show,"YXZ"));
    this.mesh.position.y=.635;
    this.mesh.rotation.x=Math.PI;
    this.mesh.visible=true;
    const u=this.mesh.material.uniforms;
    u.open.value=0;
    u.bundle.value=1;
    u.age.value=quiet?0:time;
  }
  // Lift the folded umbrella clear of the ear before opening it. When
  // moving through a doorway, close it to the side in the reverse order.
  place(outside:boolean,quiet:boolean,dt:number,walk:number,sway:number,bob:number,limit=1,hurry=false){
    if(this.folded){
      this.folded=false;
      this.puttingAway=true;
      this.display=0;
      this.mesh.position.y=0;
      this.mesh.quaternion.identity();
      this.mesh.material.uniforms.bundle.value=0;
    }
    // Release a downward-pointing bundle along its own path. It leaves
    // the frame before the hand turns to reach for an upright handle.
    if(this.puttingAway){
      this.mesh.visible=false;
      this.take=quiet?0:Math.max(0,this.take-dt/.313);
      this.puttingAway=this.inHand;
      if(this.puttingAway)return;
    }
    // Reach to the side before unfolding. On the way down finish
    // drawing the ribs in before relaxing the wrist and the elbow.
    if(quiet)this.take=+outside;
    else if(outside)this.take=Math.min(1,this.take+dt/.254);
    else if(!this.raised)this.take=Math.max(0,this.take-dt/.258);
    const change=outside?(this.take===1?1.511:0):hurry?-3.164:-1.694;
    this.display=quiet?+outside:T.MathUtils.clamp(this.display+dt*change,0,Math.max(0,limit));
    this.mesh.visible=this.raised;
    // The lip of a doorway may clip the paper in one frame. Preserve
    // the forearm's speed even if the whole canopy is already indoors.
    this.wrist=quiet||!this.inHand?this.display:Math.max(this.display,this.wrist-3.164*dt);
    if(!this.inHand)return;
    if(!quiet)this.time+=dt;
    const phase=this.display;
    // Start the upward turn as the bamboo spokes begin to clear the
    // elbow. The widest sweep then passes above the belt and outside
    // both the cheek and the hairpins.
    const lift=smooth(.311,.867,this.wrist);
    const hold=quiet?0:Math.sin(this.time*1.921);
    this.swing=quiet?0:sway*walk;
    this.unfold=smooth(.096,.597,phase);
    const u=this.mesh.material.uniforms;
    u.open.value=this.unfold;
    u.age.value=quiet?0:this.time;
    this.grip.set(-.604+.031*lift+.013*this.swing,
      1.089+.132*lift+.026*bob+.011*hold,.283+.139*lift+.009*this.swing);
    this.angle.setFromEuler(this.axis.set(-.283+.271*lift+.013*hold,
      .027*hold-.019*this.swing,.811-.747*lift+.016*this.swing+.008*hold,"YXZ"));
  }
  // Update the weather mask in world coordinates. Keep any fading guest
  // and her paper at the same opacity, including when she crosses the lens.
  shade(out:T.Vector4,opacity:number){
    const alpha=smooth(.009,.197,this.display)*opacity;
    this.mesh.material.uniforms.opacity.value=alpha;
    this.mesh.visible=alpha>.003;
    out.w=0;
    if(!this.mesh.visible||this.unfold<.72)return;
    const p=this.pivot.set(0,cap-.325,0);
    this.mesh.localToWorld(p);
    const m=this.mesh.matrixWorld.elements;
    const r=Math.hypot(m[0],m[1],m[2])*radius*this.unfold;
    out.set(p.x,p.y,p.z,r*alpha);
  }
}

export class UmbrellaStand {
  private readonly maps=new Map<Paper,T.Texture>();
  private shape?:T.BufferGeometry;
  private readonly guests:Umbrella[]=[];
  constructor(private readonly sky:PainterlyAtmosphereUniforms){}
  ink(paper:Paper){
    let ink=this.maps.get(paper);
    if(!ink){
      ink=typeof document==="undefined"?new T.Texture():plum(paper);
      this.maps.set(paper,ink);
    }
    return ink;
  }
  borrow(paper:Paper){
    const item=new Umbrella(this.shape??=paperCanopy(),this.ink(paper),this.sky);
    this.guests.push(item);
    return item;
  }
  dispose(){
    this.shape?.dispose();
    for(const map of this.maps.values())map.dispose();
    for(const visitor of this.guests)visitor.mesh.material.dispose();
  }
}
