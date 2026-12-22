import * as T from "three";
import {mix,smooth} from "./carver";
import {type Studio} from "./studio";
import {WaterMusic,tones,marks,airs,type Sound} from "../../rituals/waterMusic";
import {makeBowl,bowlY,base,waterline,reachOfWater,radius,lip} from "./yue";
import {makeStand,well} from "./ouStand";
import {underglaze} from "./ouRoundel";
import {createPrayerWheelBank} from "../../rituals/tactileRituals";
import type {Season,WorldStationDef,ZoneId} from "../../types/sanctuary";

const gaze=new T.Vector3();
// The lip positions come from the finished stone. Find the nearest
// spout on the same side of the terrace. A visitor can touch either
// the carved mouth or the stream below it.
export function rainStation(sites:readonly number[],x:number,z:number,raining:boolean,
    ray?:T.Ray,eye?:T.PerspectiveCamera):WorldStationDef|null{
  const close=raining?2.71:1.591;
  const reach=ray||eye&&raining?4.65:close;
  let best=reach*reach,at=-1;
  for(let i=0;i<sites.length;i+=4){
    const dx=x-sites[i],dz=z-sites[i+2];
    if(dz<.053||dz>reach||Math.abs(dx)>reach)continue;
    const d=dx*dx+dz*dz;
    if(d>best)continue;
    // On the other side of a planted bed a visitor can see and tap the
    // stream but cannot step closer. Offer the same action to a person
    // looking at the water with the keyboard. Looking away, standing on
    // the terrace and merely passing the flower bed do not trigger it.
    if(!ray&&eye&&d>close*close){
      if(eye.position.z<sites[i+2]-.15||dz<.95)continue;
      const visible=(level:number,offset:number)=>{
        gaze.set(sites[i],sites[i+1]*level,sites[i+2]+offset).project(eye);
        return gaze.z>=-1&&gaze.z<=1&&Math.abs(gaze.x)<.814&&Math.abs(gaze.y)<.934;
      };
      if(!visible(1,0)&&!visible(.447,.231))continue;
    }
    if(ray){
      const lip=new T.Vector3().fromArray(sites,i);
      if(ray.origin.z<lip.z-.15)continue;
      const bottom=raining?new T.Vector3(lip.x,.071,lip.z+.317):lip;
      const top=lip.clone().add(new T.Vector3(0,.162,-.067));
      if(ray.distanceSqToSegment(top,bottom)>(.167+.087*sites[i+3])**2)continue;
    }
    best=d;at=i;
  }
  if(at<0)return null;
  const air=airs.find(air=>Math.abs(air.z-sites[at+2])<.34);
  if(!air)return null;
  return {id:"rain_"+air.zone,label:"接雨成曲 · "+air.name,kind:"rain_music",zone:air.zone,
    x:sites[at],z:sites[at+2],radius:reach,accent:"jade"};
}

const frames=()=>tones.map(()=>new T.Vector3());

export class OuStand {
  readonly root=new T.Group();
  readonly bowls:ReturnType<typeof makeBowl>[];
  private previous:T.Vector3[];
  readonly stand=makeStand();
  readonly source=new T.Vector3();
  private scale=1;
  constructor(readonly studio:Studio,private lanterns:T.PointLight[]){
    const pattern=studio.track(underglaze());
    this.bowls=tones.map((_,i)=>makeBowl(i,pattern));
    this.previous=lanterns.map(light=>light.position.clone());
    this.root.name="Glazed bowls on a lacquer stand";
    this.root.visible=false;
    this.root.add(this.stand.root,...this.bowls.map(b=>b.root));
    this.root.traverse(n=>{
      if(n instanceof T.Mesh){studio.track(n.geometry);studio.track(n.material)}
    });
    studio.root.add(this.root);
  }
  arrive(x:number,z:number){
    let best=Infinity;
    const a=this.studio.rainSites;
    for(let i=0;i<a.length;i+=4){
      const diff=(a[i]-x)**2+(a[i+2]-z)**2;
      if(diff<best){best=diff;this.source.fromArray(a,i);this.scale=a[i+3]}
    }
    const p=this.source;
    this.root.visible=best<.12;
    const base=.102;
    this.root.position.set(p.x,base,p.z+.686*Math.sqrt(this.scale*(p.y-base-.272)/4.905));
    this.root.updateMatrixWorld(true);
  }
  leave(){
    this.root.visible=false;this.studio.rainBowl.w=-1;
    this.lanterns.forEach((lamp,i)=>lamp.position.copy(this.previous[i]));
  }
  frame(score:WaterMusic,call:number){
    const t=score.clock,still=score.reduced,active=score.active;
    const shade=score.air.light==="night"?1:score.air.light!=="noon"?.42:0;
    const hold=score.distance;
    // Borrow two lanterns on the distant approach without changing
    // the light count or recompiling a material at the first note.
    this.lanterns.forEach((light,i)=>{
      const p=this.root.position;
      light.position.set(p.x+(i?1.019:-1.019),p.y+.428,p.z-.013);
      const pulse=still?0:.027*Math.cos(t*7.479+i);
      light.intensity=.873+1.462*shade+pulse;
    });
    const place=this.stand.uniforms;
    place.time.value=still?0:t;place.dim.value=shade;place.ready.value=hold;
    place.beat.value=Math.exp(-6.34*(t-score.chime));
    let end=well;
    for(let i=0;i<5;i++){
      const depth=score.filled[i];
      const {x,z}=base(i),b=this.bowls[i],u=b.uniforms;
      const weight=i===active?hold:0;
      const hop=still?0:.106*Math.sin(Math.PI*weight);
      const q=weight*.026+hop;
      const h=bowlY+q;
      const px=x*(1-weight),pz=z*(1-weight);
      const pulse=score.strikes[i],age=t-pulse,amp=score.voice[i]*Math.exp(-5.3*age);
      b.root.position.set(px,h,pz);
      b.water.visible=depth>0;
      b.water.position.y=waterline(i,depth);
      const edge=radius[i]*reachOfWater(depth);
      b.water.scale.set(edge,1,edge);
      u.seat.value.set(px,h,pz);
      u.span.value=edge;
      u.time.value=still?0:t;u.touch.value=amp;
      u.age.value=still?1:age;
      u.feed.value=still?0:smooth(.91,1,weight);
      u.dim.value=shade;
      u.call.value=i===call?(still?.873:.63+.363*Math.cos(t*4.186)):0;
      u.ready.value=depth>=marks[i]?1:0;
      place.under.value[i].set(px,pz,1-hop*3.94,u.call.value+.84*amp);
      if(weight>.51){
        const off=Math.hypot(px,pz)/radius[i];
        // Catch on the lip on the way in, then lower the end of the
        // stream to the level of the rising free surface.
        if(off<1.04){
          const inner=mix(b.water.position.y,lip(i),smooth(.59,.926,off));
          end=mix(well,h+inner+.001,1-smooth(.957,1.04,off));
        }
      }
    }
    this.root.updateMatrixWorld(true);
    const p=this.source;
    this.studio.rainBowl.set(p.x,p.y,p.z,end+this.root.position.y);
  }
}

