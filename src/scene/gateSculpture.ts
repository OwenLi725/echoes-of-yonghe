// The seated cloth-bag monk at Yonghemen, drawn here in a different
// tradition and in different proportions from the standing figure at Wanfu.
import {Carving,at,ease,mix,gauss as bell,type XYZ,type Profile,type Knot} from "./bronzeSculpture.ts";

const {cos,sin,abs,sqrt,min,max,PI}=Math,tau=PI*2,sq=(x:number)=>x*x;
const pair=[-1,1];
const AU=0,INK=1,JADE=2,RED=3,BLUE=4,ETCH=5,DARK=6,WINE=8,BROCADE=9,SILK=10,TUSK=11,SUN=12,PINE=13,GILT=14,SAFFRON=15,KERMES=16;
const head:Profile=[
  [34,0,0,23],[35,23,26,24],[39,51,55,25],[48,78,86,25],
  [68,112,122,25],[102,141,148,25],[147,159,165,27],
  [183,165,170,28],[207,168,169,27],[229,172,168,29],
  [251,179,171,32],[284,181,171,35],[307,176,166,39],
  [332,164,158,42],[362,142,147,48],[383,113,134,61],
  [396,87,113,78],[404,66,99,91],[413,31,66,107],[416,0,0,125]
];
const bridge:Profile=[
  [151,0,26],[179,3,26],[204,11,25],[234,21,22],[255,29,26],
  [266,36,27],[273,39,28],[280,34,28],[286,23,23],[291,9,21],
  [295,1,11],[303,0,10]
];
const eyelid=(u:number)=>232+5.1*sq((u-72)/42)-3.1*ease((u-81)/39);
const eyebrow=(u:number)=>191-19*bell((u-84)/59)+8*ease((u-112)/30);
const lip=(u:number)=>322-12*sq(u/68);
function depth(x:number,y:number,f:number){
  const u=abs(x),z=at(head,y,3)+at(head,y,2)*f;
  if(f<=0)return z;
  const orb=(u-75)/49,dy=y-eyelid(u),line=lip(u);
  const jowl=(u-104)/55,smile=(u-68)/15;
  return z+ease(f*3.1)*(
    2.6*bell((u-62)/75,(y-191)/35)
    +6*bell((u-76)/64,(y-eyebrow(u))/12)
    -10.2*bell(orb,(y-221)/25)
    +6.6*bell(orb,(dy+7)/8)
    -3.1*bell(orb,dy/3.6)
    +5.3*bell(orb,(dy-6)/7)
    +15.1*bell(jowl,(y-267)/36)
    +11*bell(jowl,(y-301)/38)
    -1.87*bell((u-124)/19,(y-244-.43*(u-123))/3.5)
    +at(bridge,y)*bell(x/at(bridge,y,2))
    +19.9*bell((u-29)/15.3,(y-276)/14.5)
    -6*bell((u-23)/9.3,(y-284)/3.9)
    +11*bell(x/67,(y-315)/31)
    +9.2*bell((u-17)/37,(y-line+5)/8)
    +10.4*bell(x/44,(y-line-8)/8.81)
    -5.1*bell(x/49,(y-line)/4.67)
    -8.6*bell(smile,(y-310)/9.31)
    -3.4*bell((u-65-.625*(y-300))/6,(y-296)/24)
    -4*bell(x/40,(y-346)/6)
    +12*bell(x/56,(y-364)/23)
    +3.2*bell(x/42,(y-191)/46)
  );
}
const faceZ=(x:number,y:number)=>depth(x,y,sqrt(max(0,1-sq(x/at(head,y)))));
function welcome(c:Carving){
  c.surface(196,145,(a,v)=>{
    const y=mix(34,416,.5-.5*cos(v*PI));
    const u=.606*a+.394*a*abs(a)/PI;
    const x=sin(u)*at(head,y),z=depth(x,y,cos(u));
    return [x,y,z,0,0,0,AU,1.15-.19*ease((y-365)/48)];
  });
  for(const side of pair){
    // All of the brush marks follow the actual section of the cheeks.
    // The two fine ends of a stroke vanish into the casting.
    const line=(from:number,to:number,curve:(x:number)=>number,s:number,h:number,col:number,glow:number,dx=0)=>{
      const path:Knot[]=[];
      for(let i=0;i<=23;i++){
        const t=i/23,u=mix(from,to,t),y=curve(u),r=Math.pow(sin(t*PI),.58);
        path.push([side*u,y,faceZ(u,y)+dx,r*s,r*h]);
      }
      c.sweep(path,col,glow,10,1);
    };
    line(27,141,eyebrow,3.52,2.71,DARK,.231,.71);
    line(34,119,eyelid,2.24,2.8,DARK,.132,1.71);
    line(35,115,x=>eyelid(x)+4.75,1.17,1.08,GILT,1.037,.46);
    line(38,112,x=>eyelid(x)-12,.97,1.46,DARK,.591,.264);
    line(110,137,x=>244+.46*(x-120),1.21,1.46,DARK,.854,.139);
    line(15,33,x=>284.5-sq((x-21)/4.7),1.875,1.86,DARK,.57,1.02);
    const ear:Profile=[
      [185,181,0,0],[187,182,10,9],[194,187,16,14],[205,190,21,18],
      [226,190,22,21],[256,184,20,20],[289,177,18,19],[321,169,17,18],
      [346,165,14,20],[357,163,9,12],[359,163,0,0]
    ];
    c.surface(41,61,(a,t)=>{
      const y=mix(185,359,t),p=cos(a),dx=at(ear,y,2)*sin(a);
      const x=at(ear,y)+dx;
      const z=37+at(ear,y,3)*p+dx*.64+18*ease((y-253)/75)+ease(p*3)*(
        -13*bell((dx-1)/12,(y-229)/28)+6*bell((dx-11)/5,(y-220)/28)
        +7*bell((dx+5)/5,(y-260)/33)-5*bell((dx-6)/5,(y-284)/37));
      return [side*x,y,z,0,0,0,AU,.894+.13*p];
    });
    c.round([158*side,266,48],[25,58,19],DARK,.91,22);
  }
  // The upturned corners narrow inside the cheek dimples.
  c.surface(56,16,(a,v)=>{
    const x=66*a/PI,u=abs(x),edge=sqrt(max(0,1-sq(u/66)));
    const f=lip(u);
    const y=f+mix(-6.19-2.44*bell((u-16)/15),10.48,v)*edge;
    return [x,y,faceZ(x,y)+.73+1.87*edge,0,0,0,KERMES,.921+.255*bell((v-.729)*6)];
  },false);
  const smile:Knot[]=[];
  for(let i=-21;i<=21;i++){
    const x=i*3.222,y=lip(abs(x)),r=sqrt(max(0,1-sq(i/21)));
    smile.push([x,y,faceZ(x,y)+2.64,r*1.96,r*3.23]);
  }
  c.sweep(smile,KERMES,.237,12,1);
  c.round([0,202,faceZ(0,202)],[4.7,4.81,3.9],RED,1.264,19);
  // Slope of chin, three shallow folds, shadow under the ear.
  c.surface(76,38,(a,t)=>{
    const y=mix(315,496,t),f=cos(a);
    const folds=bell((y-408)/6)+bell((y-430)/5)+bell((y-453)/6);
    const r=147-25*bell((y-371)/43)+29*ease((y-417)/55)-4.2*folds;
    return [r*sin(a),y+15*f,13+(r+2)*f,0,0,0,AU,.764-.085*folds];
  });
}

