import * as T from "three";
import {DECK,MAT,LENS,CRANES} from "../../world/overlookPlan";
import {Model,Studio,gold,pair,white} from "./studio";
import {finish as F} from "./patina";
import {brocade} from "./choir";
import {tau,type P} from "./carver";

const milk="#ffeed2",grey="#9dadae",warm="#e4c5aa",dark="#321711",brass="#fecf81",silk="#fdedc7";
const {top}=DECK;
const centre:P=[DECK.x,0,DECK.z];
const shift=MAT.z-DECK.z,sideways=MAT.x-DECK.x;

const shoes=Array.from({length:3},(_,i)=>{
  const yaw=i*tau/3-LENS.bearing;
  return [LENS.x-DECK.x+.657*Math.sin(yaw),LENS.z-DECK.z+.657*Math.cos(yaw)];
});
// The foot of a tripod and the edge of a plinth need contact on the raised
// stone, clear of the floor atlas below. Store that falloff in the slab.
function tile(g:Model,x:number,z:number,w:number,d:number,tone:string){
  if(g.simple){
    g.bevel(F.marble,[x,top-.027,z],w,.054,d,.008,tone);
    return;
  }
  const n=shoes.some(([u,v])=>Math.max(Math.abs(x-u),Math.abs(z-v))<.987)?16:
    Math.abs(x)>2.49&&z>1.081?10:4;
  const axis=(i:number,r:number)=>i===0?-r:i===n+2?r:((i-1)/n*2-1)*(r-.014);
  g.patch(n+2,n+2,tone,F.marble,(_u,_v,i,j)=>{
    const a=x+axis(i,w*.5),b=z-axis(j,d*.5);
    const trim=i===0||j===0||i===n+2||j===n+2;
    const gap=Math.min(4.331-Math.abs(a),b+2.939);
    let brightness=(trim?.81:1.033)*(1-.476*Math.exp(-Math.max(0,gap-.114)*4));
    for(const [u,v] of shoes)brightness*=1-.761*Math.exp(-((a-u)**2+(b-v)**2)*27.6);
    for(const [u,v] of CRANES){
      const r=Math.max(Math.abs(a+DECK.x-u),Math.abs(b+DECK.z-v));
      brightness*=1-.684*Math.exp(-Math.max(0,r-.46)*7.5);
    }
    return [a,top-(trim?.031:0),b,brightness];
  });
}

