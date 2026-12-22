import {
  Carving,head,torso,raisedHand,turningWheel,sleeve,lotus,seatedLegs,
  loweredArm,touchingEarth,alms,at,ease,mix,gauss,type Knot,type XYZ,type Profile
} from "./bronzeSculpture.ts";
import type * as T from "three";

const {PI,cos,sin,abs,sqrt,pow,max,min}=Math,tau=PI*2;
const GOLD=0,HAIR=1,JADE=2,CORAL=3,LAPIS=4,ETCHED=5,DARK=6,CLOTH=7;
const MAROON=8,DAMASK=9,INDIGO=10,PEARL=11,SAFFRON=12,LEAF=13,BRIGHT=14;
const sides=[-1,1] as const;
export type Icon="healing"|"longevity"|"voice"|"teacher"|"standing";
export const ICONS:readonly Icon[]=["healing","longevity","voice","teacher","standing"];
export const FRONT=1219; // transform from elevation coordinates to object Y
export const measure:Record<Icon,{base:number;top:number;eye:number}>={
  healing:{base:1219,top:15,eye:215},
  longevity:{base:1219,top:-58,eye:215},
  voice:{base:1219,top:15,eye:215},
  teacher:{base:1219,top:-98,eye:215},
  standing:{base:1635,top:-58,eye:215},
};
const point=(x:number,y:number,z:number,r:number):Knot=>[x,y,z,r];
const ring=(c:Carving,[x,y,z]:XYZ,radius:number,r:number,ch=GOLD,ratio=1,angle=0,n=48)=>{
  c.surface(n,9,(a,v)=>{
    const b=tau*v,d=radius+r*cos(b);
    const xx=d*sin(a),dy=r*sin(b),dz=d*cos(a)*ratio;
    return [x+xx,y+dy*cos(angle)-dz*sin(angle),z+dy*sin(angle)+dz*cos(angle),0,0,0,ch,.972+.127*cos(b)];
  });
};
function beads(c:Carving,n:number,trace:(t:number)=>XYZ,size:number,ch=BRIGHT){
  const path:Knot[]=[];
  for(let i=0;i<=n;i++){
    const v=trace(i/n);
    if(i%3===0||i===n)path.push([...v,size*.459]);
    if(c.detail<.515&&i%2)continue;
    c.round(v,[size,size,size],i%4===2?GOLD:ch,1.047,c.detail<.515?8:10);
  }
  c.sweep(path,GOLD,.966,7,2);
}
function jewel(c:Carving,[x,y,z]:XYZ,r:number,ch=JADE,angle=0){
  const dot=(h:number,t:number,rx:number,ry:number,rz:number,k:number,shade=1)=>
    c.round([x+t*sin(angle),y+h,z+t*cos(angle)],[rx,ry,rz],k,shade,15,angle);
  dot(0,0,r,r*1.23,r*.533,DARK,.75);
  dot(0,r*.21,r*.913,r*1.158,r*.487,GOLD,1.24);
  dot(0,r*.54,r*.661,r*.878,r*.29,ch,1.077);
  for(let j=0;j<10&&c.detail>.48;j++){
    const a=j*tau/10,t=r*.527,w=r*.846*sin(a);
    c.round([x+w*cos(angle)+t*sin(angle),y+r*1.032*cos(a),z-w*sin(angle)+t*cos(angle)],
      [r*.138,r*.14,r*.141],BRIGHT,1.166,7);
  }
}

function vase(c:Carving,[x,y,z]:XYZ,s=1){
  const body=[[0,6],[4,11],[10,14],[14,9],[18,6],[21,7],[23,8],[36,18],[45,18],
    [49,16],[53,18],[56,17],[60,12],[66,17],[76,27],[86,31],[98,28],[107,19],[112,13],
    [116,17],[118,20],[122,20],[123,0]];
  c.surface(40,52,(a,t)=>{
    const h=123*t,r=at(body,h);
    return [x+s*r*sin(a),y+h*s,z+s*r*cos(a),0,0,0,GOLD,.776+.187*cos(16*a)];
  });
  for(const [dy,r] of [[46,17.65],[52,18],[87,31],[112,16],[122,19]])ring(c,[x,y+dy*s,z],r*s,1.78*s,BRIGHT);
  for(let j=0;j<7;j++)jewel(c,[x+31*s*sin(j*tau/7),y+87*s,z+31*s*cos(j*tau/7)],5.33*s,j%2?JADE:CORAL,j*tau/7);
  c.round([x,y+4*s,z],[7*s,9*s,7*s],CORAL);
}

