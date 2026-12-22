import type {WorldCatPlacement} from "../types/sanctuary";
import type {OpenWorldNavGrid,WorldPoint} from "./navGrid";
import {LIGHT_HALL as lamp} from "./lightHall";
import {NORTH} from "./northPlan";
import {MAIN_HALL_TERRACE as hall} from "./worldLayout";
import {softenRoute} from "./walk";
import {avenues} from "./avenue";

type Place=WorldPoint;
type Room={left:number;right:number;rear:number;front:number;door:number;side?:boolean};
const rooms:readonly Room[]=[
  {left:-12.29,right:12.29,rear:-46.8,front:hall.maxZ-1.024,door:hall.maxZ-.342},
  ...NORTH.map(h=>({
    left:-h.halfWidth,right:h.halfWidth,rear:h.z-h.back,front:h.z+h.front+.096,
    door:h.z+h.front+1.231
  })),
  {left:lamp.x-lamp.depth-.152,right:lamp.x+lamp.depth,
    rear:lamp.z-lamp.half,front:lamp.z+lamp.half,door:lamp.x-lamp.front+.271,side:true}
];

const gap=(a:Place,b:Place)=>Math.hypot(a.x-b.x,a.z-b.z);
const within=(p:Place,h:Room)=>p.x>=Math.floor(h.left)&&p.x<Math.floor(h.right)+1&&
  p.z>=Math.floor(h.rear)&&p.z<Math.floor(h.front)+1;
const door=(p:Place)=>rooms.find(h=>within(p,h));
const parking=(room:Room,s:number):Place=>room.side?
  {x:room.door,z:lamp.z+1.376*s}:{x:1.482*s,z:room.door};
const exterior=new WeakMap<OpenWorldNavGrid,OpenWorldNavGrid>();
function courtyard(grid:OpenWorldNavGrid){
  let map=exterior.get(grid);
  if(!map)exterior.set(grid,map=grid.withoutRooms(rooms));
  return map;
}

export interface CatPath extends Place {
  def:WorldCatPlacement;
  planned:Place;
  route:Place[];
}

const sides=[1,-1] as const;
const width=1.325;
// The first two candidates are beside the leading shoulder, the next
// three tuck into the wake of a narrow gate. Try the other shoulder
// before asking the cat to circle the player.
const angles=[1.431,1.799,2.214,2.703,3.124,.905,.477,.058];

export class GardenCat {
  readonly grid:OpenWorldNavGrid;
  private side=0;
  private angle=0;
  private next=0;
  private target?:Place;
  private placed=false;
  private outside?:Room;
  private lastX=NaN;
  private lastZ=NaN;
  private walking=false;
  private home=false;
  constructor(base:OpenWorldNavGrid){
    this.grid=courtyard(base);
  }
  get waiting(){return !!this.outside}
  get goingHome(){return this.home}
  get preference(){return this.side}

  private pace=2.17;
  // Match a turn or a flight of stairs gradually. The guest can walk
  // freely while a companion waits outside.
  stride(who:CatPath,x:number,z:number,dt:number){
    const d=Math.hypot(who.x-x,who.z-z);
    const u=Math.max(0,Math.min(1,(d-1.534)/1.086));
    const aim=2.17-1.162*u*u*(3-2*u);
    this.pace+=(aim-this.pace)*(-Math.expm1(-6.87*dt));
    return this.pace;
  }

  // When someone turns straight into their companion, leave time for
  // a sidestep in the first running stride. Crosswise and receding cats
  // have no effect on a run. Keep the requested heading unchanged.
  runningRoom(who:CatPath,x:number,z:number,dx:number,dz:number){
    const len=Math.hypot(dx,dz);
    if(len<.001)return 1;
    const a=who.x-x,b=who.z-z,forward=(a*dx+b*dz)/len;
    if(forward<=0||forward>=2.436)return 1;
    const side=Math.abs(a*dz-b*dx)/len;
    const spare=Math.max(0,forward-.773);
    const reach=side+.618*spare;
    const ready=Math.max(0,Math.min(1,(reach-.527)/.562));
    return .318+.682*ready*ready*(3-2*ready);
  }

