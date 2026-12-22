import {fluteCord} from "./fluteSilk";
import {blowHole,flautistSpan,toneHoleX} from "./holding";
import {Carver,type P,tau,mix} from "./carver";
import type {Role} from "./figure";
import {GOLD,JEWEL,THREAD,SILK,PAINTING,PORCELAIN,REED} from "./wardrobe";

const ivory="#fff2cb",rice="#f5dda4",gold="#e4a844",aged="#ab662c",ink="#302525";
const vermilion="#bd3227",lacquer="#711722",wood="#995331",teal="#1e625b";
const blue="#1d364f",jade="#38957d",willow="#507649",milk="#f9efe0";
const pair=[-1,1] as const;

export function trades(role?:Role){
  return role==="teaGuest"||role==="bridgeArtist"||role==="lotusArtist"||role==="printer"||
    role==="beadMaker"||role==="neighbour"||role==="florist"||role==="flute"||
    role==="server"||role==="scribe"||role==="guide"||role==="joiner";
}

// Each object has a grip at its local origin. Mount it in bind space so
// the hand and its implement remain in the same skinned draw as the coat.
function onPalm(g:Carver,hand:number,make:()=>void){
  g.joint=hand===1?23:24;
  const mark=g.positions.length;
  make();
  const p=g.positions;
  for(let j=mark;j<p.length;j+=3){
    p[j]+=.283*hand;p[j+1]+=.745;p[j+2]+=.083;
  }
}
function cord(g:Carver,x:number,y:number,z:number,h:number,dyed=vermilion){
  const n=g.simple?7:11;
  g.line(aged,[[x,y,z],[x-.008,y-.038,z+.027],[x,y-.067,z+.029]],.006,THREAD,5);
  g.dome(gold,[x,y-.071,z+.029],[.017,.023,.017],GOLD,n,4);
  g.dome(jade,[x,y-.102,z+.031],[.018,.019,.018],JEWEL,n,5);
  g.loft(dyed,[[y-h,.006,.006,x+.011,z+.042],[y-h+.003,.032,.026,x+.01,z+.042],
    [y-h*.61,.021,.022,x+.004,z+.037],[y-.124,.013,.013,x,z+.032]],THREAD,n,.082);
  g.line(gold,[[x,y-.143,z+.034],[x,y-.126,z+.032]],.019,GOLD,n);
}
function disk(g:Carver,x:number,y:number,z:number,r:number,start:number,end:number,col:string,f=0,n=24){
  g.patch(n,1,col,f,(u,v)=>{
    const a=tau*u,q=r*mix(start,end,v);
    return [x+q*Math.sin(a),y+q*Math.cos(a),z];
  },true);
}

function cup(g:Carver){
  const n=g.simple?26:56;
  const glaze="#c0dfdb",edge="#e8b052";
  // A flared foot and a deep pool of amber. Keep the drawing continuous
  // where the outside turns under the lip, even on the reduced mesh.
  g.loft(blue,[[.019,.001,.001],[.019,.071,.071],[.026,.073,.073],[.031,.071,.071]],0,n);
  g.loft(glaze,[[.028,.072,.072],[.042,.072,.072],[.046,.089,.089]],JEWEL,n);
  g.loft(edge,[[.029,.073,.073],[.033,.073,.073]],GOLD,n);
  const reach=(t:number)=>.089+.074*(1-Math.pow(1-t,2.4));
  g.patch(n,12,glaze,PORCELAIN,(u,v)=>{
    const a=tau*(u-.5),r=reach(v);
    return [r*Math.sin(a),.046+.119*v,r*Math.cos(a),.774+.226*v,u,v];
  },true);
  g.loft(glaze,[[.165,.163,.163],[.174,.162,.162],[.175,.151,.151],[.168,.15,.15],
    [.131,.145,.145],[.095,.128,.128],[.069,.093,.093],[.066,.001,.001]],JEWEL,n);
  g.loft(blue,[[.165,.164,.164],[.171,.164,.164]],JEWEL,n);
  g.loft(edge,[[.17,.165,.165],[.174,.164,.164],[.176,.161,.161],[.176,.151,.151],[.174,.149,.149]],GOLD,n);
  g.loft("#83441c",[[.149,.148,.148],[.152,.14,.14],[.152,.001,.001]],JEWEL,n);
  g.loft("#c77a23",[[.153,.146,.146],[.153,.133,.133]],JEWEL,n);
  // A reflected crescent in the tea, just inside the meniscus.
  g.patch(19,1,"#eab362",JEWEL,(u,v)=>{
    const a=tau*(u*.269+.332),r=.128-.006*v*Math.sin(Math.PI*u);
    return [r*Math.sin(a),.1534,r*Math.cos(a)];
  });
  g.loft("#94bdc0",[[.005,0,0],[.004,.091,.091],[.029,.188,.188],
    [.044,.207,.207],[.052,.202,.202],[.039,.168,.168],[.019,.069,.069],[.019,.001,.001]],JEWEL,n);
  g.loft(blue,[[.043,.209,.209],[.05,.206,.206],[.052,.202,.202],[.047,.186,.186]],JEWEL,n);
  g.loft(edge,[[.047,.208,.208],[.051,.207,.207],[.053,.202,.202],[.053,.2,.2]],GOLD,n);
  g.loft(blue,[[.041,.17,.17],[.039,.159,.159]],JEWEL,n);
  g.loft(edge,[[.041,.168,.168],[.04,.164,.164]],GOLD,n);
}

