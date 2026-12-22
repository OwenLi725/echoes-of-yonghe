import * as T from 'three';
import {Model,Studio,white,gold,blue,jade} from "./studio";
import {finish as F} from "./patina";
import {tau,type P} from "./carver";

type Pendant="red"|"ivory"|"bell"|"jade";
type Pose=[number,number,number,number];

function lantern(g:Model,red:boolean){
  const tone=red?"#da3020":"#eece8e";
  const height=red?.414:.511;
  const radius=red?.421:.325;
  const sides=red?12:8;
  g.shaft(F.gilded,[0,0,0],[0,-.317,0],.016,gold,6);
  g.place([0,-.299-height,0],0,()=>{
    g.patch(sides*(g.simple?2:4),g.simple?6:10,white,red?F.silkLight:F.riceLight,(u,v)=>{
      const a=tau*u,b=(v-.5)*2.25;
      const r=radius*Math.cos(b)*(1-.05*Math.cos(a*sides));
      return [r*Math.sin(a),height*Math.sin(b),r*Math.cos(a),.9-.08*Math.cos(a*sides)]
    },true);
    if(!g.simple)for(let i=0;i<sides;i++){
      const a=tau*i/sides,X=Math.sin(a)*radius*.958,Z=Math.cos(a)*radius*.958;
      g.line(gold,Array.from({length:11},(_,k):P=>{
        const b=(k/10-.5)*2.25;
        return [X*Math.cos(b),height*Math.sin(b),Z*Math.cos(b)];
      }),.0085,F.gilded,4);
    }
    for(const side of [-1,1]){
      const y=height*.89*side;
      g.drum(F.gilded,[0,y,0],radius*.51,.056,gold,16);
      g.drum(F.painted,[0,y+side*.05,0],radius*.445,.061,red?jade:blue,16);
      g.drum(F.gilded,[0,y+side*.092,0],radius*.45,.027,gold,16);
    }
    const foot=-height*.89-.119;
    g.turned(F.gilded,[0,foot,0],[[-.165,.061],[-.115,.094],[-.074,.053],[-.055,.079],[0,.116]],gold,12);
    g.loft(tone,[[foot-.616,.011,.01],[foot-.614,.099,.099],[foot-.31,.081,.081],[foot-.164,.057,.057]],F.painted,36,.11);
    g.drum(F.gilded,[0,foot-.225,0],.069,.025,gold,12);
  });
}

function chime(g:Model,precious:boolean){
  const skin=precious?F.gilded:F.bronze;
  g.torus(skin,[0,-.093,0],.087,.022,gold,true,12,5);
  g.shaft(skin,[0,0,0],[0,-.253,0],.017,gold,6);
  g.turned(skin,[0,0,0],[[-.662,.271],[-.652,.29],[-.626,.288],[-.591,.254],[-.536,.214],[-.382,.193],
    [-.297,.174],[-.258,.121],[-.226,.069],[-.219,.003]],white,20);
  g.drum(F.gilded,[0,-.332,0],.192,.021,gold,16);
  g.drum(F.gilded,[0,-.572,0],.248,.022,gold,16);
  if(!g.simple)for(let j=0;j<8;j++)g.dome(gold,[.197*Math.sin(j*Math.PI/4),-.44,.197*Math.cos(j*Math.PI/4)],[.032,.037,.032],F.gilded,6,4);
  g.dome(gold,[0,-.635,0],[.053,.083,.053],F.gilded,10,6);
  g.shaft(F.gilded,[0,-.57,0],[0,-.961,0],.012,gold,6);
  // A leaf at the end of the clapper catches the wind.
  g.patch(4,4,precious?"#c84830":"#319589",F.painted,(u,v)=>{
    const x=(2*u-1)*(.01+.096*Math.sin(v*Math.PI));
    return [x,-1.17+.251*v,-.037*Math.cos(u*Math.PI),.7+.29*v]
  });
}

