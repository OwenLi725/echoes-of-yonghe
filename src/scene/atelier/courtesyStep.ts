import {Quaternion,Vector3,type Bone,type Vector4} from "three";
import type {Courtesy} from "../../world/courtesy";
import {mix,sat,smooth} from "./carver";
import {fitLeg} from "./foothold";

export type PlantingTurn=Pick<Courtesy,"age"|"end"|"progress"|"sweep">;

const vertical=new Vector3(0,1,0);
const goal=new Vector3(),from=new Vector3(),toward=new Quaternion(),rotation=new Quaternion();

// Each foot has its own bearing. The shoe resting on the ground keeps
// that bearing and position while the other one takes the next step.
export const planting=(turn:PlantingTurn,walk:number)=>
  smooth(0,.172,Math.min(turn.age,turn.end-turn.age))*(1-smooth(0,.79,walk));

export function courtesyStep(turn:PlantingTurn,s:number,walk:number){
  const arc=turn.sweep,t=turn.progress,mag=Math.abs(arc);
  const w=planting(turn,walk);
  if(!w)return;
  const n=2*Math.max(1,Math.ceil(mag/1.316));
  let facing=0,air=0;
  for(let i=s*arc>0?0:1;i<n;i+=2){
    const u=sat(n*t-i);
    if(u<=0)break;
    const target=i>=n-2?1:smooth(0,1,(i+1.482)/n);
    facing=mix(facing,target,smooth(0,1,u));
    air=Math.sin(Math.PI*u)**2;
  }
  const stride=smooth(.08,.727,mag),delta=(facing-smooth(0,1,t))*arc;
  const lift=.062*air*stride;
  // Over a stair, let the planted heel roll towards the ball of the foot
  // before the long front of the shoe can reach the opposite ankle.
  const limit=delta*s<0?.176:.475;
  const angle=w*limit*Math.tanh(delta/limit);
  return {w,delta,lift:lift*w,angle,pivot:t>0&&t<1,edge:smooth(0,.177,t)*(1-smooth(.823,1,t))*stride,dz:.039*s*(Math.cos(angle)-1)-.132*s*Math.sin(angle)};
}

export function plantTurn(thigh:Bone,knee:Bone,shoe:Bone,cloth:Vector4,scale:Vector3,s:number,
    step:NonNullable<ReturnType<typeof courtesyStep>>){
  const {w,lift,delta}=step;
  const pelvis=thigh.parent!;
  rotation.copy(pelvis.quaternion).invert();
  // Keep the pivot beneath the arch, allowing for the visitor's build.
  const z=.064*scale.z;
  goal.set(s*(.177+.428*lift)*scale.x,0,(.039*s+.064)*scale.z).applyAxisAngle(vertical,delta);
  const angle=delta+.108*s;
  const bias=Math.atan2(Math.sin(angle)*scale.z,Math.cos(angle)*scale.x);
  goal.x-=Math.sin(bias)*.064*scale.x;
  goal.z-=Math.cos(bias)*z;
  goal.divide(scale);
  goal.y=.1002+lift;
  goal.sub(pelvis.position).applyQuaternion(rotation).sub(thigh.position);
  toward.setFromAxisAngle(vertical,bias).premultiply(rotation);
  if(w<1){
    from.copy(shoe.position).applyQuaternion(knee.quaternion).add(knee.position).applyQuaternion(thigh.quaternion);
    goal.lerp(from,1-w);
    rotation.copy(thigh.quaternion).multiply(knee.quaternion).multiply(shoe.quaternion);
    toward.slerp(rotation,1-w);
  }
  fitLeg(thigh,knee,shoe,cloth,goal,toward);
}