function fan(g:Carver){
  const y=.328,r=.226;
  g.line(wood,[[0,-.166,0],[0,.138,0]],[.017,.011],0,9);
  for(const h of [-.151,-.074,.067])g.line(gold,[[0,h,0],[0,h+.014,0]],.018,GOLD,8);
  cord(g,0,-.155,0,.227);
  disk(g,0,y,0,r,.969,1.004,wood,0,36);
  for(const s of pair){
    const z=s*.004;
    disk(g,0,y,z,r,0,1,ivory,0,36);
    disk(g,0,y,z+s*.001,r,.927,.963,teal,THREAD,36);
    disk(g,0,y,z+s*.0011,r,.963,1.022,gold,GOLD,36);
    // The watercolour is on the reverse of the lotus fan.
    if(s<0){
      g.patch(46,1,"#ffffff",PAINTING,(u,v)=>{
        const a=tau*u,dx=v*Math.sin(a),dy=v*Math.cos(a);
        return [r*.928*dx,y+r*.928*dy,z-.002,1,.75-.247*dx,.5-.494*dy];
      },true,true);
      continue;
    }
    g.line(willow,[[-.004,y-.196,z],[-.022,y-.068,z],[-.018,y+.034,z]],
      [.005,.003,.002],0,4,3);
    for(const [x,dy,a,scale] of [[.079,-.064,-.479,.081],[-.079,-.092,.64,.072],[.036,-.139,.11,.046]]){
      g.dome("#498076",[x,y+dy,z*1.44],[scale,scale*.524,.0026],0,12,5,a);
      for(const j of [-1,0,1])g.line("#8c9c63",[[x,y+dy,z*2.74],[x+scale*.788*Math.cos(a+j*.399),y+scale*.6*Math.sin(a+j*.479),z*2.45]],.0016,0,4);
    }
    for(let i=-3;i<=3;i++){
      const b=i*.435;
      g.dome(i%2?"#da726a":"#dc9286",
        [-.019+.042*Math.sin(b),y+.017+.038*Math.cos(b),z*(2.613-.195*Math.abs(i))],
        [.022,.054,.003],0,7,4,-b);
    }
    g.dome(gold,[-.017,y+.021,z*4],[.023,.014,.003],0,7,4);
    g.block(vermilion,[-.139,y+.063,z*1.76],[.021,.032,.004]);
    for(let j=0;j<3;j++)g.block("#573f36",[-.156,y-.005-.017*j,z*1.78],[.006,.013,.004]);
  }
  g.dome(jade,[0,.093,0],[.031,.039,.022],JEWEL,9,5);
}