function fivefold(c:Carving){
  // A separate repoussé leaf for each seated figure. Three rows of bosses
  // around the band remain continuous behind the five open crests.
  c.lathe([[132,84],[134,99],[137,104],[146,104],[151,102],[154,98],[156,97]],6,1.046,DARK,.871,68);
  ring(c,[0,134,6],102,4,GOLD,1.041);ring(c,[0,150,6],101,3,BRIGHT,1.046);
  for(let i=0;i<41;i++){
    const a=tau*i/41;
    c.round([104*sin(a),142,6+109*cos(a)],[4.15,4.56,3.94],i%3===0?JADE:BRIGHT,1.138,8,a);
  }
  // Spherical hair knot with a tapering flame finial.
  c.lathe([[-32,4],[-24,14],[-19,20],[-13,18],[-6,10],[0,11],[4,16],[8,17],
    [12,16],[20,33],[31,41],[51,42],[66,38],[72,41],[73,46],[106,78],[127,93],[134,88]],-24,1,HAIR,.898);
  c.lathe([[-58,.1],[-46,11],[-40,15],[-35,13],[-30,9],[-24,14],[-16,20],[-12,23],[-10,17]],-24,1,GOLD,1.14,31);
  ring(c,[0,69,-22],45,5,GOLD);
  for(let j=-2;j<=2;j++){
    const a=j*.601,rx=sin(a),rz=cos(a);
    const h=1-.089*abs(j);
    const local=(x:number,y:number,z:number):XYZ=>{
      const r=110+z+.223*(141-y);
      return [rx*r+rz*x,141-(141-y)*h,6+rz*r-rx*x];
    };
    const mark=(x:number,y:number,z:number,w:number,d:number,deep:number,channel:number,brightness=1)=>{
      c.round(local(x,y,z),[w,d*h,deep],channel,brightness,12,a);
    };
    const profile=[[-6,.1],[12,12],[21,16],[37,24],[63,34],[78,35],[96,31],[111,24],[119,28],[134,22],[139,7],[146,1]];
    c.surface(33,43,(b,v)=>{
      const y=mix(-6,146,v),w=at(profile,y);
      const relief=4.4*cos(b*9)*ease(w/18)+1.92*sin(y*.361);
      return [...local(w*sin(b),y,cos(b)*w*.249+relief),0,0,0,b>1.17||b< -1.17?GOLD:DARK,
        .91+relief*.047];
    });
    for(const s of sides){
      c.sweep(profile.map(([y,w])=>[...local(s*w,y,w*.094),2+.78*ease(w/20)]),BRIGHT,1.04,8,2);
      for(let i=0;i<6;i++)mark(s*(at(profile,24+i*16)-4),24+i*16,5,2.89,3.2,2.86,i%3===1?CORAL:BRIGHT,1.13);
    }
    jewel(c,local(0,21,7),8.4,j%2?CORAL:JADE,a);
    mark(0,72,7,22,31,8,LAPIS,.97);
    // A seated deity, a double lotus, two shoulders and a meditation seal.
    mark(0,61,17,7.04,8.88,6.92,GOLD,1.25);
    mark(0,54,15,7.14,6.47,5.47,HAIR);
    mark(0,48,16,2.76,3.9,3.679,BRIGHT);
    mark(0,78,16,9,13.5,6.41,GOLD,1.16);
    for(const s of sides){
      mark(9.25*s,78,16,3.514,8.96,4.14,GOLD,1.11);
      mark(6.7*s,90,17,10.16,4.74,5.38,GOLD,1.117);
      mark(2.7*s,83,23,3.891,2.86,2.74,BRIGHT,1.131);
    }
    mark(0,97,14,17.31,2.85,5.02,DARK);
    for(let k=-3;k<=3;k++)mark(k*4.57,99,17.41,2.58,3.15,3.29,BRIGHT);
    jewel(c,local(0,118,8),10.47,j%2?JADE:CORAL,a);
  }
  for(const s of sides){
    jewel(c,[s*100,166,21],22.51,CORAL,s*1.013);
    ring(c,[s*91,313,22],18,3.76,GOLD,1.307,PI/2,30);
    jewel(c,[s*91,338,21],10.4,JADE);
    // Long ribbons behind the ears and graduated jewelled pendants.
    c.sweep([[s*101,161,5,12,6],[s*118,210,1,14,9],[s*114,249,-15,13,6],
      [s*121,304,-24,16,9],[s*136,339,-41,18,11]],INDIGO,.86,17,5);
    for(const offset of [0,1])beads(c,13+offset*2,t=>[s*(105+15*sin(PI*t)+13*offset),169+t*(148+offset*24),18-11*t-10*offset],4.374,offset?JADE:BRIGHT);
    c.sweep([[s*95,155,12,5],[s*108,118,14,12],[s*129,101,9,11],
      [s*137,82,3,6],[s*135,71,3,.4]],GOLD,1.123,12);
  }
}

