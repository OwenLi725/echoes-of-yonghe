// Elevations of the standing Buddha and two attendants. One drawing unit
// is common to the three figures. The cabinet gives each its own scale.
import {
  Carving,head,raisedHand,lotus,at,ease,mix,gauss,type XYZ,type Profile,type Knot,type Sample,
} from "./bronzeSculpture.ts";
import {giving,sole} from "./northSculpture.ts";

const {PI,sin,cos,abs,pow,sqrt,max,min}=Math;
const TAU=2*PI;
const sides=[-1,1] as const;
const GOLD=0,ETCH=5,UMBRA=6,RED=8,JADE=13,LEAF=14,RUSSET=16;
export const STANDING=["kasyapa","sandalwood","ananda"] as const;
// The same order is used by the visibility bake and the browser.
export const DISTANCES=[1,.562,.294] as const;
export type Standing=typeof STANDING[number];
export const heightMarks={
  sandalwood:{top:15,feet:1616,base:1746,eyes:215},
  kasyapa:{top:90,feet:1616,base:1746,eyes:225},
  ananda:{top:94,feet:1616,base:1746,eyes:220}
};
const count=(n:number,make:(i:number)=>Knot)=>Array.from({length:n},(_,i)=>make(i/(n-1)));

// The robe is pulled down by its own weight in front. The wave crests
// rise towards the shoulders and part around the legs below the knee.
function waterRobe(c:Carving){
  const figure:Profile=[
    [0,72,79,0],[.019,119,87,0],[.056,171,96,-3],[.096,174,108,-1],
    [.168,153,98,-5],[.21,146,89,-6],[.26,149,87,-7],[.33,163,104,-9],
    [.39,174,112,-7],[.463,169,106,-6],[.573,158,98,-4],[.64,151,94,-1],
    [.715,159,86,0],[.812,163,86,0],[.926,173,108,-4],[1,193,121,-1],
  ];
  // A flat, shallow reverse pleat widens at each side of the mantle.
  const body=(a:number,t:number):Sample=>{
    const u=sin(a),f=cos(a),front=ease((f+.01)*3);
    const down=9+136*sin(t*PI)**1.05+9*t+11*sin(t*6.93+.5);
    const tension=pow(abs(u),1.61)*front;
    const waist=ease((t-.142)/.351),thigh=ease((t-.513)/.24);
    const split=thigh*gauss(u/.245);
    const side=18*ease((t-.159)/.332)*sin(6.03*t-.621);
    const x=u*at(figure,t)+.33*side;
    const z=at(figure,t,3)+at(figure,t,2)*f;
    const y=332+1102*t+(1-t)*(38*max(0,f)-9*max(0,-f))-tension*down+
      t*t*(27*cos(6*a)-19*f)+u*side-8*split;
    // A rolled lip above a narrower hollow gives a soft shadow on the
    // underside of every wave. Neither edge is a line on the texture.
    const phase=TAU*(18.56*t+.064*sin(17*t)+.214*u*waist+.233*split);
    const lip=(.5+.5*cos(phase))**3.3;
    const trough=(.5+.5*cos(phase+1.293))**4;
    const strength=ease(t*63)*ease((1-t)*49);
    const ripple=c.detail<.42?sin(phase)*2.86:(lip*8.076-2*trough+1.22*cos(phase-.71));
    const dart=(3+8*thigh)*cos(9*a+3*t+u*.528)*(.47+waist*.53);
    const fold=ripple*strength+(1-.79*front)*dart;
    const leg=thigh*(19*gauss((abs(x)-83)/57)-9*gauss(x/21));
    const r=fold+.866*leg;
    return [x+u*fold,y,z+f*r,0,0,0,GOLD,
      (.937+strength*(.173*lip-.216*trough))*(.84+.16*front)-.089*split];
  };
  c.surface(104,322,body);
  // The edges follow the same surface as the silk. Braided bright wires
  // finish the collar and the double hem, all the way round the back.
  for(const t of [.004,.014,.991,.999]){
    const r=t>.99?4.98:4.465;
    c.sweep(count(83,p=>{
      const [x,y,z]=body(TAU*(p-.5),t);
      return [x,y,z,r];
    }),t===.014||t===.991?UMBRA:LEAF,.95,10,2,[0,1,0]);
  }
  // Continuity under the collar, at the ankles and between the two feet.
  c.lathe([[323,54],[346,61],[375,66],[402,67]],-1,1.039,GOLD,.871,51);
  c.surface(107,53,(a,t)=>{
    const fold=cos(21*a+.67*sin(7*t-2*a));
    const r=128+t*33+fold*5.799;
    return [r*sin(a),1268+t*258+t*(6*cos(a*7)+13*abs(sin(a))),.649*r*cos(a),0,0,0,ETCH,.986+.093*fold];
  });
  for(const s of sides){
    const axis=(t:number)=>s*(81+7*t);
    c.surface(26,12,(a,t)=>[axis(t)+sin(a)*(58-14*t),1427+153*t,cos(a)*(62-16*t),0,0,0,GOLD,.795]);
  }
}