export const brushLength=.176;
function brush(g:Carver,color=ink){
  const tip=-brushLength;
  g.line("#a65421",[[0,tip+.069,0],[0,.259,0]],[.018,.014],0,10);
  g.line("#231a1b",[[0,tip+.056,0],[0,tip+.106,0]],.016,JEWEL,9);
  for(const y of [.077,.222,.242,tip+.056,tip+.093])g.line(gold,[[0,y,0],[0,y+.011,0]],.019,GOLD,8);
  g.loft(rice,[[tip+.015,.006,.006],[tip+.042,.017,.017],[tip+.063,.014,.014]],THREAD,9);
  g.loft(color,[[tip,.002,.002],[tip+.017,.009,.009],[tip+.032,.014,.014]],THREAD,9);
  g.line(lacquer,[[0,.255,0],[.012,.278,0],[0,.291,0],[-.012,.278,0],[0,.255,0]],.0027,THREAD,4);
}

// One folded concertina volume. The spine is sewn, the edges of each
// page are raised and a red seal sits on the bottom of the outer leaf.
function album(g:Carver,painting:boolean){
  const c=painting?"#0d574e":"#1c3451";
  for(const side of pair){
    const x=-.212+side*.137;
    g.block(c,[x,.037,0],[.275,.026,.377],0);
    g.block(rice,[x,.055,0],[.267,.032,.367]);
    g.patch(11,1,ivory,0,(u,v)=>[x+.267*(u-.5),.071+.009*Math.sin(Math.PI*u),(.5-v)*.361]);
    if(painting&&side<0){
      // Follow the gentle bow of the actual leaf. The facing page carries
      // the vermilion seal and a small second study of the willow.
      g.patch(11,1,"#ffffff",PAINTING,(u,v)=>
        [x+.244*(u-.5),.073+.009*Math.sin(Math.PI*u),(.5-v)*.254,1,.006+.488*u,.009+.982*v]);
    }
    for(const dz of [.046,.056])g.block("#b18c5c",[x,dz,.187],[.265,.002,.003]);
    for(const s of pair){
      g.block(gold,[x+.129*s,.026,0],[.008,.007,.373],GOLD);
      g.block(gold,[x,.026,s*.179],[.276,.007,.008],GOLD);
    }
    for(let j=0;j<6;j++){
      const z=.139-j*.055;
      g.line(rice,[[x+.107*side,.081,z],[x+.141*side,.072,z],[x+.141*side,.021,z],[x+.109*side,.018,z]],
        .004,THREAD,4);
    }
    if(!painting){
      for(let j=0;j<6;j++){
        const k=x-.079+j*.032;
        g.block("#cba46d",[k,.081,0],[.0018,.001,.305]);
        for(let i=0;i<8;i++){
          if(j===5&&side===-1&&i>4)break;
          const z=.134-i*.033;
          const tone=i===1&&j===0?vermilion:ink;
          g.block(tone,[k+.012,.081,z],[.009+.007*Math.cos(i*2+j),.002,.016],0,Math.sin(j+i*3)*.31);
          if(!g.simple)g.block(tone,[k+.011,.082,z+.005],[.017,.002,.004]);
        }
      }
    }
  }
  g.block(c,[-.212,.038,.001],[.012,.028,.383]);
  g.block("#982722",[-.083,.084,-.131],[.034,.002,.034]);
  if(!painting)return;
  for(let j=0;j<4;j++)g.block(j%2?"#6e9e94":"#92aba0",[-.075,.082,-.041-.011*j],[.162-.027*j,.002,.004],0,.06*j);
  g.line(ink,[[.003,.084,-.038],[-.032,.084,.027],[-.025,.084,.114],[-.081,.084,.142]],
    [.008,.007,.005,.001],0,4,2);
  for(let i=0;i<8;i++){
    const x=-.164+i*.019;
    g.line(i%2?willow:jade,[[-.066,.086,.112],[x,.087,.122],[x-.005,.086,.113-.021*(i%3+3)]],
      [.001,.007,.002],0,5,2);
  }
  g.dome("#412724",[-.124,.091,.038],[.016,.003,.015],0,8,4);
  g.dome(vermilion,[-.125,.092,.011],[.022,.003,.022],0,10,6);
}

function palette(g:Carver){
  g.block("#833e24",[-.167,.031,0],[.478,.065,.236]);
  for(const z of [-.102,.102]){
    g.block(gold,[-.167,.032,z],[.479,.016,.039],GOLD);
    g.block(lacquer,[-.167,.057,z],[.484,.039,.04]);
  }
  for(const [i,c] of [blue,jade,vermilion,"#c28529"].entries()){
    const x=.004-i*.115;
    g.loft(ivory,[[.049,.036,.036,x],[.088,.058,.058,x],[.095,.057,.057,x],[.095,.048,.048,x]],JEWEL,13);
    g.loft(c,[[.09,.052,.052,x],[.093,.002,.002,x]],0,12);
  }
}

