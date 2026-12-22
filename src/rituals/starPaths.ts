import * as T from "three";
import rows from "../assets/sky/HYG.csv?raw";
import {threads,dipper} from "./sevenStars";

// The chart, its source and licence travel with the game. No geolocation,
// system-time lookup or request for an outside service is involved.
export const dataCredit="HYG v4.1 · David Nash / Astronexus · CC BY-SA 4.0";
export const chartSource="https://github.com/astronexus/HYG-Database/blob/main/hyg/CURRENT/hygdata_v41.csv";
export const chartTerms="https://creativecommons.org/licenses/by-sa/4.0/";
export const chartDownload=()=>new Blob([rows],{type:"text/csv;charset=utf-8"});

export type Scroll=0|1|2|3;
export const scrolls=[0,1,2,3] as const;
export const markOf=["sky_north","sky_river","sky_folds","sky_belt"] as const;
export const rad=Math.PI/180;
export const latitude=40*rad;
const sin=Math.sin,cos=Math.cos;
export function equator(ra:number,dec:number){
  return new T.Vector3(cos(dec*rad)*cos(ra*rad),sin(dec*rad),-cos(dec*rad)*sin(ra*rad));
}
export interface Reference{
  hip:number;
  sky:T.Vector3;
  mag:number;
  colour:number;
}
const chart=new Map<number,Reference>();
let points:Reference[]|undefined;
export function catalogue(){
  if(points)return points;
  points=rows.trim().split("\n").slice(1).map(line=>{
    const [id,x,y,mag,bv]=line.split(",");
    const ref={hip:Number(id),sky:equator(Number(x),Number(y)),mag:Number(mag),colour:bv?Number(bv):.381};
    if(id)chart.set(+id,ref);
    return ref;
  });
  return points;
}
export function northPole(){
  return new T.Vector3(0,sin(latitude),-cos(latitude));
}
export function onHorizon(lst:number,out=new T.Matrix4()){
  // The camera looks towards -Z in the north and +X in the east.
  const p=sin(latitude),q=cos(latitude),a=sin(lst*rad),b=cos(lst*rad);
  return out.set(-a,0,-b,0,q*b,p,-q*a,0,p*b,-q,-p*a,0,0,0,0,1);
}
export function direction(az:number,alt:number,out=new T.Vector3()){
  return out.set(sin(az)*cos(alt),sin(alt),-cos(az)*cos(alt));
}
export const turnTo=(r:number)=>Math.atan2(sin(r),cos(r));

type Link=readonly [number,number];
export interface Tale{
  name:string;season:string;sidereal:number;
  hip:number[];names:string[];
  // Only the first n stars need to be found. The remaining ones give
  // context. A stroke joins two directions along their great circle.
  n:number;stroke:Link[];before:Link[];after:Link[];
  clue:string[];story:string;learn:string;title:string;air:number[];
  span:number;moon:[number,number,number];
}
export const stories:readonly Tale[]=[
  {
    name:"北斗指北",season:"春",sidereal:147,
    hip:[53910,54061,11767,58001,59774,62956,65378,67301],
    names:["天璇","天枢","北极星",...dipper.slice(2).map(p=>p.name)],
    n:3,stroke:[[0,1],[1,2]],before:threads.map(([a,b])=>{
      const order=[1,0,3,4,5,6,7];return [order[a],order[b]];
    }),after:[],
    clue:["先找斗口的天璇","连到斗口另一端的天枢","沿原来的方向，再走约五倍远"],
    title:"一盏向北的灯",
    story:"从前走夜路，抬头认一认勺子，就知道哪边是北。今夜白鹤越过山口，替你衔走了一点春寒。",
    learn:"从天璇连到天枢，沿这条线再延长约五倍，就在北极星附近。",
    air:[1,3,6],span:27,moon:[-14,55,.62]
  },
  {
    name:"鹊桥横渡",season:"夏",sidereal:249,
    hip:[97649,102098,91262],
    names:["牛郎星","天津四","织女星"],
    n:3,stroke:[[0,1],[1,2]],before:[],after:[[2,0]],
    clue:["从河畔的牛郎星出发","在银河里找天津四","最后到织女星身边"],
    title:"河上搭桥",
    story:"七夕的故事里，喜鹊一只接一只飞来。河面上渐渐有了桥，等在两岸的人终于见了面。",
    learn:"牛郎星、天津四和织女星连在一起，是夏季大三角。",
    air:[2,5,4],span:32,moon:[54,60,-.31]
  },
  {
    name:"桂影连山",season:"秋",sidereal:27,
    hip:[746,3179,4427,6686,8886],names:["王良一","王良四","策","阁道三","阁道二"],
    n:5,stroke:[[0,1],[1,2],[2,3],[3,4]],before:[],after:[],
    clue:["找五颗星最左边的一颗","往斜上方折一下","回到正中的策星","再向上，去阁道三","最后一折落在阁道二"],
    title:"桂影里的山",
    story:"桂花落在栏杆上。把五颗亮星连起来，像一笔画出的山。玉兔把耳朵竖起来，正听远处那一声钟。",
    learn:"仙后座最容易辨认的五颗星，古人分别把它们归在王良、策和阁道里。",
    air:[0,4,3,6,2],span:13.66,moon:[-16,73.13,1]
  },
  {
    name:"三星高照",season:"冬",sidereal:83,
    hip:[26727,26311,25930,24436,25336,27366,27989],
    names:["参宿一","参宿二","参宿三","参宿七","参宿五","参宿六","参宿四"],
    n:3,stroke:[[0,1],[1,2]],before:[],after:[[6,4],[6,0],[4,2],[2,3],[3,5],[5,0]],
    clue:["找并排三星里最左边的一颗","接住中间的参宿二","再向右，连上参宿三"],
    title:"岁晚见三星",
    story:"梅枝上结了一层薄霜，檐下却亮起暖黄的灯。冬夜里看见这三颗星，才想起该回家围炉了。",
    learn:"猎户座腰带上的三颗星，从左到右是参宿一、参宿二、参宿三。",
    air:[5,4,1],span:5.6,moon:[162,50,.2]
  },
];
export function reference(hip:number):Reference{
  catalogue();
  const p=chart.get(hip);
  if(!p)throw new Error("Missing star "+hip);
  return p;
}
export function landmarks(i:Scroll){
  const s=stories[i],r=onHorizon(s.sidereal);
  return s.hip.map(h=>reference(h).sky.clone().applyMatrix4(r));
}