const trunk:Profile=[
  [350,61,60,2],[369,143,114,-11],[400,193,149,-13],[429,264,194,-17],
  [457,317,220,-28],[519,341,246,-27],[554,338,253,-15],
  [595,326,259,-5],[644,328,279,3],[714,362,323,4],
  [779,379,343,12],[822,371,336,19],[904,367,301,18],[1008,343,292,8],[1037,300,161,6]
];
function chest(a:number,y:number):XYZ{
  const r=cos(a),x=sin(a)*at(trunk,y),u=abs(x);
  const pleats=11*bell((u-245)/113)*sin(7*a-y*.019)+7*sin(12*a+y*.007)*ease((y-481)/227);
  const plump=13*bell((u-131)/107,(y-546)/70);
  return [x,y,at(trunk,y,3)+r*(at(trunk,y,2)+pleats+plump)];
}
function brocade(c:Carving){
  c.surface(92,49,(a,t)=>{
    const [x,y,z]=chest(a,mix(350,1037,t));
    return [x,y,z,x*3.06+104,y*3.97,0,SAFFRON,.981-.076*bell((y-604)/61)];
  });
  const drape=(s:number,amount:number,t:number):XYZ=>{
    const y=mix(381,1014,t);
    const width=bell((y-662)/213);
    const u=mix(.134+.123*width-.061*t,1.438-.591*t,amount);
    const [x,,z]=chest(u,y);
    const ripple=sin(amount*2.808*PI+.86*cos(6*t))+sin(amount*6.816*PI-1.19*sin(3*t))*.43;
    return [s*(x+17*sin(u)+4*ripple),y+10*amount,z+33+9*ripple+14*bell((t-.952)/.162)];
  };
  for(const s of pair){
    // Two long bands of damask descend from the shoulders. The binding
    // is a continuous curved overlay so it can be read from the side.
    for(const [a,b,col,glow] of [[0,.055,PINE,1.2],[.055,.106,BROCADE,1.04],[.106,.912,SAFFRON,1.27],[.912,.963,BROCADE,1.042],[.963,1,BLUE,1]]){
      c.surface(col===SAFFRON?22:4,34,(p,t)=>{
        const u=mix(a,b,p/tau+.5),[x,y,z]=drape(s,u,t);
        return [x,y,z,1627*u,5519*t,0,col,glow];
      },false);
      const line:Knot[]=[];
      for(let i=0;i<=26;i++){
        const [x,y,z]=drape(s,a,i/26);
        line.push([x,y,z+1.184,a===0?4.16:2.92]);
      }
      c.sweep(line,GILT,1.088,6,1);
    }
    const hood:Knot[]=[
      [s*109,397,-54,59,51],[s*157,407,57,61,50],[s*154,438,142,47,37],
      [s*123,475,199,38,31],[s*66,512,226,29,28],[0,538,248,20,18]
    ];
    c.sweep(hood,PINE,1.102,17,4);
    c.sweep(hood.map(([x,y,z,w])=>[x,y-11,z+w*.73,w*.39,w*.29]),SUN,1.203,13,3);
    c.sweep(hood.map(([x,y,z,w])=>[x,y-19,z+w*.98,4]),GILT,1.2,7,3);
    for(let j=0;j<9;j++){
      const u=j/8,x=163-144*u*u;
      const y=424+111*u;
      const z=99+162*sqrt(1-sq(u-1));
      c.round([x*s,y,z],[7.4,8.4,8],j%2?JADE:RED,1.143,10);
    }
  }
  const cloth=(u:number,t:number):XYZ=>{
    const y=mix(523,1061,t),w=mix(42,136,t);
    const z=y>921?mix(380,405,(y-921)/140):chest(0,y)[2]+52.14;
    return [u*w+17*sin(t*4),y+12.38*sq(u),z+10*sin(u*7+sin(6*t))+13*(1-sq(u))];
  };
  for(const [l,h,col] of [[-1,-.909,SILK],[-.909,.909,BROCADE],[.909,1,SILK]]){
    c.surface(col===BROCADE?26:4,31,(a,t)=>{
      const u=mix(l,h,a/tau+.5),[x,y,z]=cloth(u,t);
      return [x,y,z,686*u+615,t*3436,0,col,col===BROCADE?1.1:1.42];
    },false);
    for(const d of [l,h]){
      const strand:Knot[]=[];
      for(let j=0;j<=32;j++)strand.push([...cloth(d,j/32),3.34]);
      c.sweep(strand,GILT,1.185,8,1);
    }
  }
  // The central pectoral is a set of petal-shaped champlevé cells.
  c.round([12,571,311],[52,51,20],ETCH,1.009,21);
  for(let i=0;i<9;i++){
    const a=i*tau/9;
    c.round([12+cos(a)*37,571+sin(a)*37,320],[12.9,12,7.66],i%2?JADE:TUSK,1.102,10);
  }
  c.round([12,571,324],[24.5,26,14],GILT,1.074,16);
  c.round([12,571,336],[19.5,20.7,14.5],RED,1.037,15);
}