// Deep hollow sleeves are suspended from the forearm. The lifted sleeve
// turns back on itself below the elbow and hangs further on its inside.
function hangingRobe(c:Carving,s:number){
  const raised=s<0;
  const profile:Profile=raised?
    [[0,115,331,-19,4,8],[.039,154,343,-15,23,38],[.122,174,384,-15,53,72],
     [.241,185,455,-13,58,74],[.342,191,529,17,72,104],[.412,202,571,34,72,94],
     [.539,221,649,32,73,94],[.689,210,747,29,67,72],[.85,196,897,19,61,49],[1,201,1051,11,59,31]]:
    [[0,115,331,-19,4,9],[.047,154,345,-11,29,46],[.134,166,369,-16,47,72],
     [.251,182,453,-13,63,79],[.402,196,559,13,77,84],[.511,209,613,41,72,84],
     [.568,213,656,49,67,79],[.705,191,794,33,66,63],[.871,190,939,9,56,48],[1,206,1001,4,67,32]];
  const cloth=(a:number,t:number):Sample=>{
    const u=sin(a),f=cos(a);
    const hang=ease((t-.431)/.522);
    const arch=ease((t-.137)/.276)*ease((.933-t)/.306);
    const wave=TAU*(9.107*t+arch*(.267*u-.176*f)+.083*hang*cos(3*a));
    const roll=(.5+.5*cos(wave))**3.65;
    const ripple=6.294*roll*arch;
    const flutes=cos(a*8+2.531*t+u*2.081)*hang;
    const r=at(profile,t,4)+ripple+flutes*7;
    const sweep=hang**3*(31*cos(4*a)-73*u-(raised?61:85)*f);
    const y=at(profile,t,2)+sweep;
    const z=at(profile,t,3)+(at(profile,t,5)+ripple+flutes*6)*f;
    return [s*at(profile,t)+u*r,y,z,0,0,0,GOLD,(.903+.125*flutes+.169*roll)*(.97-.09*u*s)];
  };
  c.surface(58,148,cloth);
  c.sweep(count(51,p=>{
    const [x,y,z]=cloth(TAU*(p-.5),1);
    return [x,y,z,4.82];
  }),LEAF,.969,9,2,[0,1,0]);
  // The sleeve covers the wrist seam. The tilted bore allows the forearm
  // to emerge without a flat disk crossing the palm.
  const lip:Profile=raised?
    [[0,-192,496,156,30,31],[.072,-193,501,155,38,35],[.174,-194,511,152,36,32],
     [.55,-196,548,138,46,44],[.8,-204,574,109,55,47],[1,-208,589,85,59,53]]:
    [[0,212,704,121,29,25],[.079,211,700,119,36,32],[.151,212,695,117,36,33],
     [.381,218,675,106,44,38],[.751,225,646,81,52,48],[1,227,609,41,57,56]];
  c.surface(52,37,(a,t)=>{
    const tilt=(raised?.34+.74*t:.84+.226*t);
    const rim=gauss((t-.09)/.032)+gauss((t-.21)/.022)+gauss((t-.446)/.051);
    const u=sin(a)*(at(lip,t,4)+4.26*rim),v=cos(a)*(at(lip,t,5)+3.91*rim);
    return [at(lip,t)+u,at(lip,t,2)+(raised?1:-1)*sin(tilt)*v,at(lip,t,3)+cos(tilt)*v,0,0,0,GOLD,1+.208*rim];
  });
}

