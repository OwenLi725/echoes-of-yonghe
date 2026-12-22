import type {AvatarHairStyle} from "../../types/sanctuary";
import {Carver,gradient,smooth,tau,type P} from "./carver";
import {hang,pin} from "./hairpin";
import {GOLD,JEWEL,THREAD,SILK,HAIR} from "./wardrobe";

type Lock=(path:P[],widths:number[],thickness:number[],dir?:P,tone?:string,detail?:number)=>void;
type Dressing={
  g:Carver,roots:number,style:AvatarHairStyle,hair:string,forelock:string,band:string,
  comb:Lock,bun:(x:number,y:number,z:number,r:number)=>void
};
const gold='#f3bd62',pearl='#fff3d2',leaf='#459185';
const pair=[-1,1] as const;

// A raised side part. All the curves flow back from the same line and
// finish just behind the ear. The shorter comb on the right is asymmetric.
export function brushedBack({comb,hair,forelock,style}:Dressing){
  const band=style==="workScarf";
  // First place the broad supporting locks and then the few strands
  // which curl away from the part. Recess both ends in the hair.
  const dy=band?.063:0;
  comb([[.161,2.34,.079],[.047,2.394,.21],[-.093,2.39,.262],[-.238,2.342,.246],
    [-.345,2.227,.212],[-.375,2.093,.082],[-.331,2.021,-.041]],
    [.02,.123,.142,.121,.123,.068,.002],[.014,.047,.07,.069,.067,.042,.002],[-.33,.64,.678]);
  comb([[.116,2.293,.142],[.078,2.303+dy,.299],[-.094,2.271+dy,.361],[-.273,2.235+dy,.297],
    [-.366,2.172,.204],[-.411,2.048,.109],[-.367,2.004,.004]],
    [.041,.104,.127,.105,.076,.036,.002],[.023,.061,.072,.061,.05,.025,.001],
    [-.31,.29,.88],forelock);
  comb([[.13,2.32,.125],[.114,2.274+dy,.282],[.028,2.213+dy,.355],
    [-.124,2.192+dy,.373],[-.286,2.179+dy,.306],[-.375,2.119,.197],[-.392,2.045,.091]],
    [.034,.081,.077,.059,.042,.026,.003],[.024,.04,.042,.049,.033,.015,.003],[0,.29,1]);
  comb([[.09,2.358,.089],[.207,2.351,.217],[.282,2.278+dy*.48,.266],
    [.359,2.199,.221],[.407,2.069,.132],[.371,1.97,.047]],
    [.024,.113,.121,.076,.063,.002],[.02,.073,.063,.054,.029,.002],[.68,.43,.58]);
  comb([[.141,2.319,.217],[.198,2.243+dy,.315],[.331,2.165+dy,.27],
    [.385,2.083,.16],[.408,1.949,.024]],
    [.013,.048,.086,.052,.003],[.01,.051,.042,.04,.002],[.64,.18,.76],forelock);
  if(!band){
    comb([[.083,2.26,.255],[.078,2.217,.369],[.014,2.169,.394],
      [-.163,2.133,.364],[-.305,2.119,.296],[-.358,2.005,.206]],
      [.012,.045,.055,.041,.021,.001],[.011,.026,.029,.026,.014,.001],[0,.24,.97],forelock);
    comb([[.125,2.213,.282],[.084,2.182,.353],[.088,2.153,.38],[.116,2.118,.374],
      [.124,2.052,.356]],[.025,.03,.023,.017,.001],[.017,.014,.012,.011,.001],[0,0,1]);
  }
  for(const s of pair){
    comb([[s*.285,2.232,.193],[s*.386,2.11,.151],[s*.408,2.001,.094],
      [s*.402,1.892,.072]],[.082,.077,.054,.002],[.053,.048,.031,.001],[.82*s,.11,.56]);
  }
}

