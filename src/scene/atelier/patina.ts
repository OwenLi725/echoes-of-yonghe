import {pierFinish} from "./pierFinish";
import {rakingLight} from "./rakingLight";
import {apronVertex,apronDepth} from "./foldAtDoor";
import {embeddedArt} from "../embeddedArt";
import * as T from 'three';
import {localLight} from "../localLight";
import {shelterLamp,shelterExhibit} from "../lampClearance";
import pond from '../../assets/palace/lotusPool.webp?inline';
import foundry from '../../assets/palace/foundry.webp?inline';
import stone from '../../assets/palace/courtstone.webp?inline';
import enamel from '../../assets/palace/porcelain.webp?inline';
import beams from '../../assets/palace/beams.webp?inline';
import joinery from '../../assets/palace/joinery.webp?inline';
import relief from '../../assets/palace/carvings.webp?inline';
import silks from '../../assets/palace/silks.webp?inline';
import type {PainterlyAtmosphereUniforms} from '../celShaders';
import {WORLD_MIN_Z,WORLD_MAX_Z} from '../../world/worldLayout';
import {smooth} from './carver';

export const finish = {
  plain:0, courtyard:1, avenue:2, marble:3, wall:4, lacquer:5, walnut:6, beam:7,
  lattice:8, clay:9, gilded:10, painted:11, carving:12, dragon:13, knobs:14, jade:15,
  lotus:16, peony:17, bronze:18, heat:19, brocade:20, red:21, satin:22, blue:23,
  lotusBand:24, phoenixBand:25, coffer:26, plaster:27, blueDragon:28, slate:29, amber:30, bridge:31,
  enamel:32, greenTile:33, deepTile:34, silkLight:35, riceLight:36, china:37, brass:38, bell:39, knot:40, lotusWood:41, floorboards:42, mat:43, petal:44, leaf:45, glaze:46,
  hide:47, casting:48, chasing:49, lacquerFlower:50, persimmon:51, rosewood:52, cymbal:53, arabesque:54, verdigris:55, raisedBronze:56,
  cloisonne:57, doubleFish:58, pad:59, stream:60, corolla:61, beadDrop:62, ricePetal:63, ford:64,
  iceGlass:65, husk:66, sedge:67, iris:68, ochreClay:69,
  pierWood:70, fanStone:71, hawser:72,
} as const;
export type Finish = typeof finish[keyof typeof finish];
type Disposal=<A extends {dispose:()=>void}>(value:A)=>A;

function bind(url:string,track:Disposal){
  const t=track(embeddedArt(url));
  t.flipY=false;
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return {value:t};
}

// A small plan-view light field makes footings meet the ground, even on a
// mobile browser without real-time shadows. R is ambient visibility, G is
// shelter from rain and snow, B is the probability of moss in mortar joints.
// Alpha holds the raised paving height in mm for the rain splashes.
export class FloorLight {
  private readonly w=768;
  private readonly z= WORLD_MIN_Z-8;
  private readonly h=(WORLD_MAX_Z+8-this.z)*6;
  private readonly data=new Uint8Array(this.w*this.h*4);
  readonly map=new T.DataTexture(this.data,this.w,this.h);
  readonly rect=new T.Vector4(-64,this.z,6/this.w,6/this.h);
  constructor(){
    for(let i=0;i<this.data.length;i+=4){this.data[i]=255}
    this.map.minFilter=T.LinearFilter;this.map.magFilter=T.LinearFilter;
    this.map.needsUpdate=true;
  }
  shelter(x:number,z:number){
    const i=Math.floor((x+64)*6),j=Math.floor((z-this.z)*6);
    if(i<0||j<0||i>=this.w||j>=this.h)return 0;
    return this.data[(j*this.w+i)*4+1]/255;
  }
  paving(x:number,z:number,w:number,d:number,altitude:number){
    const grid=(v:number)=>Math.ceil(6*v-.5);
    const y=Math.min(255,Math.max(0,Math.round(1000*altitude)));
    const l=Math.max(0,grid(x-w/2+64)),r=Math.min(this.w,grid(x+w/2+64));
    const a=Math.max(0,grid(z-d/2-this.z)),b=Math.min(this.h,grid(z+d/2-this.z));
    for(let j=a;j<b;j++)for(let i=l;i<r;i++){
      const k=(j*this.w+i)*4+3;
      this.data[k]=Math.max(this.data[k],y);
    }
  }
  // Stamp an axis-aligned soft shadow with inexpensive rounded corners.
  mark(x:number,z:number,w:number,d:number,feather=1.1,density=.52,cover=0,moss=0){
    const px=(x+64)*6-.5,pz=(z-this.z)*6-.5,rx=w*3,rz=d*3,fall=feather*6;
    const L=Math.max(0,Math.floor(px-rx-fall)),R=Math.min(this.w,Math.ceil(px+rx+fall));
    const A=Math.max(0,Math.floor(pz-rz-fall)),B=Math.min(this.h,Math.ceil(pz+rz+fall));
    const a=this.data;
    for(let j=A;j<B;j++)for(let i=L;i<R;i++){
      const dx=Math.max(0,Math.abs(px-i)-rx),dz=Math.max(0,Math.abs(pz-j)-rz);
      const v=1-smooth(0,fall,Math.sqrt(dx*dx+dz*dz));
      const k=(j*this.w+i)*4;
      a[k]=Math.max(33,Math.round(a[k]*(1-density*v)));
      a[k+1]=Math.max(a[k+1],255*v*cover);
      a[k+2]=Math.max(a[k+2],255*v*moss);
    }
    return this;
  }
  pier(x:number,z:number,r:number){
    return this.mark(x,z,r*1.7,r*1.7,r*2.7,.63,.6,.92).mark(x,z,r,r,r*6,.18);
  }
}

const declarations=`
uniform sampler2D poolStudy;
uniform float poolTime;
uniform sampler2D foundry;
uniform sampler2D enamel;
uniform sampler2D mineral;
uniform sampler2D painter;
uniform sampler2D joiner;
uniform sampler2D intaglio;
uniform sampler2D silk;
uniform sampler2D floorLight;
uniform vec4 rect;
uniform vec3 haze;
uniform vec3 skyEdge;
uniform float density;
uniform vec3 conditions;
uniform float frostCover;
uniform vec3 garden;
varying vec3 site;
varying vec3 craft;
varying vec3 siteNormal;
float patinaHash(vec2 p) {
  vec3 a=fract(p.xyx*vec3(.11369,.19351,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
vec2 patinaMirror(vec2 st){
  return abs(fract(st*.5)*2.-1.);
}
vec3 mineralAt(vec2 st,vec2 quadrant) {
  return texture2D(mineral,quadrant+.009+.481*patinaMirror(st)).rgb;
}
float lightness(vec3 s){
  return dot(s,vec3(.27,.59,.14));
}
// The frame follows derivatives of the displaced surface. Unlike per-mesh
// tangents, this works on curved tessellations and merged architectural parts.
vec3 weatherNormal(vec3 N, vec3 p, float h){
  vec3 s=dFdx(p), t=dFdy(p);
  vec3 a=cross(t,N), b=cross(N,s);
  float d=dot(s,a);
  vec3 slope=sign(d)*(dFdx(h)*a+dFdy(h)*b);
  return normalize((abs(d)+.000000001)*N-slope);
}
`;

