import * as T from "three";
import { HALL_COLUMNS,MAIN_HALL_TERRACE } from "../../world/worldLayout";
import { crown } from "./skyWell";
import { mix, tau } from "./carver";

export type Bay=0|1|2;
type Anchor={at:T.Vector3;r:number};
type Detail={name:string;hint:string;anchors:Anchor[]};
type Look={
  name:string;mark:string;
  eye:T.Vector3;aim:T.Vector3;
  span:[number,number];close:[number,number];
  details:[Detail,Detail];
};
const [x,z]=HALL_COLUMNS.find(([x,z])=>x>9&&z===-38.2)!;
const floor=MAIN_HALL_TERRACE.elevation;
const V=T.Vector3;
const anchor=(x:number,y:number,z:number,r:number)=>({at:new V(x,y+floor,z),r});
const roll=(n:number,r:number,y:number,size:number)=>{
  const choices:Anchor[]=[];
  for(let i=0;i<n;i++){
    const a=tau*(i+.5)/n;
    if(Math.cos(a+.829)>.51)choices.push(anchor(x+r*Math.sin(a),y,z+r*Math.cos(a),size));
  }
  return choices;
};

// The picks sit on the relief, in metres. Only the front arc of each
// drum is reachable. The inner lip of the pearl is proud of the jaws.
export const details:readonly Look[]=[
  {
    name:"莲花柱础",mark:"柱础",
    eye:new V(8.132,2.037,-36.682),aim:new V(x-.128,1.403,z+.123),
    span:[1.36,.903],close:[.718,.495],
    details:[
      {name:"石莲瓣",hint:"轻触或拖动光，照亮一片石莲瓣",anchors:roll(16,.49,.1264,.082)},
      {name:"连珠纹",hint:"往上一点，找一颗圆圆的石珠",anchors:roll(48,.463,.235,.034)}
    ]
  },{
    name:"彩画雀替",mark:"雀替",
    eye:new V(8.376,5.484,-37.124),aim:new V(x-.243,6.389,z+.132),
    span:[1.854,1.183],close:[1.094,.714],
    details:[
      {name:"金卷云",hint:"轻触雀替上卷成一圈的金云",anchors:[
        anchor(x-.418,5.319,z+.174,.103),anchor(x-.174,4.965,z+.418,.101),
        anchor(x-.174,4.965,z-.418,.096)
      ]},
      {name:"缠枝花",hint:"柱头的金箍里，藏着一朵小花",anchors:roll(6,.28,4.934,.098)}
    ]
  },{
    name:"盘龙藻井",mark:"藻井",
    eye:new V(.001,3.643,-40.816),aim:new V(.001,7.817,crown.z-.053),
    span:[5.944,5.892],close:[2.398,1.944],
    details:[
      {name:"青莲瓣",hint:"轻触盘龙身旁描金的青莲瓣",
        anchors:Array.from({length:32},(_,i)=>anchor(
          2.176*Math.sin(i*tau/32),6.558,crown.z+2.176*Math.cos(i*tau/32),.238))},
      {name:"衔珠",hint:"龙须之间，哪一颗珠子泛着月光？",anchors:[anchor(0,6.147,crown.z-.24,.195)]}
    ]
  }
];
const clear=new V();
const homeUp=new V(0,1,0),zenith=new V(0,0,1);
type Paper={w:number;h:number;top:number;bottom:number};

export function scenePose(c:T.PerspectiveCamera,bay:Bay,zoom:number,paper:Paper,sway:number){
  const scene=details[bay],{eye,aim,span,close}=scene;
  c.position.copy(eye);
  if(bay===2){
    c.position.x+=sway*.191;
    c.position.y+=zoom*1.544;
    c.position.z+=zoom*.055;
  }else{
    c.position.x+=sway*.089;
    c.position.z+=sway*.105;
  }
  c.up.copy(bay===2?zenith:homeUp);
  c.lookAt(aim);
  const {w,h,top,bottom}=paper;
  c.aspect=w/h;
  const wide=mix(span[0],close[0],zoom),high=mix(span[1],close[1],zoom);
  const metres=Math.max(wide/c.aspect,high*h/Math.max(.35*h,bottom-top));
  c.fov=2*Math.atan2(metres,2*eye.distanceTo(aim))*180/Math.PI;
  const centre=(top+bottom)/h-1;
  return centre;
}

export type Pick={index:number;u:number;v:number;size:number;anchor:Anchor};
// Include a finger allowance on small glass displays. Retain the depth of
// the picked surface when relighting it, including on an oblique pillar.
export function locate(c:T.PerspectiveCamera,bay:Bay,paper:Paper){
  const {w,h,bottom,top}=paper;
  const snaps:Pick[]=[];
  const focal=h*c.projectionMatrix.elements[5]*.5;
  for(const [index,d] of details[bay].details.entries())for(const item of d.anchors){
    clear.copy(item.at).project(c);
    const u=w*(1+clear.x)*.5,v=h*(1-clear.y)*.5;
    const size=item.r*focal/c.position.distanceTo(item.at);
    if(u<9||u>w-9||v<top-12||v>bottom+14||Math.abs(clear.z)>1)continue;
    snaps.push({index,u,v,size,anchor:item});
  }
  return snaps;
}

export function pickAt(options:Pick[],x:number,y:number){
  let match:Pick|undefined,distance=1;
  for(const p of options){
    const d=Math.hypot(x-p.u,y-p.v)/Math.max(21,p.size+8);
    if(d<=distance){match=p;distance=d}
  }
  return match;
}

// A high oblique view can start behind the pendant line and a low
// one just in front of the offerings. Use the same aisle on the return.
export function crossHall(eye:T.Vector3,a:T.Vector3,b:T.Vector3,u:number){
  eye.lerpVectors(a,b,u);
  if(u===0||u===1)return;
  const span=Math.hypot(a.x-b.x,a.z-b.z);
  const aisle=Math.sin(u*Math.PI)*Math.min(1,span/4.16);
  const high=T.MathUtils.smoothstep((a.y+b.y)*.5,2.788,3.98);
  // Cross at head height over the altar. Fall below the red
  // pendants before crossing the eastern beam.
  eye.y+=aisle*(.736*(1-high)+high*(3.494-eye.y));
  eye.z+=aisle*(1.177-1.674*high);
}