export function magnolia(g:Carver,petal=THREAD,heart=JEWEL){
  const branch=(path:P[],r:number[])=>g.line("#603d27",path,r,0,6,g.simple?1:3);
  branch([[0,-.216,0],[0,.008,0],[.016,.089,-.024],[-.009,.217,-.028],[.051,.421,.026]],
    [.013,.011,.011,.008,.005]);
  const blooms:P[]=[[.051,.421,.026],[.159,.229,.019],[-.134,.287,.059]];
  branch([[.017,.112,-.018],[.102,.148,.009],blooms[1]],[.01,.008,.005]);
  branch([[-.006,.211,-.029],[-.106,.256,.029],blooms[2]],[.009,.006,.004]);
  branch([[-.007,.214,-.029],[-.109,.335,-.044],[-.104,.387,-.013]],[.006,.005,.003]);
  g.dome("#f3d8d2",[-.107,.396,-.011],[.021,.039,.02],petal,9,6,-.24);
  for(const [x,y,z]of blooms){
    g.dome("#435c42",[x,y,z],[.032,.047,.029],0,9,6);
    g.dome(gold,[x,y+.047,z],[.023,.044,.024],heart,8,6);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const height=i%2?.129:.091,r=i%2?.048:.091;
      g.patch(g.simple?4:7,g.simple?4:7,i%2?milk:"#f7d5c8",petal,(u,v)=>{
        const q=(u-.5)*.088*Math.sin(Math.PI*v**1.611);
        const d=.008+r*v+.015*Math.sin(Math.PI*v)+.004*Math.cos(u*tau);
        return [x+d*Math.sin(a)+q*Math.cos(a),y+v*height+.006*Math.sin(a+v),z+d*Math.cos(a)-q*Math.sin(a),.6+.46*v];
      })
    }
    for(const s of pair)g.line(willow,[[x,y-.015,z],[x+.064*s,y+.007,z-.008],[x+s*.105,y+.003,z-.036]],
      [.005,.023,.003],0,6);
  }
  for(const y of [.069,.09])g.line(vermilion,[[.014,y,-.018],[.014,y+.011,-.018]],.021,petal,9);
}

