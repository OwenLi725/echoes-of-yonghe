import type {HumanAvatarRig} from "../avatarRig";
import {paving} from "../../world/footing";
import {stepLength} from "../../world/walk";
import type {Treads} from "./treads";

const radius=4.726,north=-11.63,south=-.453;
const length=south-north,turn=radius*Math.PI,side=length+turn,lap=2*side;
const pace=1.117;
export const gateWalkers=[
  {id:"pilgrim_zhou_court",lane:.656,start:10.235},
  {id:"lin_uncle",lane:-.656,start:9.947},
  {id:"novice_yuan",lane:-.19,start:3.47},
  {id:"north_path",lane:.25,start:20.13},
  {id:"monk_qingfeng_court",lane:.083,start:28.276}
] as const;
export const passageSeconds=lap/pace;

// Two return lanes both pass through a side door. The rim of each
// turn is longer than its inner rail. Let the outside walker take the
// extra steps, without applying the faster cadence to the straight.
export function throughDoors(index:number,t:number){
  const {start,lane}=gateWalkers[index];
  const r=radius+lane,curvePace=pace*r/radius;
  const time=Math.max(0,t),distance=start+time*pace;
  const n=Math.floor(distance/side);
  const position=distance-n*side,west=(n%2)===1;
  const straight=Math.min(length,position),arc=(position-straight)/radius;
  const x=(west?-1:1)*r*Math.cos(arc);
  const z=west?north+straight+r*Math.sin(arc):south-straight-r*Math.sin(arc);
  const yaw=(west?0:Math.PI)+arc;
  const phase=Math.PI*((n*length+straight)/stepLength(pace)+
    (n*Math.PI+arc)*r/stepLength(curvePace));
  return {x,z,yaw,phase,speed:arc>0?curvePace:pace};
}

type Traveller={def:{id:string};rig:HumanAvatarRig};
// This view only changes the display rigs. Keep the route clocks
// and actual positions of residents and visiting players independent.
export function homeward(cast:readonly Traveller[],t:number,dt:number,treads?:Treads){
  for(const [index,{id}] of gateWalkers.entries()){
    const who=cast.find(n=>n.def.id===id);
    if(!who)continue;
    const rig=who.rig,{x,z,yaw,phase,speed}=throughDoors(index,t);
    rig.group.visible=true;
    rig.group.position.set(x,paving(x,z),z);
    rig.group.rotation.y=yaw;
    rig.body.material.opacity=1;
    rig.frameHeight(158);rig.onPaving(treads);rig.stepSideways(0);
    rig.address(false);rig.exchange();rig.lookAtLevel(0);
    const reply=index===1?.54:0;
    const t0=(t+8.77-reply)%10;
    const nod=index<2&&t0<2.77?Math.sin(Math.PI*t0/2.77)**2:0;
    rig.glance(index===0?.37*nod:index===1?-.394*nod:0);
    rig.animate("walking",phase,t+index*.819,false,dt,speed);
  }
}