function lap(c:Carving){
  // The near knee rests a little higher than the far one. The base and
  // painted valance are continuous with the folds running over the knees.
  const seat:Profile=[
    [747,41,70,2],[774,295,172,-28],[808,437,236,-12],[849,492,281,3],[877,513,307,23],
    [944,543,339,43],[991,545,360,47],[1032,527,357,53],[1089,498,353,48],
    [1126,454,320,22],[1157,389,302,19],[1172,313,261,15],[1177,0,0,12]
  ];
  const fold=(a:number,y:number):XYZ=>{
    const side=sin(a),f=cos(a),x=at(seat,y)*side;
    const hill=bell((abs(x)-389)/111,(y-922)/174);
    const k=9.8*sin(a*13-.017*y)+4.3*sin(a*23+.021*y)+11*bell((y-1050+36*f)/16);
    return [x+side*k,y-hill*(86+32*side),at(seat,y,3)+f*(at(seat,y,2)+k)+86*hill];
  };
  c.surface(115,51,(a,t)=>{
    const [x,y,z]=fold(a,mix(747,1177,t));
    return [x,y,z,x*2.252,y*3.37,0,SAFFRON,1.073];
  });
  const edge=(u:number,t:number):XYZ=>{
    const a=u*(.494+.18*t),y=mix(893-23*cos(u*4),1172-15*abs(u),t);
    const [x,yy,z]=fold(a,min(y,1065));
    const drop=7.76*sin(17*u+t)+11*sin(6*u-t);
    return [x,yy+max(0,y-1065),z+46+drop+76*bell((y-960)/103)];
  };
  for(const [start,end,ch] of [[0,.52,WINE],[.52,.575,GILT],[.575,.726,PINE],[.726,.815,SILK],[.815,.893,WINE],[.893,.936,GILT],[.936,1,SAFFRON]]){
    c.surface(48,start===0?14:4,(a,t)=>{
      const u=a/PI,p=mix(start,end,t);
      return [...edge(u,p),u*1617,t*837,0,ch,1.067];
    },false);
    const trim:Knot[]=[];
    for(let i=0;i<=38;i++)trim.push([...edge(i/19-1,start),3.016]);
    c.sweep(trim,GILT,1.078,7,1);
  }
  for(let i=-15;i<=15;i++){
    const [x,y,z]=edge(i/15,.99),tone=[SUN,RED,JADE,BLUE,TUSK][(i+15)%5];
    c.sweep([[x,y-5,z,3],[x,y+9,z+1,4],[x+2,y+31,z+6,6],[x+2,y+33,z+6,0]],tone,1.214,7,2);
  }
  c.lathe([[1145,406],[1158,462],[1176,492],[1187,489],[1195,477],[1204,496],[1219,491]],12,.736,ETCH,.925,68);
}