export function straightFringe({comb,hair,forelock,style}:Dressing){
  const split=style==="bob";
  for(let i=0;i<9;i++){
    const u=(i-4)/4,t=Math.abs(u);
    const x=u*.337;
    // Bunch strands in pairs. Each end curves back into the fringe at a
    // different height so a downward tilt keeps a soft, continuous edge.
    const drop=[.03,.008,-.014,.022,.002,-.009,.014,-.016,.034][i];
    const fall=2.116+(split?.073*(1-t):.028*t*t)+drop*.72;
    const v=split?.113:-.05,shift=split?-.11+.079*t*t:.023*Math.cos(i*1.313)-.047;
    const z=.373-.153*t*t;
    const lift=2.39-.082*t*t;
    const end=fall+(.003-.014*t);
    const midX=x*.862+.245*v;
    const shade=i%4===1?forelock:hair;
    comb([[x*.165+v,2.401,.021],[x*.53+v*.55,lift,.237-.071*t*t],
      [midX,end+.68*(lift-end),z-.026],[x,end+.079,z+.019],
      [x+shift*.324,end+.026,z+.012],[x+shift*.59,end+.004,z-.017],
      [x+shift,end+.019,z-.071]],
      [.019,.081,.078,.073,.052,.034,.002],[.014,.042,.054,.04,.021,.015,.002],
      [u*.53,.27,1],shade,4);
    if(i===2||i===5||i===7){
      const offset=split?-.028:.021;
      comb([[midX+offset,2.302,z-.04],[x+offset,end+.119,z+.05],
        [x+shift*.247+offset,end+.049,z+.061],[x+shift*.584+offset,end+.004,z+.026],
        [x+shift*.951+offset,end-.024,z-.016]],
        [.005,.009,.006,.003,.0004],[.003,.005,.004,.002,.0004],[u*.43,.21,1],forelock,2);
    }
  }
}

// Three continuous strands pass over and under each other, with the
// crossings kept clear of the sleeves as the shoulders roll.
function plait({g,comb,hair,forelock,band}:Dressing,s:number){
  const low=g.simple,shadow=gradient(hair,"#190e1d",.22);
  const path=(t:number):P=>[s*(.379+.175*smooth(0,.634,t)-.024*t),
    1.952-.734*t,-.248-.079*t+.036*Math.sin(Math.PI*t)];
  comb([[s*.251,2.27,-.214],[s*.326,2.124,-.253],path(0),path(.176)],
    [.088,.125,.091,.042],[.094,.121,.095,.047],[s*.6,0,-1]);
  g.joint=(_x,y)=>y>1.556?[3,4,1-smooth(1.556,1.947,y)]:[4,21,1-smooth(1.251,1.556,y)];
  for(let i=0;i<3;i++){
    const count=low?23:39;
    const stripe=i===1?hair:i===2?forelock:shadow;
    const points:P[]=[],r:number[]=[];
    for(let j=0;j<=count;j++){
      const t=j/count,a=t*tau*2.38+i*tau/3;
      const [x,y,z]=path(t),d=1-.47*t;
      points.push([x+s*Math.sin(a)*.064*d,y,z+.041*Math.sin(2*a)*d]);
      r.push(.052*d);
    }
    g.line(stripe,points,r,HAIR,low?8:11);
  }
  const [x,y,z]=path(1);
  g.loft(band,[[y-.031,.066,.051,x,z],[y,.069,.056,x,z],[y+.026,.073,.059,x,z]],THREAD,low?9:13);
  g.loft(gold,[[y-.006,.073,.06,x,z],[y+.006,.075,.06,x,z]],GOLD,low?9:13);
  for(let i=-1;i<2;i++){
    comb([[x+i*.019,y-.02,z],[x+i*.03,y-.082,z+.013],[x+i*.051,y-.146,z+.041],
      [x+s*.041+i*.047,y-.196+.043*Math.abs(i),z+.063]],[.016,.033,.025,.002],
      [.014,.039,.022,.002],[0,0,1],i?hair:forelock);
  }
  for(const dir of pair){
    const start:P=[x,y,z+.051];
    comb([start,[x+dir*.061,y+.041,z+.048],[x+dir*.092,y+.015,z+.039],
      [x+dir*.073,y-.035,z+.043],start],[.014,.032,.033,.026,.018],
      [.013,.019,.023,.018,.013],[0,0,1],band);
  }
  g.dome(gold,[x,y,z+.074],[.024,.023,.021],GOLD,9,5);
  g.joint=3;
  // The fastening at the nape is visible from the front and rear.
  g.line(band,[[s*.372,1.992,-.251],[s*.377,1.942,-.241]],.105,THREAD,12);
  g.line(gold,[[s*.371,1.987,-.251],[s*.372,1.977,-.248]],.108,GOLD,13);
}