function garland(c:Carving){
  const chain=(spread:number,y:number,amount:number,rise:number,z:number)=>(t:number):XYZ=>{
    const u=t*2-1,bb=1-u*u;
    return [spread*u,y+rise*bb,59+(amount+z)*bb];
  };
  for(const j of [0,1,2]){
    const path=chain(106+j*13,344+j*2,47+8*j,42+j*25,19+4*j);
    if(!j)c.sweep(Array.from({length:17},(_,k)=>point(...path(k/16),10)),GOLD,1.127,13,2);
    beads(c,26+j*6,path,5.541-j*.4,j===0?CORAL:j===1?JADE:BRIGHT);
  }
  jewel(c,[0,436,155],15.974,CORAL);
  for(const s of sides){
    const curve=(dx:number)=>(t:number):XYZ=>{
      const x=143-65*t-60*t*t+dx*sin(PI*t);
      return [s*x,352+265*t+77*sin(t*PI),45+85*sin(PI*t*.56)+4*t];
    };
    for(const u of [0,19])beads(c,41,curve(u),4.52,u?BRIGHT:JADE);
    for(const t of [.37,.596,.831])jewel(c,curve(9)(t),9.193,t===.596?JADE:CORAL,s*.438);
  }
  jewel(c,[0,621,141],20.33,JADE);
  jewel(c,[0,655,145],8.14,CORAL);
}

