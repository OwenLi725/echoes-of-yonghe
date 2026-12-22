import {HILL_H as height,HILL_W as width,scenes} from "../../rituals/lanternHill";

// Distances in the made-to-scale drawing of the wooden relief. The
// underlying ledges, brackets and seated figures have a common depth.
export function rockDepth(x:number,y:number){
  const q=y+.038*x,phase=.0197*x+.002*y;
  const wrinkle=x+6*Math.sin(.023*q)+9*Math.sin(.012*y+.53);
  const shoulder=Math.cos(phase+.44*Math.cos(.013*q-.44));
  const t=.5+.5*Math.cos(.036*wrinkle-.005*y);
  return 29+10.5*shoulder+7.7*t*t+6.3*Math.sin(.0131*x+.016*q)+
    4.8*Math.cos(.0642*wrinkle+.012*y)+1.73*Math.sin(.158*wrinkle+.092*q)
    +.753*Math.cos(.276*x+.118*y)+.432*Math.sin(.374*x-.2257*y);
}

export interface Pilgrim{
  x:number;y:number;depth:number;size:number;yaw:number;
  stance:number;metal:number;scene:number;
}
export const metalNames=["金","银","铜","铁","锡"] as const;
export const principalCount=6;
export const castings=500;

// Each tuple runs between two points on a carved shelf or staircase.
// Offset figures in conversation sit on the same outcrop, with the
// lower step subtly staggered under the descending foot.
const ridges=[
  [142,117,262,102,5],[370,120,454,122,4],[32,189,101,159,4],
  [939,107,1038,137,4],[478,234,591,225,5],[121,244,184,271,3],
  [628,306,690,297,3],[820,274,880,317,3],[895,312,1014,336,5],
  [243,380,289,379,3],[154,294,178,388,4],[581,356,660,358,4],
  [569,452,620,460,3],[508,487,588,492,4],[868,457,951,434,4],
  [930,455,1068,483,6],[744,417,788,403,3],[236,551,316,545,4],
  [831,566,896,543,3],[32,667,113,660,4],[118,644,151,597,3],
  [488,685,532,683,3],[574,705,636,707,4],[907,655,954,645,3],
  [976,644,1052,651,3],[991,764,1071,767,4],[696,828,750,820,3],
  [961,783,996,702,4],[541,863,594,866,3],[415,934,482,931,3],
  [568,959,693,958,6],[725,989,776,994,3],[839,975,869,946,2],
  [389,1001,452,995,3],[504,1108,561,1103,3],[712,1053,765,1052,3],
  [814,984,841,959,2],[963,1063,1008,1067,3],[865,1111,981,1119,5],
  [347,1181,402,1180,3],[604,1177,700,1185,5],[59,1216,213,1215,6],
  [772,1243,815,1239,2],[515,1322,657,1319,7],[367,1370,454,1371,4],
  [792,1377,913,1375,6],[940,1424,1051,1415,5],[15,1317,85,1291,3],
  [17,1409,172,1418,6],[306,1431,443,1424,5],[663,1430,801,1427,6],
];

// Preserve the fine silhouettes of roofs, bridges, ruyi heads and pines.
const clearings=[
  [247,62,105,42],[724,273,74,96],[294,341,64,38],[374,252,106,65],
  [300,507,50,47],[149,533,47,70],[80,493,57,35],[578,674,53,38],
  [747,773,56,54],[903,685,125,52],[230,841,175,59],[117,923,54,58],
  [257,926,48,54],[1019,594,63,54],[845,1191,52,63],[438,1269,89,58],
  [950,1268,57,55],[841,365,86,55],[695,680,42,51],[444,1110,46,78]
];

export function mountainVisitors(){
  // Fixed casting order also makes the little pairs identical in a
  // distant view, a close inspection, and a second visit to the hall.
  let seed=9018525;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const figures:Pilgrim[]=[];
  const add=(x:number,y:number,size:number,yaw:number,stance:number,metal:number,scene=-1)=>{
    const depth=scene<0?rockDepth(x,y)+size*.51+5:78;
    figures.push({x,y,depth,size,yaw,stance,metal,scene});
  };
  const [bridge,pine,dragon,music,cloud]=scenes;
  add(bridge.x-37,bridge.y,64,.724,1,2,0);
  add(bridge.x+38,bridge.y-1,59,-.815,4,2,0);
  add(pine.x,pine.y-3,73,.091,0,3,1);
  add(dragon.x+9,dragon.y-39,53,-.263,5,0,2);
  add(music.x-28,music.y-4,63,.391,6,4,3);
  add(cloud.x,cloud.y-38,58,-.556,4,1,4);

  const cell=52;
  const occupied=new Map<number,Pick<Pilgrim,'x'|'y'|'size'>[]>();
  const key=(x:number,y:number)=>Math.floor(x/cell)+64*Math.floor(y/cell);
  const fit=(x:number,y:number,size:number,ledge:boolean)=>{
    const mid=y-size*.488;
    if(x<.57*size||x>width-.57*size||mid<.56*size||y>height-6)return false;
    for(const a of scenes){
      if(Math.abs(x-a.x)<a.w*.557+size*.488&&mid>a.y-a.h-size*.45&&mid<a.y+size*.81)return false;
    }
    if(!ledge){
      for(const [u,v,w,h] of clearings)if(((x-u)/w)**2+((mid-v)/h)**2<1)return false;
    }
    const id=key(x,mid);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const row=occupied.get(id+64*b+a);
      if(!row)continue;
      for(const f of row){
        const d=(size+f.size)*.5;
        if(((x-f.x)/(.999*d))**2+((mid-f.y+.488*f.size)/(1.234*d))**2<1)return false;
      }
    }
    const bin=occupied.get(id);
    if(bin)bin.push({x,y,size});
    else occupied.set(id,[{x,y,size}]);
    return true;
  };
  const cast=(x:number,y:number,h:number,s:number,ledge:boolean)=>{
    if(!fit(x,y,h,ledge))return false;
    const metal=Math.floor(random()*5);
    add(x,y,h,(s*.55+random()*.64-.32),Math.floor(random()*6),metal);
    return true;
  };
  for(const [x,y,u,v,n] of ridges){
    for(let j=0;j<n;j++){
      const f=j/(n-1),s=j%2?-1:1;
      const size=16+random()*7;
      cast(x+(u-x)*f+random()*2.7,y+(v-y)*f+random()*4-2,size,s,true);
    }
  }
  // Fill the recessed grottoes in small groups, leaving quiet spaces
  // between clusters and around the principal stories.
  for(let i=0;i<9800&&figures.length<castings;i++){
    const x=11+random()*(width-22),y=20+random()*(height-39);
    const h=13+9.2*random();
    if(rockDepth(x,y)>39&&i<5600)continue;
    if(!cast(x,y,h,1,false))continue;
    const count=Math.floor(1+random()*3);
    for(let j=1;j<=count&&figures.length<castings;j++){
      cast(x+(h+3.8)*j,y+6*random()-3,h*(.8+.257*random()),j%2?-1:1,false);
    }
  }
  if(figures.length!==castings)throw Error("Incomplete mountain");
  return figures;
}
