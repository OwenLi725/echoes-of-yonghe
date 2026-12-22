// The layout is an orthographic projection of the J2000 Dipper onto a
// tangent disc, centre RA 186°, dec 56°, east on the left. We rotate and
// recenter that view to keep every stone comfortably inside a moving band.
// This puzzle has no clock and is not an observing ephemeris.
export const DIAL={x:38.6,y:1.183,z:-10.6};
export type Band=0|1|2;
export type Pin={name:string;band:Band;x:number;z:number;mag:number};
export const dipper:readonly Pin[]=[
  {name:"天枢",band:2,x:.5455,z:.252,mag:1.79},
  {name:"天璇",band:2,x:.4318,z:.4978,mag:2.37},
  {name:"天玑",band:1,x:.0465,z:.4085,mag:2.44},
  {name:"天权",band:0,x:.039,z:.1804,mag:3.31},
  {name:"玉衡",band:0,x:-.1836,z:.0214,mag:1.77},
  {name:"开阳",band:1,x:-.3504,z:-.1198,mag:2.23},
  {name:"摇光",band:2,x:-.6819,z:-.1293,mag:1.86},
];
export const threads=[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]] as const;
export const bands=[0,1,2] as const;
export const edges=[.082,.277,.506,.773] as const;
export const bandOf=(r:number):Band|null=>r<edges[0]||r>edges[3]||!Number.isFinite(r)?null:
  r<edges[1]?0:r<edges[2]?1:2;
export const tooth=Math.PI/6;
export const notch=(n:number)=>((Math.round(n)%12)+12)%12;
export const arc=(turn:number)=>turn-Math.floor((turn+6)/12)*12;
export const nudge=(turn:number)=>-arc(turn)||0;

export function locate(pin:Pin,steps:number){
  const a=steps*tooth,c=Math.cos(a),s=Math.sin(a);
  return {x:pin.x*c-pin.z*s,z:pin.x*s+pin.z*c};
}
export type Trace={x:number;z:number};
export function advance(start:Trace,end:Trace){
  return Math.atan2(start.x*end.z-start.z*end.x,start.x*end.x+start.z*end.z)/tooth;
}

const arrangements=[
  [2,-3,4],[-4,5,-2],[3,2,-5],[-2,-5,3],[5,-2,-4],[-3,4,2],
] as const;
export class StarDial{
  selected:Band=2;
  round=0;
  readonly position:number[]=[...arrangements[0]];
  preview?:number;
  constructor(aligned=false){if(aligned)this.position.fill(0)}
  reset(){
    this.round=(this.round+1)%arrangements.length;
    this.selected=2;
    this.preview=undefined;
    for(const i of bands)this.position[i]=arrangements[this.round][i];
  }
  angle(i:Band){
    return i===this.selected&&this.preview!=null?this.preview:this.position[i];
  }
  locked(i:Band){return notch(this.position[i])===0}
  get solved(){return this.position.every(n=>notch(n)===0)}
  get count(){return dipper.reduce((n,p)=>n+Number(this.locked(p.band)),0)}
  choose(i:Band){
    if(this.locked(i))return false;
    this.preview=undefined;
    this.selected=i;return true;
  }
  drag(n:number){
    if(!Number.isFinite(n)||this.locked(this.selected))return;
    this.preview=n;
  }
  cancel(){this.preview=undefined}
  settle(turn=this.preview){
    const i=this.selected;
    this.preview=undefined;
    if(turn==null||!Number.isFinite(turn)||this.locked(i))return false;
    this.position[i]=arc(Math.round(turn));
    if(!this.locked(i))return false;
    for(const j of [2,1,0] as const)if(this.choose(j))break;
    return true;
  }
  move(by:number){return this.settle(this.position[this.selected]+by)}
}