// Grey joints between the slabs, a double return moulding and a dark
// upper course of stone. The three nosings follow the walking surface.
function slabs(g:Model){
  const w=DECK.wide*2,d=DECK.deep*2;
  g.bevel(F.slate,[0,.071,0],w+.179,.13,d+.189,.034);
  g.bevel(F.marble,[0,.187,0],w-.186,.211,d-.189,.032,grey);
  g.bevel(F.marble,[0,.296,0],w,.099,d,.023,milk);
  g.bevel(F.slate,[0,.35,0],w-.025,.052,d-.029,.01);
  for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){
    const x=i*w/7,z=j*d/5;
    tile(g,x,z,w/7-.012,d/5-.01,
      (i*12831+j*2677)%3===0?"#f2ebdc":"#f6f5e9");
  }
  for(let i=1;i<=2;i++)for(const s of pair){
    const h=top*(3-i)/3;
    const width=DECK.wide+.022*i;
    const z=d*.5+.371*(i-.5);
    for(const j of [0,1]){
      const x=s*width*(j+.5)*.5;
      g.bevel(F.marble,[x,h*.5,z],width*.5-.007,h,.379,.027,milk);
      g.cube(F.marble,[x,h-.061,z+.19],[width*.5-.008,.012,.009],grey);
    }
  }
  for(const sign of pair){
    // Narrow slate and bronze borders lead the eye to the cushion.
    g.bevel(F.slate,[0,top+.0001,2.75*sign],8.294,.011,.179,.003,grey);
    g.bevel(F.slate,[4.064*sign,top+.0006,0],.18,.011,5.32,.004,grey);
    g.cube(F.brass,[0,top+.007,2.75*sign],[8.12,.005,.018],gold);
    g.cube(F.brass,[4.064*sign,top+.007,0],[.018,.005,5.514],gold);
  }
}
function rose(g:Model){
  g.drum(F.slate,[0,.003,0],1.514,.006,grey,72);
  g.drum(F.verdigris,[0,.007,0],1.413,.007,"#a9d0c2",72);
  g.drum(F.marble,[0,.008,0],1.162,.011,warm,72);
  for(const r of [1.497,1.416,1.198,1.15,.82])g.torus(F.brass,[0,.013,0],r,.009,gold,false,68,5);
  for(let i=0;i<24;i++){
    g.place([0,0,0],i*tau/24,()=>{
      const main=i%6===0;
      g.cube(F.gilded,[0,.017,1.315],[main?.024:.012,.006,.116],gold);
      if(!g.simple){
        g.cube(F.brass,[.044,.017,1.357],[.011,.006,.047],gold);
        g.cube(F.brass,[-.044,.017,1.357],[.011,.006,.047],gold);
      }
      g.patch(5,4,i%2?grey:"#889c98",F.marble,(u,v)=>{
        const k=Math.pow(Math.sin(v*Math.PI)+.014,.56);
        const x=(u-.5)*.192*k,z=.737+.347*v;
        return [x,.016+.0034*k,z,1.02-.21*Math.abs(u-.5)];
      });
      if(i%3===0)g.dome(i%6===0?"#e8452e":"#137869",[0,.022,1.45],[.03,.013,.029],F.glaze,9,5);
    });
  }
  g.bevel(F.rosewood,[0,.034,0],1.301,.042,1.272,.012);
  g.bevel(F.brass,[0,.052,0],1.317,.011,1.288,.004,gold);
  g.bevel(F.brocade,[0,.069,0],1.282,.034,1.266,.009);
  for(const s of pair)for(const t of pair){
    g.drum(F.gilded,[s*.542,.09,t*.531],.067,.012,gold,11);
    g.dome("#198575",[s*.542,.093,t*.531],[.039,.012,.039],F.glaze,9,4);
  }
  g.place([0,.083,0],0,()=>brocade(g,F.red),.924);
  g.drum(F.brocade,[0,.25,0],.354,.012,white,32);
  g.torus(F.brass,[0,.259,0],.337,.008,gold,false,38,4);
  for(let i=0;i<8;i++)g.place([0,.255,0],i*tau/8,()=>{
    g.dome(silk,[0,.001,.164],[.05,.01,.122],F.brass,8,5);
    g.dome("#c3422a",[0,.007,.156],[.034,.007,.093],F.painted,7,4);
  });
  g.drum(F.brass,[0,.267,0],.07,.011,gold,12);
}
function stonePost(g:Model,lamp:boolean){
  g.bevel(F.marble,[0,.107,0],.405,.212,.407,.044,grey);
  g.bevel(F.marble,[0,.531,0],.268,.704,.268,.029,milk);
  g.bevel(F.marble,[0,.868,0],.376,.104,.371,.029);
  g.bevel(F.marble,[0,.954,0],.327,.075,.324,.019,milk);
  if(lamp){
    g.turned(F.bronze,[0,1,0],[[0,.191],[.031,.223],[.123,.157],[.176,.186]],white,16);
    g.turned(F.riceLight,[0,1.117,0],[[0,.142],[.067,.216],[.288,.216],[.381,.123]],milk,12);
    for(let j=0;j<6;j++){
      const a=j*tau/6;
      g.shaft(F.brass,[.214*Math.sin(a),1.173,.214*Math.cos(a)],[.214*Math.sin(a),1.447,.214*Math.cos(a)],.016,gold,6);
    }
    g.turned(F.verdigris,[0,1.445,0],[[0,.001],[0,.297],[.037,.289],[.069,.19],[.267,.059],[.322,.008]],white,6);
    g.torus(F.brass,[0,1.478,0],.292,.013,gold,false,6,5);
    g.dome(gold,[0,1.759,0],[.053,.083,.053],F.gilded,8,6);
    return;
  }
  g.turned(F.marble,[0,.981,0],[[0,.127],[.11,.149],[.16,.126],[.267,.006]],milk,12);
  if(!g.simple)for(let i=0;i<8;i++)g.place([0,1.074,0],i*tau/8,()=>{
    g.dome(milk,[0,.044,.096],[.071,.101,.061],F.marble,8,5);
  });
}
// Carved openwork with a gilt boss. The view between stones is real.
function arcade(g:Model,length:number,count:number,caps:boolean){
  const pitch=length/count;
  g.bevel(F.marble,[0,.103,0],length+.029,.174,.248,.026,grey);
  g.bevel(F.marble,[0,.226,0],length,.102,.259,.019,milk);
  g.bevel(F.marble,[0,.709,0],length,.17,.222,.028,milk);
  g.bevel(F.marble,[0,.804,0],length,.067,.258,.023);
  for(let j=0;j<=count;j++){
    if(caps||j)g.place([pitch*j-length*.5,0,0],0,()=>stonePost(g,caps&&(j===0||j===count)));
    if(j===count)break;
    const x=pitch*(j+.5)-length*.5;
    g.dome(white,[x,.434,0],[.215,.218,.088],F.marble,12,7);
    for(const sign of pair){
      g.dome(gold,[x,.439,sign*.087],[.084,.084,.017],F.brass,9,6);
      g.dome("#228978",[x,.439,sign*.099],[.045,.045,.015],F.glaze,9,6);
      if(g.simple)continue;
      for(const dir of pair){
        g.line(milk,[[x+dir*(pitch*.5-.118),.443,0],[x+dir*(pitch*.5-.224),.442+.123*sign,0],
          [x+dir*.375,.454+.084*sign,0],[x+dir*.277,.46+.157*sign,0],[x+.19*dir,.421+.084*sign,0]],
          [.068,.056,.051,.054,.048],F.marble,7,2);
      }
    }
  }
}
function base(g:Model){
  slabs(g);
  g.place([sideways,top,shift],0,()=>rose(g));
  g.place([0,top,-2.939],0,()=>arcade(g,8.662,6,true));
  for(const s of pair)g.place([s*4.331,top,-.159],-Math.PI/2,()=>arcade(g,5.56,4,false));
}