function bamboo(g:Carver){
  const a=-.788,b=.243,r=.028;
  const sides=g.simple?18:32,around=g.simple?12:24;
  const cane="#c57134",silk="#482126",lac="#321921",gilt="#eeb657";
  const point=(x:number,t:number,size:number):P=>[x,Math.cos(t)*size,Math.sin(t)*size];
  const shaft=(x:number,t:number):[number,number,number,number,number,number]=>[
    ...point(x,t,r),.764+.171*Math.cos(t-1.34)+.088*Math.sin(24*x),t/tau,(x-a)/(b-a)
  ];
  // Leave actual openings in the bamboo. Carve the two halves of
  // each ellipse out of the tube, bevel inwards and turn the dark bore.
  const gap=1.09;
  g.patch(sides,4,cane,REED,(u,v)=>shaft(mix(a,b,v),mix(gap,tau-gap,u)));
  const film=.088;
  const stops=[-.658,-.622,...toneHoleX.slice(0,3).flatMap(d=>[d,d-flautistSpan]),film,blowHole].sort((a,b)=>a-b);
  let edge=a;
  const between=(left:number,right:number)=>{
    g.patch(g.simple?8:14,1,cane,REED,(u,v)=>shaft(mix(left,right,v),mix(-gap,gap,u)));
  };
  for(const x of stops){
    const embouchure=x===blowHole,membrane=x===film;
    const vent=x<-.59,wide=embouchure?.0142:vent?.0098:membrane?.0116:.00965;
    const half=vent?.302:embouchure?.399:membrane?.367:.333,centre=embouchure?-.214:membrane?.069:.299;
    between(edge,x-wide);
    for(const side of pair){
      g.patch(g.simple?4:7,around/2,cane,REED,(u,v)=>{
        const curve=Math.PI*v;
        const arc=centre+side*half*Math.sin(curve);
        return shaft(x-wide*Math.cos(curve),mix(arc,side*gap,side>0?u:1-u));
      });
    }
    const cut=(u:number,v:number,lo:number,hi:number,outer:number,inner:number):P=>{
      const t=tau*u,m=mix(lo,hi,v);
      return point(x+wide*m*Math.cos(t),centre+half*m*Math.sin(t),mix(outer,inner,v));
    };
    g.patch(around,1,"#ebb468",GOLD,(u,v)=>cut(u,v,1,.89,r,.02852),true);
    if(membrane){
      g.patch(around,3,"#fbd99d",JEWEL,(u,v)=>[
        ...cut(u,v,.89,.001,.02851,.02776),.65+.19*Math.sin(Math.cos(tau*u)*(1-v)*9)
      ],true);
    }else{
      g.patch(around,1,"#2b100f",0,(u,v)=>cut(u,v,.89,.764,.02852,.023),true);
      g.patch(around,1,"#140e11",0,(u,v)=>cut(u,v,.764,.001,.023,.019),true);
    }
    edge=x+wide;
  }
  between(edge,b);

  const ferrule=(x:number,c:string,k:number,rings:[number,number][])=>{
    g.patch(sides,rings.length-1,c,k,(u,_v,_i,j)=>{
      const [d,size]=rings[j];
      return [...point(x+d,tau*u,size),.89+.083*Math.cos(4*tau*u)];
    },true);
  };
  for(const x of [-.751,-.707,-.555,-.481,-.254,-.162,.061,.188]){
    const h=x===.061?.0046:x===-.254?.014:.009;
    ferrule(x,lac,JEWEL,[[-h-.001,r],[-h,.0293],[h,.0293],[h+.001,r]]);
    ferrule(x,gilt,GOLD,[[-h*.73,.0296],[-h*.43,.0296]]);
    ferrule(x,gilt,GOLD,[[h*.324,.0296],[h*.733,.0296]]);
    if(h>.007)ferrule(x,silk,THREAD,[[-h*.24,.0297],[h*.14,.0297]]);
  }
  for(const side of pair){
    const x=side<0?a:b;
    const ring=(color:string,k:number,shape:[number,number][])=>{
      const rows=shape.map(([d,w]):[number,number]=>[side*d,w]);
      ferrule(x,color,k,side===1?rows:rows.reverse());
    };
    ring(ivory,JEWEL,[[-.033,.027],[-.031,.03],[-.026,.031],[.002,.031],[.005,.029],[.005,.023]]);
    ring(gilt,GOLD,[[-.027,.0313],[-.024,.0313]]);
    ring(jade,JEWEL,[[-.021,.0313],[-.019,.0313]]);
    ring(gilt,GOLD,[[.005,.023],[.005,.021],[.003,.019]]);
    ring("#331e19",0,[[.003,.019],[-.021,.018]]);
    ring("#160f0c",0,[[-.021,.018],[-.022,0]]);
  }
  fluteCord(g);
}

function square(g:Carver){
  g.block("#cb803e",[.006,.154,0],[.076,.687,.058]);
  g.block("#7b3918",[-.102,.457,0],[.309,.097,.081]);
  g.block("#efa846",[-.108,.46,.022],[.273,.067,.051]);
  for(const h of [-.159,.09,.399,.469]){
    g.block(aged,[.006,h,0],[.084,.044,.064],GOLD);
  }
  for(let i=0;i<19;i++){
    for(const s of pair){
      const w=i%5?.021:.044;
      g.block(ink,[.041-w*.5,.404-.029*i,s*.031],[w,.004,.004]);
    }
  }
  g.dome(gold,[.004,.46,.055],[.026,.026,.016],GOLD,9,5);
  g.line(vermilion,[[.058,-.124,0],[.058,.23,0]],.012,THREAD,8);
  g.line(ivory,[[.058,.23,0],[.058,.266,0]],[.012,.002],0,7);
  cord(g,0,-.192,0,.224);
}

