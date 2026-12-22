import * as T from 'three';
import {Carver,gauss,gradient,mix,smooth,tau,type P} from './carver';
import {GOLD,HAIR,JEWEL,SKIN,THREAD,FACE,SILK} from './wardrobe';
import type {AvatarPublicLook as Look} from '../../types/sanctuary';
import {getHairColorHex} from '../../state/avatarStudio';
import {brushedBack,straightFringe,hairdressing,zhou} from './coiffure';
import {hang,pin} from "./hairpin";
import {spectacles,whiskers,stringOfJade,printerCap,hairToken} from "./portraitDetails";
import {likeness,skinPaint} from './likeness';
import type {Role} from './figure';

const sides=[-1,1] as const;
const cream='#fff0cb',metal='#eaaa47',gold='#ffda7e',jade='#43a89a',coral='#b94439';
const chin=1.618,head=.819;
// Depth along the centre of the face. The tangent at each landmark is
// shared by both neighbouring arcs. The two poles are closed separately.
const profile=[
  [0,.165],[.012,.235],[.044,.281],[.096,.313],[.163,.339],[.251,.354],
  [.349,.354],[.479,.352],[.605,.354],[.734,.318],[.855,.255],
  [.943,.169],[.988,.052],[1,-.04],
];
function section(v:number){
  let j=1;
  while(j<profile.length-1&&profile[j][0]<v)j++;
  const b=profile[j-1],c=profile[j],a=profile[Math.max(0,j-2)],d=profile[Math.min(profile.length-1,j+1)];
  const l=c[0]-b[0],t=(v-b[0])/l;
  const r0=(c[1]-a[1])*l/(c[0]-a[0]),r1=(d[1]-b[1])*l/(d[0]-b[0]);
  return mix(b[1],c[1],t*t*(3-2*t))+t*(1-t)*(r0*(1-t)-r1*t);
}