const decorate=`
float key=floor(craft.z+.5);
vec2 st=craft.xy;
vec3 q=site;
vec3 up=normalize(siteNormal);
vec3 axis=abs(up);
vec3 tint=vec3(1.);
vec3 incandescence=vec3(0.);
float h=0.,damp=0.,polish=.69,alloy=.012;
float snow=frostCover;
float daylight=1.-conditions.z;
float sky=0.;
float depth=length(vViewPosition);
vec2 face=axis.y>.69?q.xz:vec2(axis.x>axis.z?q.z:q.x,q.y);
vec2 bend=vec2(q.x+q.z*.74+q.y*.127,q.y-q.z*.72+q.x*.07);
if(key==1.||key==2.){
  bool path=key==2.;
  vec2 pos=q.xz;
  vec3 ambient=texture2D(floorLight,(pos-rect.xy)*rect.zw).rgb;
  vec2 span=path?vec2(1.32,.79):vec2(.88,.467);
  vec2 local=pos;
  bool run=path && abs(q.x)<3.67;
  float border=0.;
  if(run){
    border=step(2.80,abs(q.x));
    if(border>.5){span=vec2(.47,.94);local.x=abs(q.x)-2.8;}
    else{span.x=1.12;local.x+=2.80;}
  }
  vec2 p=local/span;
  if(border==0.&&!run)p.x+=mod(floor(p.y),2.)*.5;
  vec2 block=floor(p);
  float n=patinaHash(block);
  float other=patinaHash(block.yx+vec2(1.8,11.3));
  vec2 on=fract(p);
  vec2 fragmentTile=vec2(on.x,1.-on.y)*span*(.47+.38*n)+vec2(other*6.,n*7.);
  vec3 field=mineralAt(fragmentTile,vec2(0));
  vec3 grit=mineralAt(pos*1.41+4.,vec2(0));
  float dirt=lightness(mineralAt(pos*.13,vec2(0)));
  float speck=lightness(grit);
  float visible=1.-smoothstep(14.,43.,depth);
  vec2 seam=min(on,1.-on)*span;
  float edge=min(seam.x,seam.y)+clamp(speck-.163,-.08,.08)*.035*visible;
  float fw=clamp(max(fwidth(pos.x),fwidth(pos.y))*.32,.001,.045);
  float cut=path?.0048:.006;
  float joint=1.-smoothstep(cut-fw,cut+fw,edge);
  float bevel=smoothstep(.004,.024+fw,edge);
  float bloom=pow(1.-smoothstep(0.,.095,edge),2.);
  float crack=smoothstep(.16,.31,speck)*bloom;
  vec3 age=mix(vec3(.93,.99,1.06),vec3(1.13,1.,.85),other);
  tint=mix(field,grit,.22)*age*(.78+n*.39+(.22-dirt)*.90);
  tint=mix(tint,vec3(lightness(tint)),.28);
  tint*=path?vec3(1.03,1.01,.94):vec3(1.16,1.12,1.04);
  if(border>.5){
    tint*=vec3(1.52,1.41,1.24);
    float line=min(abs(seam.x-.046),abs(seam.x-.067));
    tint*=.64+.36*smoothstep(.002,.007+fw,line);
  }
  float moss=clamp(ambient.b*1.25+dirt*2.2-.35,0.,1.);
  tint=mix(tint,vec3(.079,.087,.029),moss*min(1.,bloom+.17)*.79);
  tint*=1.-.19*bloom+.156*(1.-bevel)-.21*crack;
  tint=mix(tint,vec3(.043,.038,.031)*(.7+grit.g*1.5),joint*.87);
  tint*=ambient.r;
  float openSky=1.-ambient.g;
  damp=conditions.x*openSky*(.54+.46*smoothstep(.11,.19,dirt));
  polish=mix(.73-(path?.13:0.)+.2*n,.19+.14*other,damp)+.072*joint;
  h=visible*((lightness(field)*.008+speck*.004)-.004*joint+.0024*bevel-.002*crack);
  h*=1.-damp*.87;
  sky=damp*ambient.r*(1.-.64*joint);
  tint*=1.-.48*damp;
  if(snow>.01){
    float frost=clamp(openSky*(.60+1.38*dirt+.09*n-.17*joint-.19*(run?1.:0.)),0.,1.);
    tint=mix(tint,vec3(.72,.80,.85)*ambient.r,snow*frost);
  }
 }else if(key==31.){
  if(st.y>.50){
    vec3 rock=mineralAt(q.xz*.31,vec2(0.,.5));
    vec3 mica=mineralAt(q.xz*1.73,vec2(0.));
    vec2 p=vec2(fract(st.x),fract(2.*st.y));
    vec2 joint=min(p,1.-p)*vec2(1.34,.628);
    float edge=min(joint.x,joint.y);
    float groove=1.-smoothstep(.001,.010+min(.08,fwidth(edge)),edge);
    float side=smoothstep(2.73,3.32,abs(q.x));
    float dust=patinaHash(floor(vec2(st.x, (q.z-9.8)/.6)));
    tint=(rock*.57+mica*.19+vec3(.054,.061,.068))*(.87+.24*dust-.41*side);
    tint*=vec3(.86,.93,1.03);
    tint*=1.-.54*groove-.22*(1.-smoothstep(0.,.036,edge));
    float incision=abs(edge-.04);
    tint*=.78+.22*smoothstep(.001,.006,incision);
    h=rock.r*.006+mica.g*.005-.002*groove;
    if(abs(q.x)<.659){
      vec2 uv=vec2(.5+q.x/1.32,patinaMirror(vec2(0.,(q.z-9.80)/2.4)).y);
      float joint=1.-smoothstep(.003,.018,min(uv.x,1.-uv.x));
      vec3 path=texture2D(intaglio,vec2(.012)+uv*.475).rgb;
      tint=mix(tint,path*vec3(.68,.77,.85),.75);
      tint*=1.-.55*joint-.25*groove;
      h+=.012*lightness(path);
    }
    polish=.72;
    tint=mix(tint,vec3(.79,.85,.9),snow*.67);
  }else{
    vec2 tile=vec2(st.x,1.-st.y*2.);
    vec2 p=vec2(patinaMirror(tile*vec2(3.,1.)).x,tile.y);
    tint=texture2D(intaglio,vec2(.509,.009)+.481*p).rgb;
    tint*=vec3(.70,.77,.89)*(.73+.3*sin(3.14*tile.y));
    h=.008*lightness(tint);
  }
}else if(key==3.||key==27.||key==29.){
  vec3 stone=mineralAt(bend*.42,vec2(0.,.5));
  vec3 grain=mineralAt(bend*1.58,vec2(0));
  float v=lightness(stone)+.33*lightness(grain);
  tint=stone*.69+vec3(.13,.133,.134)+grain*.24;
  tint*=vec3(.91,.97,1.025);
  if(key==27.)tint=mix(tint,vec3(.62,.562,.469),.43);
  if(key==29.)tint=grain*.86+stone*.08;
  float base=smoothstep(.12,1.6,q.y);
  tint*=.72+.28*base;
  polish=.61;
  h=(v*.0045)*(1.-smoothstep(6.,27.,depth));
}else if(key==65.){
  // Milky glass at the base, deepening to translucent blue at the lip.
  float seam=abs(st.x-.5);
  float flute=sin(46.*seam+.92*sin(st.y*8.));
  float pool=smoothstep(.047,.954,st.y+.161*seam-.024*flute);
  float vein=smoothstep(.77,1.,flute);
  float light=1.-smoothstep(.0,.758,st.y);
  float edge=smoothstep(.416,.493,seam);
  vec3 ice=mix(vec3(.91,.891,.61),vec3(.243,.848,.926),smoothstep(.0,.691,pool));
  ice=mix(ice,vec3(.022,.206,.463),smoothstep(.423,1.,pool));
  ice=mix(ice,vec3(.784,.884,.934),.193*vein+.202*edge);
  tint=ice;
  h=.00129*vein;
  polish=.165+.021*flute;
  sky=1.16;
  incandescence=ice*(.186+.362*conditions.z)+light*vec3(.813,.363,.076)*(.781+.697*conditions.z);
  incandescence+=vec3(.183,.367,.343)*max(vec3(0.),diffuseColor.rgb-1.);
}else if(key==66.||key==67.||key==68.){
  float fibre=sin(73.*st.x+2.99*st.y+sin(q.z*6.));
  float grass=key==67.?1.:0.;
  float cold=key==66.?1.:garden.z;
  if(key==68.&&garden.z>.5)discard;
  float dry=mix(1.,.876+.112*fibre,cold);
  float ochre=grass*garden.z;
  tint=vec3(dry)+ochre*vec3(1.472,-.221,-.205);
  polish=.706;
  float dust=texture2D(mineral,.503+.489*patinaMirror(bend*1.14)).g;
  float layer=snow*smoothstep(.456,.92,axis.y)*smoothstep(.083,.216,q.y+.103*dust);
  layer*=.38+.594*smoothstep(.079,.471,dust+.126*fibre+.232*up.x);
  #ifdef USE_COLOR
    incandescence=vColor.rgb*(.137+.123*grass)+vec3(.274,.341,.453)*layer*(.231+.769*daylight);
    tint=mix(tint,vec3(.91,.962,1.)/max(vColor.rgb,vec3(.019)),.521*layer);
  #endif
  h=fibre*.00039;
}else if(key==64.){
  vec3 stone=mineralAt(bend*.914,vec2(0.,.5));
  vec3 wet=texture2D(poolStudy,.511+.478*patinaMirror(bend*.214)).rgb;
  vec3 pepper=mineralAt(bend*2.889,vec2(.5,.5));
  float level=smoothstep(.032,.374,q.y+.154*pepper.r);
  float dry=smoothstep(.041,.214,q.y-.07*pepper.g);
  tint=mix(wet*vec3(.531,.788,.412),stone*.856+.238*pepper,level);
  tint*=.611+.347*dry;
  tint=mix(tint,vec3(.713,.792,.843),snow*smoothstep(.549,.901,up.y)*dry);
  tint+=.073*level;
  polish=.328+.46*dry;
  sky=.217*(1.-dry);
  h=.012*lightness(stone)+.004*lightness(pepper);
}else if(key==57.||key==58.){
  vec2 pt=key==57.?vec2(1.-patinaMirror(st).x,1.-st.y):st;
  vec2 start=vec2(key==57.?.007:.507,.008);
  vec3 gem=texture2D(poolStudy,start+.484*pt).rgb;
  float wire=smoothstep(.14,.51,gem.r)*smoothstep(.37,.71,gem.g);
  h=.0038*wire+lightness(gem)*.0027;
  sky=.41;
  polish=.342-.139*wire;
  alloy=.225+.38*wire;
  tint=gem*(1.12+.273*wire);
  incandescence=gem*.239;
}else if(key==59.){
  vec3 leaf=texture2D(poolStudy,vec2(.013,.512)+.48*st).rgb;
  float back=gl_FrontFacing?1.:.62;
  vec3 filterRGB=vec3(1.22,1.253,1.237)+garden.x*vec3(1.033,.22,-.019)+garden.y*vec3(-.292,.017,.687);
  tint=leaf*filterRGB*back;
  float ochre=(1.-garden.x-garden.y-garden.z)*smoothstep(.307,.913,.51+.47*sin(q.x*.68+q.z*1.382));
  tint=mix(tint,vec3(.776,.575,.073)*(leaf.g*1.37),ochre*.622);
  sky=.29;polish=.473;
  h=.012*leaf.r;
  #ifdef USE_COLOR
    incandescence=tint*vColor.rgb*.192;
  #endif
}else if(key==60.){
  vec2 bed=q.xz;
  vec2 drift=vec2(.143,-.196)*poolTime;
  vec2 uv=.418*bed+.116*sin(bed.yx*1.986)+.014*sin(3.172*bed-drift);
  vec3 pebble=texture2D(poolStudy,.508+.482*patinaMirror(uv)).rgb;
  float local=smoothstep(.21,3.082,5.5-abs(bed.y-17.));
  float av=lightness(pebble);
  float bright=.52+.47*sin(bed.x*1.21-bed.y+sin(bed.y*2.91));
  float field=sin(2.687*bed.x+.98*sin(bed.y*3.83+drift.x)+drift.y)+sin(3.636*bed.y+1.274*sin(bed.x*2.36+drift.y));
  float glint=pow(max(0.,1.-abs(field)*.807),6.)*bright;
  tint=mix(pebble*vec3(.652,.938,.806),vec3(.023,.135,.119),.192+local*.482);
  tint+=vec3(.118,.269,.188)*glint*(.63+av);
  tint*=.54+.431*bright;
  tint*=.372+.735*smoothstep(.923,2.08,distance(bed,vec2(-20.5,15.8)));
  incandescence=tint*.206;
  polish=.918;h=.0143*av;
}else if(key==61.){
  float v=st.y;
  float seam=abs(st.x-.5);
  float stria=.42+.58*sin(st.x*73.+2.7*sin(2.763*v)+4.681*v);
  float sheen=smoothstep(.24,1.,.771*v+seam);
  tint=mix(vec3(1.023,.867,.681),vec3(1.067,.654,.766),smoothstep(.02,.373,v));
  tint=mix(tint,vec3(1.089,.123,.321),sheen*(.715+.168*stria));
  float milk=.653*garden.x+.873*garden.y*smoothstep(.43,.929,sin(.471*q.x+.937*q.z));
  vec3 ivory=mix(vec3(1.,.821,.379),vec3(1.02,1.04,.98),smoothstep(.04,.607,v));
  tint=mix(tint,ivory*.824,milk);
  tint*=.96+.043*stria;
  #ifdef USE_COLOR
    incandescence=tint*vColor.rgb*(.301+.134*v)*(1.-.422*milk);
  #endif
  h=.000362*stria;polish=.62;
}else if(key==63.){
  float fibre=patinaHash(floor(st*vec2(83.,217.)));
  float wax=1.-smoothstep(.0,.858,st.y);
  tint=vec3(.964+.053*fibre)+wax*vec3(.479,.377,.064);
  h=fibre*.000074;
  sky=.229;polish=.521;
  #ifdef USE_COLOR
    incandescence=mix(vColor.rgb,vec3(1.,.683,.304),wax*.335)*(.323+.271*conditions.z+.217*wax);
  #endif
}else if(key==62.){
  tint=vec3(.347,.514,.388);
  h=.0;polish=.118;sky=2.15;alloy=.412;
  incandescence=skyEdge*.172;
}else if(key==44.||key==45.){
  float fiber=.52+.48*sin(82.*st.x+2.51*sin(st.y*8.)+st.y*5.);
  float edge=abs(st.x-.5);
  float vein=1.-smoothstep(.003,.032,edge);
  tint=vec3(.936+.08*fiber+vein*.127);
  if(key==44.){
    tint*=vec3(1.07,.87+.173*st.y,.89+.15*st.y);
    polish=.711;
  }else{
    tint+=vec3(.151,.134,.016)*vein;
    polish=.45;
  }
  #ifdef USE_COLOR
    incandescence=tint*vColor.rgb*(key==44.?.371:.204);
  #endif
  h=.000349*fiber;
}else if(key==55.||key==56.){
  // Cast surface with green oxidation caught in recesses and warm metal
  // on high spots. Worn bands and the main casting share a world grain.
  vec3 speck=mineralAt(bend*1.36,vec2(0.));
  vec3 aged=texture2D(foundry,vec2(.51,.01)+.479*patinaMirror(bend*.64)).rgb;
  float oxide=clamp(.321+2.57*(aged.g-aged.r)+1.053*speck.g,0.,1.);
  float wear=.522+1.65*lightness(aged)+1.08*speck.g;
  tint=mix(vec3(.239,.141,.057),vec3(.018,.163,.153),oxide)*wear;
  tint+=vec3(.067,.169,.159)*smoothstep(.414,.817,oxide);
  if(key==56.){
    vec3 foil=texture2D(foundry,vec2(.01,.509)+.48*patinaMirror(st)).rgb;
    float relief=lightness(foil);
    tint*=.553+.82*relief;
    tint+=vec3(.403,.211,.077)*smoothstep(.163,.419,relief);
    h=.00576*relief;
  }
  h+=.00164*speck.r+.0011*aged.g;
  sky=.578;alloy=.58;polish=.446+.082*oxide-.31*speck.g;
  incandescence=.321*tint;
}else if(key==52.){
  // Closed rings in the end grain of a single block. The lines turn over
  // the crown, with short ray flecks running across the growth rings.
  vec3 p=q*vec3(5.49,7.3,5.88);
  float rings=length(vec2(p.x-p.z*.287+1.916,p.z*.863-p.y*.274-.361));
  float wave=sin(p.z*3.4+p.x*.76)*1.02+sin(p.x*4.2+p.z)*.47;
  float turn=rings*.21+.086*wave;
  vec3 heart=mineralAt(vec2(turn*.969,p.y*.167+turn*.127),vec2(.5,.5));
  vec3 fleck=mineralAt(vec2(bend.x*.56,bend.y*3.34+turn*.19),vec2(0.,.5));
  float t=rings*24.8+8.*heart.r+1.13*sin(p.y*1.42)+wave;
  float fine=1.-smoothstep(.56,2.78,fwidth(t));
  float curl=(.52*sin(t)+.33*sin(2.16*t)+.16*sin(4.*t))*fine;
  float ray=smoothstep(.125,.344,heart.g);
  tint=mix(vec3(.136,.019,.007),vec3(.557,.103,.021),.369+.124*curl+.19*ray+.31*fleck.r+.081*sin(t*.41));
  tint*=.80+1.12*heart.g;
  polish=.34-.073*curl+.077*fleck.g;sky=.303;
  incandescence=.249*tint;h=.00019*curl+.00076*heart.g+.00018*fleck.r;
}else if(key==54.){
  // Paired stems wind around chased, eight-petalled daisies. Preserve
  // gold edge lines in the distance while filtering the smaller inlay.
  vec2 pt=vec2((fract(st.x+.5)-.5)*1.67,st.y-.5);
  float edge=abs(pt.y);
  float d=length(pt);
  float angle=atan(pt.y,pt.x+.000001);
  float stroke=.012+min(.07,fwidth(pt.y)*.84);
  float petals=.311+.069*cos(8.*angle);
  float flower=1.-smoothstep(.028,.028+stroke,abs(d-petals));
  float heart=1.-smoothstep(.067,.068+stroke,min(d,abs(d-.154)*2.36));
  float stem=abs(pt.y-.199*sin(6.283185*st.x));
  float vine=(1.-smoothstep(.022,.022+stroke,stem))*smoothstep(.362,.426,abs(pt.x));
  float leaf=abs(length(vec2((abs(pt.x)-.587)*1.15,(pt.y+sign(pt.x)*.17)*2.12))-.16);
  vine=max(vine,1.-smoothstep(.027,.027+stroke,leaf));
  float pattern=max(heart,max(flower,vine));
  pattern=mix(pattern,.25,smoothstep(.03,.146,fwidth(pt.x)));
  float line=1.-smoothstep(.02,.022+stroke,abs(edge-.466));
  float detail=max(line,pattern);
  vec3 aged=mineralAt(bend*1.437,vec2(0.));
  tint=mix(vec3(.062,.035,.014),vec3(.834,.435,.133),detail)*(.87+1.31*aged.g);
  alloy=.46;sky=.368;polish=.366;
  incandescence=tint*.191;
  h=.00157*detail+.00091*aged.r;
}else if(key==53.){
  // Planished bronze. The soft paired ridges remain visible inside the lip.
  vec3 wear=mineralAt(bend*.956,vec2(0.));
  vec2 xy=vec2(st.x*67.,st.y*15.);
  xy.x+=.5*floor(mod(xy.y,2.));
  float dimple=1.-smoothstep(.07,.5,length(fract(xy)-.5));
  float dark=smoothstep(.65,.99,st.y);
  tint=mix(vec3(.283,.124,.035),vec3(.819,.417,.109),.13+wear.g*1.81+.13*dimple);
  tint*=1.-.27*dark;
  alloy=.586;polish=.29+.14*wear.g;sky=.527;
  incandescence=tint*.162;
  h=.00087*dimple+.002*wear.g;
}else if(key==47.){
  vec2 p=vec2(st.x,1.-st.y);
  vec3 skin=texture2D(foundry,.003+.494*p).rgb;
  float d=length(st-.5);
  tint=skin*(1.04-.33*smoothstep(.40,.51,d));
  float grain=texture2D(foundry,vec2(.51,.01)+.478*patinaMirror(p*6.)).g;
  h=grain*.0018+lightness(tint)*.00073;
  incandescence=tint*.265;
  polish=.622;
}else if(key==48.){
  vec3 aged=texture2D(foundry,vec2(.509,.009)+.481*patinaMirror(st)).rgb;
  float speck=texture2D(foundry,vec2(.509,.009)+.481*patinaMirror(st*3.1)).r;
  float v=lightness(aged);
  tint=aged*vec3(1.29,1.28,1.42)+vec3(.034,.019,.008);
  tint*=.848+.65*speck;
  h=.0021*v+.00094*speck;
  alloy=.583;polish=.413-.17*v;sky=.47;
  incandescence=tint*.226;
}else if(key==49.||key==50.){
  vec2 p=vec2(key==49.?0.:.5,.5);
  vec2 q1=patinaMirror(vec2(1.-st.x,st.y));
  vec3 foil=texture2D(foundry,p+.006+.488*q1).rgb;
  float level=lightness(foil);
  float lost=texture2D(foundry,vec2(.51,.01)+.48*patinaMirror(st*1.79)).g;
  tint=foil*(.919+.76*lost);
  alloy=key==49.?.485:.239;
  polish=.469-level*.23;
  sky=.424;
  h=(key==49.?.015:.0013)*level+.001*lost;
  incandescence=tint*(key==49.?.141:.19);
}else if(key==51.){
  float ray=sin(st.y*7.214+38.*st.x+sin(7.*st.x)*3.);
  float thread=sin(st.y*4.621+130.*st.x+ray*3.);
  float age=mineralAt(vec2(st.x*1.91,st.y),vec2(.5)).r;
  tint=vec3(.32,.129,.063)*(.691+age*1.062+ray*.135+thread*.099);
  polish=.497;sky=.292;
  h=.003*age+.00037*thread;
  incandescence=tint*.201;
}else if(key==69.){
  // Amber earthenware with fine pinholes in the fired surface. The baked
  // visibility travels with each casting. Snow rests on the raised edges.
  vec3 kiln=mineralAt(bend*1.94,vec2(0));
  float pits=lightness(mineralAt(bend*8.74,vec2(0)));
  float sheen=smoothstep(.03,.31,kiln.g);
  tint=vec3(.817,.788,.738)+vec3(.37,.506,.426)*kiln.g+.256*pits;
  sky=.352;
  polish=.379-.101*sheen+.071*kiln.b;
  alloy=.096;
  float powder=snow*smoothstep(.412,.867,up.y+.211*kiln.g);
  #ifdef USE_COLOR
    incandescence=tint*vColor.rgb*.067;
    tint=mix(tint,vec3(.765,.834,.871)/max(vec3(.067),vColor.rgb),powder*.827);
  #endif
  polish=mix(polish,.73,powder);
  h=.00186*kiln.g+.00089*pits;
}else if(key==46.){
  float vein=lightness(mineralAt(face*4.71,vec2(0)));
  tint=vec3(.884+.531*vein);
  sky=.679;
  #ifdef USE_COLOR
    incandescence=tint*vColor.rgb*.207;
  #endif
  polish=.203+.137*vein;
  h=.00034*vein;
}else if(key==43.){
  vec2 p=(st-.5)*vec2(1.,1.34);
  vec2 rim=vec2(.5,.67)-abs(p);
  float d=min(rim.x,rim.y);
  float fw=clamp(fwidth(d),.0003,.011);
  vec3 yarn=texture2D(silk,vec2(.513,.014)+.471*patinaMirror(p*1.29+.5)).rgb;
  vec3 dark=vec3(.028,.044,.069);
  vec3 ochre=vec3(.59,.351,.139);
  tint=vec3(.177,.016,.018)+yarn*.52;
  if(d<.089){
    float along=rim.x<rim.y?p.y:p.x;
    float curl=length(vec2(d-.048,.077*(fract(along*13.)-.5)));
    tint=mix(dark,ochre,(1.-smoothstep(.003,.006+fw,abs(curl-.022)))*.762);
    float thread=min(abs(d-.014),abs(d-.081));
    tint=mix(tint,ochre,1.-smoothstep(.002,.004+fw,thread));
  }else{
    vec2 uv=(p+.313)/.626;
    vec3 knot=texture2D(enamel,vec2(.011,.511)+.478*clamp(uv,0.,1.)).rgb;
    float weaving=1.-smoothstep(.295,.31,length(p));
    tint=mix(tint,knot*vec3(.79,.523,.398),weaving*.84);
    tint=mix(tint,ochre,(1.-smoothstep(.003,.008+fw,abs(length(p)-.314)))*.716);
  }
  polish=.87;
  incandescence=tint*.151;
  h=.003*lightness(yarn);
${pierFinish}
}else if(key==42.){
  // Long, staggered boards lacquered by hand. Light from the doors is
  // broken by the run of the grain. A narrow strip shines under the lamps.
  vec2 s=q.xz/vec2(.369,3.347);
  s.y+=.32*mod(floor(s.x+.0001),3.);
  float id=patinaHash(floor(s));
  vec2 edge=min(fract(s),1.-fract(s))*vec2(.369,3.347);
  float d=min(edge.x,edge.y);
  float fw=clamp(fwidth(q.x)*.15+fwidth(q.z)*.15,.002,.027);
  float seam=smoothstep(.003-fw,.005+fw,d);
  float lip=smoothstep(.004,.019,d);
  float grain=lightness(mineralAt(s*vec2(.417,.56)+id*3.7,vec2(.5)));
  float room=q.z>-89.?q.z+74.5:q.z>-126.?q.z+112.:q.z+158.;
  float sill=q.z>-89.?5.76:q.z>-126.?8.323:8.56;
  float rim=q.z>-89.?.27:q.z>-126.?.587:1.41;
  float door=smoothstep(sill-7.4,sill+.44,room)*(1.-smoothstep(1.84,3.84,abs(q.x+.095*room)));
  float votive=exp(-abs(room-rim)*.921)*(1.-smoothstep(4.,5.9,abs(q.x)));
  float glint=.77+.23*sin(q.x*8.46+grain*3.);
  float lampRow=exp(-abs(q.z+119.127)*.77)*
    (.2+.47*exp(-pow(abs(abs(q.x)-1.956),2.)*.92)+.2*exp(-pow(abs(abs(q.x)-6.12),2.)*.34));
  votive+=lampRow;
  float fine=smoothstep(.04,.33,grain);
  float luster=(.743+id*.207+grain*2.37)*(.49+.327*seam+.183*lip);
  tint=vec3(.146,.054,.024)*luster;
  incandescence=luster*(vec3(.012,.005,.003)+daylight*door*vec3(.043,.026,.018)
    +vec3(.063,.019,.004)*votive*glint*(.753+fine));
  polish=.489-.101*lip+.083*grain;
  h=(.00221*seam+.00137*lip+.0033*grain)*(1.-smoothstep(.004,.024,fw));
  sky=.21+.316*door;
}else if(key==4.||key==5.||key==6.){
  vec2 wall=key==5.?vec2(q.x+q.z*.76,q.y):face;
  vec2 uv=wall*vec2(.78,.29);
  vec3 paint=mineralAt(uv,vec2(.5,0.));
  vec3 wood=mineralAt(uv*.59,vec2(.5,.5));
  float v=lightness(wood);
  if(key==4.){
    vec3 wash=mineralAt(face*.28,vec2(0));
    vec3 chalk=mineralAt(face*.85,vec2(0.,.5));
    float rise=smoothstep(.4,2.0,q.y);
    float leak=smoothstep(.41,.76,chalk.r*.72+wash.r);
    tint=(paint*.57+vec3(.17,.013,.009))*(.74+1.22*wash.g);
    tint*=.79+.21*rise;
    tint=mix(tint,chalk*vec3(.35,.19,.17),leak*(1.-rise)*.56);
    if(q.y<.69){
      vec2 p=wall*vec2(2.3,7.);
      p.x+=.5*mod(floor(p.y),2.);
      float line=min(abs(fract(p.x+.5)-.5),abs(fract(p.y+.5)-.5));
      tint=wash*vec3(.78,.78,.79)*(.88+.27*patinaHash(floor(p)));
      tint*=.7+.3*smoothstep(.006,.046,line);
    }
    polish=.83;
    h=.006*wash.r;
  }else if(key==5.){
    tint=(paint*vec3(.88,1.1,1.16)+vec3(.103,.0095,.0048))*(.88+1.26*v);
    tint*=.74+.26*smoothstep(.27,2.75,q.y);
    polish=.30+.22*paint.g+.14*v;
    sky=.23;
    h=v*.0025;
  }else{
    tint=wood*vec3(.83,.69,.56);
    polish=.53;
    h=v*.008;
  }
}else if(key==7.||key==24.||key==25.||key==26.){
  // Long lintels carry two half dragons framing a pearl. At the corners
  // separate lotus and phoenix bands mark the lower and the upper beams.
  vec2 uv=vec2(st.x,1.-st.y);
  if(key==7.)uv=vec2(.011+.978*patinaMirror(vec2(uv.x,0.)).x,.006+uv.y*.232);
  if(key==24.)uv=vec2(.009+.982*uv.x,.254+uv.y*.232);
  if(key==25.)uv=vec2(.012+.976*uv.x,.501+uv.y*.205);
  if(key==26.)uv=vec2(.01+.231*uv.x,.726+.26*uv.y);
  tint=texture2D(painter,uv).rgb;
  float foil=smoothstep(.15,.67,tint.r);
  tint*=vec3(.88,.89,.93);
  alloy=.06+.41*foil;polish=.58-.26*foil;
  incandescence=tint*(.095+.09*conditions.z);
  h=foil*.0026;
}else if(key==8.){
  // Paper above a double recessed panel. The lattice casts a relief shadow
  // on the translucent paper. Only the paper transmits light at night.
  vec2 p=vec2(st.x,1.-st.y);
  vec2 fromEdge=min(p,1.-p);
  float wood=.79+.38*mineralAt(face*.73,vec2(0)).r;
  tint=vec3(.16,.018,.009)*wood;
  polish=.51;
  if(fromEdge.x>.065&&p.y>.044&&p.y<.691){
    vec2 window=vec2((p.x-.065)/.87,(p.y-.044)/.647);
    vec2 glass=vec2(.017+.46*window.x,.007+.331*patinaMirror(window*vec2(1.,3.95)).y);
    vec3 hex=texture2D(joiner,glass).rgb;
    float lit=smoothstep(.025,.56,hex.g);
    float rim=min(min(window.x,1.-window.x)*.71,min(window.y,1.-window.y)*2.);
    float dark=smoothstep(0.,.12,rim);
    tint=hex*vec3(.47,.365,.294)*(.59+.38*dark);
    tint+=vec3(.045,.009,.003)*(1.-lit);
    incandescence=(emissive+vec3(1.,.43,.134)*(.07+conditions.z*.662))*lit*(.40+.49*dark);
    h=-.006*lit;
  }
  if(p.y>.735&&p.y<.958&&fromEdge.x>.067){
    vec2 u=vec2((p.x-.067)/.866,(p.y-.735)/.223);
    tint=texture2D(joiner,vec2(.508,.007)+u*.484).rgb*.56;
    h=.006*lightness(tint);
  }
  if(abs(fromEdge.x-.038)<.006||abs(p.y-.715)<.002||abs(fromEdge.y-.02)<.002){
    tint=vec3(.62,.315,.071);alloy=.49;
  }
}else if(key==9.||key==33.||key==34.){
  // A row of half-round glazed cover tiles, the joint between two pans and
  // the raised lip of each course have independent surface normals.
  vec2 tile=vec2(st.x*72.,st.y*31.);
  float fade=1.-smoothstep(.14,.64,fwidth(tile.x));
  float rowFade=1.-smoothstep(.24,.84,fwidth(tile.y));
  float x=fract(tile.x);
  float a=abs(x-.5)*2.;
  float arc=sqrt(max(0.,1.-a*a*3.74));
  float shade=smoothstep(.36,.6,a)*(1.-smoothstep(.59,.95,a));
  float y=fract(tile.y+.16*step(.5,a));
  float lip=(1.-smoothstep(.0,.087,y))*.74;
  float lap=smoothstep(.93,1.,y);
  float n=patinaHash(floor(tile));
  float kiln=.82+n*.28;
  float rib=mix(.30,.19+arc*.44-shade*.35,fade);
  vec3 body=key==9.?vec3(.67,.301,.042):key==33.?vec3(.02,.207,.113):vec3(.02,.052,.095);
  tint=body*(.53+rib);
  tint*=mix(1.,kiln-lip*.68+lap*.27,rowFade);
  // Powder collects in each pan. Wind scours the convex ribs and the
  // clear lip of each overlapping tile. The glazed edges remain visible.
  float powder=snow*smoothstep(.184,.834,abs(up.y));
  float cap=powder*(.937-.188*fade*arc-.127*lip*rowFade-.036*n);
  tint=mix(tint,vec3(.727,.813,.899)*(.896+.109*n*rowFade),cap);
  polish=mix(.34-.067*arc+.054*n,.879,powder);
  alloy=.075*(1.-powder);
  sky=.3-.201*powder;
  h=(.015*arc-.0028*shade+.003*lap*rowFade)*fade*(1.-.41*powder);
  if(!gl_FrontFacing){tint=vec3(.118,.027,.016);h=0.;sky=0.;}
}else if(key==37.){
  // A pair of mirrored fields aligns the painted lotus around a full turn.
  vec2 motif=patinaMirror(vec2(st.x*2.,st.y));
  tint=texture2D(enamel,vec2(.006,.489)+vec2(.488,-.482)*motif).rgb;
  float blueLine=1.-smoothstep(.014,.021+min(.039,fwidth(st.y)),min(abs(st.y-.15),abs(st.y-.851)));
  tint=mix(tint,vec3(.018,.079,.246),blueLine*.69);
  sky=.81;
  polish=.198;
  incandescence=tint*.125;
}else if(key==39.||key==40.||key==41.){
  vec2 corner=key==40.?vec2(0.,.5):key==41.?vec2(.5):vec2(.5,0.);
  vec2 motif=vec2(st.x,1.-st.y);
  tint=texture2D(enamel,corner+.009+.482*patinaMirror(motif)).rgb;
  bool silkKnot=key==40.;
  alloy=silkKnot?.04:key==39.?.48:.33;
  polish=silkKnot?.766:.396;
  h=(silkKnot?.002:.014)*lightness(tint);
  incandescence=tint*(silkKnot?.12:.16);
}else if(key==38.){
  vec3 dab=mineralAt(bend*.64,vec2(0.));
  tint=vec3(.519,.254,.047)*(.74+1.82*dab.g);
  alloy=.53;polish=.376;sky=.41;
  h=.0025*dab.r;
}else if(key==32.){
  vec2 pt=face*2.66;
  vec2 m=fract(pt);
  vec2 f=min(m,1.-m);
  float d=min(f.x,f.y),joint=1.-smoothstep(.005,.019+min(.075,fwidth(d)),d);
  float coat=patinaHash(floor(pt));
  float fleck=lightness(mineralAt(bend*.759,vec2(0.)));
  tint=vec3((.69+.25*coat+fleck*.6)*(1.-joint*.62));
  h=.00085*fleck-.0037*joint;
  polish=.21+.12*coat;
  sky=.69;
  alloy=.11;
}else if(key==35.||key==36.){
  vec2 u=.5*patinaMirror(vec2(st.x*3.,1.-st.y));
  vec3 silkTone=texture2D(silk,u+vec2(.50,0.)).rgb;
  float petals=lightness(silkTone);
  float rib=smoothstep(.35,.92,abs(sin(st.x*3.1415926*12.)));
  float weave=.9+.1*cos(st.y*122.);
  float heat=.30+sin(3.14159*clamp(st.y,0.,1.))*.5;
  tint=key==35.?vec3(.69,.026,.008)+silkTone*.25:vec3(.89,.666,.33)+.107*petals;
  tint*=(.76+.24*rib)*weave;
  incandescence=(key==35.?vec3(1.,.125,.014):vec3(1.,.513,.174))*(.48+conditions.z*1.57)*heat*(.64+rib*.52+petals*.54);
  h=petals*.0031+rib*.001;
  polish=.73;
}else if(key==10.||key==18.){
  vec3 speck=mineralAt(bend*1.21,vec2(0.));
  float oil=speck.g;
  tint=key==10.?vec3(.95,.499,.09)*(.76+1.15*oil):mix(vec3(.079,.084,.056),vec3(.033,.118,.112),smoothstep(.18,.30,oil));
  alloy=key==10.?.64:.41;
  polish=.343-.27*oil;
  sky=.61;
  h=.00072*oil;
  incandescence=tint*(.12+.08*daylight);
}else if(key==11.){
  tint=vec3(.75+mineralAt(face*.86,vec2(0)).g*1.37);
  polish=.49;
  alloy=.07;
}else if(key==19.||key==30.){
  tint=vec3(1.,.96,.88);
  incandescence=key==19.?vec3(1.,.087,.009)*(.47+conditions.z):vec3(1.,.40,.071)*(.42+conditions.z*2.29);
}else if(key>=20.&&key<=23.){
  vec2 u=vec2(st.x,1.-st.y);
  vec2 area=vec2(mod(key,2.),step(22.,key))*.5;
  tint=texture2D(silk,area+.012+.476*patinaMirror(u)).rgb;
  polish=.62;
  h=lightness(tint)*.0021;
  incandescence=tint*.065;
}else if(key>=12.&&key<=17.||key==28.){
  vec2 u=.009+.482*vec2(st.x,1.-st.y);
  if(key==12.)tint=texture2D(joiner,u+vec2(.50,0.)).rgb;
  if(key==13.)tint=texture2D(intaglio,u).rgb;
  if(key==14.)tint=texture2D(intaglio,u+vec2(0.,.5)).rgb;
  if(key==15.)tint=texture2D(joiner,u+vec2(0.,.5)).rgb;
  if(key==16.)tint=texture2D(intaglio,u+vec2(.50,0.)).rgb;
  if(key==17.)tint=texture2D(silk,u+vec2(.50,0.)).rgb;
  if(key==28.)tint=texture2D(joiner,u+vec2(.5)).rgb;
  if(key==13.||key==16.)tint*=vec3(.91,.98,1.06);
  bool metal=key==14.||key==15.||key==28.;
  alloy=metal?.47:.06;
  polish=metal?.375:.56;
  h=.008*lightness(tint);
  incandescence=tint*(metal?.14:.053);
}
if(key>2.&&key!=9.&&key<33.){
  damp=conditions.x*step(.35,up.y)*.62;
  polish=mix(polish,.24,damp);
}
diffuseColor.rgb*=tint;
totalEmissiveRadiance=incandescence;
`;