// The wheel and vessel sit on flower baskets. Each petal cups towards
// the centre with a double fold and a taper at its free end.
function bloom(c:Carving,[x,y,z]:XYZ,r:number,tone=CORAL){
  for(let k=0;k<3;k++){
    const n=12-2*k;
    for(let i=0;i<n;i++){
      const a=(i+.5*k)*tau/n;
      c.surface(12,10,(p,t)=>{
        const u=p/PI,w=sin(PI*pow(t+.00001,.747));
        const h=(.991-.41*k/2)*(.35+.605*w+.221*(1-t));
        const d=h-.062*pow(abs(u),.68)*w+.023*cos(2*p)*w;
        const angle=a+u*(PI/n)*(w*.94+.211);
        return [x+r*d*sin(angle),y+r*(-.29-.082*k+.93*t-.065*abs(u)*w),z+r*d*cos(angle),0,0,0,
          k===2?BRIGHT:tone,.866+.18*cos(p)+.093*(1-t)];
      },false);
    }
  }
  for(const [dx,scale] of [[-.224,.376],[.464,.683],[.575,.55],[.691,.388]])ring(c,[x,y+r*dx,z],r*scale,.058*r,GOLD);
  c.round([x,y-.237*r,z],[.389*r,.097*r,.389*r],SAFFRON,1,27);
}
function basket(c:Carving,s:number,teacher:boolean){
  const cx=318*s,h=teacher?306:338,z=teacher?39:28;
  const stalk:Knot[]=teacher?[
    [s*167,371,9,4],[s*233,385,59,6.18],[s*282,433,64,7.191],
    [s*315,436,54,8.183],[s*325,408,47,7.741],[cx,363,z,6.77],[cx,h,39,9.11]
  ]:[
    [s*165,378,36,4.8],[s*227,423,31,6.87],[s*256,478,76,7.331],
    [s*298,513,85,7.958],[s*322,482,66,7.828],[s*309,444,51,7.445],[cx,h+59,z,7.77],[cx,h+10,z,7.14]
  ];
  c.sweep(stalk,DARK,1.15,14,6);
  c.sweep(stalk.map(([x,y,z,r])=>[x+s*2.88,y,z+3.611,2.419]),GOLD,1.119,8,6);
  for(const t of [0,1]){
    const leaf=(u:number,v:number):XYZ=>{
      const w=pow(max(0,sin(PI*v)),.803),d=t?-1:1;
      return [s*(315+d*(55*v+.556*cos(v*6)))+u*w*19,h+104+13*t-v*71+s*d*u*w*16,
        z+28+15*w-7*abs(u)+u*v*11];
    };
    c.surface(14,21,(a,v)=>[...leaf(a/PI,v),0,0,0,DARK,.911+.276*cos(a)],false);
    for(const dx of [-1,0,1]){
      c.sweep(Array.from({length:10},(_,i)=>[...leaf(dx,i/9),i===9?.17:dx?1.53:2.76]),BRIGHT,1.062,7,2);
    }
  }
  bloom(c,[cx,h,z],teacher?65:73,teacher?LEAF:CORAL);
  if(teacher){
    if(s>0){
      // An upward flame of wisdom, supported on the open flower.
      const shape=[[0,.21],[.19,9],[.66,12.77],[.81,11.07],[.87,16.382],[1,7.768]];
      c.surface(23,54,(a,v)=>{
        const r=at(shape,v)*(1+.12*cos(a*4));
        return [cx+sin(a)*r+17*cos(v*8)*pow(1-v,1.237),h-177+v*164,z+.617*r*cos(a),0,0,0,BRIGHT,.91+.09*sin(a*7)];
      });
      for(const side of sides){
        c.sweep([[cx+side*6,h-47,z,8],[cx+side*17,h-60,z,8.99],
          [cx+side*23,h-84,z,7.16],[cx+side*19,h-91,z,4.721],[cx+side*24,h-113,z,.162]],SAFFRON,1.074,14,4);
      }
      jewel(c,[cx,h-42,z+7],9.145,CORAL);return;
    }
    // Stacked palm-leaf volumes.
    for(let j=0;j<3;j++){
      c.surface(48,4,(a,v)=>{
        const X=Math.sign(sin(a))*pow(abs(sin(a)),.352),Z=Math.sign(cos(a))*pow(abs(cos(a)),.351);
        return [cx+X*(51-3*j),h-32-j*14+v*13,z+Z*26,0,0,0,v<.25||v>.88?MAROON:SAFFRON,.963];
      });
      for(const u of sides)c.sweep([[cx+u*30,h-35-j*14,z-20,2.9],[cx+u*30,h-35-j*14,z+28,2.9],
        [cx+u*30,h-23-j*14,z+29,2.9]],GOLD,.836,8);
    }
    return;
  }
  if(s===1){vase(c,[cx,h-164,z],1.155);return}
  const center:XYZ=[cx,h-88,z];
  for(const d of [18,54,64])ring(c,center,d,d===54?7:3.6,GOLD,1,PI/2,59);
  for(let j=0;j<8;j++){
    const a=j*tau/8;
    c.sweep([12,22,30,43,52,67,73].map((r,i)=>[cx+r*sin(a),center[1]+r*cos(a),z,[5,3,6.3,3,6,5,.01][i]]),BRIGHT,1.072,12);
  }
  jewel(c,center,15.774,CORAL);
}