export function makePortrait(g:Carver,look:Look,role:Role|undefined,monk:boolean){
  const low=g.simple,swatch=getHairColorHex(look.hairColor);
  const hair=look.hairColor==="silver"?gradient(swatch,"#545065",.602):swatch;
  const style=look.hairStyle,elder=role==="abbot_master"||role==="chorister"&&look.hairColor==="silver";
  const brushed=style==="wave"||style==="workScarf",fringe=style==="braids"||style==="bob";
  const short=style==="shortModern"||brushed,long=style==="longFlow"||style==="halfKnot",pony=style==="ponytail";
  const twin=style==="twinBuns",crown=style==="zenCrown";
  const classic=(short||crown||style==="halfKnot"||role==="pilgrim_gentleman"||role==="player_scholar"||look.expression==="bold")&&!monk;
  const young=look.body==="petite",grey=look.hairColor==="silver";
  const tall=look.body==="tall";
  const novice=monk&&young, thin=monk&&tall, experienced=monk&&!young&&!thin&&!elder;
  const tint=skinPaint(look,role,monk);
  const uncle=role==="neighbour",aunt=role==="pilgrim_lady"&&grey;
  const faceKind=FACE+(elder?3:monk?(young?4:role==="keeper"||role==="chorister"&&look.body==="tall"?5:2):
    grey?(classic?6:7):classic?(look.body==="tall"?8:1):young?9:0);
  const {cheeks,chin:length}=likeness(look,role);
  const forelock=grey?gradient(hair,'#635766',.372):gradient(hair,'#563835',look.hairColor==='ink'?.12:.041);
  g.joint=3;
  // A single oval, with its lower arc biased toward a full cheek or
  // a narrow jaw. The bias spans the entire lower face. A local pinch
  // below the ear used to create a ledge when the chin turned up.
  const taper=(young?.019:uncle||elder?.016:aunt?.009:classic||thin?-.005:look.body==="slim"?-.009:0)
    +cheeks*.026-.008*length+(role==="beadMaker"?.007:0);
  const browWidth=thin?-.014:novice?.009:elder?-.008:experienced?.004:0;
  const radius=(v:number)=>{
    const rim=Math.sqrt(Math.max(0,4*v*(1-v)));
    const full=taper*(1-2*v)*1.674*(1-smooth(.241,.771,v));
    const brow=browWidth*gauss(v-.588,.293);
    const sides=.414+.007*gauss(v-.294,.187)+.004*gauss(v-.75,.227);
    return rim*(sides+full+brow);
  };
  const skull=(u:number,v:number)=>{
    const a=(u-.5)*tau,f=Math.cos(a),s=Math.sin(a);
    const cap=smooth(.411,.964,v);
    const roundness=cap*(elder?.016:thin?.013:novice?-.031:experienced?-.009:0);
    const x=radius(v)*s;
    const y=chin+v*head-.026*length*(1-smooth(.019,.36,v))+roundness
      +.008*(1-smooth(.002,.146,v));
    // Close both ends of a transverse section on one point. The depth
    // of the nape follows an arc behind the ears. It must not narrow
    // into the cheek or fold across itself near the crown.
    const curve=Math.sqrt(4*v*(1-v)),base=1-v;
    const advance=young?.009:classic||thin?.018:.013;
    const rear=.166+advance;
    const upper=cap*(thin?.008:novice?-.008:elder?.013:0);
    const back=-.042+(rear+.042)*base**3.8
      -curve*(.367+.011*cap+.088*base**14-(thin?.026:young?.005:.012)*gauss(v-.237,.244));
    const under=rear+.309*curve-.37*v;
    const flat=section(v)+advance*(1-smooth(.012,.182,v));
    const front=mix(mix(under,flat,smooth(.025,.121,v)),.424*curve-.042,smooth(.576,.909,v));
    let z=mix(back,front,.5+.5*f)+upper;
    if(f>0){
      const fullness=smooth(0,.118,v)*(1-smooth(.681,1,v));
      z+=.070*s*s*f*fullness;
      z+=Math.pow(f,1.42)*fullness*(
        (.028+.003*length+(elder||uncle?.009:aunt?.005:0))*gauss(x,elder||uncle?.068:.051)*gauss(v-.288,.052)+
        (elder?.019:.014)*gauss(x,.068)*gauss(v-.351,.109)+
        .006*gauss(x,.079)*gauss(v-.185,.051)-
        .017*gauss(Math.abs(x)-.164,.112)*gauss(v-.423,.083)+
        (elder?.022:.008)*gauss(Math.abs(x)-.168,.121)*gauss(v-.52,.046)+
        .019*(1+.39*cheeks)*gauss(Math.abs(x)-.214,.117)*gauss(v-.27,.082)
      );
    }
    return {x,y,z,f,s};
  };
  const N=low?44:72,M=low?32:50;
  const startFace=g.count;
  const vs=(v:number)=>.5-.5*Math.cos(Math.PI*(v*.9998+.0001));
  g.patch(N,M,tint,faceKind,(u,p)=>{
    const v=vs(p);
    const {x,y,z,f}=skull(u,v);
    const sides=.596+.404*smooth(-.493,.816,f);
    // Cool shadow where the shaved hair is just visible, from behind
    // the ears to the crown. The band narrows above an older forehead.
    const line=.121+.572*smooth(-.413,.937,f)-.079*gauss(f-.364,.14)+.029*Math.sin(6*f)+(elder?.076:0);
    const scalp=smooth(line-.034,line+.104,v);
    const jaw=.542+.458*smooth(.022,.25,v);
    const brow=monk?1-(elder?.138:thin?.317:novice?.119:.262)*scalp:1-.49*smooth(.513,.701,v);
    const value=sides*jaw*brow*(1-.083*gauss(v-.439,.039)*gauss(Math.abs(x)-.159,.107));
    return [x,y,z,value,f>=0?x/.414:(u<.5?-1:1)*(1-f),v];
  },true);
  if(monk){
    for(let i=startFace;i<g.count;i++){
      const t=3*i,u=g.surface[t],v=g.surface[t+1];
      const a=smooth(.59,.91,Math.abs(u)*.49+v-.057*gauss(u,.36))*(elder?.087:thin?.249:novice?.112:.184);
      g.tint[t]*=1-a;g.tint[t+1]*=1-.33*a;g.tint[t+2]*=1+.496*a;
    }
  }
  g.joint=2;
  // The chin casts a warm half-shadow onto the neck, also under indoor light.
  // Continue all the way inside the skull at large nod angles.
  const neck=gradient(tint,"#af4e36",.42);
  const breadth=young?.093:classic||thin?.11:.101;
  const nape=g.count;
  // Stay inside the folded edge of the stand collar even on a shoulder
  // turn. The back rises further inside the head for upward looks.
  g.loft(neck,[[1.49,.117,.099],[1.589,breadth+.002,.095,0,-.002],
    [1.641,breadth,.097,0,-.003],[1.716,breadth+.017,.113,0,.003],
    [1.791,breadth+.031,.135,0,.022]],SKIN,low?14:22);
  for(let i=nape;i<g.count;i++){
    const j=i*3,y=g.positions[j+1],z=g.positions[j+2];
    const occ=1-.53*smooth(1.564,1.724,y+.21*z);
    g.tint[j]*=occ;g.tint[j+1]*=occ*.959;g.tint[j+2]*=occ*.939;
  }
  g.joint=3;
  // Join the rim of the ear to the widest part of this particular skull.
  // One continuous cup forms the redder hollow, rolled helix and lobe.
  const earX=style==="bob"?.361:skull(.75,.317).x-(monk?.001:.012);
  for(const s of sides){
    const w=monk?(young?.084:elder?.092:.081):uncle?.085:.076,h=elder?.139:uncle?.114:young?.089:.1;
    const center=earX-.008;
    const ear=(a:number,b:number,z:number):P=>[
      s*(center+.81*a+.586*z),1.872+b-(elder?.018:0),-.018-.586*a+.81*z,
    ];
    const start=g.count;
    g.patch(low?13:22,low?9:16,tint,SKIN,(u,v)=>{
      const t=tau*u,p=Math.sin(v*Math.PI);
      const r=.5+.5*Math.cos(v*Math.PI);
      const sn=Math.sin(t);
      const a=w*p*Math.cos(t)*(1+.182*sn);
      const b=h*p*sn+.01*a/w;
      const rim=gauss(v-.689,.104),fold=gauss(v-.809,.072);
      const z=(r<.5?.033+.026*rim-.012*fold:.087)*(.5-r)*1.95-.007;
      return [...ear(a,b,z),.716+.254*smooth(.264,.749,v)+.153*rim-.334*fold,u,v];
    },true,s===1);
    for(let i=start;i<g.count;i++){
      const hollow=.16*gauss(g.surface[i*3+1]-.891,.174);
      g.tint[i*3+1]*=1-2.08*hollow;g.tint[i*3+2]*=1-2.25*hollow;
    }
    g.line(tint,[ear(.031,.031,.018),ear(.028,.022,.027),ear(.007,-.006,.024),ear(.014,-.031,.023)],
      [.003,.009,.011,.003],SKIN,low?5:8,low?1:3);
  }
  if(uncle)whiskers(g,skull);
  if(role==="scribe"&&look.outfit==="zenRobe")spectacles(g,"scribe",skull);
  else if(short&&grey&&!monk)spectacles(g,"reader",skull);
  else if(role==="keeper"&&look.body==="tall")spectacles(g,"oval",skull);
  else if(role==="chorister"&&look.body==="balanced"&&look.outfitColor==="lapis")spectacles(g,"round",skull);
  if(monk)return;

  // A hairline following the temples and nape. All larger locks have a
  // curved elliptical cross section with narrow, pointed tips.
  const roots=g.count;
  const page=style==="bob",bound=style==="braids"||style==="lowCoil";
  g.patch(low?54:92,low?22:38,hair,HAIR,(u,v)=>{
    const a=tau*(u-.5),f=Math.cos(a);
    const back=1-smooth(-.62,.36,f);
    const rear=(short?.222:bound?.176:.157)+.021*Math.sin(a*10+.231)-.018*Math.cos(a*5.12);
    const base=mix(rear,brushed?.63:.683,smooth(-.52,.927,f))+.037*Math.cos(3*a+.71)*Math.max(0,f);
    const t=mix(base,.999999,Math.sin(v*Math.PI*.5));
    const cut=page?(1-smooth(.29,.658,f)):0;
    const {x,y,z}=skull(u,t);
    const swirl=1-smooth(.731,.998,t);
    const wave=1.49*t+.38*Math.sin(3*a+3.33*t)+1.061*Math.sin(1.47*a+2.276*t);
    const flute=10*a+wave;
    const lobes=.011*Math.cos(flute)+.005*Math.sin(21*a+2.179*t)+.004*Math.cos(14*a-2.813*t);
    const taper=.23+.77*smooth(.001,.108,v);
    const crown=smooth(.613,.966,t)*(1-smooth(.969,1,t));
    const off=(.04+.044*cut*gauss(t-.304,.196)+lobes+back*(.018+.033*(1-smooth(.298,.64,t))))*swirl*taper+.012*crown;
    const pinch=1-smooth(.995,1,t);
    const rise=crown*(.016+lobes*.56)+.026*smooth(.955,.998,t);
    const falling=1-smooth(0,.316,v);
    const leaf=Math.sin(3*a+1.371)*.014+Math.cos(23*a)*.009;
    const cutline=cut*falling;
    const spread=(.391+.081*smooth(0,.086,v)+lobes*.74);
    const px=mix(x+off*Math.sin(a),Math.sin(a)*spread,cutline)*pinch;
    const pz=mix(z+off*f-.016-.011*(1-f),-.035+spread*f,cutline);
    const py=mix(y+.065*(t-.2),1.651+leaf+1.091*v,cutline)+rise;
    const twist=smooth(.72,1,t);
    const bend=(brushed?.069:fringe?.049:short?-.043:.031)*twist;
    // Shift the crown and bend the combing towards it. Keep the outline
    // smooth where the grooves meet the part.
    return [px+bend,py,mix(-.092,pz,pinch),
      (.61+.302*smooth(.017,.49,v)+.066*Math.sin(flute))*taper**.19,
      u*1.88+.036*wave+.067*t*t,t];
  },true);
  // Transport one oval section from the broadest part of the curl towards
  // both ends. Projecting the comb direction afresh at every station used
  // to reverse it where a strand entered the scalp almost head-on.
  function tress(path:P[],widths:number[],thickness:number[],dir:P=[0,0,1],tone=hair,detail=3){
    const spline=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)));
    const last=path.length-1;
    const segs=low?Math.max(5,Math.ceil(last*1.63)):last*detail;
    const spine=spline.getPoints(segs);
    const root=new T.Vector3(...dir).normalize();
    const extent=(r:number[],u:number)=>{
      const i=Math.min(last-1,Math.floor(u)),t=u-i;
      const interval=r[i+1]-r[i];
      const slope=(a:number,b:number)=>a*b<=0?0:2*a*b/(a+b);
      const left=i?slope(r[i]-r[i-1],interval):interval;
      const right=i<last-1?slope(interval,r[i+2]-r[i+1]):interval;
      return mix(r[i],r[i+1],t*t*(3-2*t))+t*(1-t)*((1-t)*left-t*right);
    };
    const station=spine.map((p,i)=>{
      if(!i||i===segs)return p;
      return p.clone().multiplyScalar(.62).addScaledVector(spine[i-1],.19).addScaledVector(spine[i+1],.19);
    });
    let best=-1,anchor=0;
    const frames=station.map((p,i)=>{
      const tangent=station[Math.min(i+1,segs)].clone().sub(station[Math.max(0,i-1)]).normalize();
      const base=new T.Vector3(),side=new T.Vector3();
      const t=i/segs*last,w=extent(widths,t),h=extent(thickness,t);
      const merit=w*(1-root.dot(tangent)**2);
      if(merit>best){best=merit;anchor=i}
      return {p,tangent,base,side,w,h};
    });

    // Spread a tight bend across neighbouring sections. Leave space on
    // the inside of the turn as well as on the outside of the strand.
    const delta=new T.Vector3(),centre=new T.Vector3();
    for(let pass=0;pass<16;pass++){
      let tidy=true;
      for(let j=1;j<=segs;j++){
        const i=pass%2?segs-j:j-1;
        const a=frames[i],b=frames[i+1],u=a.tangent,v=b.tangent;
        const turn=Math.sqrt(Math.max(0,2-2*u.dot(v)));
        if(turn<.015)continue;
        centre.copy(u).add(v).normalize();
        const length=delta.subVectors(b.p,a.p).dot(centre);
        const radius=Math.max(a.w,b.w,a.h,b.h);
        const sweep=turn*radius;
        if(sweep<.665*length)continue;
        const blend=Math.min(.73,1-.619*length/sweep);
        u.lerp(centre,blend).normalize();v.lerp(centre,blend).normalize();
        tidy=false;
      }
      if(tidy)break;
    }
    const pole=frames[anchor];
    pole.base.copy(root).addScaledVector(pole.tangent,-root.dot(pole.tangent));
    if(pole.base.lengthSq()<.0001){
      pole.base.set(Math.abs(pole.tangent.x)<.7?1:0,0,Math.abs(pole.tangent.x)<.7?0:1);
      pole.base.addScaledVector(pole.tangent,-pole.base.dot(pole.tangent));
    }
    pole.base.normalize();
    const turn=new T.Quaternion();
    for(const step of sides){
      for(let i=anchor+step;i>=0&&i<=segs;i+=step){
        const a=frames[i-step],b=frames[i];
        turn.setFromUnitVectors(a.tangent,b.tangent);
        b.base.copy(a.base).applyQuaternion(turn);
      }
    }
    for(const f of frames)f.side.crossVectors(f.base,f.tangent).normalize();
    g.patch(low?8:14,segs,tone,HAIR,(u,v,_i,j)=>{
      const {p,base,side,w,h}=frames[j];
      const angle=u*tau,groove=1+.016*Math.sin(5*angle-2*v);
      const x=Math.sin(angle)*w*groove,z=Math.cos(angle)*h*groove;
      return [p.x+x*side.x+z*base.x,p.y+x*side.y+z*base.y,p.z+x*side.z+z*base.z,
        (.734+.21*Math.sin(Math.PI*v)+.05*groove)*(.793+.211*Math.cos(angle))*(grey?.937:.997),u,v];
    },true,true);
  }
  const part=aunt?-.156:role==="beadMaker"?-.123:role==="scribe"?.147:short?-.106:.058;
  for(const s of sides){
    if(!brushed&&!fringe){
      // A part is a shallow crease running over the head. Roots begin
      // under the same line and fan out before they reach the temple.
      // Keep successive arcs nested instead of stacking their cut ends.
      const thinSide=part*s>0;
      const x0=part*.791;
      const arc=short?.028:0;
      const line=short?2.135:2.156;
      const top=2.383+arc-.035*+thinSide;
      const brow=2.268-.025*+thinSide;
      tress([[x0,2.351,.048],[x0+.067*s,top,.182],
        [.222*s+x0*.354,top-.054,.291],[s*.318,2.24,.266],
        [s*.391,2.127,.18],[s*.412,2.019,.089],[s*.367,1.939,.023]],
        [.013,.083,.115,.096,.071,.043,.002],
        [.009,.06,.073,.064,.045,.02,.002],[s*.38,.478,.781],hair,4);
      tress([[x0,2.319,.123],[x0+.049*s,2.338+arc,.261],
        [.149*s+x0*.551,brow+.024,.348],[.267*s,2.223,.325],
        [.347*s,2.154,.255],[.387*s,2.064,.177],[.4*s,1.95,.067]],
        [.006,.049,.089,.084,.057,.032,.002],
        [.004,.038,.061,.057,.043,.026,.001],[s*.31,.257,1],forelock,4);
      tress([[x0,2.292,.242],[x0+.059*s,2.275+arc,.359],
        [.102*s+x0*.544,2.228+arc,.392],
        [.221*s,line+.044,.371],[.326*s,line-.007,.287],[.381*s,line-.084,.183]],
        [.008,.044,.055,.039,.022,.001],
        [.005,.028,.037,.036,.022,.001],[s*.231,.227,1],hair,4);
      if(!low){
        const trail=grey?gradient(forelock,"#e2d3b9",.283):forelock;
        tress([[x0,2.264,.308],[x0+.043*s,2.241+arc,.383],
          [.103*s+x0*.351,2.177+arc,.409],[.237*s,line+.012,.364],
          [.327*s,line-.011,.281],[.347*s,line-.059,.242]],
          [.002,.011,.014,.009,.004,.0005],[.002,.007,.008,.007,.003,.0005],[s*.251,.17,1],trail,3);
      }
      if(aunt||role==="beadMaker"){
        tress([[s*.262,2.218,.249],[s*.371,2.126,.196],[s*.4,2.034,.137],[s*.399,1.937,.082]],
          [.055,.068,.04,.003],[.031,.033,.031,.002],[s*.73,0,.68],forelock);
      }else if(!short){
        tress([[s*.307,2.200,.203],[s*.379,2.023,.177],[s*.377,1.86,.155],
          [s*.352,1.740,.147],[s*.363,1.657,.18],[s*.394,1.623,.164]],
          [.066,.052,.042,.029,.02,.002],[.044,.035,.029,.019,.012,.002],[s*.69,0,.77],forelock);
        if(!low)tress([[s*.357,2.071,.193],[s*.409,1.972,.125],[s*.401,1.868,.109],
          [s*.373,1.764,.135],[s*.379,1.678,.107]],
          [.015,.015,.014,.011,.001],[.011,.009,.008,.005,.001],[s*.81,0,.57]);
      }else{
        // A short, brushed sideburn tucks behind the arm of the glasses.
        // Taper into the temple above the metal before curving to the ear.
        tress([[s*.253,2.257,.137],[s*.362,2.174,.158],
          [s*.41,2.085,.118],[s*.429,2.021,.067],[s*.406,1.974,.051],
          [s*.374,1.935,.037]],[.015,.084,.085,.075,.033,.001],
          [.009,.041,.039,.023,.011,.001],[s*.921,.067,.37],hair,3);
        if(!low)tress([[s*.317,2.219,.17],[s*.399,2.138,.16],[s*.429,2.044,.149],
          [s*.406,1.994,.152],[s*.388,1.964,.145]],
          [.007,.026,.027,.014,.001],[.006,.014,.011,.007,.001],
          [s*.916,.171,.36],forelock,3);
      }
    }
    // A curled strand in front of the ear breaks the perfectly smooth
    // profile of a tucked braid. Keep the bottom clear of the flower.
    if(style==="braids"){
      tress([[s*.19,2.318,.181],[s*.31,2.258,.213],[s*.393,2.141,.163],
        [s*.407,2.054,.129],[s*.393,1.964,.158],[s*.376,1.911,.176]],
        [.013,.044,.043,.034,.016,.001],[.013,.028,.028,.017,.007,.0008],
        [s*.73,.111,.68],forelock,4);
    }
    // Swept-back flutes and side combs join the bun without a second shell.
    if(style==="twinBuns"||style==="ponytail"||style==="bun")for(let j=1;j<(low?3:4);j++){
      const t=(j+.1)/4;
      tress([[s*(.311-.174*t),2.187+.111*t,.19],[s*(.364-.144*t),2.161+.243*t,-.014],
        [s*(.344-.164*t),2.109+.214*t,-.237],[s*.196,2.094+.171*t,-.368],[s*.029,2.187+.118*t,-.352]],
        [.044,.072,.086,.068,.001],[.037,.054,.048,.032,.001],[s*.72,.64,-.17],j===2?forelock:hair,2);
    }
  }
  // A pair of narrow, overlapping locks continue the part into the
  // hairline. Keep a little visible scalp between the larger waves.
  if(!brushed&&!fringe&&!low){
    const x=part*.79,dir=x<=0?1:-1;
    tress([[x-.031*dir,2.337,.115],[x-.025*dir,2.329,.239],
      [x-.014*dir,2.291,.319],[x+.013*dir,2.241,.369],
      [x+.056*dir,2.189,.383],[x+.099*dir,2.17,.368]],
      [.003,.041,.047,.039,.019,.001],[.003,.027,.034,.027,.013,.001],
      [.17*dir,.31,1],hair,4);
  }
  // Short airy fringe. Ends remain clear of the closed eyelids.
  if(!brushed&&!fringe&&!crown&&!aunt&&role!=="beadMaker"){
    const direction=short?1:-1;
    tress([[part,2.336,.165],[part+.01*direction,2.293,.33],
      [part+.065*direction,2.241,.395],[.052*direction,2.178,.41],
      [.079*direction,2.116,.396],[.061*direction,2.074,.379]],
      [.006,.052,.054,.032,.015,.001],[.006,.032,.029,.019,.011,.001],[0,.17,1],forelock,4);
    if(twin)tress([[part,2.345,.172],[.056,2.355,.253],[.138,2.323,.355],
      [.227,2.195,.392],[.237,2.083,.31]],[.035,.127,.091,.041,.002],
      [.049,.069,.046,.028,.001],[0,.36,1],hair);
  }
  if(!page&&style!=="workScarf"){
    for(const side of sides){
      // Short tapered waves lift off a continuous nape. Their roots start
      // just inside the crown and follow the changing curvature of the head.
      const count=low?4:5;
      for(let i=0;i<count;i++){
        const u=(i+.31)/count,a=(.967*u+.031)*side;
        const line:P[]=[];
        const rise=(short?.114:.053)+.042*u+.022*Math.sin(i*3.677+side*1.482);
        const depths=[.918,.804,.643,.477,.359,.243+rise*.68,.139+rise,.123+rise];
        for(let j=0;j<depths.length;j++){
          const v=depths[j];
          const k=a+.076*Math.sin(v*5.571+i*.949)-.094*v+.014*side;
          const {x,y,z}=skull(k/tau+(k<0?1:0),v);
          const r=[-.011,.01,.032,.057,.089,.092,.075,.044][j];
          line.push([x-r*Math.sin(k),y+.029*v,z-r*Math.cos(k)]);
        }
        const w=low?.093:.064;
        tress(line,[.014,w*.764,w*1.06,w,w,.819*w,.578*w,.0015],
          [.013,.022,.031,.034,.036,.029,.014,.001],[Math.sin(-a)*.92,.17,-1],
          i===3?forelock:hair,2);
      }
    }
  }
  if(style==="shortModern")return;
  if(pony||long){
    g.joint=(_x,y)=>y>1.775&&long?[3,4,1-smooth(1.775,2.32,y)]:[4,21,1-smooth(1.309,long?1.775:1.98,y)];
    const N=long?(low?6:9):5;
    for(let j=0;j<N;j++){
      const off=(j-(N-1)*.5)/(N-1);
      const x=off*(long?.673:.324),curl=Math.sin(4.122*j)*.052;
      const shade=j%3===0?forelock:hair;
      if(pony){
        // High tie with a loose, kicked tail. Leave air below the knot.
        tress([[x*.27,2.362,-.273],[x*.359,2.306,-.472],[x*.523,2.253,-.627],
          [x*.74+.037,2.067,-.702],[x*.93+.051,1.785,-.633+curl*.54],
          [x*.84+.057,1.524+curl,-.509+curl*.42],[x*.93-.016,1.358+curl*1.24,-.468+curl],
          [x-.087+j*.021,1.255+curl*1.47,-.557+curl]],
          [.034,.043,.072,.093,.102,.089,.052,.002],[.032,.065,.088,.081,.071,.059,.031,.001],
          [0,0,-1],shade,low?2:3);
      }else{
        // Unbound hair is wider across both shoulders. A few curls break
        // away from a continuous inner mass as they reach the waist.
        const rise=.159*off*off+.064*Math.sin(2.25*j);
        const flare=Math.abs(x)*.46;
        tress([[x*.17,2.415,-.171],[x*.66,2.262,-.429+flare*.34],
          [x*.861,2.026,-.514+flare*.75],[x,1.871,-.498+flare*.91],
          [x*1.1,1.587,-.481+flare*.67],[x*1.047+curl*.53,1.353,-.447+flare*.11],
          [x+curl*.751,1.088+rise,-.411+curl*.55],[x*.94-curl,.894+rise,-.459+curl*.62]],
          [.043,.103,.1,.109,.104,.095,.078,.002],[.052,.065,.059,.056,.053,.054,.05,.002],
          [0,0,-1],shade,low?2:3);
      }
    }
    g.joint=3;
  }
  const bun=(x:number,y:number,z:number,r:number)=>{
    g.dome(hair,[x,y,z],[r,r*1.026,r*.96],HAIR,low?13:24,low?10:16,.1,.42);
    for(let i=0;i<(low?5:9);i++){
      const a=tau*i/(low?5:9);
      const line:P[]=[];
      for(let j=0;j<=6;j++){
        const th=.08+2.68*j/6,b=a+.108*j;
        line.push([x+Math.sin(b)*Math.sin(th)*r*.934,y-r*Math.cos(th),z+Math.cos(b)*Math.sin(th)*r*.92])
      }
      g.line(i%3?hair:forelock,line,[.05,.098,.153,.165,.146,.104,.01].map(v=>v*r),HAIR,low?4:6);
    }
  };
  const band=look.outfitColor==="cinnabar"?coral:look.outfitColor==="lapis"?"#305eb5":look.outfitColor==="obsidianGold"?"#cc4821":jade;
  if(aunt){
    zhou({g,hair,forelock,band,style,comb:tress,bun,roots});
    return;
  }
  if(brushed||fringe||style==="lowCoil"||style==="halfKnot"){
    const d={g,hair,forelock,band,style,comb:tress,bun,roots};
    if(role==="beadMaker")stringOfJade(g);
    if(brushed)brushedBack(d);
    if(fringe)straightFringe(d);
    hairdressing(d);
    return;
  }
  if(twin)for(const s of sides){
    // The ties sit above the parted fringe. Wind a fine gold thread
    // around the jade binding, between the side comb and the knot.
    const base:P=[s*.263,2.297,-.094],tip:P=[s*.382,2.436,-.105];
    g.line(band,[base,tip],[.145,.133],THREAD,low?11:18);
    g.line(gold,[[s*.302,2.345,-.098],[s*.313,2.359,-.099]],.147,GOLD,low?11:18);
    bun(s*.382,2.435,-.105,.175);
  }
  else if(!long&&!pony&&role!=="printer")bun(0,2.443,-.153,crown?.15:.182);
  if(crown){
    if(role==="printer"){
      printerCap(g);
      return;
    }
    g.loft('#203848',[[2.369,.194,.161,0,-.131],[2.421,.168,.142,0,-.133],[2.563,.122,.11,0,-.121],
      [2.598,.102,.116,0,-.121],[2.61,.002,.003,0,-.13]],SILK+3,22);
    for(const y of [2.403,2.57]){
      const r=y<2.5?.182:.124;
      g.loft(gold,[[y,r,.164,0,-.127],[y+.016,r-.005,.161,0,-.127]],GOLD,18);
    }
    g.dome(jade,[0,2.461,.031],[.047,.065,.019],JEWEL,11,7);
    g.line(metal,[[-.277,2.481,-.124],[.271,2.481,-.124]],.012,GOLD,8);
    return;
  }
  // Plum blossom hairpins and silk knot, with a separate swinging pendant.
  const jewelX=twin?.399:.248,jewelY=twin?2.44:2.305;
  const flower=(x:number,y:number,z:number,size:number,tone:string)=>{
    for(let j=0;j<5;j++){
      const a=tau*j/5;
      g.dome(tone,[x+.047*size*Math.sin(a),y+.047*size*Math.cos(a),z+.011*Math.cos(a)],
        [.038*size,.054*size,.026*size],JEWEL,low?6:9,low?4:6,-a,.23);
    }
    g.dome(gold,[x,y,z+.032*size],[.031*size,.031*size,.023*size],GOLD,9,6);
  };
  const x=-jewelX,y=jewelY,z=twin?.119:.402;
  g.line(metal,[[x-.105,y+.053,z-.029],[-.17,2.311,.183],[.08,2.359,-.123]],.012,GOLD,8);
  if(!long&&!twin&&!pony){
    g.loft(band,[[2.36,.175,.172,0,-.159],[2.383,.182,.184,0,-.157],[2.412,.177,.176,0,-.146]],JEWEL,22);
    g.loft(gold,[[2.393,.18,.181,0,-.146],[2.405,.179,.183,0,-.146]],GOLD,22);
  }
  const blossom=(x:number,y:number,z:number,r:number,tone:string)=>{
    const n=low?5:9;
    for(let i=0;i<5;i++){
      const a=tau*i/5+x*3;
      g.dome(tone,[x+.051*r*Math.sin(a),y+.051*r*Math.cos(a),z+.003*Math.sin(a*3)],
        [.036*r,.057*r,.022*r],JEWEL,n,low?4:6,-a,.22);
    }
    g.dome(metal,[x,y,z-.015*r],[.034*r,.034*r,.026*r],GOLD,n,5);
    g.dome(gold,[x,y,z-.037*r],[.018*r,.018*r,.014*r],JEWEL,n,5);
  };
  let previous=false;
  const droplet=(x:number,y:number,z:number,length:number,bend:number,brooch:P)=>{
    const top:P=[x,y,z],end:P=[x+bend,y-length,z-.068];
    g.line(metal,[brooch,top],.006,GOLD,low?4:6);
    g.dome(gold,top,[.012,.012,.012],GOLD,low?6:8,5);
    hang(g,previous?pin.second:pin.back,top,end);
    previous=true;
    g.line(metal,[top,[x+bend*.67,y-length*.43,z-.047],end],.005,GOLD,low?4:6,3);
    g.dome(cream,[x+bend*.67,y-length*.43,z-.047],[.014,.017,.014],JEWEL,7,5);
    g.dome(band,end,[.022,.039,.022],JEWEL,low?6:9,6);
    g.dome(gold,[end[0],end[1]+.031,end[2]],[.015,.016,.015],GOLD,7,5);
    g.joint=3;
  };
  if(pony){
    // Satin tied about the high ponytail with a pair of edged ribbons.
    g.line(band,[[0,2.324,-.383],[0,2.298,-.461],[0,2.272,-.528]],.119,THREAD,19);
    g.line(metal,[[0,2.292,-.472],[0,2.286,-.496]],.124,GOLD,18);
    for(const s of sides){
      const top:P=[0,2.349,-.543];
      const loop:P[]=[top,[s*.109,2.448,-.586],[s*.219,2.421,-.568],[s*.18,2.334,-.579],top];
      tress(loop,[.031,.057,.056,.039,.035],[.018,.024,.026,.023,.018],[0,0,-1],band);
      // The loop holds the ribbon at the crown. Let its ends follow the tail.
      g.joint=(_x,y)=>[3,4,1-smooth(2.072,2.315,y)];
      const a:P[]=[[s*.102,2.359,-.568],[s*.164,2.241,-.644],[s*.245,2.067,-.658],[s*.221,1.917,-.629],[s*.274,1.801+s*.081,-.562]];
      tress(a,[.028,.045,.041,.04,.033],[.013,.026,.016,.014,.005],[0,0,-1],band);
      g.line(gold,a.map(([x,y,z])=>[x+s*.03,y,z-.014] as P),.006,THREAD,5,3);
      g.joint=3;
    }
    blossom(.021,2.366,-.607,.861,cream);
  }else if(twin){
    for(const s of sides){
      g.line(metal,[[.211*s,2.386,-.193],[s*.341,2.393,-.315],[s*.458,2.35,-.239]],.011,GOLD,7,3);
      blossom(.344*s,2.393,-.318,.812,s<0?cream:band);
      droplet(.421*s,2.321,-.333,.264,s*.043,[.344*s,2.393,-.318]);
    }
  }else if(long){
    // A pair of pins hold a narrow chain against the loose locks.
    g.line(gold,[[-.305,2.231,-.34],[-.182,2.156,-.509],[.031,2.131,-.574],
      [.203,2.174,-.494],[.305,2.241,-.337]],.006,GOLD,5,4);
    blossom(-.206,2.18,-.501,.669,band);
    blossom(.178,2.209,-.512,.538,cream);
    for(let i=0;i<5;i++){
      const x=(i-2)*.059;
      g.dome(i===2?band:cream,[x,2.13+.691*x*x,-.575+1.54*x*x],[.012,.015,.012],JEWEL,6,4)
    }
  }else{
    // The comb projects slightly past the combed nape, with the pin
    // disappearing into the bun at both ends.
    g.line(metal,[[-.308,2.249,-.313],[-.201,2.288,-.389],[.035,2.306,-.436],[.24,2.332,-.297]],.012,GOLD,8,4);
    g.line(metal,[[.018,2.353,-.445],[.116,2.284,-.472],[.209,2.244,-.457]],.008,GOLD,6,3);
    blossom(.116,2.284,-.472,.977,cream);
    blossom(.018,2.353,-.445,.634,band);
    blossom(.209,2.244,-.457,.567,gold);
    droplet(.147,2.251,-.483,.204,.027,[.116,2.284,-.472]);
    droplet(.207,2.217,-.469,.29,.049,[.209,2.244,-.457]);
  }
  if(role==="server"||role==="pilgrim_lady"&&long){
    hairToken(g,role==="server",x,y,z);
  }else{
    const tone=role==="guide"?"#ffd47d":cream;
    flower(x,y,z,1,tone);
    flower(x+.096,y+.069,z+.018,.636,band);
    flower(x-.069,y-.066,z-.002,.56,gold);
  }
  if(twin){
    for(const s of sides)g.line(metal,[[s*.382,2.435,-.105],[s*.399,y,z]],.01,GOLD,7);
    flower(-x,y,z,.79,band);
  }
  {
    for(const s of sides){
      const stud=earX+.018;
      g.dome(gold,[s*stud,1.811,.006],[.022,.023,.021],GOLD,low?7:10,low?5:7);
      g.dome(cream,[s*(stud+.006),1.812,.019],[.014,.014,.013],JEWEL,low?6:8,low?4:6);
      const hook:P=[s*stud,1.805,.011],bead:P=[s*(stud+.009),1.745,.012];
      g.line(metal,[[s*(earX+.003),1.812,-.027],hook],.007,GOLD,6);
      hang(g,s<0?pin.left:pin.right,hook,bead);
      g.line(metal,[hook,[s*(stud+.009),1.769,.012]],[.006,.005],GOLD,6);
      g.dome(gold,[s*(stud+.009),1.772,.012],[.012,.012,.011],GOLD,6,4);
      g.dome(band,bead,[.017,.028,.016],JEWEL,low?7:10,low?5:7);
      g.joint=3;
    }
    for(let i=0;i<2;i++){
      const top:P=[x-.052-.035*i,y-.059,z],end:P=[x-.067-.047*i,y-.187-.041*i,z+.034];
      g.joint=3;
      g.line(metal,[[x-.069,y-.066,z-.002],top],.006,GOLD,6);
      g.dome(gold,top,[.01,.01,.01],GOLD,7,5);
      hang(g,i===0?pin.short:pin.long,top,end);
      g.line(gold,[top,end],.004,GOLD,6);
      g.dome(i?band:cream,end,[.021,.031,.018],JEWEL,low?6:9,low?4:7);
    }
  }
}