export class PalaceWorkshop {
  readonly light=new FloorLight();
  private readonly shared;
  private fittings?:T.MeshStandardMaterial;
  private fixtures?:T.MeshStandardMaterial;
  private readonly sight:PainterlyAtmosphereUniforms["uWalker"];
  private readonly cache=new Map<number,T.MeshStandardMaterial>();
  constructor(atm:PainterlyAtmosphereUniforms,private track:Disposal){
    this.sight=atm.uWalker;
    this.shared={
      poolStudy:bind(pond,track),poolTime:atm.uTime,
      foundry:bind(foundry,track),enamel:bind(enamel,track),mineral:bind(stone,track),painter:bind(beams,track),joiner:bind(joinery,track),
      intaglio:bind(relief,track),silk:bind(silks,track),floorLight:{value:track(this.light.map)},
      rect:{value:this.light.rect},haze:atm.uMistColor,skyEdge:atm.uRimColor,density:atm.uMistDensity,
      conditions:atm.uClimate,frostCover:atm.uFrost,garden:atm.uSeason,time:atm.uTime,breeze:atm.uWindStrength,
    };
  }
  readonly section=new T.Vector4(0,0,1,0);
  readonly inspection=rakingLight();
  // A low camera can temporarily look through the back of a doorway.
  // Reserve the first depth interval for the apron itself, across the
  // whole surface including the vertices behind the eye.
  paving(src=this.material()){
    const m=this.clone(src);
    m.customProgramCacheKey=()=>src.customProgramCacheKey()+"-apron";
    m.onBeforeCompile=(shader,renderer)=>{
      src.onBeforeCompile(shader,renderer);
      const relief="varying float apronDepth;\n";
      shader.vertexShader=relief+shader.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
        ${apronVertex}`);
      shader.fragmentShader=relief+shader.fragmentShader.replace("#include <opaque_fragment>",`
        // Recover the uncut depth here. Clamping triangle vertices
        // separately would invert the order of the slab and its bedding.
        ${apronDepth}
        #include <opaque_fragment>`);
    };
    return m;
  }
  masonry(src=this.material()){
    const m=this.clone(src);
    m.customProgramCacheKey=()=>src.customProgramCacheKey()+"-masonry";
    m.onBeforeCompile=(shader,renderer)=>{
      src.onBeforeCompile(shader,renderer);
      shader.uniforms.section={value:this.section};
      shader.fragmentShader="uniform vec4 section;\n"+shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
          if(section.w>0. && dot(section.xyz,vec3(site.xz,1.))<0. && vViewPosition.z<8.74){
            float fade=section.w*(1.-smoothstep(5.92,8.74,vViewPosition.z));
            float screen=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
            if(screen<fade)discard;
          }`);
    };
    return m;
  }
  get terrace(){return this.fittings??=shelterExhibit(this.clone(this.material()),this.sight)}
  get pendant(){return this.fixtures??=shelterLamp(this.clone(this.material()),this.sight,true)}
  get inlay(){
    const {painter,mineral,conditions}=this.shared;
    return {painter,mineral,conditions,...this.inspection};
  }
  get textile(){return this.shared.silk.value}
  get afterglow(){return this.shared.conditions.value.z}
  material(kind:Finish|-1=-1){
    let m=this.cache.get(kind);
    if(m)return m;
    m=this.track(new T.MeshStandardMaterial({
      color:0xffffff,roughness:.64,metalness:.04,
      side:kind===-1||kind===finish.clay?T.DoubleSide:T.FrontSide,
      vertexColors:kind===-1||kind===finish.painted,
    }));
    if(kind===finish.lattice){m.emissive.set('#ffae5e');m.emissiveIntensity=.22}
    const shared=this.shared;
    m.name='Palace / '+(kind===-1?'atelier':Object.keys(finish)[kind]);
    m.customProgramCacheKey=()=>'palace-4-'+kind;
    m.onBeforeCompile=s=>{
      localLight(s);
      Object.assign(s.uniforms,shared);
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
        varying vec3 site;
        varying vec3 craft;
        varying vec3 siteNormal;
        ${kind===-1?'attribute vec3 surface;':''}
      `).replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
        vec4 pl=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pl=instanceMatrix*pl;
        #endif
        site=(modelMatrix*pl).xyz;
        siteNormal=inverseTransformDirection(transformedNormal,viewMatrix);
        craft=${kind===-1?'surface':'vec3(uv,'+kind+'.)'};
      `);
      // Use a literal for fixed-purpose meshes so the compiler eliminates
      // every unused texture lookup, including those in the floor shader.
      const body=kind===-1?decorate:decorate.replace('floor(craft.z+.5)',kind+'.');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+declarations)
        .replace('#include <map_fragment>',body)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=polish;')
        .replace('#include <metalnessmap_fragment>','float metalnessFactor=alloy;')
        .replace('#include <normal_fragment_maps>',`
          normal=weatherNormal(normal,-vViewPosition,h);
        `)
        .replace('#include <opaque_fragment>',`
          float facing=1.-saturate(dot(normal,geometryViewDir));
          vec3 rv=reflect(-geometryViewDir,normal);
          float elevation=inverseTransformDirection(rv,viewMatrix).y;
          vec3 skylight=mix(vec3(.119,.069,.036),haze,.52+.46*elevation);
          float sheen=facing*facing*facing*facing;
          outgoingLight+=skylight*sky*(.029+.26*sheen)*(.46+.54*daylight);
          if(alloy>.22){
            float band=smoothstep(-.05,.05,elevation)*(1.-smoothstep(.16,.67,elevation));
            outgoingLight+=tint*alloy*(.22*band+.37*sheen+.122)*(.57+.43*daylight);
          }
          if(key==61.){
            // Preserve the veins of an ivory flower in direct light. An
            // actual note may still light the cup past the bloom threshold.
            float peak=lightness(outgoingLight);
            float knee=max(0.,peak-.478);
            float room=.267+max(.0,diffuseColor.r-1.)*.87;
            outgoingLight*=(peak-knee+room*knee/(room+knee))/max(.0001,peak);
          }
          float air=1.-exp(-max(0.,depth-11.)*density*.78);
          outgoingLight=mix(outgoingLight,haze,clamp(air*(.58+.42*exp(-.145*max(0.,site.y))),0.,.79));
          #include <opaque_fragment>
        `);
    };
    this.cache.set(kind,m);
    return m;
  }
  clone(src:T.MeshStandardMaterial){
    const d=this.track(src.clone());
    d.onBeforeCompile=src.onBeforeCompile;
    d.customProgramCacheKey=src.customProgramCacheKey;
    return d;
  }
}