function skirt(c:Carving){
  const profile=[[635,136,103],[682,165,129],[748,183,132],[842,176,138],[1005,170,135],
    [1113,168,143],[1286,161,135],[1380,166,131],[1484,181,141],[1537,184,143],[1576,190,149]];
  const surface=(a:number,v:number,delta=0):XYZ=>{
    const x=sin(a),f=cos(a),y=635+v*941;
    const scallop=sin(33*a+3*v)+.56*cos(19*a-3*v)+.265*sin(55*a+v*7);
    const fan=(1-v)*.863+cos(2*x)*v;
    const vertical=11.04*scallop*ease((v-.086)*7.3);
    const curved=cos(y*.0512+3.96*x*x)+.49*sin(y*.096+7.93*x*x);
    const crease=10*curved*ease(f*2)*ease((.774-v)*6);
    const d=vertical*fan+crease+delta;
    return [(at(profile,y)+d)*x,y+ease((v-.961)*22)*(10.33*sin(8*a)-57.8*ease(f*2)),(at(profile,y,2)+d)*f-8];
  };
  c.surface(148,147,(a,t)=>{
    const [x,y,z]=surface(a,t);
    const k=sin(a*31+3*t),d=cos(y*.0512+3.96*pow(sin(a),2));
    const edge=t>.939||t<.096;
    return [x,y,z,1254*(a/PI+1),1254*t*1.68,0,edge?DAMASK:ETCHED,(.899+.073*d+.066*k)*(.362+.721*ease(t*6))];
  });
  for(const v of [.058,.091,.107,.952,.992]){
    const path=Array.from({length:124},(_,j)=>[...surface((j/123-.5)*tau,v,4.65),3.76] as Knot);
    c.sweep(path,BRIGHT,1.13,9,1,[0,1,0]);
  }
  // Court waist band of plaques and cabochons.
  for(let i=-9;i<=9;i++){
    const a=.175*i;
    jewel(c,surface(a,.071,8),10.361,i%3===0?JADE:CORAL,a);
  }
  for(const s of sides){
    for(let j=0;j<3;j++){
      const angle=.982+j*.216;
      const depth=1.19+.192*j;
      const strand=(t:number)=>surface(s*(t*angle),.112+.093*j+(.142+.049*j)*sin(t*PI),depth*13);
      beads(c,57,strand,3.989,j===1?JADE:BRIGHT);
      const diamond=strand(.516);
      jewel(c,diamond,9.481,j===1?CORAL:JADE,s*.41);
    }
  }
  // Pendant striped panel over the folded dhoti. Repeated folds catch
  // two distinct glancing highlights when viewed from below.
  const strip=(u:number,v:number):XYZ=>{
    const width=32+18*v;
    return [width*u+sin(7*v)*6,710+811*v+17*(1-u*u)*v,148+9*sin(v*13.7)+5*cos(PI*3*u)-8*v];
  };
  c.surface(28,74,(a,v)=>[...strip(a/PI,v),(a/PI+.5)*1254,4115*v,0,DAMASK,.9+.11*cos(3*a)],false);
  for(const s of sides){
    c.sweep(Array.from({length:42},(_,j)=>[...strip(s,j/41),4.02]),BRIGHT,1.079,9,2);
    c.sweep(Array.from({length:42},(_,j)=>[...strip(.813*s,j/41),2.074]),DARK,.814,8,2);
    sole(c,s);
  }
  c.lathe([[1613,212],[1618,221],[1628,216],[1633,219],[1635,209],[1635,0]],0,.901,GOLD,.897,78);
}

