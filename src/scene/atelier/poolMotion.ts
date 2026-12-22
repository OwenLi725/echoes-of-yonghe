import * as T from "three";
import {Studio,Model} from "./studio";
import {cash} from "./basin";
import {cast,FLIGHT,flight,SEAT,type Toss} from "../../rituals/water";
import {WISHPOND_COVE as c} from "../../world/worldLayout";
import {smooth} from "./carver";
import {WATER_LEVEL} from "../../world/shoal";

type Flying={mesh:T.Mesh,plan:Toss,t:number};
const pi=Math.PI;
export function poolMotion(studio:Studio){
  const {track,root}=studio;
  const coin=track(cash(new Model()).geometry());
  const coins=studio.workshop.material();
  const trail: Flying[]=[];
  const deposits:T.Mesh[]=[];
  const granule=track(new T.IcosahedronGeometry(.022,1));
  const pick=(color:string)=>track(new T.MeshBasicMaterial({color}));
  const food=track(new T.InstancedMesh(granule,pick("#fdc05a"),22));
  const sparks=track(new T.InstancedMesh(granule,pick("#ffef9d"),21));
  const helper=track(new T.InstancedMesh(granule,pick("#ffe0a1"),19));
  const marker=track(new T.TorusGeometry(.218,.014,6,40).rotateX(-pi/2));
  const ring=new T.Mesh(marker,pick("#fff8bf"));
  const actor=new T.Object3D();
  for(const mesh of [sparks,food,helper,ring]){
    mesh.visible=false;
    mesh.frustumCulled=false;
    root.add(mesh);
  }
  const landing=new T.Vector3();
  let serial=0,burstTime=0;
  let feeding={x:0,z:0,t:0};

  function launch(dx:number,power:number,fixed?:boolean){
    if(trail.length>=10)return false;
    const plan=cast(dx,power,fixed);
    const body=new T.Mesh(coin,coins);
    body.name="Flight / square eye";
    body.position.set(plan.sx,1.057,11.096);
    body.scale.setScalar(.128);
    root.add(body);
    trail.push({mesh:body,plan,t:0});
    return true;
  }
  function aim(dx:number,power:number){
    const plan=cast(dx,power);
    ring.visible=helper.visible=true;
    ring.position.set(plan.x,plan.hit?SEAT+.064:.081,plan.z);
    ring.material.color.set(plan.hit?"#fffbd7":"#ff9d62");
    helper.material.color.set(plan.hit?"#fff3b9":"#ffb688");
    for(let i=0;i<helper.count;i++){
      const span=i/(helper.count-1);
      const p=flight(plan,span);
      actor.position.set(p.x,p.y,p.z);
      actor.scale.setScalar(.681+span*.436);
      actor.updateMatrix();
      helper.setMatrixAt(i,actor.matrix);
    }
    helper.instanceMatrix.needsUpdate=true;
  }
  function cancel(){ring.visible=helper.visible=false}
  function feed(x:number,z:number){
    feeding={x,z,t:0};
    food.visible=true;
  }
  function impact(mesh:T.Mesh,plan:Toss){
    serial++;
    const phi=serial*2.421;
    const d=.146+.284*Math.sin(1.79*serial)**2;
    const px=plan.x*.637+.363*(c.centerX+d*Math.sin(phi));
    const pz=plan.z*.637+.363*(c.centerZ+d*Math.cos(phi));
    mesh.position.set(px,SEAT+.014+(serial%5)*.0076,pz);
    mesh.rotation.set(.024*Math.cos(phi),phi,.077*Math.sin(phi));
    mesh.scale.setScalar(.107);
    deposits.push(mesh);
    if(deposits.length>8)root.remove(deposits.shift()!);
    landing.set(plan.x,SEAT+.061,plan.z);
    sparks.visible=true;
    burstTime=0;
  }
  function step(dt:number,reduced:boolean,land:(a:Toss)=>void,ripple:(x:number,z:number,w:number)=>void){
    for(let i=trail.length-1;i>=0;i--){
      const item=trail[i],p=item.plan,m=item.mesh;
      item.t=Math.min(1,item.t+dt/FLIGHT);
      const u=item.t;
      const point=flight(p,u);
      m.position.set(point.x,point.y,point.z);
      m.rotation.x=-pi*(1-u)*(reduced?.28:3.34);
      m.rotation.z=.614*Math.sin(u*4*pi);
      m.rotation.y=-u*3.616;
      if(u<1)continue;
      trail.splice(i,1);
      if(p.hit)impact(m,p);
      else root.remove(m);
      land(p);
    }
    if(sparks.visible){
      const t=burstTime+=dt;
      for(let i=0;i<sparks.count;i++){
        const angle=i*2.287;
        const d=t*(.634+.233*Math.sin(angle*8));
        const y=t*((reduced?1.79:3.01)+.741*Math.cos(angle*3)-3.42*t);
        actor.position.set(landing.x+d*Math.sin(angle),landing.y+y,landing.z+d*Math.cos(angle));
        actor.scale.setScalar(.83*(1-smooth(.482,.981,t)));
        actor.scale.y*=1.485;
        actor.updateMatrix();
        sparks.setMatrixAt(i,actor.matrix);
      }
      sparks.visible=t<.98;
      sparks.instanceMatrix.needsUpdate=true;
    }
    if(food.visible){
      const t=feeding.t+=dt;
      for(let i=0;i<food.count;i++){
        const a=i*2.4,d=.446*Math.sqrt((i+.01)/food.count),span=.47+.206*(i%5)/5;
        const u=Math.min(1,t/span),dwell=t-span;
        const x=feeding.x+d*Math.sin(a)*(.714+.286*u);
        const z=feeding.z+d*Math.cos(a)-(1-u)*1.68;
        const y=WATER_LEVEL+(1-u)*(1.402+u*.849)+.005*Math.cos(a+t*1.114);
        const fade=1-smooth(1.53+(i%7)*.39,2.346+(i%7)*.39,dwell);
        actor.position.set(x,y,z);
        actor.scale.setScalar(fade*(.738+.521*Math.sin(a)**2));
        if(i%5===0&&dwell>=0&&dwell<dt)ripple(x,z,.322);
        actor.updateMatrix();
        food.setMatrixAt(i,actor.matrix);
      }
      food.instanceMatrix.needsUpdate=true;
      food.visible=t<5.47;
    }
  }
  return {launch,feed,step,aim,cancel};
}