function scarf({g,hair,band,comb,roots}:Dressing){
  const low=g.simple,cloth=gradient(band,"#17273b",.41);
  const center=(a:number)=>2.103+.087*Math.cos(a)+.016*Math.sin(a+.23);
  // The linen presses the hair flat underneath it, including the nape.
  for(let i=roots*3;i<g.positions.length;i+=3){
    const x=g.positions[i],z=g.positions[i+2]+.021;
    const a=Math.atan2(x,z),h=Math.cos(a);
    const d=g.positions[i+1]-center(a);
    const fade=smooth(.177,.054,Math.abs(d));
    const limit=.422-.019*h;
    const k=Math.min(1,limit/Math.max(.01,Math.hypot(x,z)));
    g.positions[i]=x*(1-fade*(1-k));
    g.positions[i+2]=z*(1-fade*(1-k))-.021;
  }
  const strip=(u:number,t:number,r:number)=>{
    const a=(u-.5)*tau,h=Math.cos(a);
    const radius=.449-.019*h-.008*t;
    const y=center(a)+.114*(t-.5)+.006*Math.sin(3*a+1.477*t);
    return [(r+radius)*Math.sin(a),y,(r+radius)*h-.021,.84+.16*Math.sin(t*Math.PI),u*3.97,t*.59] as [number,number,number,number,number,number];
  };
  const n=low?31:53;
  g.patch(n,9,cloth,SILK,(u,v)=>strip(u,v,.007*Math.sin(Math.PI*v)-.026*Math.pow(Math.abs(2*v-1),14)),true);
  for(const y of [.083,.817]){
    g.patch(n,1,y>.5?gold:pearl,THREAD,(u,v)=>strip(u,y+.061*v,.008),true);
  }
  for(let i=0;i<5;i++){
    const a=.047*(i-2);
    g.dome(i===2?gold:pearl,[Math.sin(a)*.439,2.193+.011*Math.cos(i*Math.PI),.416-.19*a*a],
      [.009,.014,.008],THREAD,low?5:8,5);
  }
  for(const s of pair){
    const x=s*.142+.061;
    comb([[.061,2.032,-.501],[.041+x*.44,1.932,-.513],[x,1.851,-.486],[x*1.169,1.759+.053*s,-.467],
      [x*1.369,1.67+.077*s,-.439]],[.023,.053,.047,.041,.027],
      [.017,.023,.016,.016,.004],[0,0,-1],cloth);
    comb([[s*.128,2.421,.007],[s*.117,2.476,-.103],[s*.029,2.477,-.188],[s*.017,2.417,-.242]],
      [.043,.039,.017,.002],[.033,.023,.008,.001],[0,1,-.19],hair);
  }
  g.dome(cloth,[.053,2.033,-.494],[.084,.074,.064],THREAD,12,8,.419);
  g.dome(gold,[.074,2.035,-.555],[.019,.021,.012],GOLD,8,5);
}

// The bob has a second, shorter layer. Its edge curls inwards, leaving a
// few uneven tips free to frame the jaw.
function pageboy({comb,hair,forelock}:Dressing){
  for(const s of pair){
    for(let i=0;i<5;i++){
      const a=(i+.45)/5*1.834;
      const x=s*Math.sin(a),z=-Math.cos(a);
      const h=1.656+.014*Math.cos(4.117*i+s);
      comb([[x*.196,2.381,z*.145-.037],[x*.348,2.174,z*.337-.037],
        [x*.396,1.931,z*.418-.037],[x*.418,1.785,z*.439-.033],
        [x*.39,h+.048,z*.41-.031],[x*.331,h-.006,z*.334-.014]],
        [.031,.083,.113,.107,.064,.002],[.02,.031,.031,.038,.025,.002],
        [x,0,z],i===2?forelock:hair,2);
    }
    for(let i=0;i<2;i++){
      const t=.057*i;
      comb([[s*.236,2.313,.189],[s*.321,2.175,.292-t],[s*(.357+t),1.976,.26-t*.816],
        [s*(.344+t),1.8,.248-.731*t],[s*(.276+t*1.34),1.718-.35*t,.229-t*.7],
        [s*(.229+t*1.64),1.689-.561*t,.243-.628*t]],
        [.029,.064,.054,.047,.028,.002],[.022,.042,.039,.031,.018,.002],
        [s*.697,0,.71],i===0?forelock:hair);
    }
  }
}