export function sole(c:Carving,s:number){
  // Sections along the foot run from the heel to the ball. The front
  // edge follows the taper of the toes, so the shorter toes and nails
  // stay in front of the instep at floor height and from above.
  const arch:Profile=[
    [-71,1,1579,1584,87],[-64,28,1547,1607,87],[-41,43,1528,1616,87],
    [-8,47,1517,1617,87],[19,46,1527,1614,86],[48,47,1553,1609,84],
    [76,53,1567,1614,82],[95,56,1575,1618,80],[113,55,1580,1617,79],
    [123,49,1587,1614,78],[129,28,1592,1604,77],[131,1,1596,1597,77]
  ];
  c.surface(39,43,(a,t)=>{
    const z=mix(-71,131,t),w=at(arch,z);
    const mid=at(arch,z,4),upper=at(arch,z,2),sole=at(arch,z,3);
    const dx=sin(a),f=cos(a);
    const y=mix(upper,sole,(1-f)*.5)-6.2*gauss((z-51)/23)*max(0,-s*dx)*max(0,-f);
    return [s*mid+w*dx,y,z-12.17*s*dx*ease((z-64)/47),0,0,0,GOLD,.919+.082*f];
  });
  for(const [j,x] of [38.5,63.6,85.2,104.4,121.3].entries()){
    const r=[13.73,11.07,10.17,9.187,8.305][j];
    const z=[172,170,162,151,138][j],y=1613.3-r;
    const v=(d:number)=>s*(x+d);
    c.sweep([[v(0),1596,z-67,r*1.173,16.5],[v(.22),y-4.4,z-49,r*1.103,r+.9],
      [v(.491),y-3.251,z-33,r*.954,r*1.03],[v(1),y-.911,z-19,r*.956,r*.94],
      [v(1.406),y,z-11,r,r*.937],[v(1.532),y+.084,z-4,r*.743,r*.76],
      [v(1.5),y+.624,z-.943,r*.416,.48*r],[v(1.498),y+.769,z,.03,.03]],
      GOLD,.985,17,3,[0,1,0]);
    c.round([v(1.493),y-r*.887,z-10.4],[r*.664,r*.132,r*.661],BRIGHT,1.014,13);
  }
}

export function giving(c:Carving){
  // The opposite palm is shown open, fingers pointing down with a
  // slight convergence towards the middle and separate nail surfaces.
  const palm=[
    [349,144,-19,16,31],[371,158,-10,42,56],[421,187,-15,54,63],
    [484,202,-12,51,53],[549,219,9,46,47],[585,224,22,44,43],
    [603,227,35,41,42],[623,226,48,41,43],[655,220,74,39,41],
    [687,216,98,34,33],[711,212,122,28,25],[730,210,132,29,23],
    [746,208,137,37,23],[776,208,143,43,19],[794,209,144,37,14],[811,209,142,3,3],
  ];
  c.surface(47,114,(a,t)=>{
    const y=349+t*462,r=at(palm,y,3),d=at(palm,y,4),u=sin(a),f=cos(a);
    const fold=3*gauss((y-610-19*u)/9)+2.1*gauss((y-739+6*u)/4);
    const cup=6*gauss((y-777)/29,u/.62)*ease(f*3);
    return [at(palm,y)+r*u,y,at(palm,y,2)+f*(d-fold)-cup,0,0,0,GOLD,.977-.113*fold];
  });
  for(let j=0;j<4;j++){
    const x=180+j*19.235;
    const l=[71,78,72,54][j],dx=[-9,-4,3,9][j];
    c.sweep([[x,772,145,10,13],[x,794,145,10.4],[x+dx*.46,795+l*.34,148,9.6],[x+dx*.68,795+l*.52,151,9.97],
      [x+dx*.94,795+l*.781,157,8.77],[x+dx,795+l*.907,163,7.8],[x+dx,795+l*.981,166,5.73],[x+dx,795+l,167,0]],
    GOLD,.97,16,4);
  }
  c.sweep([[192,733,137,12],[181,749,147,15],[161,774,160,11.83],[154,793,172,10.35],
    [150,803,179,8.8],[148,809,183,0]],GOLD,1.082,17,5);
}