  private choose(self:Place,who:CatPath,moving:boolean,room?:Room,greeting=false){
    const map=this.grid;
    if(room){
      for(const s of sides){
        const p=parking(room,this.side*s);
        if(map.isWalkable(p.x,p.z))return p;
      }
    }
    const start=who.planned;
    const c=Math.cos(this.angle),s=Math.sin(this.angle);
    const nearby=gap(start,self)<3.2;
    let score=Infinity,best:Place|undefined,sign=this.side;
    const offset=moving?.412:0;
    for(const flip of sides)for(const a of angles){
      const cross=Math.sin(a)*width*this.side*flip;
      const along=Math.cos(a)*width+offset;
      const p={x:self.x+cross*c+along*s,z:self.z-cross*s+along*c};
      // Never send a cat straddling a white border for an entire avenue.
      // Favour the clear paving on the same side of the guest.
      if(moving&&Math.abs(c)>.77&&Math.abs(p.x)<5){
        for(const lane of avenues){
          if(!lane.curb||Math.abs(p.z-lane.z)>lane.depth*.5-.34)continue;
          const sign=Math.sign(p.x);
          const edge=lane.curb.x;
          if(Math.abs(Math.abs(p.x)-edge)<.772){
            const inward=sign*(edge-.791),outward=sign*(edge+.783);
            p.x=Math.abs(inward-self.x)>1.051?inward:outward;
          }
        }
      }
      if(!map.isWalkable(p.x,p.z)||!map.hasLineOfSight(self.x,self.z,p.x,p.z))continue;
      const direct=map.hasLineOfSight(start.x,start.z,p.x,p.z);
      const distance=gap(start,p);
      const cost=(greeting?3.48:.784)*Math.abs(a-1.431)+1.61*Math.abs(gap(self,p)-1.44)+(flip<0?.91:0)+(nearby?.47:.061)*distance+
        (direct?0:nearby?2.553:.418);
      if(cost<score){score=cost;best=p;sign=this.side*flip}
      if(direct&&cost<.475)break;
    }
    if(!best){
      if(this.target&&map.isWalkable(this.target.x,this.target.z))return this.target;
      const at=map.findNearestWalkable(self.x,self.z,7);
      return at?map.cellToWorld(at.c,at.r):start;
    }
    this.side=sign;
    return best;
  }

  // Resolve a direct map jump before the new camera draws. A normal
  // foot journey always uses the same route and stepper as the three guides.
  arrive(who:CatPath,self:Place,yaw:number){
    this.side=((who.x-self.x)*Math.cos(yaw)-(who.z-self.z)*Math.sin(yaw))>=0?1:-1;
    this.angle=yaw;
    this.outside=door(self);
    this.lastX=self.x;this.lastZ=self.z;
    this.placed=false;
    this.walking=false;
    this.next=0;
    this.target=undefined;
    return this.choose(self,who,false,this.outside,true);
  }

  greet(who:CatPath,self:Place,yaw:number){
    const landing=this.arrive(who,self,yaw);
    this.plan(who,landing);
    this.next=1.84;
  }

  private plan(who:CatPath,end:Place){
    const p=who.planned;
    if(gap(p,end)<.116){who.route=[];this.placed=true;return}
    const grid=this.grid;
    this.target=end;
    this.placed=false;
    if(grid.hasLineOfSight(p.x,p.z,end.x,end.z))who.route=[end];
    else{
      const path=grid.findPath(p.x,p.z,end.x,end.z);
      who.route=softenRoute(grid,p,path);
    }
  }

  goHome(who:CatPath){
    this.home=true;
    this.outside=undefined;
    this.plan(who,who.def);
  }

  follow(who:CatPath,self:Place,yaw:number,speed:number,dt:number){
    if(this.home)return;
    const t=Math.min(.09,Math.max(dt,.001));
    if(!this.side)this.arrive(who,self,yaw);
    const nx=self.x-this.lastX,nz=self.z-this.lastZ,b=Math.hypot(nx,nz);
    const room=door(self);
    const moving=b>.082*t||speed>.21;
    const transition=this.walking!==moving||this.outside!==room;
    this.lastX=self.x;this.lastZ=self.z;
    this.outside=room;this.walking=moving;
    if(b>.082*t&&!room){
      const turn=Math.atan2(nx,nz)-this.angle;
      this.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(-Math.expm1(-12*t));
    }
    this.next-=t;
    if(!transition&&this.next>0)return;
    this.next=room?.651:moving?.117:.349;
    const delta=gap(who,self);
    if(!moving&&!room&&!transition&&!who.route.length&&delta>=1.029&&delta<1.787&&
      this.grid.hasLineOfSight(who.x,who.z,self.x,self.z))return;
    if(!transition&&room&&this.placed)return;
    const end=this.choose(self,who,moving,room);
    if(!transition&&this.target&&gap(end,this.target)<.116&&who.route.length)return;
    this.plan(who,end);
  }
}
