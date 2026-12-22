import * as T from "three";
import {forms,mainDragon,placePoint,principal,shapes,type Form,type Mount,type Point} from "./cloudScroll";

export const pieces=6;
export const allLight=(1<<forms.length)-1;
const check=(form:Form)=>1<<forms.indexOf(form);
export const hasForm=(mask:number,form:Form)=>(mask&check(form))!==0;
export const lightCount=(mask:number)=>forms.reduce((n,f)=>n+Number(hasForm(mask,f)),0);
export const readCloud=(mask:unknown)=>typeof mask==="number"&&Number.isInteger(mask)&&mask>=0&&mask<=allLight?mask:0;
export type Pair={x:number;y:number};
export type Sight=(p:Point)=>Pair;
const length=168;

// Six places to draw the light through. Each is tied to the arc length
// of a particular carving. Concentrate on distinct turns of the relief
// so a finger cannot complete two turns at one crossing.
const stations:Record<Form,number[]>={
  column:[.012,.173,.327,.481,.659,1],
  earth:[.033,.224,.391,.605,.797,1],
  stride:[.014,.21,.38,.517,.817,1],
  rain:[.008,.146,.326,.495,.69,1],
  profile:[.013,.144,.321,.471,.743,1],
  front:[.013,.144,.362,.591,.789,1],
};

export function waxPath(m:Mount){
  if(m.style==="small")throw Error("A miniature belongs to the chorus");
  const def=shapes[m.style];
  const p=new T.CatmullRomCurve3(def.body.map(v=>new T.Vector3(...v)));
  p.arcLengthDivisions=def.body.length*31;
  const steps=length-13;
  const beads=p.getSpacedPoints(steps).map((q,i)=>{
    const r=def.r*(.27+.815*T.MathUtils.smoothstep(i/steps,0,.313));
    // The light reflects across the face of the pillar as a coil
    // winds behind it. The carving itself remains solid.
    q.z=m.style==="column"?Math.max(q.z+r,.302):q.z+r;
    return placePoint(m,q.toArray());
  });
  const last=new T.Vector3(...beads.at(-1)!);
  const end=new T.Vector3(...placePoint(m,def.light));
  const middle=last.clone().lerp(end,.61);
  middle.z+=def.size*.426;
  const tip=new T.QuadraticBezierCurve3(last,middle,end);
  for(let j=1;j<=13;j++)beads.push(tip.getPoint(j/13).toArray());
  const stops=stations[m.style].map(t=>Math.round(t*length));
  const at=(u:number):Point=>{
    const k=T.MathUtils.clamp(u,0,1)*length;
    const i=Math.min(Math.floor(k),length-1);
    const a=beads[i],b=beads[i+1],v=k-i;
    return [a[0]+v*(b[0]-a[0]),a[1]+v*(b[1]-a[1]),a[2]+v*(b[2]-a[2])];
  };
  return {mount:m,form:m.style,beads,at,stops};
}
export type Arc=ReturnType<typeof waxPath>;
export const threads=principal.map(waxPath);
export const pathFor=(style:Form)=>threads[principal.indexOf(mainDragon(style))];
const dist=(p:Pair,x:number,y:number)=>(p.x-x)**2+(p.y-y)**2;
export function findThread(x:number,y:number,sight:Sight,gap:number){
  let near=gap*gap,best:Arc|undefined;
  for(const arc of threads){
    for(let i=0;i<=length;i+=2){
      const d=dist(sight(arc.beads[i]),x,y);
      if(d<near){near=d;best=arc}
    }
  }
  return best;
}

export class SunThread{
  seen:number;
  suggested:Form;
  private active?:Arc;
  private k=0;
  private whole=false;
  private last:Pair|undefined;

  constructor(mask:unknown){
    this.seen=readCloud(mask);
    this.suggested=this.next??forms[0];
  }
  get next(){return forms.find(f=>!hasForm(this.seen,f))}
  get complete(){return this.seen===allLight}
  get selected(){return this.active}
  get mode(){return this.whole?"festival":!this.active?"seek":this.k===pieces?"admire":"guide"}
  get step(){return this.k}
  get fraction(){
    const p=this.active;
    if(!p||this.k===0)return 0;
    return p.stops[this.k-1]/length;
  }
  get goal(){
    return this.active?.beads[this.active.stops[Math.min(this.k,pieces-1)]];
  }
  get hint(){return pathFor(this.suggested)}
  choose(form=this.next??this.suggested){
    this.whole=false;
    this.active=undefined;
    this.k=0;this.last=undefined;
    this.suggested=form;
  }
  find(arc=this.hint,again=false){
    this.whole=false;
    this.active=arc;
    this.suggested=arc.form;
    this.k=!again&&hasForm(this.seen,arc.form)?pieces:0;
    this.last=undefined;
  }
  concert(){
    if(!this.complete)return false;
    this.choose();
    this.whole=true;
    return true;
  }
  advance(){
    if(!this.active||this.k>=pieces)return false;
    this.k++;
    if(this.k===pieces)this.seen|=check(this.active.form);
    return true;
  }
  lift(){this.last=undefined}
  // A short tap and a continuous sweep can both reach the next point.
  // Include the path between samples, even on a long mobile frame.
  draw(x:number,y:number,sight:Sight,tolerance:number){
    if(this.mode!=="guide"||!this.goal)return false;
    const point=sight(this.goal);
    let d=dist(point,x,y);
    if(this.last){
      const a=this.last,dx=x-a.x,dy=y-a.y;
      const u=T.MathUtils.clamp(((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
      d=Math.min(d,dist(point,a.x+u*dx,a.y+u*dy));
    }
    this.last={x,y};
    return d<=tolerance*tolerance&&this.advance();
  }
}