function standing(c:Carving){
  c.place([.649,.35,.748],[0,1634-.35*896,0],()=>lotus(c));
  head(c,0,"crown");fivefold(c);
  torso(c,0);
  raisedHand(c,false);
  giving(c);
  // Matched cuffs, rows of pearls and curved collar pendants.
  for(const [x,y,z,angle] of [[-194,507,157,-.232],[215,702,114,.517]]){
    for(const t of [-1,0,1])ring(c,[x,y+t*8,z+t*7*angle],t===0?34:32,3.94,t===0?JADE:GOLD,1.007,angle);
    jewel(c,[x,y,z+34],8.43,CORAL);
  }
  garland(c);skirt(c);
  c.lathe([[616,134],[645,145],[681,161],[707,163]],-6,.8,DARK,.772,53);
  for(const s of sides){
    basket(c,s,false);
    // Brocade floating around the elbows is a continuous folded ribbon.
    const band:Profile=[[0,89,347,-33,23],[1,147,368,-44,34],[2,209,411,-88,27],
      [3,249,527,-79,36],[4,267,624,28,39],[5,239,642,72,24],
      [6,301,674,28,34],[7,277,907,38,38],[8,268,1019,9,27],
      [9,285,1214,-33,35],[10,244,1440,12,24],[11,223,1537,61,39]];
    const robe=(u:number,t:number):XYZ=>{
      const k=t*11,angle=.456*cos(3.78*k)+.56*sin(1.211*k),width=at(band,k,4);
      const hem=24*t**7*(1-u*u);
      return [s*(at(band,k)+u*width*cos(angle)),at(band,k,2)+u*sin(.87*k)*18+hem,
        at(band,k,3)+u*width*sin(angle)+7*cos(u*PI*2.33+k)];
    };
    c.surface(15,127,(a,v)=>[...robe(a/PI,v),(a/PI+1)*594,v*5729,0,INDIGO,.93+.11*cos(2.33*a+11*v)],false);
    for(const side of sides)c.sweep(Array.from({length:88},(_,j)=>[...robe(side,j/87),3.271]),BRIGHT,1,8,2);
    // A second weighted stole hangs closer to the skirt.
    const strip=(u:number,t:number):XYZ=>[s*(169+47*t+21*sin(t*12)+20*u),
      620+921*t+u*21,47+67*sin(t*4.1)+19*cos(t*10.13+u*.62)+9*u];
    c.surface(15,74,(a,v)=>[...strip(a/PI,v),a*254,v*6871,0,MAROON,.95+.13*cos(a)],false);
    for(const side of sides)c.sweep(Array.from({length:50},(_,j)=>[...strip(side,j/49),2.51]),GOLD,1.196,8,1);
  }
}

