import {walkingAir} from "./air";
import {frameFigure} from "./foldAtDoor";
import {embeddedArt} from "../embeddedArt";
import * as T from 'three';
import {localLight} from "../localLight";
import embroidery from '../../assets/palace/hemSilk.webp?inline';
import drawings from '../../assets/palace/twoShores.webp?inline';
import silks from '../../assets/palace/silks.webp?inline';
import roundels from '../../assets/palace/carvings.webp?inline';
import panel from '../../assets/palace/pouchSilk.webp?inline';
import plaques from '../../assets/palace/talismanFaces.webp?inline';
import type {PainterlyAtmosphereUniforms} from '../celShaders';

export const GOLD=1,HAIR=2,JEWEL=3,SKIN=4,THREAD=5,CREST=6,LIP=7,TWILL=8,LINEN=9,FACE=10,SILK=20;
export const BROCADE=30,ENAMEL=36,PAINTING=42,PORCELAIN=43,REED=44,EMBROIDERY=48;
let keepsakes:{cloth:T.Texture,tablets:T.Texture}|undefined;
export function workshopPaint(){
  return keepsakes??={cloth:colorTexture(panel),tablets:colorTexture(plaques)};
}
export const mountedSilks=`
  uniform sampler2D tCloth,tTablets;
  vec3 mounted(vec2 s,float k) {
    float i=k>=36.?k-36.:k-30.;
    vec2 p=vec2(mod(i,3.),floor(i/3.));
    vec2 uv=(p+mix(vec2(.014),vec2(.986),clamp(s,0.,1.)))/vec2(3.,2.);
    return k>=36.?texture2D(tTablets,uv).rgb:texture2D(tCloth,uv).rgb;
  }
`;
let atlas:{bolts:T.Texture,badges:T.Texture,embroidery:T.Texture,works:T.Texture}|undefined;
function colorTexture(url:string){
  if(typeof document==="undefined")return new T.Texture();
  const t=embeddedArt(url);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.flipY=false;
  return t;
}