// Both disciples have bare scalps. The elder has a narrower mandible,
// high cheek bones and a long nasolabial fold. On the younger face the
// two slopes of the cheek meet the shallow smile almost uninterrupted.
function face(c:Carving,elder:boolean){
  const p:Profile=elder?
    [[90,.01,1,-7],[94,32,40,-9],[112,61,72,-10],[154,86,94,-8],
     [186,84,97,-5],[213,76,94,-1],[237,79,92,2],[258,73,88,4],[284,65,78,11],
     [307,46,61,19],[323,21,37,34],[329,.01,1,53]]:
    [[94,.01,1,-6],[101,43,47,-7],[118,66,78,-7],[156,89,95,-3],
     [190,89,100,2],[215,84,98,4],[236,85,96,5],[253,82,92,8],[282,76,81,14],
     [302,62,68,22],[319,31,48,27],[326,.01,1,49]];
  const {top,eyes}=elder?heightMarks.kasyapa:heightMarks.ananda;
  const look=(x:number,y:number):[number,number,number]=>{
    const v=abs(x),eyelid=eyes+4.1*gauss((v-34)/16)-5*ease((v-37)/25);
    const bridge=elder?9.93:11.6;
    const corner=elder?1.6:4.18;
    const line=elder?281:274;
    const peak=elder?200:192;
    const mouth=line-corner*(v/22)**2;
    const arch=peak+6.81*((v-35)/27)**2;
    const socket=gauss((v-35)/24,(y-eyes+6)/13.9);
    const crease=gauss((y-eyelid)/1.43,(v-35)/18.9);
    const lid=gauss((y-eyelid+4.11)/4.284,(v-34)/19);
    const lip=gauss((y-mouth)/1.392,x/19);
    const n=gauss((v-9)/4.27,(y-eyes-36)/2.48);
    const folds=elder?
      (.48*gauss((y-158-.002*x*x)/1.82)+.64*gauss((y-168-.0021*x*x)/2.15)+
       .727*gauss((y-178-.0023*x*x)/2.468))*gauss(v/48)+
       gauss((v-24-.403*(y-268))/2.611,(y-275)/24)+
       .82*gauss((y-eyelid-10)/1.88,(v-38)/23.4)+.71*gauss((v-8)/2.351,(y-203)/9.8):0;
    const z=at(p,y,3)+at(p,y,2)*sqrt(max(0,1-(x/at(p,y))**2))+
      (elder?9:6)*gauss((v-49)/21,(y-245)/18.7)-(elder?7.7:3.78)*socket+
      (elder?6.07:4.47)*gauss((v-33)/31,(y-arch)/7.748)+6.31*lid-3.9*crease-
      1.481*folds+(elder?-6.46:3.876)*gauss((v-47)/15.81,(y-272)/21)+
      12.1*gauss(x/10.94,(y-eyes-4.891)/30.3)+(elder?23.66:17.382)*gauss(x/bridge,(y-eyes-26)/12.822)+
      8.71*gauss((v-12.317)/6.47,(y-eyes-30)/6.534)-4.577*n+
      4.336*gauss((v-8)/10.71,(y-mouth+3.39)/3.723)+4.047*gauss(x/16.39,(y-mouth-4.47)/4.123)-
      2.478*lip+5.58*gauss(x/23,(y-line-22.4)/9.309);
    return [z,.987-.67*crease-.471*lip-.21*socket-.126*folds-.58*n,eyelid];
  };
  c.surface(127,117,(a,t)=>{
    const y=mix(top,elder?329:326,t),f=cos(a),x=sin(a)*at(p,y);
    const [z,light]=look(x,y);
    const d=ease(f*4.78);
    return [x,y,mix(at(p,y,3)+f*at(p,y,2),z,d),0,0,0,GOLD,
      (.954*(1-d)+light*d)*(.744+.247*ease((326-y)/18))];
  });
  c.sweep(count(24,t=>{
    const x=(t-.5)*44,y=(elder?281:274)-(elder?1.6:4.18)*(x/22)**2;
    return [x,y,look(x,y)[0]+1.298,.14+1.006*sin(t*PI)**.483];
  }),UMBRA,.389,8,1);
  for(const s of sides){
    // Understated narrow brows and lowered eyes. Their projected curves
    // follow the surface of the brow, including at the outer canthus.
    for(const brow of [true,false]){
      const trail=count(20,t=>{
        const x=s*(12+t*46);
        const y=brow?(elder?200:192)+9.6*(t-.491)**2*4-4.7*t:look(x,229)[2];
        const [z]=look(x,y);
        return [x,y,z+(brow?.58:1.884),(.209+sin(t*PI)**.548)*(brow?(elder?2.362:1.842):1.04)];
      });
      c.sweep(trail,UMBRA,brow?.566:.302,8,2);
    }
    c.surface(29,44,(a,t)=>{
      const u=sin(a),f=cos(a),r=sin(PI*t)**.461;
      const x=(elder?83:86)+6.184*cos(t*PI)+11.18*u*r;
      const q=ease(f*4.2),hollow=gauss((x-89)/6.664,(t-.37)/.22);
      return [s*x,194+(elder?92:81)*t,2+16.952*r*f+6*t-8.4*hollow*q+3*gauss((u-.149)/.261,(t-.42)/.298),0,0,0,GOLD,.888-.447*hollow*q];
    });
    c.round([s*(elder?76:78),232,0],[13,28,14],GOLD,.752);
  }
  c.surface(42,26,(a,t)=>{
    const y=258+t*152,fold=gauss((t-.55)/.018)+gauss((t-.64)/.027);
    const half=(elder?49:54)+37*t**3-2*fold;
    return [sin(a)*half,y,cos(a)*(half+8)-4,0,0,0,GOLD,(.556+.37*t)*(1-.164*fold)];
  });
}