function rolled(g:Carver){
  g.line("#6f3914",[[0,-.326,0],[0,.313,0]],.026,0,12);
  g.loft("#efc88a",[[-.254,.062,.062],[-.25,.066,.066],[.238,.066,.066],[.241,.062,.062]],SILK+1,14);
  for(const sign of pair){
    const a=sign*.244;
    g.line(gold,[[0,a,0],[0,a+sign*.013,0]],.068,GOLD,14);
    g.line(ivory,[[0,a+sign*.012,0],[0,a+sign*.018,0]],[.064,.019],0,14);
    g.line(jade,[[0,a+sign*.038,0],[0,a+sign*.063,0]],.032,JEWEL,14);
    g.line(lacquer,[[0,a*.771,0],[0,a*.587,0]],.067,0,14);
  }
  g.line(vermilion,[[0,.047,0],[0,.086,0]],.071,THREAD,18);
  g.dome(gold,[0,.063,.068],[.022,.023,.011],GOLD,10,6);
  cord(g,.013,.06,.072,.256);
}

export const spanBeads=.328;
function beads(g:Carver,green:boolean){
  // A long closed loop with two places to rest the thumb. Both hands
  // follow the same frame, including in the short bow to a visitor.
  const n=green?30:38,h=green?.269:.379;
  const bead=(j:number):P=>{
    const a=tau*j/n;
    return [spanBeads*.5*(Math.cos(a)-1),-h*Math.max(0,Math.sin(a))-.086*Math.min(0,Math.sin(a)),.026*Math.sin(a)];
  };
  const curve=Array.from({length:n+1},(_,i)=>bead(i));
  g.line("#dcb265",curve,.006,GOLD,4);
  for(let j=0;j<n;j++){
    const color=j%5===0?gold:j%8===0?"#e7905a":green?j%2?"#217e70":"#43a789":j%2?"#a14b27":"#70301b";
    const r=j%5===0?.021:.023;
    g.dome(color,curve[j],[r,r,r],j%5===0?GOLD:JEWEL,g.simple?6:11,g.simple?4:7);
  }
  g.dome(green?"#ad3427":jade,[-spanBeads*.5,-h,.029],[.039,.044,.039],JEWEL,10,6);
  cord(g,-spanBeads*.5,-h-.034,.026,.251,green?lacquer:vermilion);
}

function paperLamp(g:Carver){
  const red="#bd271a",ochre="#fe9f3c";
  g.line(wood,[[0,-.047,-.163],[0,0,0],[0,-.052,.284]],[.021,.019,.016],0,8);
  const z=.272;
  g.line(gold,[[0,-.052,z],[0,-.185,z]],.007,GOLD,6);
  g.loft(ochre,[[-.411,.075,.075,0,z],[-.378,.114,.114,0,z],[-.216,.114,.114,0,z],[-.177,.075,.075,0,z]],THREAD,8);
  for(let j=0;j<8;j++){
    const c=Math.cos(tau*j/8),s=Math.sin(tau*j/8);
    g.line(red,[[.076*s,-.411,z+.076*c],[.115*s,-.378,z+.115*c],[.115*s,-.216,z+.115*c],[.076*s,-.177,z+.076*c]],.011,0,5);
  }
  for(const h of [-.414,-.183]){
    g.line(red,[[0,h-.022,z],[0,h+.016,z]],.091,0,8);
    g.line(gold,[[0,h-.014,z],[0,h-.003,z]],.093,GOLD,8);
  }
  cord(g,0,-.433,z,.254);
}

export function crafts(g:Carver,role?:Role){
  if(!trades(role))return;
  onPalm(g,1,()=>{
    switch(role){
      case "teaGuest":{
        const start=g.positions.length;
        cup(g);
        for(let j=start;j<g.positions.length;j+=3){g.positions[j]-=.111;g.positions[j+1]+=.048}
        break;
      }
      case "lotusArtist":fan(g);break;
      case "bridgeArtist":case "scribe":album(g,role==="bridgeArtist");break;
      case "printer":rolled(g);break;
      case "guide":paperLamp(g);break;
      case "florist":g.joint=36;magnolia(g);break;
      case "flute":bamboo(g);break;
      case "beadMaker":case "neighbour":beads(g,role==="beadMaker");break;
      case "server":palette(g);break;
      case "joiner":square(g);break;
    }
  });
  if(role==="server"||role==="bridgeArtist"||role==="scribe")
    onPalm(g,-1,()=>brush(g,role==="server"?jade:ink));
}
