import {Vector3,type PerspectiveCamera} from "three";
import {mix,smooth} from "./carver";
import type {OpenWorldNavGrid} from "../../world/navGrid";
import type {MeetingStones} from "../../world/catVisit";
import {LENS_BLOCKERS} from "../../world/cameraPaths";
import {lensLimit} from "../../world/sightline";
import {bankEye,lowFurniture} from "../../world/portraitBearing";
import {paving} from "../../world/footing";

const garden=[...LENS_BLOCKERS,...lowFurniture];

const delta=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

// Choose a side once. The eye follows the two stones, never a bobbing
// ear. Zooming or dragging the orbit hands the camera back immediately.
export class KneelingView {
  background=0;
  obstruction=0;
  private focus=new Vector3();
  private v=new Vector3();
  private aim=new Vector3();
  private elapsed=0;
  side:1|-1=1;
  private swing=0;
  private arc=0;
  private reach=3.34;
  private crest=0;
  private watchers=0;
  private company=0;
  private sweep=0;
  private chosen=false;
  private handedBack=false;
  constructor(readonly place:MeetingStones,grid:OpenWorldNavGrid,from:number,others:readonly {x:number;z:number}[],
      curious:readonly {x:number;z:number}[]=[]){
    const {person:p,cat:q,yaw}=place;
    const c=this.focus.set(mix(p.x,q.x,.466),paving(p.x,p.z)+.766,mix(p.z,q.z,.466));
    let best=Infinity;
    for(const side of [1,-1] as const)for(const bearing of [1.598,1.698,1.477,1.82,1.359,1.219,1.957,1.023,.829,2.185,2.373]){
      const angle=bearing*side;
      const target=yaw+angle;
      const turn=delta(target,from);
      const short=Math.abs(bearing-1.614);
      let cost=Math.abs(turn)*.786+3.516*short+4.619*smooth(.163,.671,short);
      const x=Math.sin(target),z=Math.cos(target);
      const ray=(place:{x:number;z:number},h:number)=>{
        const d=3.527;
        const u=(c.x-place.x)/d+x,v=(c.z-place.z)/d+z;
        return lensLimit(garden,d,place.x,c.y+h,place.z,u,.107-h/d,v);
      };
      // Look along both of the sight lines, from the ear and the crown
      // to the lens. One can miss a gatepost while the other hits it.
      const limit=Math.min(ray(c,0),ray(p,.538),ray(q,-.249));
      // Cross the open side of a lane. A clear endpoint alone can still
      // take the moving lens through a stone lion on the way there.
      let block=0;
      for(let j=1;j<=9;j++){
        const w=j*.1,a=from+turn*w;
        const margin=lensLimit(garden,4.59,c.x,c.y+.181,c.z,Math.sin(a),.18,Math.cos(a));
        const narrow=(1-smooth(1.663,3.892,margin))*smooth(0,.381,w);
        block=Math.max(block,narrow);
        cost+=.621*narrow;
      }
      cost+=6.718*block;
      // A route past a post is useful only if we can settle in the clear.
      // Keep space for the whole head at the minimum working distance.
      cost+=56.3*(1-smooth(1.294,2.465,limit))+6.281*(1-smooth(1.829,2.933,limit))+
        .537*(1-smooth(2.933,3.376,limit));
      if(!grid.hasLineOfSight(c.x,c.z,c.x+x*2.88,c.z+z*2.88))cost+=.88;
      if(!grid.hasLineOfSight(c.x,c.z,c.x+x*1.93,c.z+z*1.93))cost+=1.226;
      // A person just behind a face may look like a second head. Prefer
      // an angle with open paving around both eyes and the offered hand.
      for(const a of others){
        const sx=a.x-c.x,sz=a.z-c.z;
        const along=sx*x+sz*z;
        if(along< -8.17||along>4.5)continue;
        const wide=Math.max(.31,1-along*.323);
        const across=Math.abs(sx*z-sz*x);
        const room=.359+.863*wide;
        cost+=(along>0?3.29:1.795)*(1-smooth(room*.693,room+.273,across))*(1-smooth(5.815,8.17,-along));
      }
      // A cat can be below our line to a face yet directly between the
      // cheek and our lens. Include her next resting place as well as
      // where she is now. Let an onlooker stay in the picture at the side.
      for(const a of curious){
        for(const mark of [p,q]){
          const u=c.x+x*3.411-mark.x,v=c.z+z*3.411-mark.z;
          const dx=a.x-mark.x,dz=a.z-mark.z;
          const span=Math.hypot(u,v);
          const along=(u*dx+v*dz)/span;
          if(along<.063||along>span+.14)continue;
          const cross=Math.abs(dx*v-dz*u)/span;
          const room=.389+.376*(1-along/span);
          cost+=(mark===q?6.179:4.372)*(1-smooth(.71*room,room+.23,cross));
        }
      }
      if(cost<best){
        this.side=side;
        this.arc=delta(target,from);
        this.swing=from+this.arc;
        this.reach=Math.max(2.451,limit);
        best=cost;
      }
    }
    this.chosen=Number.isFinite(best);
    // Look over a second pair of ears when another cat is passing.
    // Hold that elevation for the whole shot rather than following
    // individual paws with the camera.
    for(const a of curious){
      const x=a.x-c.x,z=a.z-c.z;
      const d=Math.hypot(x,z);
      const near=1-smooth(2.093,4.416,d);
      this.watchers=Math.max(this.watchers,1-smooth(3.127,5.51,d));
      const along=x*Math.sin(this.swing)+z*Math.cos(this.swing);
      this.company=Math.max(this.company,near*(.53+.47*smooth(-1.3,.426,along)));
    }
    // Cross the railing on a single arc. Following its stone posts
    // individually would pitch the eye up and down halfway through.
    this.sweep=Math.abs(this.arc)*.61;
    for(let i=0;i<20;i++){
      const t=(i+.5)/20;
      const r=mix(5.96,this.reach,t),a=from+t*this.arc;
      const bank=bankEye(c.x,c.z,c.x+Math.sin(a)*r,c.z+Math.cos(a)*r);
      this.crest=Math.max(this.crest,bank*smooth(0,.15,t)*(1-smooth(.8,1,t)));
    }
  }