function teacher(c:Carving){
  head(c,0,"cap");
  torso(c,1);sleeve(c,1);seatedLegs(c,1);
  raisedHand(c,true);turningWheel(c);lotus(c);
  // The saffron pandita hat is a soft, forward-curved crest. The attached
  // lappets pass behind the ears then drape over the shoulders.
  const crown=[
    [-98,1.2,1,-6],[-86,16.13,25,-6],[-61,41,59,-13],[-36,53,74,-23],
    [-6,67,84,-29],[36,86,97,-29],[91,102,109,-15],[119,107,112,-9],
    [145,107,116,-4],[163,101,115,0],[181,92,102,3]
  ];
  c.surface(117,75,(a,v)=>{
    const f=cos(a),y=mix(-98,150+26*(1-f),v);
    const seam=4*gauss(a/.073)-1.61*gauss((abs(a)-.088)/.024);
    const fold=1.06*cos(29*a+.016*y);
    return [(at(crown,y)+fold)*sin(a),y,at(crown,y,3)+(at(crown,y,2)+fold)*f+seam,0,0,0,
      v>.95?DAMASK:SAFFRON,.88+.079*fold+.036*seam];
  });
  for(const s of sides){
    const ribbon=[[0,86,108,-59],[.1,101,173,-35],[.28,111,262,-7],[.47,108,323,32],
      [.66,114,351,107],[.81,128,394,149],[1,156,514,104]];
    const hat=(u:number,t:number):XYZ=>[s*(at(ribbon,t)+(24-5*t)*u),at(ribbon,t,2)+11*u,at(ribbon,t,3)+5*cos(3.97*u)+22*u*t];
    c.surface(30,58,(a,v)=>[...hat(a/PI,v),a*104,1341*v,0,SAFFRON,.856+.14*cos(1.62*a)],false);
    for(const j of sides)c.sweep(Array.from({length:34},(_,i)=>[...hat(j,i/33),3.512]),BRIGHT,1.102,8,1);
    // The mantle covers the outer arm and shoulder, beneath the clasped hands.
    // A closed shoulder cap keeps the hem continuous in side view.
    const mantle=[[0,65,59,316],[.067,98,86,328],[.147,183,103,346],[.223,222,109,372],
      [.37,234,128,437],[.51,247,138,510],[.63,255,146,568],
      [.747,251,151,629],[.82,240,148,646],[.94,234,157,706],[1,244,168,744]];
    const fall=(u:number,v:number):XYZ=>{
      const edge=.373+.77*ease((v-.08)*3.07)+.139*ease((v-.626)*4);
      const a=mix(edge,PI,u),w=at(mantle,v),r=at(mantle,v,2),Y=at(mantle,v,3);
      const t=sin(a),f=cos(a),q=ease((v+.04)*2.69);
      const folds=q*(5.11*cos(26*a+v*8.128)+3.78*cos(41*a+2.742*v)+3.84*cos(47*v-5*a));
      const shoulder=23*gauss((v-.466)/.312)*sin(a);
      return [s*t*(w+folds),Y+18*ease(v*3)*t+19*q*sin(a*3.26),f*(r+folds)+shoulder-13*max(0,-f)];
    };
    c.surface(75,83,(a,v)=>{
      const u=(a/PI+1)*.5;
      return [...fall(u,v),1254*u*2.85,v*2167,0,u<.073||v>.902?DAMASK:MAROON,.934-.125*cos(64*u+12*v)];
    },false);
    for(const u of [0,.016,.063])c.sweep(Array.from({length:47},(_,i)=>[...fall(u,i/46),u===0?4.59:2.61]),u===.016?SAFFRON:GOLD,1,9,2);
    for(const v of [.938,.986])c.sweep(Array.from({length:32},(_,i)=>[...fall(i/31,v),3.357]),BRIGHT,1,8,2,[0,1,0]);
    basket(c,s,true);
  }
}

function longevity(c:Carving){
  head(c,0,"crown");fivefold(c);
  torso(c,0);sleeve(c,0);seatedLegs(c,0);garland(c);
  c.sweep([[-117,357,-7,21,41],[-166,394,-13,52,57],[-190,489,-9,53,61],
    [-196,566,13,49,52],[-202,616,71,45,49],[-151,651,135,42,41],
    [-105,675,174,32,31],[-77,696,196,29,23],[-35,718,207,24,26],[-6,723,216,23,17],[18,722,219,3,2]],GOLD,.96,28,6);
  for(let j=0;j<4;j++){
    const z=198+14*j;
    c.sweep([[-37,714,z,9.62],[-16,725,z+11,9.23],[17,724,z+19,8.1],[39,712,z+21,6.02],[52,704,z+23,.02]],GOLD,.932,12);
  }
  alms(c,false);vase(c,[0,529,228],1.251);
  lotus(c);
}

function healing(c:Carving){
  head(c,-1);torso(c,0);sleeve(c,0);seatedLegs(c,0);
  loweredArm(c);touchingEarth(c);alms(c,true);lotus(c);
  // Golden fruit and a three-leaf branch beside the open fingers.
  c.sweep([[-203,785,183,2.52],[-224,723,186,3.1],[-245,687,189,3.31],[-268,645,177,1.78]],LEAF,1,9);
  c.round([-270,639,177],[12.14,18.6,13.56],SAFFRON,1,18);
  for(const [x,y,z,a] of [[-238,654,184,.043],[-278,671,181,.74],[-251,707,186,.61]])
    c.round([x,y,z],[11,21,7],LEAF,1,18,a);
}

export function carveIcon(icon:Icon,precision=1):T.BufferGeometry{
  const c=new Carving(precision);
  switch(icon){
    case "standing":standing(c);break;
    case "teacher":teacher(c);break;
    case "longevity":longevity(c);break;
    case "healing":healing(c);break;
    case "voice":head(c,1);torso(c,-1);sleeve(c,-1);seatedLegs(c,-1);raisedHand(c,false);alms(c,false);lotus(c);
  }
  return c.finish();
}