function wing(g:Model,sign:number){
  const s=sign;
  g.dome("#c7f0d4",[.17*s,1.081,-.091],[.112,.202,.359],F.verdigris,17,10);
  g.line(brass,[[.141*s,1.242,.158],[.229*s,1.293,-.044],[.254*s,1.193,-.287],[.1*s,1.139,-.608]],
    [.021,.026,.019,.007],F.gilded,7,4);
  if(g.simple)return;
  for(let j=0;j<12;j++){
    const a=j/11;
    const z=.17-.427*a;
    const y=1.112+.124*Math.sin(a*2.184);
    const root=.245+.018*Math.sin(3.46*a);
    const end=-.273-.364*a;
    const fall=.341-.245*a;
    const point=(u:number,v:number):P=>{
      const b=(u-.5)*.085*Math.pow(.023+Math.sin(Math.PI*v),.66);
      return [s*(root+.009+.027*Math.sin(3.9*v)-.122*v*v-.007*Math.abs(2*u-1)),
        y-fall*v-.097*Math.sin(2.731*v)-b*.55,z+(end-z)*v+b];
    };
    g.patch(4,7,a>.71?"#a5aa88":"#c5edd1",a>.59?F.bronze:F.verdigris,(u,v)=>
      [...point(u,v),.81+.238*Math.cos(4*(u-.5))]);
    g.line(brass,[point(.5,.08),point(.5,.37),point(.5,.68),point(.5,.972)],
      [.005,.004,.003,.001],F.brass,4,2);
  }
}
// The lamps are sculpted as a pair. Each bird carries a real silk light
// at the end of a folded stem and is turned in towards the tread.
function crane(g:Model){
  g.bevel(F.marble,[0,.117,0],.897,.237,.881,.055);
  g.bevel(F.marble,[0,.243,0],.812,.064,.8,.021,grey);
  g.turned(F.verdigris,[0,0,0],[[.243,.388],[.318,.418],[.365,.305],[.372,.397],
    [.434,.281],[.431,.003]],white,12);
  g.torus(F.gilded,[0,.339,0],.374,.014,gold,false,12);
  for(const s of pair){
    const ankle:P=[.092*s,.438,.148*s];
    const knee:P=[.081*s,.669,-.06+.063*s];
    const hip:P=[.089*s,.921,.022+.08*s];
    g.line(brass,[ankle,knee,hip],[.024,.018,.028],F.gilded,9);
    g.dome(brass,knee,[.028,.037,.034],F.gilded,8,5);
    g.line(white,[[.089*s,.823,hip[2]],hip,[.077*s,1.017,.007]],[.034,.06,.091],F.verdigris,8,2);
    for(let j=-1;j<=1;j++)g.line(brass,[ankle,[.087*s+j*.067,.448,ankle[2]+.082],
      [.08*s+j*.096,.437,ankle[2]+.183-.051*Math.abs(j)]],[.018,.014,.004],F.gilded,6);
    wing(g,s);
  }
  g.dome("#c0deaf",[0,1.076,0],[.23,.251,.347],F.verdigris,24,14);
  for(let j=-2;j<=2;j++){
    const d=j/2;
    g.line("#9b8968",[[.069*d,1.217,-.182],[.115*d,1.215,-.321],[.131*d,1.084,-.584],[.079*d,1.104,-.673]],
      [.083,.064,.031,.002],F.bronze,9,3);
  }
  const neck:P[]=[[0,1.092,.09],[0,1.128,.209],[0,1.297,.325],[0,1.461,.265],
    [0,1.613,.146],[0,1.774,.1],[0,1.889,.163],[0,1.931,.227]];
  const r=[.151,.158,.104,.071,.06,.057,.061,.075];
  g.line("#becabd",neck,r,F.verdigris,15,4);
  for(const s of pair){
    g.line(brass,neck.map((p,i)=>[s*r[i],p[1],p[2]]),[.016,.018,.022,.013,.012,.013,.018,.018],F.brass,7,4);
  }
  g.dome(brass,[0,1.928,.243],[.082,.092,.131],F.gilded,17,9);
  g.dome("#ec2617",[0,1.994,.248],[.063,.034,.083],F.glaze,14,7);
  for(const s of pair){
    g.dome("#9c5524",[s*.063,1.938,.293],[.031,.032,.043],F.brass,9,6);
    g.dome("#2e201b",[s*.083,1.938,.293],[.017,.019,.022],F.glaze,9,5);
  }
  g.line(brass,[[0,1.926,.322],[0,1.918,.417],[0,1.956,.662]],[.053,.035,.003],F.gilded,12);
  g.line(brass,[[0,1.917,.439],[0,2.029,.57],[0,2.021,.698],[0,1.911,.753]],
    [.012,.014,.012,.009],F.brass,8,4);
  g.torus(F.brass,[0,1.885,.753],.044,.009,brass,true,17,6);
  // Suspended octagonal lantern. No real-time light or extra shadow pass.
  g.place([0,1.597,.753],Math.PI/8,()=>{
    g.turned(F.silkLight,[0,0,0],[[-.201,.13],[-.124,.17],[.114,.174],[.208,.128]],milk,8);
    g.turned(F.verdigris,[0,0,0],[[.161,.118],[.161,.228],[.191,.213],[.209,.137],[.239,.092],[.263,.021]],white,8);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      g.shaft(F.brass,[.166*Math.sin(a),.176,.166*Math.cos(a)],[.166*Math.sin(a),-.169,.166*Math.cos(a)],.009,gold,6);
    }
    for(const s of pair){
      g.drum(F.brass,[0,.158*s,0],.186,.029,gold,8);
      g.drum(F.gilded,[0,.19*s,0],.151,.017,gold,8);
    }
    g.dome(gold,[0,-.214,0],[.044,.039,.044],F.gilded,9,5);
    g.turned(F.red,[0,-.251,0],[[-.116,.054],[-.102,.044],[-.008,.013],[0,.011]],white,13);
  });
}

