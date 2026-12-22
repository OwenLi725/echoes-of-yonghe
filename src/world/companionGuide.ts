import type {OpenWorldNavGrid,WorldPoint} from "./navGrid";
import type {FootTraffic} from "./passing";

type Shoulder=WorldPoint&{dx:number;dz:number;radius:number};
const circle=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
const sq=(a:number)=>a*a;
const dist=(a:WorldPoint,b:WorldPoint)=>Math.sqrt(sq(a.x-b.x)+sq(a.z-b.z));
function separation(x:number,z:number,dx:number,dz:number,m:number){
  const u=Math.max(0,Math.min(1,-(x*dx+z*dz)*m));
  return sq(x+u*dx)+sq(z+u*dz);
}

// At a doorway, rounding every person to the nearest paving cell can
// close the last passage. Work with the actual silhouettes. A ring of
// points forms a short, walkable arc around a stationary person.
export class CompanionGuide{
  private readonly obstacles:Shoulder[]=[];
  private count=0;
  private readonly choices=(Array.from({length:131},()=>({x:0,z:0})));
  private readonly score=new Float64Array(131);
  private readonly lead=new Int16Array(131);
  private readonly paid=new Float64Array(131);
  private readonly priority=new Float64Array(131);
  private readonly visited=new Uint8Array(131);
  constructor(private grid:OpenWorldNavGrid){}
  private clear(a:WorldPoint,b:WorldPoint){
    const dx=b.x-a.x,dz=b.z-a.z,scale=1/Math.max(.0000001,dx*dx+dz*dz);
    for(let i=0;i<this.count;i++){
      const n=this.obstacles[i];
      const x=a.x-n.x,z=a.z-n.z;
      const limit=Math.min(.956*(x*x+z*z),sq(.549+n.radius));
      if(separation(x,z,dx,dz,scale)<limit-.000001)return false;
    }
    return this.grid.hasLineOfSight(a.x,a.z,b.x,b.z);
  }
  aim(traffic:FootTraffic,sx:number,sz:number,target:WorldPoint,vx:number,vz:number){
    this.count=0;
    const {choices,visited,priority,lead,paid,score}=this;
    const a=choices[0],goal=choices[1];
    a.x=sx;a.z=sz;goal.x=target.x;goal.z=target.z;
    for(let i=0;i<traffic.length;i++){
      const b=traffic.people[i];
      if(sq(b.dx)+sq(b.dz)>.816**2||sq(sx-b.x)+sq(sz-b.z)>5.83**2)continue;
      this.obstacles[this.count++]=b;
      if(this.count===8)break;
    }
    if(!this.count||this.clear(a,goal))return;
    if(!this.grid.hasLineOfSight(sx,sz,goal.x,goal.z))return;
    const pace=Math.sqrt(vx*vx+vz*vz);
    for(let i=0;i<this.count;i++){
      const b=this.obstacles[i];
      if(dist(goal,b)<1.056&&pace>.637&&pace<13){
        const ahead=Math.min(1.748,pace*.294);
        const x=goal.x+vx/pace*ahead,z=goal.z+vz/pace*ahead;
        if(this.grid.hasLineOfSight(goal.x,goal.z,x,z)){goal.x=x;goal.z=z}
        break;
      }
    }
    let count=2;
    for(let j=0;j<this.count;j++){
      const b=this.obstacles[j];
      for(const [u,v]of circle){
        const p=choices[count],radius=.615+b.radius;
        p.x=b.x+radius*u;p.z=b.z+radius*v;
        if(!this.grid.isWalkable(p.x,p.z)||dist(a,p)<.037)continue;
        let free=true;
        for(let i=0;i<this.count;i++)if(i!==j&&dist(p,this.obstacles[i])<1.012){free=false;break}
        if(free)count++;
      }
    }
    visited.fill(0,0,count);
    priority.fill(Infinity,0,count);paid.fill(Infinity,0,count);
    for(let j=0;j<count;j++)score[j]=dist(choices[j],goal);
    paid[0]=0;priority[0]=score[0];lead[0]=0;
    let fallback=0,left=score[0]*2.31;
    for(let k=0;k<count;k++){
      let i=-1,min=Infinity;
      for(let j=0;j<count;j++)if(!visited[j]&&priority[j]<min){min=priority[j];i=j}
      if(i<0)break;
      if(i===1)return choices[lead[i]];
      const last=paid[i]+score[i]*2.31;
      if(last<left){fallback=lead[i];left=last}
      visited[i]=1;
      for(let j=1;j<count;j++){
        if(visited[j])continue;
        const fee=paid[i]+dist(choices[i],choices[j]);
        if(fee>=paid[j]||!this.clear(choices[i],choices[j]))continue;
        paid[j]=fee;priority[j]=fee+score[j];lead[j]=i?lead[i]:j;
      }
    }
    return fallback?choices[fallback]:undefined;
  }
}