function folded({g,hair,forelock,comb}:Dressing){
  const low=g.simple;
  const at=(t:number,w:number):P=>[.228*Math.cos(t)+.019*Math.sin(2*t+w),
    1.986+.161*Math.sin(t)+.032*Math.sin(w),-.437-.073*Math.cos(t*2)-.038*Math.cos(w)];
  for(let i=0;i<3;i++){
    const path:P[]=[],ws:number[]=[];
    for(let j=0;j<=14;j++){
      const a=tau*j/14,w=i*tau/3+2*a;
      path.push(at(a,w));
      ws.push(.068+.011*Math.sin(a*3+w));
    }
    comb(path,ws,ws,[0,0,-1],i===1?forelock:hair,2);
  }
  g.dome(hair,[0,1.974,-.437],[.257,.171,.086],HAIR,low?13:23,low?9:15);
  for(const s of pair){
    comb([[s*.383,2.176,.07],[s*.397,2.046,-.226],[s*.285,2.012,-.415],
      [s*.095,2.094,-.468],[-s*.108,2.104,-.49]],
      [.034,.065,.086,.069,.012],[.028,.052,.059,.039,.011],[s*.56,.35,-.71],s===1?forelock:hair);
  }
  g.line(gold,[[-.361,1.977,-.519],[.317,2.121,-.493]],.014,GOLD,8);
  for(let i=0;i<8;i++)g.dome(i%3?pearl:gold,[-.241+.049*i,2.073+.114*i/8,-.594+.569*i/48],
    [.016,.018,.012],JEWEL,low?6:8,5);
}

function tie({g,bun,band,comb}:Dressing){
  const tint=gradient(band,'#173243',.55);
  bun(0,2.382,-.257,.159);
  g.loft(tint,[[2.339,.172,.157,0,-.261],[2.417,.165,.162,0,-.26]],SILK+3,22);
  g.loft(gold,[[2.365,.174,.169,0,-.262],[2.372,.176,.169,0,-.262]],GOLD,22);
  g.line(pearl,[[-.286,2.423,-.243],[.23,2.469,-.261]],[.006,.019],JEWEL,10);
  g.dome(gold,[.223,2.468,-.262],[.044,.038,.036],GOLD,9,6);
  g.dome(leaf,[.262,2.475,-.265],[.041,.028,.026],JEWEL,9,6);
  for(const s of pair){
    comb([[s*.236,2.287,.09],[s*.311,2.295,-.128],[s*.269,2.291,-.293],[s*.144,2.337,-.321],
      [s*.064,2.38,-.274]],[.069,.059,.055,.042,.022],[.034,.047,.049,.041,.011],[s*.77,.456,-.5]);
    g.joint=(_x,y)=>y>1.775?[3,4,1-smooth(1.775,2.32,y)]:[4,21,1-smooth(1.309,1.775,y)];
    const p:P[]=[[s*.066,2.339,-.397],[s*.111,2.289,-.455],[s*.139,2.126,-.577],[s*.196,1.909,-.58],
      [s*.196,1.694,-.543],[s*.263,1.481,-.512],[s*.284,1.249-.154*s,-.496]];
    comb(p,[.019,.038,.041,.041,.042,.036,.028],[.012,.016,.015,.013,.013,.01,.002],[0,0,-1],tint);
    g.line(gold,p.map(([x,y,z])=>[x+s*.025,y,z-.011]),.005,THREAD,5,3);
    g.joint=3;
  }
  g.dome(gold,[0,2.365,-.438],[.044,.041,.023],GOLD,10,6);
  g.dome(leaf,[0,2.365,-.456],[.027,.029,.013],JEWEL,9,6);
}

function flower({g,band}:Dressing,x:number,y:number,z:number,d:number,rear=false){
  const low=g.simple,f=rear?-1:1;
  const petal=gradient(band,pearl,.76);
  for(let i=0;i<7;i++){
    const a=tau*i/7+.184,r=i%3?.045:.059;
    g.dome(i%3?pearl:petal,[x+Math.sin(a)*r*d,y+Math.cos(a)*r*d,z-.014*f],
      [.032*d,.057*d,.023*d],JEWEL,low?6:10,low?4:7,-a);
  }
  for(const h of pair){
    g.dome(h===1?leaf:band,[x-.073*d,y+h*.061*d,z-f*.014],[.033*d,.082*d,.018*d],
      JEWEL,low?7:12,low?4:7,h*1.025);
  }
  g.dome(gold,[x,y,z+.003*f],[.032*d,.033*d,.024*d],GOLD,9,5);
  g.dome(leaf,[x,y,z+.021*f],[.017*d,.018*d,.013*d],JEWEL,8,5);
}