// Keep suspension, wind and distance decisions local to each eave. Pack
// the matching rows together only once the lens is known. An upper
// gallery can be hidden without taking the lights in the yard with it.
type Row={
  x:number,z:number,r2:number,poses:Pose[],phases:number[],transforms:Float32Array,
  bounds:T.Sphere,near:boolean,open:boolean
};
type Rail={parent:T.Object3D,type:Pendant,rows:Row[]};
const rails=new WeakMap<Studio,Rail[]>();
export function hanging(studio:Studio,type:Pendant,poses:Pose[],range=62,parent:T.Object3D=studio.root){
  if(!poses.length)return;
  let all=rails.get(studio);
  if(!all)rails.set(studio,all=[]);
  let rail=all.find(g=>g.type===type&&g.parent===parent);
  if(!rail)all.push(rail={type,parent,rows:[]});
  const x=poses.reduce((x,p)=>x+p[0]/poses.length,0),z=poses.reduce((z,p)=>z+p[2]/poses.length,0);
  rail.rows.push({x,z,r2:range*range,poses,phases:poses.map(([x,,z])=>.181*x-.116*z),
    transforms:new Float32Array(16*poses.length),bounds:new T.Sphere(),near:true,open:true});
}

export function hangPendants(studio:Studio){
  for(const rail of rails.get(studio)??[])hangRail(studio,rail);
  rails.delete(studio);
}

function hangRail(studio:Studio,{type,parent,rows}:Rail){
  const make=(g:Model)=>{
    if(type==="red"||type==="ivory")lantern(g,type==="red");
    else chime(g,type==="jade");
  };
  const full=studio.shape("Hanging "+type,make);
  const small=studio.shape("Distant hanging "+type,make,true);
  const pose=new T.Object3D(),bell=type==="bell"||type==="jade";
  function swing({poses,phases,transforms}:Row,t:number,wind:number){
    const air=(bell?.107:.046)*wind;
    for(let i=0;i<poses.length;i++){
      const [x,y,z,s]=poses[i],p=phases[i];
      pose.position.set(x,y,z);pose.scale.setScalar(s);
      pose.rotation.set(air*Math.sin(t*1.65+p),p*.418+air*Math.sin(t+p),
        air*(.52+.82*Math.sin(t*.91+p)+.37*Math.sin((bell?4.3:2.2)*t-p*2)));
      pose.updateMatrix();
      pose.matrix.toArray(transforms,16*i);
    }
  }
  if(!full.boundingSphere)full.computeBoundingSphere();
  const view=new T.Sphere(),span=new T.Sphere(),m=new T.Matrix4();
  let total=0;
  for(const row of rows){
    swing(row,0,0);
    for(let i=0;i<row.poses.length;i++){
      m.fromArray(row.transforms,16*i);
      row.bounds.union(view.copy(full.boundingSphere!).applyMatrix4(m));
    }
    row.bounds.radius+=.48;
    span.union(row.bounds);
    total+=row.poses.length;
  }
  for(const near of [true,false]){
    const batch=studio.track(new T.InstancedMesh(near?full:small,studio.workshop.pendant,total));
    batch.name="Palace "+type;
    batch.boundingSphere=span.clone();
    batch.receiveShadow=true;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.intersectsFrustum=f=>{
      let count=0;
      for(const row of rows){
        if(!row.open||row.near!==near||!f.intersectsSphere(view.copy(row.bounds).applyMatrix4(batch.matrixWorld)))continue;
        batch.instanceMatrix.array.set(row.transforms,16*count);
        count+=row.poses.length;
      }
      batch.count=count;
      if(count)batch.instanceMatrix.needsUpdate=true;
      return count>0;
    };
    parent.add(batch);
  }
  studio.onMove((time,air,px,pz)=>{
    for(const row of rows){
      row.open=(row.x-px)**2+(row.z-pz)**2<row.r2;
      if(!row.open)continue;
      let d=Infinity;
      for(const [x,,z] of row.poses)d=Math.min(d,(px-x)**2+(pz-z)**2);
      if(d<16**2)row.near=true;
      if(d>19**2)row.near=false;
      swing(row,time,air);
    }
  });
}