// Distances in the model's own face chart keep the eyes and lower lids
// anchored to the carved cheeks. The chart terminates behind both ears.
const portrait=`
uniform vec4 articulation; // speech, phrase, devotional pose, flute
uniform vec4 drawing; // eye separation, lid length, brow arc, smile span
uniform vec4 features; // eye tilt, aperture, brow weight, individual details
uniform vec4 response; // notice, work, listen, new phrase
uniform vec4 temperament; // blink, horizontal and vertical gaze, smile
float pupilInk(float d,float edge){
  return 1.-smoothstep(-edge,edge,d);
}
float oval(vec2 p,vec2 at,vec2 r,float edge){
  return pupilInk((length((p-at)/r)-1.)*min(r.x,r.y),edge);
}
vec3 porcelain(vec3 base,vec2 p,float type){
  float aa=clamp((fwidth(p.x)+fwidth(p.y)*1.78)*.28,.002,.070);
  float lid=clamp(temperament.x,0.,1.);
  float chanting=clamp(temperament.w-3.,0.,1.);
  float glad=temperament.w>=3.?.06:temperament.w;
  float cheerful=smoothstep(1.44,1.72,glad);
  float spoken=articulation.x;
  float reserved=1.-smoothstep(-.6,-.05,glad);
  float monk=step(1.5,type)*(1.-step(5.5,type));
  float elder=1.-step(.5,abs(type-3.));
  float young=1.-step(.5,min(abs(type-4.),abs(type-9.)));
  float older=step(5.5,type)*(1.-step(7.5,type));
  float calm=step(.5,type)*(1.-step(8.5,type))*(1.-.74*young);
  float level=step(7.5,type)*(1.-step(8.5,type));
  float measured=1.-step(.5,abs(type-5.));
  float fine=1.-step(.5,abs(type-7.));
  float age=older+elder;
  float hand=sign(p.x);
  float ax=abs(p.x);
  float quiet=articulation.z;
  float tilt=features.x*(1.-.62*quiet), aperture=features.y, browInk=features.z;
  float dimple=1.-step(.5,abs(features.w-5.));
  float pleased=(1.-step(.5,abs(features.w-4.)))*smoothstep(.08,.96,glad);
  float attentive=step(5.5,features.w);
  float airy=1.-step(.5,abs(features.w-2.));
  vec3 peach=vec3(1.08,.281,.179)*min(1.,base.r*1.17);
  float buoyant=smoothstep(.57,1.66,glad)*(1.-quiet);
  float cheek=exp(-pow(abs(ax-.559)*4.21,2.)-pow(abs(p.y-.273-.017*buoyant)*12.8,2.));
  base=mix(base,peach,(.522-.094*age-.097*level+.082*young+.123*dimple+.076*pleased)*cheek);
  float nose=exp(-dot(vec2(ax*14.,(p.y-.279)*31.),vec2(ax*14.,(p.y-.279)*31.)));
  base=mix(base,peach,nose*(.389+.074*age));
  // Cast a soft contact shadow under the bridge, with the tip caught
  // by the paper window. Both stay with the profile as the face turns.
  float philtrum=oval(p,vec2(.013,.253),vec2(.052+.019*elder,.013+.004*age),.021);
  base*=1.-philtrum*vec3(.107,.225,.278);
  float wingLight=oval(p,vec2(-.038,.312),vec2(.029,.031),.033);
  base+=vec3(.065,.038,.021)*wingLight;
  base+=vec3(.122,.074,.038)*oval(p,vec2(-.016,.292),vec2(.023,.010),aa);
  base+=vec3(.136,.084,.065)*oval(vec2(ax,p.y),vec2(.522,.306),vec2(.024,.009),aa);
  base+=vec3(.114,.061,.05)*oval(vec2(ax,p.y),vec2(.579,.293),vec2(.013,.009),aa);
  if(dimple>.5){
    // Four freckles, deliberately uneven. The smile line rolls them up.
    vec2 q=vec2(ax,p.y+.007*hand-.006*glad);
    float spot=oval(q,vec2(.377,.316),vec2(.015,.008),aa);
    spot+=oval(q,vec2(.449,.306-.014*hand),vec2(.019,.009),aa);
    spot+=oval(q,vec2(.493,.32),vec2(.013,.006),aa);
    spot+=oval(q,vec2(.541,.276+.004*hand),vec2(.014,.008),aa);
    base=mix(base,vec3(.323,.067,.032),.46*min(1.,spot));
  }
  // Eye outline, tinted sclera, iris gradient, lower reflected light.
  vec2 e=vec2(ax-(.024*drawing.x+.386+.026*monk-.008*measured+.011*young-.009*level+.018*aperture-.008*tilt),
    (2.018-.093*young+.206*age+.083*level)*(p.y-.407+.017*young-.007*level+.004*age+.014*aperture+.012*attentive));
  float lashUp=1.-.14*calm+.041*cheerful-.027*age-.032*measured+.271*aperture-.093*attentive;
  float w=.188+.022*drawing.y+.008*calm-.009*older+.004*young-.012*aperture+.012*airy;
  float u=e.x/w;
  float angle=-.005+.006*level-.008*age+.01*fine+.032*tilt+.007*elder;
  float upper=lashUp*(.152-.117*u*u-.031*u*u*u*u)+angle*u;
  float roll=1.-min(1.,u*u);
  float pinch=(.015*dimple+.017*cheerful+.032*pleased+.051*elder+.008*measured+.024*older+.01*age*clamp(glad,0.,1.4));
  float lower=(-.141+.113*u*u+.028*u*u*u*u)*(1.+.138*aperture)+angle*u;
  lower+=roll*pinch;
  upper+=(.011*pleased+.019*elder+.014*older+.006*measured)*roll;
  // The lower eyelid follows the cheek when a listener smiles.
  float follow=clamp(temperament.z,-.9,.86);
  upper+=roll*(.019*response.x-.014*response.y+.024*min(0.,follow)+.01*max(0.,follow));
  lower+=roll*(.012*buoyant+.013*follow-.006*response.x);
  float closed=.023-.044*u*u-.005*u+.024*pleased*roll+angle*.4*u;
  float top=mix(upper,closed,lid);
  float bottom=mix(lower,closed,lid);
  float outline=max(max(e.y-top,bottom-e.y),abs(e.x)-w);
  float sclera=pupilInk(outline,aa)*(1.-smoothstep(.78,.99,lid));
  vec3 whites=mix(vec3(1.,.831,.694),vec3(.345,.189,.192),smoothstep(-.072,0.,e.y-top));
  float shadow=oval(e,vec2(.018,.067),vec2(.247,.171),.071);
  base=mix(base,mix(vec3(.52,.199,.109),base*.68,.5),shadow*.28);
  vec2 irisAt=vec2((clamp(temperament.y,-.82,.82)*.035-.008*hand)*hand,.011+.009*pleased-.042*attentive+clamp(temperament.z,-.90,.86)*.026);
  // Lower the iris behind the lid as a reader follows the leaf.
  irisAt.y-=step(3.,temperament.w)*(.043-.009*chanting);
  vec2 b=(e-irisAt)*vec2(1.104,.964);
  float radius=.16-.012*calm+.003*cheerful+.005*young+.009*aperture-.009*age;
  float iris=pupilInk(length(b)-radius,aa);
  float well=smoothstep(.04,.86,.4-b.y*4.27);
  // Vary the umber underneath the reflected light. Use the same
  // drawing as the portrait, including through a nod or a blink.
  float warmth=clamp(.432+.268*drawing.z-.179*drawing.x+.243*young+.183*dimple-.22*level,0.,1.);
  vec3 umber=mix(vec3(.138,.049,.043),vec3(.392,.151,.039),warmth);
  vec3 glass=mix(vec3(.015,.006,.012),umber,well);
  glass=mix(glass,glass*vec3(.58,.87,1.52),.73*max(airy,attentive));
  glass+=vec3(.061,.045,.009)*well*dimple;
  glass=mix(glass,vec3(.037,.019,.017),smoothstep(radius-.029,radius,length(b)));
  glass+=vec3(.253,.135,.053)*(.526+.474*warmth)*oval(b,vec2(.012,-.098),vec2(.102,.039),.034);
  // A warm ring deep in the iris. Fade the radial brushwork before
  // a thread is narrower than one pixel in a walking view.
  float detail=1.-smoothstep(.004,.016,aa);
  if(detail>.001 && iris>.001){
    float angleI=atan(b.y,b.x+.00001);
    float r=length(b);
    float rays=sin(angleI*21.+5.1*r)+.52*cos(33.*angleI-7.3*r);
    float gilding=smoothstep(.068,.095,r)*(1.-smoothstep(.112,.155,r));
    glass+=vec3(.053,.038,.016)*gilding*detail*well*(.72+rays)*(.64+.36*warmth);
    glass=mix(glass,vec3(.042,.012,.014),.29*gilding*(1.-well));
  }
  float dusk=1.-smoothstep(.083,.61,dot(uHaze,vec3(.28,.65,.07)));
  float pupil=.083+.012*dusk+.005*response.x;
  glass=mix(glass,vec3(.012,.005,.010),pupilInk(length(b)-pupil,aa));
  // The window moves only a fraction of the distance the iris travels.
  vec2 glint=vec2(-hand*.044-.42*irisAt.x,.052+.018*aperture-.018*attentive-.37*irisAt.y);
  float sun=oval(b,glint,vec2(.031,.035)*(1.-.17*pleased-.12*calm),aa);
  float star=oval(b,vec2(hand*.063,-.038),vec2(.015,.015),aa);
  float moon=oval(b,vec2(-hand*.016,-.084),vec2(.034,.010),aa);
  float pane=oval(b,glint-vec2(hand*.012,.004),vec2(.068,.061),.036);
  glass+=mix(vec3(.139,.099,.085),vec3(.079,.107,.173),dusk)*pane*detail;
  glass=mix(glass,mix(vec3(1.053,1.028,.977),vec3(1.071,.829,.673),dusk),sun);
  glass+=vec3(.736,.679,.511)*star+vec3(.48,.24,.074)*moon;
  base=mix(base,mix(whites,glass,iris),sclera);
  float tip=1.-smoothstep(.71,1.14,abs(u));
  float weight=(.017+.006*(1.-calm)+.003*cheerful)*(.205+.795*tip);
  float lash=pupilInk(abs(e.y-top+.002)-weight,aa)*pupilInk(abs(u)-1.023,aa*4.);
  float taper=clamp((u-.868)*2.87,0.,1.);
  float flick=angle+.021+.039*taper*taper;
  float wing=pupilInk(abs(e.y-flick)-.013*(1.-taper*taper),aa)*
     pupilInk(abs(u-1.024)-.162,aa*3.1)*(1.-calm)*(1.-lid);
  float small=pupilInk(abs(e.y-angle-.042-.049*taper)-.007,aa)*
     pupilInk(abs(u-.935)-.118,aa*3.6)*(1.-calm)*(1.-lid)*detail;
  wing=max(wing,small*.746);
  base=mix(base,vec3(.031,.009,.013),max(lash,wing));
  float lowerLid=pupilInk(abs(e.y-bottom+.002)-.008,aa)*pupilInk(abs(u-.374)-.608,aa*4.);
  float warm=pupilInk(abs(e.y-bottom+.03)-.012,.014+aa)*pupilInk(abs(u-.055)-.571,aa*4.);
  base=mix(base,vec3(.229,.048,.037),.6*lowerLid*(1.-lid));
  base+=vec3(.075,.043,.026)*warm*(1.-lid);
  float fold=pupilInk(abs(e.y-top-.049)-.007,aa+.007)*pupilInk(abs(u+.03)-.712,aa*4.+.014);
  base=mix(base,base*vec3(.575,.337,.282),fold*(.273+.363*age+.237*level)*(1.-lid));
  float f=(ax-.398-.014*drawing.x)/(.176+.037*browInk+.013*tilt+.026*elder+.018*drawing.y);
  float brow=.546-(.020+.012*fine)*f*f+(.011*level-.012*age-.007)*f+.007*reserved*f-.008*lid+.006*cheerful-.017*level-.012*young;
  brow+=.014*tilt*f+.013*aperture-.015*attentive+.009*pleased-.012*dimple*f*f;
  brow+=drawing.z*(.027*(.56-f*f)-.006*f)+.008*age+.004*smoothstep(.72,1.81,glad);
  brow-=articulation.y*(.013*tilt+.004*reserved)*f;
  float asking=.018*response.z+.011*response.w;
  brow+=.018*response.x-.011*response.y+asking*hand;
  brow+=.006*response.y*f-.006*response.x*(f*f-.36)+.004*follow;
  brow+=.008*hand*(.25+.43*tilt+.27*spoken)+.006*browInk*(f*f-.63);
  // Follow the grain from a soft root to a single tapered tail. A
  // shallow warm underpainting keeps the far eyebrow legible in profile.
  float reach=smoothstep(-1.126,-.664,f)*(1.-smoothstep(-.075,1.137,f));
  float browW=(.0103+.0042*calm+.009*elder+.0044*level-.0031*fine+.0052*browInk);
  float sweep=1.-.447*elder-.173*level;
  brow+=sweep*(.009*max(0.,1.-f*f)-.0039*f);
  float hairs=sin(46.*f-213.*(p.y-brow)+2.4*sin(8.35*f));
  float widthB=browW*sqrt(max(0.,reach))*(1.+detail*.031*hairs);
  float ink=pupilInk(abs(p.y-brow)-widthB,aa*.793+.0007)*smoothstep(.008,.326,reach);
  float tone=pupilInk(abs(p.y-brow+.004)-1.271*widthB,aa*.9+.008)*reach;
  base*=1.-tone*vec3(.126,.175,.194);
  if(age>.5){
    float crease=pupilInk(abs(p.y-brow+.016)-.023,aa+.011)*pupilInk(abs(f)-1.009,aa*5.+.053);
    base=mix(base,base*vec3(.764,.571,.407),crease*.762);
  }
  vec3 sienna=mix(vec3(.091,.033,.026),vec3(.442,.341,.311),.655*older);
  float stroke=detail*(.721*hairs+.279*cos(67.*f-113.*p.y));
  float lift=smoothstep(-.012,.021,p.y-brow+.0036*stroke);
  vec3 ash=mix(vec3(.417,.32,.283),vec3(.968,.843,.708),lift);
  base=mix(base,mix(sienna,ash,elder),ink*(.923+.029*stroke));
  // A tiny upturned brush stroke. Only the broadest smile parts the lips.
  float width=.089+.034*drawing.w+.022*pleased+.018*dimple+.008*tilt+.028*clamp(glad,0.,2.)+.022*elder+.012*articulation.y-.026*spoken;
  width=mix(width,.051,articulation.w);
  float k=clamp(p.x/width,-1.,1.);
  float rise=.007+.017*clamp(glad,-.14,1.)+.008*quiet+.009*elder;
  rise-=.005*response.y+.009*spoken;
  rise=mix(rise,-.005,articulation.w);
  float mid=.177-.009*elder+rise*k*k+.003*k+.001*tilt*k+.006*pleased;
  mid+=.005*k*response.z+.006*spoken*(1.-k*k);
  if(dimple>.5||pleased>.5){
    float crease=oval(vec2(ax,p.y+.003*hand),vec2(width+.016,.181+rise),vec2(.017,.017),aa+.011);
    base=mix(base,vec3(.37,.086,.043),.46*crease*smoothstep(.1,.76,glad));
  }
  float under=mid-((.035*cheerful+.011*pleased)*(1.-.8*quiet)+.023*chanting+.072*spoken+.014*articulation.w)*(1.-k*k);
  float mouth=pupilInk(max(max(p.y-mid,under-p.y)-(.0079-.0038*k*k),(ax-width)*.61),aa*.57);
  float lowerLip=oval(p,vec2(0.,.155-.032*cheerful),vec2(.092,.022),.023);
  base=mix(base,vec3(.921,.232,.159),.26*lowerLip);
  float part=oval(p,vec2(-.011,under-.012),vec2(.056,.006),aa*.431+.004);
  float corners=oval(vec2(ax,p.y),vec2(width,.18+rise),vec2(.024,.014),aa+.014);
  base+=vec3(.152,.089,.056)*part*detail;
  base*=1.-vec3(.106,.195,.184)*corners;
  base=mix(base,mix(vec3(.24,.044,.038),vec3(.316,.082,.041),monk),mouth);
  base=mix(base,vec3(.86,.221,.156),mouth*.73*pupilInk(p.y-.159,aa)*max(cheerful,spoken));
  if(age>.5){
    // Let the lower lid push up a little pocket of skin. Undulate the
    // corners about the eye, so the smile lines follow the blinking lid.
    float grin=clamp(.19+.58*glad+.18*lid,0.,1.);
    float wingX=e.x-w;
    vec2 laugh=vec2(wingX,e.y-angle-.021*grin+.029*lid);
    float fan=oval(vec2(laugh.x,laugh.y-.4*wingX),vec2(.052,.008),vec2(.06,.013),aa+.003);
    fan+=oval(vec2(laugh.x,laugh.y+.35*wingX),vec2(.039,-.026),vec2(.043,.011),aa+.004);
    float bend=e.y+.156-.071*u*u-.016*grin;
    float foldLine=oval(vec2(u,bend),vec2(.42,.002),vec2(.49,.013),aa+.009);
    float turn=oval(vec2(u,bend),vec2(.46,-.021),vec2(.44,.015),aa+.013);
    base*=1.-vec3(.204,.341,.449)*(.88*foldLine+fan*(.43+.392*grin));
    base+=vec3(.086,.045,.02)*turn;
    // Two faint tool strokes across the abbot's forehead.
    if(elder>.5){
      vec2 ridge=vec2(p.x,p.y-.036*p.x*p.x+.004*sin(p.x*11.)+.011*lid);
      float arcs=oval(ridge,vec2(.015,.634),vec2(.387,.006),aa+.005);
      arcs+=.59*oval(ridge,vec2(-.033,.677),vec2(.286,.005),aa+.005);
      base*=1.-vec3(.142,.217,.289)*arcs;
    }
    float creaseAt=.24+.016*elder-.009*grin;
    vec2 smiling=vec2(ax+.57*(p.y-.183)+4.65*(p.y-.183)*(p.y-.183),p.y);
    float valley=oval(smiling,vec2(creaseAt,.199),vec2(.011,.056),aa+.007);
    float volume=oval(smiling,vec2(creaseAt+.028,.194),vec2(.029,.049),aa+.014);
    base*=1.-vec3(.254,.423,.433)*valley*(.54+.34*elder+.07*grin);
    base+=vec3(.09,.043,.023)*volume;
  }
  return base;
}
`;