function discipleCoat(c:Carving,elder:boolean){
  const tone=elder?RUSSET:ETCH,thread=elder?ETCH:UMBRA;
  const p:Profile=[
    [316,51,51],[333,68,66],[352,124,87],[378,177,104],
    [416,183,114],[507,163,98],[595,158,89],[689,173,109],
    [812,192,131],[931,191,131],[1170,185,118],[1370,191,128],[1537,211,133],
  ];
  const robe=(a:number,t:number):Sample=>{
    const f=cos(a),u=sin(a),y=mix(333,1513,t);
    const v=8.24*sin(14*a+4.46*t)+3*sin(31*a-4*t);
    const down=t**5*(.376*v+22*f*f);
    const drag=y-106*u-83*f+47*f*sin(9*t);
    const folds=cos(.057*drag+u*5)*4.5;
    const fall=ease((t-.337)*3),flute=mix(folds,v,fall);
    const r=at(p,y)+flute-2*fall;
    return [r*u,y+down,(at(p,y,2)+.836*flute)*f,
      a*734,y*3.02,0,tone,.89+flute*.00865];
  };
  c.surface(102,166,robe);
  for(const s of sides){
    const hem=count(84,t=>{
      const [x,y,z]=robe((t-.5)*TAU,s<0?.986:.999);return [x,y,z,4.78];
    });
    c.sweep(hem,LEAF,.96,9,2,[0,1,0]);
  }
  // The mantle goes around the back and hangs diagonally across the
  // chest. Pull the lower border through individually folded corners.
  const cloth=(a:number,t:number):Sample=>{
    const u=sin(a),f=cos(a),s=elder?-1:1;
    const top=516-167*u*s-51*u*u+76*f;
    const low=1174+122*sin(a+1.449)+s*(214*u-39*f)+36*cos(4*a);
    const y=mix(max(339,top),low,t);
    const drape=s*u*186*(.86-.4*t)-93*f-38*u*u;
    const arc=y-drape+36*sin(6.29*t+1.4*u);
    const compression=cos(arc*.0471-1.42*u);
    const ripple=.639*compression+.171*sin(12*a+6*t)-.25*cos(t*23-4*u);
    const width=at(p,y)+24+10*ripple;
    return [u*width,y,f*(at(p,y,2)+26+10*ripple),a*437,y*2.39,0,elder?ETCH:RED,.903+.151*ripple];
  };
  c.surface(129,134,cloth);
  for(const value of [.004,.021,.944,.993]){
    const border=value<.01||value>.98;
    c.sweep(count(87,t=>{
      const [x,y,z]=cloth(TAU*(t-.5),value);
      return [x,y,z,border?5.516:3.902];
    }),border?LEAF:thread,.957,9,2,[0,1,0]);
  }
  // The plain inner collar is visible above the broad mantle.
  for(const s of sides){
    const fore=s===(elder?-1:1);
    c.sweep([[s*50,316,-12,7],[s*68,327,29,16],[s*66,351,71,18],[s*51,379,104,16],
      [s*31,413,119,17],[s*2,443,fore?125:113,16],
      ...(fore?[[-s*37,477,118,15],[-s*87,525,98,14],[-s*106,557,75,11],[-s*111,572,40,3]] as Knot[]:
         [[-s*18,462,94,9],[-s*23,473,71,2]] as Knot[])],GOLD,.972,16,5);
  }
  for(const s of sides){
    c.surface(26,14,(a,t)=>[s*86+sin(a)*(58-15*t),1421+159*t,cos(a)*56,0,0,0,GOLD,.841]);
  }
}