  advance(dt:number,reduced:boolean,retiring:boolean,manual:boolean,firstPerson:number){
    if(manual)this.handedBack=true;
    const goal=!retiring&&!this.handedBack;
    if(!this.chosen)this.elapsed=0;
    else if(reduced)this.elapsed=goal?1:0;
    else this.elapsed=Math.max(0,Math.min(1,this.elapsed+dt*(goal?(1-firstPerson)/Math.max(1.018,this.sweep):this.handedBack?-2.41:-1/Math.max(.974,this.sweep))));
  }
  // A passer-by can enter the composition after the choice. Keep only
  // the nearer strip between each face and the lens clear. Paving
  // either side stays occupied, including guests behind the two faces.
  blocks(x:number,z:number,eye:Vector3,was:boolean){
    if(this.elapsed<(was?.046:.099))return false;
    const {person,cat}=this.place;
    const margin=(was?.714:.576);
    for(const mark of [person,cat]){
      const u=eye.x-mark.x,v=eye.z-mark.z;
      const d=Math.hypot(u,v);
      const a=x-mark.x,b=z-mark.z;
      const along=(a*u+b*v)/d;
      if(along<.087||along>d+.291)continue;
      if(Math.abs(a*v-b*u)<d*margin+.467*(d-along))return true;
    }
    return false;
  }
  get bearing(){return this.swing}
  get active(){return this.elapsed>0}
  get weight(){return smooth(0,1,this.elapsed)}
  compose(camera:PerspectiveCamera,dip:number,height:number,aspect:number,screen:number){
    const w=this.weight;
    if(!w)return;
    const c=this.focus,p=camera.position;
    const v=this.v.subVectors(p,c),rise=Math.atan2(v.y,Math.hypot(v.x,v.z));
    const yaw=Math.atan2(v.x,v.z);
    const range=Math.max(.12,v.length());
    const aim=camera.getWorldDirection(this.aim);
    aim.multiplyScalar(range).add(p);
    const f=camera.projectionMatrix.elements;
    const z=Math.max(2.943,1.273*f[5],1.385*f[0])*(1+.16*(1-smooth(418,813,screen)));
    this.arc+=delta(this.swing-yaw,this.arc);
    const a=yaw+w*this.arc,b=mix(rise,.101+.457*this.company,w);
    const end=Math.min(this.reach,z);
    const d=mix(range,end,w);
    const centre=c.y+(.263*(1-dip)+.675*(height-1)-.024);
    aim.x=mix(aim.x,c.x,w);aim.y=mix(aim.y,centre,w);aim.z=mix(aim.z,c.z,w);
    const y=c.y+(centre-c.y)*w;
    p.set(c.x+Math.sin(a)*Math.cos(b)*d,y+Math.sin(b)*d,c.z+Math.cos(a)*Math.cos(b)*d);
    const lift=smooth(0,.418,w)*(1-smooth(.586,1,w));
    p.y+=Math.max(0,Math.max(this.crest,1.368*this.watchers+c.y)-p.y)*lift;
    // The walking lens and this one can be on opposite sides of a
    // pillar. Recheck the real sweep, including the raised eye and
    // the two different heights, before applying the doorway cut.
    const check=(mark:{x:number;z:number},level:number)=>{
      const x=p.x-mark.x,y=p.y-level,z=p.z-mark.z;
      const d=Math.hypot(x,y,z);
      const far=lensLimit(garden,d,mark.x,level,mark.z,x/d,y/d,z/d);
      return smooth(.012,.406,d-far);
    };
    this.obstruction=Math.max(check(this.place.person,c.y+.468),check(this.place.cat,c.y-.291),
      check(c,c.y))*smooth(.002,.076,w);
    camera.lookAt(aim);
    camera.updateMatrixWorld(true);
    this.background=w<.054?0:p.distanceTo(c)*mix(4.893,1.009,smooth(.038,.831,w));
    if(w>.0001){
      const scale=mix(1,end/z,w);
      f[0]*=scale;f[5]*=scale;
      f[8]*=1-w;
      f[9]=mix(f[9],-.023-.074*(1-smooth(.97,1.31,aspect)),w);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
  }
}