export type Drapery={value:T.Vector4[],feet?:{value:T.Vector4[],motion:{value:number}},ground?:{value:T.Vector4}};
const restMotion={value:0};
const stillFeet={value:Array.from({length:16},()=>new T.Vector4(0,0,0,0))};
const flatFloor={value:new T.Vector4()};
export const drape=`
attribute vec3 surface;
uniform vec4 uLimbs[2];
uniform vec4 uFloor;
uniform vec4 uFeet[16];
uniform float uGait;
varying vec3 vBolt;
// Every layer samples the same displacement at a given height. Pulling the
// entire fold without flattening it preserves the separation of the piping,
// the over-dress and the lining. The roll-off is smooth even at the knee.
float fabricWave(vec3 p,vec4 leg,float side,float dir){
  float gap=p.x-.139*side;
  // A boot planted sideways on a higher step lifts the outside of
  // its fold too. Widen the curve towards the raised side of the skirt.
  float bank=smoothstep(.026,.211,uFloor.x*side);
  float sideK=exp(-mix(8.9,4.35,bank)*gap*gap);
  // The pressure point travels vertically with the knee on the stairs.
  // A stationary bell shape would only fit a single level stride.
  float dy=p.y-leg.x+.061;
  float knee=exp(-12.2*dy*dy);
  float heel=p.y-leg.z+.014;
  float pressed=max(0.,leg.y*dir-.118);
  float lead=max(0.,leg.w*dir-.097);
  float flex=pressed*(.549+.354*smoothstep(.55,.817,leg.x)+.263*bank)*knee;
  float bias=1.-smoothstep(.18,.68,p.y);
  float clearance=(dir>0.?.613:.348)+.108*smoothstep(.249,.424,leg.z);
  float toe=lead*(.32*bias+exp(-27.*heel*heel)*clearance);
  float toHem=1.-smoothstep(.143,1.023,p.y);
  return sideK*(flex+toe+max(pressed,lead)*.39*toHem);
}
float gather(vec3 p){
  float rise=dot(uFloor.xy,p.xz)+uFloor.z;
  float tuck=.5*(rise+sqrt(rise*rise+.0016));
  return tuck*(1.-smoothstep(.303,1.014,p.y))*uFloor.w;
}
// Each sample describes a round cross-section of a shoe or shin.
// In a radial slice the tangent parabola lies outside the sphere and
// lets the surrounding silk ease gradually into the original fold.
vec3 freeStep(vec3 p){
  if(uGait<=0.||p.y>1.085)return p;
  // A leg lifted over a stone can press on the front of a short coat
  // almost to the waistband. Raise the release point with the knee.
  float crest=smoothstep(.625,.913,max(uLimbs[0].x,uLimbs[1].x));
  float release=1.-smoothstep(.764+.134*crest,.923+.162*crest,p.y);
  if(release<=0.)return p;
  float r=max(.001,length(p.xz)),target=0.;
  vec2 outwards=p.xz/r;
  for(int j=0;j<16;j++){
    vec4 shoe=uFeet[j];
    float centre=dot(shoe.xz,outwards);
    vec3 miss=shoe.xyz-vec3(outwards.x*centre,p.y,outwards.y*centre);
    target=max(target,centre+shoe.w-3.18*dot(miss,miss));
  }
  float gap=target-r+.18*max(0.,r-.299);
  float relief=.5*(gap+sqrt(gap*gap+.000416));
  float extra=relief*uGait*release;
  p.xz+=outwards*extra;
  // The extended fold also climbs the leading edge of the stone.
  p.y+=min(.026,extra*.193)*(1.-smoothstep(.368,.578,p.y));
  return p;
}
vec3 dressLegs(vec3 p){
  float dir=sign(p.z);
  vec3 at=p;
  at.y+=gather(p);
  float left=fabricWave(at,uLimbs[0],-1.,dir);
  float right=fabricWave(at,uLimbs[1],1.,dir);
  float push=(max(left,right)+.224*min(left,right))*smoothstep(.01,.179,abs(p.z));
  push*=1.-smoothstep(.929,1.051,at.y);
  p.z+=dir*push;
  p.y+=.13*push+gather(p);
  return freeStep(p);
}
// The tips of the two ribbons trail the passing feet. Keep the bend
// amplitude small near the knot where the ribbon is sewn to the band.
vec3 looseEnds(vec3 p){
  float f=1.-smoothstep(.361,1.104,p.y);
  float drive=uLimbs[0].w-uLimbs[1].w;
  float sweep=f*f*drive;
  p.x+=.047*sweep;
  // A long stride billows the hem. Leave the trailing silk on the
  // outside of the fold even on the coarser walking mesh.
  p.z-=.065*abs(sweep)+.017*f*smoothstep(.274,.743,abs(drive));
  p.y+=.021*sweep*sign(p.x);
  float raised=smoothstep(.273,.498,dot(uFloor.xy,p.xz)+uFloor.z)*uFloor.w;
  p=dressLegs(p);
  p.z-=uGait*(.093+.217*raised)*(1.-smoothstep(.764,1.094,p.y));
  return p;
}
`;
// A carved sleeve has a single joint or a blend of two. A rigid bead
// needs one matrix. Keep the stock normal and bind-space equations and
// remove the two unreachable texture reads on both sides of the light.
const sleeveJoints=`
#ifdef USE_SKINNING
  mat4 boneMatX = getBoneMatrix( skinIndex.x );
  mat4 boneMatY = skinWeight.y > 0. ? getBoneMatrix( skinIndex.y ) : mat4(0.);
  const mat4 boneMatZ = mat4(0.);
  const mat4 boneMatW = mat4(0.);
#endif
`;
const tailored=(vertex:string)=>drape+vertex.replace('#include <skinbase_vertex>',sleeveJoints)
  .replace('#include <begin_vertex>',
  '#include <begin_vertex>\n vBolt=surface; if(fract(surface.z)>.3)transformed=looseEnds(transformed); else if(fract(surface.z)>.2)transformed=dressLegs(transformed);');

