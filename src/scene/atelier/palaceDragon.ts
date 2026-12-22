import * as T from "three";
import {type P,tau,mix,smooth} from "./carver";
import {Model,pair} from "./studio";
import {finish as F} from "./patina";

// All coordinates on this carving are in the plane of the mirror.
// Positive relief points into the room.
const old="#a97045",mid="#dda757",gold="#ffdb88",sky="#fff7d1";
const chestnut="#873d27",cavity="#4c241a",black="#150e0b";
const gilt=F.gilded,brass=F.brass;
type Knot=[...P,number];
const spine:Knot[]=[
  [.014,.241,.15,.225],[-.121,.639,.161,.212],[-.499,.823,.151,.185],
  [-.811,.777,.119,.172],[-1.126,.645,.137,.183],[-1.384,.409,.143,.173],
  [-1.322,-.01,.165,.161],[-1.166,-.397,.151,.203],[-1.032,-.855,.17,.181],
  [-.779,-1.169,.145,.16],[-.335,-1.215,.127,.158],[.139,-1.376,.124,.168],
  [.603,-1.305,.164,.18],[1.092,-.923,.162,.178],[1.371,-.472,.141,.184],
  [1.357,-.13,.124,.16],[1.167,.271,.114,.174],[1.066,.649,.142,.159],
  [.844,.993,.144,.139],[.48,1.296,.151,.142],[.038,1.469,.113,.121],
  [-.365,1.4,.084,.093],[-.698,1.206,.088,.071],[-1.021,1.216,.066,.016]
];

function twig(g:Model,knots:Knot[],c=gold,n=8,detail=3,kind:number=gilt){
  g.line(c,knots.map(([x,y,z])=>[x,y,z]),knots.map(p=>p[3]),kind,n,detail);
}
function ribbon(g:Model,nodes:Knot[],tone=old,blade=gold){
  const count=(nodes.length-1)*5;
  const curve=new T.CatmullRomCurve3(nodes.map(([x,y,z])=>new T.Vector3(x,y,z)));
  const points=curve.getPoints(count);
  const shifts=points.map((p,i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(count,i+1)];
    const j=Math.floor(i/5),r=mix(nodes[j][3],nodes[Math.min(j+1,nodes.length-1)][3],i%5*.2);
    const length=Math.hypot(b.x-a.x,b.y-a.y)||1;
    return [-(b.y-a.y)/length,(b.x-a.x)/length,r] as const;
  });
  const piece=(u:number,i:number)=>{
    const [dx,dy,r]=shifts[i],p=points[i],w=2*u-1;
    return [p.x+dx*w*r,p.y+dy*w*r,p.z+(.72-1.42*Math.abs(w))*r] as P;
  };
  g.patch(6,count,tone,gilt,(u,_v,_i,j)=>[...piece(u,j),.56+.61*(1-Math.abs(2*u-1))]);
  if(nodes[1][3]>.024)g.line(blade,points.map((_,j)=>piece(.5,j)),
    shifts.map(([, ,r])=>Math.min(.011,r*.204)),brass,5);
}

function coil(g:Model){
  const curve=new T.CatmullRomCurve3(spine.map(([x,y,z])=>new T.Vector3(x,y,z)));
  const count=(spine.length-1)*8;
  const along=curve.getPoints(count);
  const cross=along.map((p,i)=>{
    const j=Math.floor(i/8),r=mix(spine[j][3],spine[Math.min(spine.length-1,j+1)][3],(i%8)*.125);
    const a=along[Math.max(0,i-1)],b=along[Math.min(count,i+1)];
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    return {p,r,tx:Math.cos(angle),ty:Math.sin(angle)};
  });
  g.patch(32,count,gold,F.raisedBronze,(u,v,i,j)=>{
    const {p,r,tx,ty}=cross[j],a=tau*u,c=Math.cos(a),s=Math.sin(a);
    const belly=1-.227*smooth(-.62,.45,c);
    return [p.x-ty*r*c,p.y+tx*r*c,p.z+r*(s*.76-.113),
      (.8+.206*s)*belly,u,v];
  },true);
  // A segmented ridge follows the outside bend. The nose of each
  // flame is lower than its gilded spine, returning into the neck.
  for(let i=8;i<count-6;i+=3){
    const {p,r,tx,ty}=cross[i];
    const d=(u:number,v:number,h:number,w:number):Knot=>[
      p.x+tx*r*u+ty*r*v,p.y+ty*r*u-tx*r*v,p.z+r*h,r*w
    ];
    twig(g,[d(-.47,.73,.027,.069),d(-.14,1.05,.07,.217),
      d(.09,1.22,.024,.145),d(.648,1.42,-.036,.016)],i%2?mid:gold,6,2);
  }
  g.line(sky,cross.map(({p,r,tx,ty})=>[p.x+ty*r*.9,p.y-tx*r*.9,p.z+r*.19]),
    cross.map(v=>v.r*.075),brass,6);
  // The tail divides into curved blades within the circular moulding.
  for(const [x,y,a,b] of [[-1.217,.959,-1.12,1.071],[-1.054,1.322,-1.024,1.274],[-.71,1.53,-.796,1.396]]){
    ribbon(g,[[-.577,1.28,.093,.027],[-.788,1.206,.144,.067],[a,b,.092,.057],[x,y,.06,.003]],mid,sky);
  }
}