export class RainWindow{
  readonly wheels=createPrayerWheelBank();
  readonly aim=new T.Vector3();
  readonly id="cups";
  readonly inside=false;
  readonly quiet=false;
  readonly targets=frames();
  readonly positions=frames();
  readonly score:WaterMusic;
  readonly point=new T.Vector3();
  revision=0;
  focus=0;
  call=-1;
  yaw=0;
  pitch=0;
  private rx=0;
  private ry=0;
  constructor(readonly bench:OuStand,readonly reduced:boolean,public season:Season,sound?:Sound,zone?:ZoneId){
    this.score=new WaterMusic(reduced,sound);
    this.goto(Math.max(0,airs.findIndex(air=>air.zone===zone)));
  }
  get chapter(){return {light:this.score.air.light,sky:"rain" as const}}
  goto(index:number){
    if(!Number.isInteger(index)||index<0||index>=airs.length||this.score.lift)return;
    this.score.index=index;this.revision++;
    const air=this.score.air;
    this.bench.arrive(air.x,air.z);
    this.rx=this.ry=this.yaw=this.pitch=0;
  }
  advance(dt:number){
    this.score.step(dt);
    const lag=this.reduced?1:1-Math.exp(-14*dt);
    this.rx+=(this.yaw-this.rx)*lag;
    this.ry+=(this.pitch-this.ry)*lag;
  }
  apply(view:T.PerspectiveCamera){
    const bench=this.bench;
    bench.frame(this.score,this.call);
    const p=bench.root.position;
    const low=view.aspect>1&&typeof innerHeight==="number"&&innerHeight<600;
    const h=(bench.source.y+.256)*.5-(view.aspect<.86?.07:low?.218:.118);
    this.aim.set(p.x,h,p.z+.209);
    const r=1.837*Math.cos(this.ry);
    view.position.set(p.x+r*Math.sin(this.rx),1.69+.45*(bench.source.y-.88)+1.4*Math.sin(this.ry),p.z+.209+r*Math.cos(this.rx));
    view.near=.038;view.lookAt(this.aim);
    const eyes=view.position.distanceTo(this.aim);
    const field=Math.max(low?2.193:1.93,2.351/view.aspect);
    view.fov=T.MathUtils.clamp(360/Math.PI*Math.atan(.5*field/eyes),18,113);
    view.updateProjectionMatrix();view.updateMatrixWorld(true);
    for(let i=0;i<5;i++){
      const b=base(i);
      this.targets[i].set(b.x,bowlY+lip(i)*.78,b.z).add(p).project(view);
      this.positions[i].copy(bench.bowls[i].root.position).add(p);
      this.positions[i].y+=lip(i)*.78;
      this.positions[i].project(view);
    }
    this.point.copy(p);this.point.y+=.397;this.point.project(view);
  }
  pose(cast:readonly {rig:{group:T.Object3D}}[]){
    for(const n of cast)n.rig.group.visible=false;
  }
}
