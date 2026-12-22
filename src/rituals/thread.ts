import {BEAD_ROUND_TOTAL as N} from "./prayerBeads";

const arc=4*Math.PI;
type Point=[number,number,number];

// Index zero is next to the three-holed bead. The same string winds
// twice around the silk. One strand climbs as it crosses the other.
function lay(t:number):Point {
  const a=.614-t;
  const rise=t-(1.76+Math.PI);
  const high=.027*Math.exp(-4.8*rise*rise);
  const r=.195+.025*Math.tanh(3.6*Math.cos((t-1.76)*.5))
    +.0038*Math.sin(2*t-.318)+.0019*Math.cos(5*t+.735);
  return [Math.sin(a)*r*1.019,.0103+high,Math.cos(a)*r*.967];
}

const distance=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
const connector=.032;
const ring=.0046;
export const BEAD_RADIUS=.01022;
export const MASTER_RADIUS=.01438;
export const master=lay(0);
master[1]=MASTER_RADIUS;

// Sample by length, leaving room for the mother bead and the three
// markers. Uniform angular spacing would crush the innermost beads.
function measure(){
  const count=4096,ends=new Float64Array(count+1);
  let prev=lay(0);
  for(let i=1;i<=count;i++){
    const p=lay(i*arc/count);
    ends[i]=ends[i-1]+distance(prev,p);
    prev=p;
  }
  const step=(ends[count]-connector-3*ring)/N;
  let i=0;
  return Array.from({length:N},(_,j)=>{
    const wanted=(j+.5)*step+.5*connector+ring*Math.floor(j/27);
    while(ends[i+1]<wanted)i++;
    return lay(arc/count*(i+(wanted-ends[i])/(ends[i+1]-ends[i])));
  });
}
export const strand=measure();
export const nextBead=(index:number)=>strand[((index%N)+N)%N];
export function liftBead(index:number,weight:number):Point{
  const [x,y,z]=nextBead(index);
  const l=Math.hypot(x,z);
  // Small draw towards the palm and a visible upward roll. Avoid
  // pressing the lower string into the strand above the crossing.
  const k=weight*Math.max(.11,Math.min(1,(.21-z)/.11));
  const h=y<.011&&x>.16&&z<.01&&z>-.137?.16:1;
  return [x-.00276*k*h*x/l,y+weight*h*.0108,z+weight*h*.0013-.0022*h*k*z/l];
}

// Integrate in CSS pixels. Ignore unintentional pointer jitter, and never
// award the uncompleted stroke on cancel, lost capture or pointer release.
export class BeadStroke {
  private x=0;
  private y=0;
  private pitch=38;
  private moved=0;
  private active=false;
  private steps=0;
  start(x:number,y:number,size:number){
    this.x=x;this.y=y;
    this.pitch=Math.max(19,Math.min(54,size*.064));
    this.moved=this.steps=0;
    this.active=true;
  }
  pull(x:number,y:number){
    if(!this.active||!Number.isFinite(x)||!Number.isFinite(y))return 0;
    const ds=Math.hypot(x-this.x,y-this.y);
    if(ds<2.34)return 0;
    this.x=x;this.y=y;
    this.moved+=ds;
    const passed=Math.max(0,Math.floor(this.moved/this.pitch+.31)-this.steps);
    this.steps+=passed;
    return passed;
  }
  get fraction(){
    return this.active?Math.max(0,this.moved/this.pitch-this.steps):0;
  }
  stop(cancel=false){
    const tap=this.active&&!cancel&&!this.steps&&this.moved<=10;
    this.active=false;
    return Number(tap);
  }
}