function stringOfBeads(c:Carving,n:number,trace:(u:number)=>XYZ,size:number){
  const path:Knot[]=[];
  for(let j=0;j<n;j++){
    const [x,y,z]=trace(j/(n-1));
    path.push([x,y,z,size*.211]);
    const r=size*(j%7===1?1.214:1);
    c.round([x,y,z],[r,r,r],j%7===1?RED:j%3===1?GILT:DARK,1.134,10);
  }
  c.sweep(path,RED,1,6,2);
}
function arms(c:Carving){
  for(const s of pair){
    const fall=s===-1?32:0;
    c.place([s,1,1],[0,0,0],()=>{
      const axis:Profile=[
        [0,211,424,18,9,17,0],[.069,241,442,9,63,99,0],[.211,287,509,10,107,170,.131],
        [.336,329,589,33,117,168,.361],[.524,365,666,93,116,149,.764],
        [.78,377,714+fall,198,109,118,1.143],[.899,363,734+fall,266,88,93,1.313],
        [.981,352,752+fall,296,89,81,1.391],[1,351,756+fall,307,87,76,1.396]
      ];
      const seam=(a:number,t:number,d=0):XYZ=>{
        const x=at(axis,t),y=at(axis,t,2),z=at(axis,t,3),angle=at(axis,t,6);
        const curl=3.1*sin(11*a+7*t)+9.1*sin(6*a+11*t)+5.06*sin(5*a-12*t);
        const puff=curl*sin(t*PI);
        const v=(at(axis,t,5)+puff+d)*cos(a),u=(at(axis,t,4)+puff+d)*sin(a);
        return [x+u,y-v*sin(angle),z+v*cos(angle)+u*.142];
      };
      c.surface(46,36,(a,t)=>[...seam(a,t),a*229,t*2109,0,SAFFRON,1.046]);
      for(const [lo,hi,ch] of [[.79,.847,PINE],[.847,.956,BROCADE],[.956,1,PINE]]) {
        c.surface(32,7,(a,t)=>[...seam(a,mix(lo,hi,t),5.3),a*476,289*t,0,ch,1.146]);
        const path:Knot[]=[];
        for(let i=0;i<=27;i++)path.push([...seam(tau*i/27,lo,6.3),3.8]);
        c.sweep(path,GILT,1.118,8,1);
      }
      const edge:Knot[]=[];
      for(let i=0;i<=30;i++)edge.push([...seam(tau*i/30,1,6.87),5.3]);
      c.sweep(edge,GILT,1.104,9,1);
      c.round([351,756+fall,302],[85,75,9],WINE,.491,32);
      for(let j=0;j<5;j++){
        const path:Knot[]=[];
        for(let i=0;i<=17;i++){
          const t=i/17;
          path.push([...seam(.04+j*.488+.179*sin(t*3.589+j*1.725),.07+t*.702,1.8),sin(t*PI)*5.69]);
        }
        c.sweep(path,SUN,1.011,8,1,[1,0,0]);
      }
      // Thumb follows the inner contour of the palm; four free fingers
      // roll over the knee rather than ending in a flat radial fan.
      c.place([1,1,1],[21,fall+12,s<0?69:46],()=>{
        c.sweep([[350,717,162,43,42],[340,757,207,49,43],[323,769,250,44,43],
          [318,781,278,49,41],[314,801,299,59,37],[313,821,316,51,23],[313,829,314,23,11]],
          AU,1.038,27,5,[0,-1,1]);
        for(let j=0;j<4;j++){
          const x=278+j*23.46,r=12.2-.509*j;
          const shift=[0,10,7,-10][j];
          const mid=327+6*sin(j*1.1);
          const tip=316-2*j;
          c.sweep([
            [x+7,792,300,6],[x+4,808,313,r+2],[x,825,mid,r],
            [x-3,848+shift*.417,mid+7,r*.942],[x-6,874+shift,tip+10,r*.867],
            [x-5,881+shift,tip+4,r*.748],[x-4,886+shift,tip,0]
          ],AU,1.052,12,4);
          c.round([x-5,870+shift,tip+19],[6.1,9.4,2.3],GILT,.985,10);
        }
        c.sweep([[311,776,271,8],[285,781,277,26],[268,789,285,19],
          [248,801,296,16],[236,822,306,13],[234,830,306,0]],AU,1.032,16,4);
        if(s===-1){
          const cord:Profile=[
            [0,233,810,318],[.08,241,828,357],[.21,257,856,426],
            [.34,274,910,451],[.465,289,968,447],[.57,314,989,422],
            [.69,343,973,393],[.794,362,926,375],[.901,357,876,361],[1,347,829,325]
          ];
          stringOfBeads(c,26,t=>[at(cord,t),at(cord,t,2),at(cord,t,3)],10.27);
        }
      });
    });
  }
}

export function carveBudai(detail=1){
  const c=new Carving(detail);
  welcome(c);
  brocade(c);
  lap(c);
  arms(c);
  return c.finish();
}