export function hairdressing(d:Dressing){
  const {g,style}=d,low=g.simple;
  if(style==="wave")return;
  if(style==="workScarf"){scarf(d);return}
  if(style==="halfKnot"){tie(d);return}
  if(style==="braids"){
    for(const s of pair)plait(d,s);
    flower(d,-.364,2.148,.27,.62);
    flower(d,.363,2.149,.274,.52);
    return;
  }
  if(style==="lowCoil"){
    folded(d);
    flower(d,.171,2.023,-.606,1.13,true);
    flower(d,.239,1.922,-.607,.54,true);
    flower(d,-.33,2.157,.372,.97);
    flower(d,-.246,2.218,.424,.56);
  }else if(style==="bob"){
    pageboy(d);
    g.line(gold,[[-.384,2.168,.248],[-.193,2.254,.373]],.012,GOLD,7);
    flower(d,-.299,2.199,.376,.624);
    for(const s of pair)g.dome(pearl,[-.298+s*.069,2.191+s*.035,.351+s*.044],
      [.018,.018,.017],JEWEL,low?6:9,5);
  }
  const x=style==="bob"?-.339:-.398,y=style==="bob"?2.166:2.114,z=style==="bob"?.372:.302;
  const top:P=[x,y,z],end:P=[x,y-.146,z];
  g.dome(gold,top,[.012,.012,.012],GOLD,low?5:8,5);
  hang(g,pin.short,top,end);
  g.line(gold,[top,[x-.008,y-.073,z+.009],end],.005,GOLD,low?4:6);
  g.dome(pearl,[x-.008,y-.077,z+.013],[.012,.014,.012],JEWEL,low?6:9,5);
  g.dome(leaf,end,[.018,.034,.019],JEWEL,low?6:9,6);
  g.joint=3;
}


// A broad silver wave, a coil at the nape, and a curved comb holding
// three fan-shaped ginkgo leaves. Its pearls sit against the ear lobes.
export function zhou(d:Dressing){
  const {g,comb,hair,forelock}=d;
  const silver=gradient(hair,"#fff4dd",.28);
  const jade="#267f88",pale="#6cb4a6";
  folded(d);
  comb([[-.176,2.31,.234],[-.086,2.313,.357],[.056,2.28,.376],[.216,2.235,.337],
    [.354,2.144,.241],[.418,2.024,.112],[.388,1.914,-.097],[.279,1.903,-.311]],
    [.021,.089,.092,.084,.093,.069,.055,.01],[.018,.043,.058,.068,.075,.04,.027,.02],
    [.39,.3,.81],silver);
  comb([[-.14,2.306,.295],[-.079,2.269,.399],[.078,2.22,.415],[.235,2.184,.352],
    [.364,2.098,.246],[.414,2.005,.148],[.399,1.933,.079]],
    [.005,.028,.034,.029,.041,.018,.002],[.004,.012,.02,.025,.02,.015,.001],
    [.35,.2,.91],forelock);
  const p:P=[-.297,2.181,.382];
  g.line(gold,[[-.413,2.084,.238],p,[-.222,2.269,.393],[-.178,2.31,.33]],.011,GOLD,7,3);
  const leaf=(x:number,y:number,z:number,angle:number,tone:string,size:number)=>{
    const at=(u:number,v:number):P=>{
      const a=angle+u;
      const r=v*size*(.126-.024*Math.exp(-u*u*45)+.0045*Math.sin(16*u));
      const dx=r*Math.sin(a),dy=r*Math.cos(a);
      return [x+dx,y+dy,z+.71*dx-.331*dy+.017*Math.sin(Math.PI*v)+.002*Math.sin(u*19)];
    };
    g.patch(g.simple?12:26,6,tone,JEWEL,(u,v)=>[...at((u-.5)*1.48,v*.93+.07),.793+v*.26,u,v]);
    const points:P[]=[];
    for(let i=0;i<=18;i++)points.push(at(.74*(i/9-1),1));
    g.line(gold,points,.004,GOLD,5);
    for(const a of [-.56,-.32,-.13,.14,.33,.57]){
      const stroke:P[]=[];
      for(let j=1;j<=6;j++){
        const [x,y,z]=at(a,j/6);
        stroke.push([x,y,z+.003]);
      }
      g.line(gold,stroke,.002,GOLD,4);
    }
  };
  leaf(...p,-1.02,jade,1.04);
  leaf(p[0]+.019,p[1]+.021,p[2]+.013,.11,pale,.849);
  leaf(p[0]-.028,p[1]-.02,p[2]-.008,-1.98,pale,.73);
  g.dome(gold,p,[.04,.043,.036],GOLD,10,6);
  g.dome(pearl,[p[0],p[1],p[2]+.017],[.031,.031,.03],JEWEL,11,8);
  for(const s of pair){
    g.dome(gold,[s*.424,1.824,.007],[.027,.023,.025],GOLD,9,6);
    g.dome(pearl,[s*.428,1.818,.021],[.023,.024,.021],JEWEL,9,6);
  }
}