export interface Eye{
  az:number;alt:number;fov:number;scale:number;
  cx:number;cy:number;zoom:number;
}
// Fill the visible rectangle, even with a camera notch, rotated phone,
// narrow landscape dock, or a multi-line caption. Each direction stays on
// the celestial sphere. Projection offsets move the optical centre only.
export function frameStars(i:Scroll,w:number,h:number,top:number,left:number,bottom:number,right:number,revealed=false):Eye{
  const story=stories[i],all=landmarks(i);
  const stars=all.slice(0,i===0||i===3&&revealed?all.length:story.n);
  const safeW=Math.max(1,w-left-right),safeH=Math.max(1,h-top-bottom);
  const centre=new T.Vector3();
  for(const v of stars)centre.add(v);
  centre.normalize();
  const bounds=()=>{
    const right=new T.Vector3(-centre.z,0,centre.x).normalize();
    const up=new T.Vector3().crossVectors(right,centre);
    const x=stars.map(v=>right.dot(v)/centre.dot(v));
    const y=stars.map(v=>up.dot(v)/centre.dot(v));
    const minX=Math.min(...x),maxX=Math.max(...x),minY=Math.min(...y),maxY=Math.max(...y);
    return {right,up,x:(minX+maxX)/2,y:(minY+maxY)/2,sx:maxX-minX,sy:maxY-minY};
  };
  for(let j=0;j<4;j++){
    const {right,up,x,y}=bounds();
    centre.addScaledVector(right,x).addScaledVector(up,y).normalize();
  }
  const {sx,sy}=bounds();
  const az=Math.atan2(centre.x,-centre.z);
  const alt=Math.asin(centre.y);
  const padding=Math.min(82,Math.max(28,Math.min(safeW,safeH)*.117));
  const scale=Math.min((safeW-2*padding)/Math.max(.001,sx),(safeH-2*padding)/Math.max(.001,sy),
    Math.min(safeW,safeH)/(story.span*rad));
  const fov=Math.min(123,Math.max(3.33,2*Math.atan(h/(2*Math.max(scale,10)))/rad));
  return {az,alt,fov,scale:h/(2*Math.tan(fov*rad/2)),cx:left+safeW/2,cy:top+safeH/2,zoom:1};
}
export function position(eye:Eye,p:T.Vector3){
  const a=sin(eye.az),b=cos(eye.az),s=sin(eye.alt),c=cos(eye.alt);
  const h=p.x*a-p.z*b;
  const z=c*h+s*p.y;
  const scale=eye.scale/Math.max(z,.0001);
  return {x:eye.cx+(p.x*b+p.z*a)*scale,y:eye.cy-(p.y*c-s*h)*scale,visible:z>.03};
}