// The shadow must lift at the same instant as the actual cuff or it
// paints a stationary black crescent on the shin during a long step.
export function robeDepth(legs:Drapery){
  const mat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>"yonghe/robe-depth/3";
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uFeet=legs.feet??stillFeet;
    sh.uniforms.uGait=legs.feet?.motion??restMotion;
    sh.uniforms.uLimbs=legs;
    sh.uniforms.uFloor=legs.ground??flatFloor;
    sh.vertexShader=tailored(sh.vertexShader);
  };
  return mat;
}
export function wardrobe(mood:{value:T.Vector4},legs:Drapery,atm?:PainterlyAtmosphereUniforms,speech={value:new T.Vector4(0,0,0,0)},features={value:new T.Vector4()},drawing={value:new T.Vector4(0,0,0,0)},response={value:new T.Vector4()}){
  atlas??={bolts:colorTexture(silks),badges:colorTexture(roundels),embroidery:colorTexture(embroidery),works:colorTexture(drawings)};
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74});
  const lookup=atlas;
  // The same pigment is used on the small wearable and the cabinet piece.
  const motifs=workshopPaint();
  mat.name="Silk and carved porcelain";
  mat.customProgramCacheKey=()=>"yonghe/porcelain/13";
  mat.onBeforeCompile=(sh)=>{
    localLight(sh);
    sh.uniforms.tCloth={value:motifs.cloth};
    sh.uniforms.tTablets={value:motifs.tablets};
    sh.uniforms.uPatch={value:lookup.badges};
    sh.uniforms.uWorks={value:lookup.works};
    sh.uniforms.uBolt={value:lookup.bolts};
    sh.uniforms.uEmbroidery={value:lookup.embroidery};
    sh.uniforms.temperament=mood;
    sh.uniforms.response=response;
    sh.uniforms.articulation=speech;
    sh.uniforms.features=features;
    sh.uniforms.drawing=drawing;
    sh.uniforms.uFeet=legs.feet??stillFeet;
    sh.uniforms.uGait=legs.feet?.motion??restMotion;
    sh.uniforms.uLimbs=legs;
    sh.uniforms.uFloor=legs.ground??flatFloor;
    sh.uniforms.uHaze=atm?.uMistColor??{value:new T.Color('#fae3c2')};
    sh.uniforms.uFogAt=atm?.uMistDensity??{value:0};
    sh.vertexShader=frameFigure(tailored(sh.vertexShader));
    sh.fragmentShader=`
      varying vec3 vBolt;
      uniform sampler2D uPatch,uBolt,uEmbroidery,uWorks;
      uniform vec3 uHaze;
      uniform float uFogAt;
      vec2 quadrant(vec2 pt,float idx) {
        return .5*(clamp(pt,vec2(.007),vec2(.993))+vec2(mod(idx,2.),floor(idx*.5)));
      }
      ${mountedSilks}
      // The appliqué has its own measured rows. Wrap the art before
      // fetching it, but keep the gradient of the unwrapped fabric so
      // minification cannot pull a black line across the back of the dress.
      vec3 needlework(vec2 uv,float panel) {
        vec2 p=uv;
        float low=0.,high=1.;
        if(panel<.5){
          low=.301;high=.011;
        }else if(panel<1.5){
          low=.593;high=.358;
        }else{
          low=.957;high=.623;
        }
        p.y=mix(low,high,p.y);
        vec2 dx=dFdx(p),dy=dFdy(p);
        if(uv.y<0.||uv.y>1.)return vec3(0.);
        vec2 coord=vec2(clamp(fract(p.x),.0035,.9965),p.y);
        vec3 thread=textureGrad(uEmbroidery,coord,dx,dy).rgb;
        float edge=smoothstep(0.,.049,min(uv.y,1.-uv.y));
        return max(thread-.0025,0.)*edge;
      }

      ${portrait}
    `+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(opacity<.999){
        float threshold=fract(52.982*.999*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(threshold>=opacity)discard;
      }
      float k=floor(vBolt.z+.5), brush=0.;
      vec2 s=vBolt.xy;
      vec3 raw=diffuseColor.rgb;
      float combLight=0.,combShade=0.;
      if(k>=${EMBROIDERY}.){
        float area=floor((k-${EMBROIDERY}.)*.25);
        float hue=mod(k,4.);
        vec2 tile=abs(fract(s*.5)*2.-1.);
        vec3 jacquard=texture2D(uBolt,quadrant(tile,hue)).rgb;
        vec2 uv=vec2(s.x/3.47,s.y/1.28);
        float panel=hue<.5?0.:1.,strength=.846;
        vec2 reg=vec2(4.*uv.x+.5,(uv.y-.114)/.192);
        if(area<.5){
          float scallop=pow(max(0.,cos(3.14159265*(uv.x-.5))),8.);
          reg.y=(uv.y-.115)/(.226+.073*scallop);
        }else if(area<1.5){
          reg.y=(uv.y-.097)/.226;
          panel=1.;
        }else if(area<2.5){
          reg=vec2(2.*uv.x,(uv.y-.101)/.29);
          panel=2.;
        }else if(area<3.5){
          reg=vec2(3.*uv.x,(uv.y-.12)/.188);
          panel=0.;
          strength=.401;
        }else if(area<4.5){
          reg=vec2(s.x*1.73913+.5,(.889-s.y)/.603);
          panel=1.;
          strength=.59;
        }else{
          reg=vec2(s.x/1.17+.5,(s.y-.158)/.213);
          panel=1.;
          strength=.643;
        }
        vec3 stitch=needlework(reg,panel);
        float glint=max(stitch.r,max(stitch.g,stitch.b));
        float mask=clamp(glint*2.977,0.,1.)*strength;
        vec3 dye=raw*(.857+.478*jacquard.g)+jacquard*(area==2.?.548:.304);
        diffuseColor.rgb=dye*(1.-.874*mask)+stitch*(1.123*strength);
        brush=clamp(mask+smoothstep(.17,.52,jacquard.g),0.,1.);
        k=20.+hue;
      }else if(k==${REED}.){
        // Fibres run along the grain, never around the pipe. A low
        // frequency wash shines through a second, fine layer of lacquer.
        float t=6.283*s.x;
        float wash=sin(5.*t+.37*sin(39.*s.y))*sin(13.*s.y+3.);
        float d=48.*s.x+.079*sin(7.*t+17.*s.y);
        float fibre=sin(6.283*d)+.67*cos(t*25.+.22*sin(d));
        float retain=1.-smoothstep(.049,.51,fwidth(d));
        diffuseColor.rgb=raw*(1.02+.153*wash+.198*retain*fibre);
        diffuseColor.rgb+=vec3(.143,.061,.009)*smoothstep(.64,1.,cos(t-1.11));
        k=3.;
      }else if(k==${PORCELAIN}.){
        // Cobalt lotus sprays under the glaze. One mirrored scroll
        // joins adjacent flowers. Let fine strokes soften at a distance.
        vec2 uv=vec2(s.x*6.,s.y);
        float blur=clamp(.65*length(fwidth(uv)),.009,.279);
        vec2 p=vec2(abs(fract(uv.x+.5)*2.-1.),(uv.y-.516)*1.32);
        float stem=.237*sin(6.283*(p.x-.43))-.117;
        float line=abs(p.y-stem)-.022;
        float blade=length((p-vec2(.73,.264)-vec2(.0,.44*(p.x-.73)))*vec2(.56,1.))-.085;
        float leaf=length((p-vec2(.877,-.223)-vec2(.0,-.498*(p.x-.877)))*vec2(.51,1.))-.078;
        float ink=1.-smoothstep(-blur,blur,min(line,min(blade,leaf)));
        float bud=length((p-vec2(0.,.144))*vec2(1.37,.831))-.195;
        float petal=length((p-vec2(.206,.07)-vec2(.537*(p.y-.07),0.))*vec2(1.03,.68))-.145;
        float outer=length((p-vec2(.315,-.073)-vec2(1.201*(p.y+.073),0.))*vec2(.67,1.))-.112;
        float rim=min(min(bud,petal),outer);
        float wash=1.-smoothstep(-blur,blur,rim);
        float petalEdge=min(abs(bud),min(abs(petal),abs(outer)))-.018;
        float vein=1.-smoothstep(-blur,blur,petalEdge);
        vec3 indigo=vec3(.014,.064,.193),lake=vec3(.044,.249,.379);
        vec3 color=mix(raw,indigo,ink*.98);
        color=mix(color,mix(lake,raw,smoothstep(-.17,.277,p.y)*.9),wash);
        color=mix(color,indigo,vein*.955);
        float heart=length((p-vec2(0.,-.142))*vec2(.51,1.))-.073;
        color=mix(color,vec3(.865,.476,.084),1.-smoothstep(-blur,blur,heart));
        float lines=min(abs(uv.y-.12)-.021,abs(uv.y-.893)-.014);
        color=mix(color,indigo,1.-smoothstep(-blur,blur,lines));
        diffuseColor.rgb=mix(color,raw*.668,smoothstep(.096,.279,blur));
        k=3.;
      }else if(k==${PAINTING}.){
        diffuseColor.rgb*=texture2D(uWorks,s).rgb;
      }else if(k>=30.){
        diffuseColor.rgb*=mounted(s,k);
        brush=diffuseColor.r;
      }else if(k>=20.){
        vec2 tile=abs(fract(s*.5)*2.-1.);
        vec3 weave=texture2D(uBolt,quadrant(tile,mod(k,4.))).rgb;
        brush=smoothstep(.24,.72,weave.r);
        float wt=k>=24.?.87:k>=20.?.38:0.;
        diffuseColor.rgb=diffuseColor.rgb*(.87+.33*weave.g)+weave*wt;
      }else if(k>=10.){
        diffuseColor.rgb=porcelain(diffuseColor.rgb,s,k-10.);
      }else if(k==8.||k==9.){
        // Low contrast figured twill for travelling coats and a coarse
        // plain weave for the residents' robes. Fade the threads as soon
        // as they are smaller than a pixel.
        float cloth=k==8.?3.:1.;
        vec2 a=abs(fract(s*.5)*2.-1.);
        vec3 weave=texture2D(uBolt,quadrant(a,cloth)).rgb;
        vec2 threads=vec2(53.*s.x,117.*s.y);
        float detail=1.-smoothstep(.08,.46,length(fwidth(threads)));
        float grain=.052*detail*(sin(6.283*threads.x)+cos(6.283*threads.y));
        float textureStrength=k==8.?.849:.228;
        float ribbon=k==8.?.29:.075;
        diffuseColor.rgb=raw*(.983+textureStrength*weave.r+grain)+ribbon*weave*sqrt(raw);
      }else if(k==6.){
        vec2 u=vec2(.750,.748)+.229*vec2(s.x,-s.y);
        vec3 crane=texture2D(uPatch,u).rgb;
        diffuseColor.rgb*=crane;
        brush=crane.r;
      }else if(k==2.){
        // Group the comb marks into broader ribbons and retire each
        // frequency separately once a hair is narrower than a pixel.
        float hairWidth=fwidth(s.x);
        float wide=1.-smoothstep(.019,.06,hairWidth);
        float thin=1.-smoothstep(.003,.012,hairWidth);
        float down=1.-smoothstep(.0012,.0048,hairWidth);
        float thread=6.2831853*s.x;
        float turn=sin(3.*thread+.95*s.y);
        float wisp=14.*thread+.6*turn+sin(7.*thread+.43*s.y)+.86*s.y;
        float wave=(.62*sin(wisp)+.38*cos(19.*thread-1.164*s.y+.59*turn))*wide;
        float fibre=thin*(.69*cos(38.*thread+1.592*s.y+1.65*wave)+.31*sin(63.*thread-.937*s.y+2.4*wave));
        float tuft=down*sin(113.*thread+3.2*s.y+5.*wave);
        float pearl=smoothstep(.09,.29,dot(raw,vec3(.23,.68,.09)));
        float gleam=smoothstep(.69,1.,cos(thread*4.-3.42*s.y+1.5*turn));
        combLight=.66+.149*wave+.257*fibre+.176*tuft+.219*gleam*wide;
        combShade=wave*.07+fibre*.052+tuft*.023;
        float wash=sin(6.21*s.y-1.537+.49*turn+.33*wave);
        float band=.94+.123*wave+.087*fibre+.051*tuft+.086*wash;
        diffuseColor.rgb*=band*(1.-.183*pearl);
        diffuseColor.rgb+=vec3(.014,.008,.006)*smoothstep(.713,1.,wash)*combLight;
      }
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      if(k==1. || k==3.) roughnessFactor=.33;
      if(k==2.)roughnessFactor=.638;
      if(k>=20.||k==6.)roughnessFactor=.71-.29*brush;
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor= (k==1. || k==5.)?.45:(k>=20.||k==6.?.14*brush:0.);
    `).replace('#include <opaque_fragment>',`
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      if(k>=30.){
        outgoingLight=outgoingLight*.72+diffuseColor.rgb*.476;
      }else if(k==4.||(k>=10.&&k<20.)){
        // A broad reflected light still describes the cheeks underneath
        // the eaves. Diffuse fill falls away on the underside of the chin.
        vec3 n=normalize(normal);
        vec3 fillDir=normalize(vec3(-.632,.729,.807));
        float facing=dot(n,fillDir);
        float high=smoothstep(-.64,.93,facing);
        float key=smoothstep(.25,1.,facing);
        vec3 orb=mix(vec3(.38,.216,.25),vec3(.796,.732,.717),high);
        orb+=vec3(.166,.138,.127)*key;
        vec3 lit=outgoingLight*.39+diffuseColor.rgb*orb;
        vec3 over=max(vec3(0.),lit-diffuseColor.rgb*1.036);
        outgoingLight=lit-over+over/(1.+1.981*over);
        float silver=pow(max(dot(n,normalize(fillDir+normalize(vViewPosition))),0.),32.);
        float rim=pow(edge,2.7)*(.19+.81*smoothstep(-.54,.74,n.y));
        outgoingLight+=vec3(.056,.039,.024)*silver+vec3(.152,.088,.048)*rim;
      }else if(k==1.||k==5.||k==3.){
        outgoingLight+=diffuseColor.rgb*(.29+.71*edge*edge);
      }else if(k==2.) {
        // The long reflection runs across the direction of growth.
        // Derive the local fibre from the U isoline on the skinned mesh
        // so it follows the actual bend of a plait or a loose lock.
        vec3 line=dFdx(vViewPosition)*dFdy(s.x)-dFdy(vViewPosition)*dFdx(s.x);
        // Carry the fibre along the smooth surface at the sample. A chord
        // through a coarse triangle would reflect as a row of flat tiles.
        line-=normal*dot(line,normal);
        float len=dot(line,line);
        vec3 fibre=line*inversesqrt(max(len,1.e-19));
        vec3 light=normalize(vec3(-.486,.767,.407));
        vec3 h=normalize(light+normalize(vViewPosition));
        float cosine=abs(dot(fibre,h));
        float broad=exp(-10.*cosine*cosine);
        float narrow=exp(-45.*(cosine-.146)*(cosine-.146));
        float visible=smoothstep(-.032,.785,dot(normal,h))*(1.-.76*edge);
        float silk=smoothstep(1.e-19,1.e-15,len)*visible*(1.-smoothstep(.013,.072,fwidth(s.x)));
        float reflection=max(0.,.77*broad+.28*narrow)*combLight;
        vec3 warm=vec3(.075,.054,.047)+sqrt(max(raw,vec3(0.)))*vec3(.157,.165,.183);
        outgoingLight+=warm*reflection*silk;
        outgoingLight+=diffuseColor.rgb*.352+vec3(.164,.126,.112)*pow(edge,3.)*max(.15,combLight);
        outgoingLight*=.988+combShade;
        // Roll pale hair away from the bloom threshold while retaining
        // a warm rim on the many fine edges of the combed strands.
        float luma=dot(outgoingLight,vec3(.213,.715,.072));
        float excess=max(0.,luma-.32);
        outgoingLight*=(min(.32,luma)+excess/(1.+2.22*excess))/max(luma,.0001);
      }else{
        outgoingLight+=diffuseColor.rgb*(.17+.19*edge*edge);
      }
      if(k>=20.||k==8.||k==9.||k==6.||k==0.){
        float luma=dot(outgoingLight,vec3(.213,.715,.072));
        float excess=max(0.,luma-.482);
        outgoingLight*=(min(.482,luma)+excess/(1.+2.86*excess))/max(luma,.0001);
      }
      ${walkingAir("uHaze","uFogAt")}
      #include <opaque_fragment>
    `);
  };
  return mat;
}