// Short curls of beaten metal are fastened against a clouded blue ground.
function cloudWork(g:Model){
  for(const s of pair){
    const cloud=(x:number,y:number,scale:number,turn:number)=>{
      g.place([s*x,y,.035+.026*Math.hypot(x,y)],0,()=>{
        const wire=(points:P[],r:number,col=mid)=>g.line(col,points,r,brass,6,3);
        wire([[.336,0,0],[.126,-.074,.042],[.045,.019,.052],[-.045,.126,.043],
          [-.117,.108,.038],[-.14,.056,.043],[-.181,.065,.044],[-.221,-.018,.032],
          [-.177,-.078,.027],[-.111,-.046,.029],[-.077,.018,.02],[-.102,.044,.022]],.016);
        wire([[.272,-.073,-.015],[.118,-.141,.017],[.03,-.104,.022],
          [-.04,-.073,.022],[-.027,-.123,.013],[-.004,-.124,0]],.008,old);
        g.dome("#438481",[-.108,.014,.006],[.101,.086,.051],F.painted,12,8);
      },scale,0,turn,s<0);
    };
    cloud(.373,-1.04,.874,.56);
    cloud(.711,-.414,.751,.228);
    cloud(1.154,-.031,.574,-.475);
  }
  cloudCrest(g);
}

function cloudCrest(g:Model){
  for(let i=0;i<5;i++){
    const a=1.145+i*.207;
    const r=1.093-.052*Math.abs(i-2);
    const x=r*Math.cos(a),y=r*Math.sin(a);
    g.dome("#325456",[x,y,.064],[.126,.108,.079],F.painted,14,9);
    const curls:P[]=[];
    for(let k=0;k<23;k++){
      const radius=.133-k*.005;
      curls.push([x+radius*Math.cos(k*.394+a),y+radius*Math.sin(k*.394+a),.064+.073*k/22]);
    }
    g.line(mid,curls,.012,brass,6);
  }
}