const postHeight=LENS.pivot-DECK.top;
function tripod(g:Model){
  for(let i=0;i<3;i++)g.place([0,0,0],i*tau/3,()=>{
    // The flared red hardwood frame is fastened to the tripod crown and
    // two lower stretchers. The brass ferrules follow the individual legs.
    g.place([0,.622,.436],0,()=>{
      g.bevel(F.rosewood,[0,0,0],.141,1.326,.161,.019);
      g.bevel(F.rosewood,[0,0,.079],.081,.997,.021,.008);
      for(const j of [-.592,-.473,.332,.48,.56]){
        g.bevel(F.brass,[0,j,0],.164,j===.332?.106:.051,.186,.009,gold);
        g.dome(gold,[0,j,.098],[.018,.019,.011],F.gilded,9,5);
      }
      if(!g.simple)for(const s of pair)g.cube(F.brass,[s*.051,0,.081],[.009,.974,.007],gold);
    },1,-.346);
    g.bevel(F.rosewood,[0,.293,.277],.103,.094,.616,.014);
    g.line(white,[[0,.297,.071],[0,.224,.195],[0,.299,.332],[0,.221,.531]],
      [.026,.036,.025,.015],F.rosewood,7,3);
    g.bevel(F.brass,[0,1.132,.23],.187,.182,.137,.028,gold);
    g.dome(dark,[0,1.135,.301],[.049,.049,.013],F.rosewood,12,6);
  });
  g.turned(F.rosewood,[0,0,0],[[.074,.073],[.162,.047],[.209,.068],[.298,.091],
    [1.062,.04],[1.143,.292],[1.229,.263],[1.282,.206]],white,18);
  for(const [y,r] of [[.223,.088],[.331,.087],[1.069,.082],[1.164,.296],[1.213,.271],[1.267,.253]]){
    g.drum(F.brass,[0,y,0],r,.026,gold,27);
  }
  g.dome(gold,[0,.086,0],[.062,.066,.062],F.gilded,13,7);
}
function fork(g:Model){
  const pivot=postHeight;
  g.drum(F.chasing,[0,1.286,0],.229,.087,brass,31);
  for(const s of pair){
    const x=.209*s;
    g.line(gold,[[x*.477,1.289,0],[x,1.343,0],[x,pivot-.153,0],[x,pivot,0]],
      [.081,.063,.033,.074],F.gilded,10,3);
    g.shaft(F.brass,[0,pivot,0],[s*.319,pivot,0],.045,gold,13);
    g.place([x,pivot,0],Math.PI/2,()=>{
      g.drum(F.brass,[0,0,0],.083,.135,gold,16);
      g.dome(gold,[0,0,s*.109],[.088,.088,.037],F.gilded,12,8);
      g.dome("#10797e",[0,0,s*.137],[.046,.046,.022],F.glaze,11,7);
      const R=.354;
      const at=(theta:number,r:number):P=>[Math.sin(theta)*r,-Math.cos(theta)*r,0];
      for(const r of [R,R-.052])g.line(brass,Array.from({length:23},(_,j)=>at((j/22-.5)*2.376,r)),
        .012,F.gilded,7);
      for(let j=-12;j<=12;j++)g.shaft(F.gilded,at(j*.098,R),at(j*.098,R-(j%4===0?.052:.025)),
        j%4===0?.013:.006,brass,5);
      for(const end of pair)g.shaft(F.brass,[0,0,0],at(end*1.183,R),.017,brass,7);
    });
  }
}
function tube(g:Model){
  // The main tube is drawn along +Y, with brass ends, an inner drawtube,
  // a lipped eyepiece, a separate finder and a faintly curved blue lens.
  const gild=(h:number,r:number,d:number)=>g.drum(F.brass,[0,h,0],r,d,gold,32);
  g.turned(F.brocade,[0,0,0],[[-.689,.081],[-.624,.118],[-.212,.124],[.316,.142],
    [.687,.169],[.887,.173],[.919,.161]],"#72c8bd",42);
  g.turned(F.gilded,[0,0,0],[[-1.142,.062],[-1.12,.062],[-1.079,.044],
    [-.991,.04],[-.921,.051],[-.882,.061],[-.648,.067],[-.638,.084]],gold,24);
  for(const [h,r,d] of [[-1.123,.071,.038],[-.971,.061,.064],[-.842,.077,.025],[-.724,.093,.054],
    [-.621,.141,.066],[-.558,.129,.025],[-.297,.151,.063],[-.252,.142,.012],
    [-.022,.167,.112],[.058,.162,.027],[.321,.163,.054],[.37,.163,.017],[.741,.188,.023],[.839,.201,.118]]){
    gild(h,r,d);
    if(!g.simple)g.torus(F.gilded,[0,h+d*.353,0],r,.006,brass,false,36,5);
  }
  for(const [h,w,r] of [[-.642,.033,.144],[-.293,.052,.153],[-.05,.057,.169],[.299,.038,.165],[.79,.098,.203]]){
    g.loft("#ffdf9b",[[h,r,r],[h+w,r,r]],F.chasing,33,0,0,2.388);
  }
  for(const s of pair){
    const h=s===1?.906:-1.149,r=s===1?.174:.057;
    g.drum(F.bronze,[0,h,0],r*1.112,.036,white,24);
    g.torus(F.gilded,[0,h+s*.018,0],r*1.123,.013,gold,false,37);
    g.dome("#114170",[0,h+.009*s,0],[r,.036,r],F.glaze,33,11);
    g.dome("#96c6eb",[-r*.434,h+.041*s,-r*.26],[r*.156,.003,r*.094],F.glaze,12,6);
  }
  for(const y of [-.528,-.154])g.shaft(F.brass,[0,y,.077],[0,y,.224],.018,gold,8);
  g.place([0,-.386,.234],0,()=>{
    g.drum(F.brass,[0,0,0],.029,.572,gold,17);
    for(const end of pair){
      g.drum(F.chasing,[0,.26*end,0],.043,.085,brass,18);
      g.dome("#15537b",[0,.302*end,0],[.032,.008,.032],F.glaze,12,6);
    }
  });
  // Gold tendrils winding along the green lacquer.
  if(!g.simple)for(let j=0;j<8;j++){
    const off=j*tau/8;
    const path:P[]=[];
    for(let i=0;i<=32;i++){
      const f=i/32,y=-.58+f*1.375,r=.116+.061*f;
      const a=off+.194*Math.sin(f*7.415*Math.PI);
      path.push([r*Math.sin(a),y,r*Math.cos(a)]);
    }
    g.line(brass,path,.0038,F.gilded,4);
  }
}
export function cloudTerrace(studio:Studio){
  const {x,z}=DECK;
  function model(name:string,sketch:(g:Model)=>void,at:P,yaw=0,r=21){
    const object=studio.copy(name,studio.shape(name,sketch),at,yaw);
    object.material=studio.workshop.terrace;
    studio.limit(object,x,z,54);
    studio.outline(object,x,z,r,sketch);
    return object;
  }
  const landing=model("Cloud terrace",base,centre);
  studio.treads.collect(landing,x,z+DECK.deep+.41,10.94,2.421,DECK.top+.026);
  studio.floor.mark(x,z,8.962,6.394,.91,.686,0,.263);
  studio.floor.mark(x,z+3.687,8.92,.669,.48,.52);
  for(const [i,[u,v]] of CRANES.entries()){
    const s=i===0?1:-1;
    model("Crane lamp",crane,[u,top,v],s*1.339,19);
    studio.floor.mark(u,v,1,1,.618,.36);
  }
  const baseAt:P=[LENS.x,top,LENS.z];
  model("Mahogany tripod",tripod,baseAt,-LENS.bearing);
  const stand=model("Horizontal circle and fork",fork,baseAt,-LENS.bearing);
  const assembly=model("Jade tube",tube,[LENS.x,LENS.pivot,LENS.z],0,16);
  assembly.rotation.order="YXZ";
  let altitude=LENS.altitude as number,bearing=LENS.bearing as number;
  let wanted=altitude,turn=bearing;
  let last=0;
  studio.onMove((time,air)=>{
    const dt=Math.min(.071,Math.max(0,time-last));
    last=time;
    const t=air&&assembly.visible?1-Math.exp(-5.146*dt):1;
    altitude+=t*(wanted-altitude);
    bearing+=t*Math.atan2(Math.sin(turn-bearing),Math.cos(turn-bearing));
    stand.rotation.y=-bearing;
    assembly.rotation.set(altitude-Math.PI/2,-bearing,0);
  });
  const middle=new T.Vector3(LENS.x,LENS.pivot,LENS.z);
  const from=new T.Vector3(),to=new T.Vector3();
  return {
    aim(azimuth:number=LENS.bearing,angle:number=LENS.altitude){
      wanted=Math.min(1.31,Math.max(.268,angle));
      turn=azimuth;
    },
    move(dx:number,dy:number){
      turn+=dx*.0081;
      wanted=Math.max(.202,Math.min(1.068,wanted+dy*.00524));
    },
    hit(ray:T.Ray){
      const direction=to.set(0,1,0).applyQuaternion(assembly.quaternion);
      from.copy(middle).addScaledVector(direction,-1.172);
      to.multiplyScalar(.949).add(middle);
      if(ray.distanceSqToSegment(from,to)<.243**2)return true;
      from.copy(middle);from.y=top;
      return ray.distanceSqToSegment(from,middle)<.356**2;
    }
  };
}