// Wrists leave the cuffs at a shallow oblique angle. The two sets of
// finger pads meet on the median plane. The thumbs rest on the near
// side of the forefinger, and do not pass through the opposite palm.
function salutation(c:Carving,s:number,elder:boolean){
  const y0=elder?612:542,z0=235;
  const palm:Profile=[[0,.4,28,205,21],[9,14,25,205,25],[23,19,21,209,29],[52,17,17,218,36],
    [70,14,14.2,224,37],[82,12,12.27,227,36],[91,3,10,229,34],[96,1,10,229,19]];
  c.surface(34,36,(a,t)=>{
    const q=t*96,r=at(palm,q);
    const u=sin(a),f=cos(a);
    return [s*(at(palm,q,2)+r*u),y0-q,at(palm,q,3)+at(palm,q,4)*f,0,0,0,GOLD,.95+.101*u];
  });
  for(let k=0;k<4;k++){
    const root=202+17*k,len=[63,81,87,79][k],r=[7.411,8.573,9.021,8.956][k],bend=k*2.27;
    c.sweep([[s*14,y0-65,root,r+1],[s*12,y0-83,root+2,r+1.5],
      [s*(r+.413),y0-78-len*.35,root+bend+5,r*.96],[s*(r+.068),y0-81-len*.47,root+bend+7,r],
      [s*(r-.15),y0-79-len*.724,root+bend+11,r*.943],[s*(r*.855),y0-81-len*.883,root+bend+14,r*.92],
      [s*r*.692,y0-81-len*.948,root+bend+14,r*.733],[s*r*.567,y0-81-len,root+bend+13,.21]],
      GOLD,.988,12,3,[0,0,1]);
    c.round([s*r*1.606,y0-81-len*.85,root+14+bend],[1.4,9.435,r*.58],LEAF,.972,9);
  }
  c.sweep([[s*29,y0-22,z0-9,17],[s*27,y0-41,z0+14,14],[s*22,y0-63,z0+31,12.4],
    [s*14,y0-79,z0+36,11.37],[s*11,y0-94,z0+37,10.2],[s*11,y0-102,z0+36,.83]],GOLD,1.043,12,4);
  c.sweep([[s*25,y0-23,207,17,22],[s*37,y0+1,205,25,26],[s*57,y0+24,200,28],
    [s*72,y0+41,199,23],[s*89,y0+64,196,15],[s*108,y0+89,191,.5]],GOLD,.95,24,5);
  // A continuous sleeve runs from the shoulder through the elbow to the cuff.
  const path:Profile=[
    [0,109,353,-19,13,19],[.071,165,376,-13,49,62],
    [.146,193,424,-1,73,75],[.242,201,497,9,81,82],
    [.361,213,y0+33,30,74,94],[.475,227,y0+64,95,81,86],
    [.596,206,y0+78,156,81,87],[.71,171,y0+75,172,84,77],
    [.831,122,y0+59,189,71,63],[.941,76,y0+37,197,62,57],
    [1,57,y0+24,202,58,51],
  ];
  const cuff=(a:number,t:number):Sample=>{
    const u=sin(a),f=cos(a),bend=ease((t-.433)*3.91)*1.013,hang=ease((t-.477)/.194);
    const fold=sin(t*45+2*u)+.73*cos(7*a+7*t);
    const extra=192*hang*ease((u+.29)/1.29);
    const w=at(path,t,4)+6*fold,h=at(path,t,5)+6*fold;
    return [s*(at(path,t)+cos(bend)*u*w+extra*.092),at(path,t,2)+sin(bend)*u*w+extra,
      at(path,t,3)+h*f-.166*extra,a*372,t*2840,0,elder?RUSSET:ETCH,.91+.082*fold];
  };
  c.surface(53,84,cuff);
  c.surface(52,8,(a,t)=>{
    const [x,y,z]=cuff(a,1);
    return [mix(x,s*(64+55*sin(t*PI)),t),mix(y,y0+88,t),mix(z,192,t),0,0,0,UMBRA,.41-.29*t];
  });
  for(const t of [.884,.967,1])c.sweep(count(46,u=>{
    const [x,y,z]=cuff(TAU*(u-.5),t);
    return [x,y,z,t===1?7.236:4.24];
  }),t===.967?UMBRA:LEAF,1,8,2,[1,0,0]);
}

export function standingBronze(name:Standing,precision=1){
  const centre=name==="sandalwood",elder=name==="kasyapa";
  const c=new Carving(precision*(centre?.882:.806));
  const sy=131/323;
  c.place([.692,sy,.774],[0,1615-sy*896,0],()=>lotus(c));
  if(centre){
    head(c,0);
    waterRobe(c);
    raisedHand(c,false);
    giving(c);
    for(const s of sides)hangingRobe(c,s);
  }else{
    c.incline(elder?.139:.113,337,()=>face(c,elder));
    discipleCoat(c,elder);
    for(const s of sides)salutation(c,s,elder);
  }
  for(const s of sides)sole(c,s);
  c.lathe([[1611,201],[1614,227],[1622,228],[1624,206]],0,.876,UMBRA,.932,57);
  return c.finish();
}