function visage(g:Model){
  // Head, bridge and chin. The jaws open around a separate pearl.
  g.dome(mid,[0,.145,.286],[.364,.363,.18],gilt,36,22);
  g.dome(old,[0,-.165,.293],[.275,.274,.117],gilt,24,16);
  g.dome(cavity,[0,-.155,.409],[.237,.231,.059],F.painted,26,16);
  g.dome(chestnut,[0,-.242,.474],[.207,.128,.045],F.painted,22,10);
  g.dome(mid,[0,.024,.492],[.095,.111,.068],gilt,20,11);
  g.dome(gold,[0,.105,.402],[.135,.24,.113],gilt,26,17);
  for(const s of pair){
    const stroke=(k:Knot[],c=gold,n=8,d=3,kind:number=gilt)=>{
      twig(g,k.map(([x,y,z,r])=>[x*s,y,z,r]),c,n,d,kind);
    };
    const hair=(k:Knot[],base=mid,a=sky)=>{
      ribbon(g,k.map(([x,y,z,r])=>[x*s,y,z,r]),base,a);
    };
    // Two hooked antlers rise behind the ears, with a shorter inner tine.
    stroke([[.12,.364,.295,.061],[.237,.494,.324,.066],[.32,.657,.36,.049],
      [.46,.735,.353,.041],[.604,.922,.318,.022],[.703,.936,.271,.003]],gold,12,4);
    stroke([[.302,.621,.353,.042],[.256,.727,.333,.032],[.266,.843,.318,.019],
      [.329,.923,.291,.003]],mid,9);
    stroke([[.474,.75,.35,.031],[.577,.759,.335,.022],[.662,.804,.287,.002]],gold);
    stroke([[.237,.514,.381,.011],[.315,.676,.397,.012],[.483,.751,.388,.009],[.594,.927,.337,.002]],sky,6);
    hair([[.219,.304,.283,.061],[.422,.354,.24,.104],[.647,.565,.189,.013]],gold,old);
    stroke([[.324,.339,.335,.027],[.447,.376,.298,.024],[.532,.452,.239,.002]],old);
    for(let i=0;i<5;i++){
      const p=i/4;
      hair([[.207,.275-.285*p,.221,.04],[.382+.041*p,.24-.357*p,.277,.088],
        [.617,.37-.69*p,.203,.079],[.686+.147*Math.sin(Math.PI*p),.442-.79*p,.125,.042],
        [.837,.386-.976*p,.066,.002]],i%2?old:mid,gold);
    }
    hair([[.147,.3,.276,.042],[.109,.522,.217,.092],[.038,.763,.156,.036],[.127,.906,.094,.002]]);
    // Cheekbones and eyes, rimmed with beaten gold under lifted brows.
    g.dome(gold,[s*.234,.046,.362],[.117,.138,.093],gilt,18,14,-s*.198);
    g.dome(cavity,[s*.145,.169,.441],[.128,.085,.044],F.painted,22,14,s*.27);
    g.dome(gold,[s*.143,.17,.475],[.086,.059,.038],gilt,22,14,s*.246);
    g.dome(black,[s*.132,.162,.508],[.041,.039,.018],F.painted,16,10);
    g.dome("#fffef6",[s*.129-.012,.166,.526],[.011,.012,.007],F.painted,10,7);
    stroke([[.064,.118,.472,.01],[.142,.1,.482,.017],[.23,.145,.466,.016],[.3,.223,.434,.003]],old);
    stroke([[.035,.166,.477,.017],[.093,.218,.487,.044],[.21,.245,.47,.049],
      [.318,.319,.4,.031],[.446,.311,.331,.007]],gold,11,4);
    hair([[.04,.218,.493,.009],[.136,.302,.44,.037],[.264,.327,.377,.053],
      [.374,.42,.344,.024],[.485,.458,.297,.002]],mid,gold);
    stroke([[.251,.051,.445,.024],[.214,.0,.472,.037],[.174,-.086,.468,.026],
      [.239,-.207,.426,.027],[.174,-.316,.477,.041],[.014,-.35,.482,.016]],gold,10,4);
    for(let i=0;i<4;i++){
      const p=i/3;
      hair([[.213,.081-.185*p,.39-.034*p,.028],[.372,.127-.367*p,.364,.05],
        [.481,.185-.466*p,.315,.035],[.649,.122-.571*p,.204,.017],[.701,.23-.68*p,.166,.001]],mid,gold);
    }
    for(let i=0;i<3;i++){
      const x=.083+.041*i,y=-.082+.009*i;
      stroke([[x,y,.498,.024],[x+.009,y-.057,.513,.018],[x-.013,y-.087-.026*i,.516,.002]],sky,8,2);
    }
    // Nasal wings and the two long whiskers.
    g.dome(mid,[s*.097,.009,.488],[.111,.087,.07],gilt,21,14,-s*.32);
    g.dome(cavity,[s*.123,.014,.548],[.052,.019,.013],F.painted,19,10,s*.682);
    stroke([[.068,-.006,.553,.012],[.105,.043,.561,.018],[.162,.066,.526,.024],
      [.195,.027,.52,.021],[.174,-.005,.517,.006]],gold);
    stroke([[.012,-.066,.547,.031],[.098,-.042,.544,.029],[.167,-.047,.521,.023],
      [.22,-.085,.47,.02],[.239,-.107,.436,.004]],gold);
    stroke([[.029,.056,.508,.009],[.081,.087,.523,.012],[.148,.088,.478,.01],
      [.218,.108,.459,.007]],old,7);
    stroke([[.15,-.039,.516,.018],[.29,-.082,.521,.02],[.509,-.004,.475,.017],
      [.727,.074,.385,.016],[.869,.045,.36,.015],[.969,-.043,.317,.011],[.971,-.125,.267,.009],
      [.908,-.137,.249,.008],[.882,-.098,.246,.005],[.915,-.079,.246,.002]],sky,9,5);
    // Locks of the beard frame the pearl.
    for(let i=0;i<4;i++){
      const p=i/3;
      hair([[.074+.128*p,-.272,.41,.031],[.166+.121*p,-.425,.341,.061],
        [.147+.28*p,-.603,.243,.041],[.293+.228*p,-.763+.182*p,.119,.003]],mid,sky);
    }
  }
  g.dome("#51948b",[0,-.24,.553],[.158,.156,.154],F.jade,29,18);
  for(let i=0;i<3;i++){
    const y=.321+.048*i;
    twig(g,[[-.093+i*.01,y,.434-i*.018,.006],[0,y+.031,.452-i*.019,.016],
      [.093-i*.01,y,.434-i*.018,.006]],gold,7,3);
  }
  ribbon(g,[[0,-.316,.429,.027],[.023,-.479,.378,.087],[-.045,-.699,.202,.069],
    [.037,-.822,.122,.037],[-.057,-1.002,.058,.001]],mid,gold);
}


function paws(g:Model) {
  function talons(x:number,y:number,z:number,turn:number,scale:number){
    g.place([x,y,z],0,()=>{
      g.dome(mid,[0,-.049,0],[.085,.106,.066],gilt,19,10);
      for(let i=0;i<5;i++){
        // A short opposing rear claw, two lifted tips and two partly
        // curled under. Vary their span as well as their silhouette.
        const side=x>0?1:-1;
        const arc=[-2.069,-.982,-.248,.574,1.494][i]*side;
        const len=[.716,.888,1.,.945,.851][i],bend=(i<2?1:-1)*side;
        const dx=Math.sin(arc),dy=Math.cos(arc),height=[.01,.026,.057,.032,.016][i];
        const point=(t:number,s:number,rise:number,r:number):Knot=>
          [dx*t*len+dy*s*bend,dy*t*len-dx*s*bend-.046,rise+height*t*4,r];
        twig(g,[point(.034,0,.0,.046),point(.083,.003,.021,.036),
          point(.123,-.019,.035,.032),point(.173,-.023,.052,.025),
          point(.198,-.013,.064,.03),point(.22,-.003,.067,.019)],gold,9,3);
        twig(g,[point(.207,-.011,.063,.021),point(.245,.011,.078,.018),
          point(.266,.055,.086,.009),point(.252,.091,.064,.0008)],sky,8,3);
        twig(g,[point(.035,.001,.056,.009),point(.082,.003,.058,.011),
          point(.127,-.021,.067,.008),point(.194,-.014,.09,.003)],mid,6,2,gilt);
      }
    },scale,0,turn);
  }
  for(const s of pair){
    function arm(path:Knot[]){
      const points=path.map(([x,y,z,r])=>[x*s,y,z,r] as Knot);
      twig(g,points,gold,15,4,F.casting);
      const sinew=points.map(([x,y,z,r])=>[x,y,z+.919*r,r*.18] as Knot);
      twig(g,sinew,gold,6,4);
    }
    arm([[.209,.206,.195,.116],[.535,.241,.267,.115],[.775,.139,.26,.081],
      [.87,.196,.269,.085],[.89,.364,.326,.065],[.985,.5,.326,.051]]);
    talons(.988*s,.536,.334,-s*.458,.961);
    arm([[1.281,-.364,.152,.117],[1.138,-.431,.254,.128],
      [1.048,-.633,.28,.082],[.864,-.704,.304,.074],[.699,-.677,.347,.051]]);
    talons(.655*s,-.704,.353,s*1.93,.873);
    for(let i=0;i<3;i++){
      const d=i*.072;
      ribbon(g,[[.83*s,.175,.273,.022],[(.92+d)*s,.228-d,.274,.037],
        [(1.073+d)*s,.244-d,.223,.026],[(1.163+d)*s,.326-d,.073,.002]],mid,gold);
      ribbon(g,[[.998*s,-.616,.287,.022],[(1.04-d)*s,-.784,.219,.044],
        [(.987-d)*s,-.973,.145,.028],[(.854-d)*s,-1.067,.133,.003]],mid,sky);
    }
  }
}

function beatenBacking(g:Model){
  g.patch(144,51,"#325869",F.painted,(u,v)=>{
    const a=tau*u,r=.0007+1.768*v;
    return [r*Math.sin(a),r*Math.cos(a),.024+.046*v,.7+.18*Math.cos(23*r)];
  },true,true);
}

export function palaceDragon(g:Model){
  beatenBacking(g);
  cloudWork(g);
  coil(g);
  paws(g);
  visage(g);
}
