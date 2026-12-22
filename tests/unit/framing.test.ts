import {describe,expect,it} from "vitest";
import {Box3,PerspectiveCamera,Raycaster,Vector2,Vector3,Vector4} from "three";
import {GreetingFrame} from "../../src/scene/atelier/greetingFrame";
import {WalkingPair} from "../../src/scene/atelier/walkingPair";
import {PaperLens} from "../../src/scene/atelier/paperLens";
import {CatchPose} from "../../src/scene/atelier/catchPose";
import {QualityRecovery} from "../../src/scene/firstFrames";
import {SanctuaryStage} from "../../src/scene/SanctuaryStage";
import {Stride} from "../../src/world/walk";
import {OpenWorldNavGrid,axialHeading} from "../../src/world/navGrid";
import {COMPOUND_CORNERS,CORNER_HALF,WORLD_STATIONS,WORLD_MIN_X,WORLD_MAX_X,WORLD_MIN_Z,WORLD_MAX_Z} from "../../src/world/worldLayout";
import {paving} from "../../src/world/footing";
import {glidingLens,lensLimit,PassingView,WalkingHorizon} from "../../src/world/sightline";
import {LENS_BLOCKERS} from "../../src/world/cameraPaths";

// Use the real camera and orbit methods without allocating a renderer.
function rig(w:number,h:number,coarse=false){
  const camera=new PerspectiveCamera(coarse?54:44,w/h,.25,260);
  const origin=new Vector3(),ndc=new Vector2(),ray=new Raycaster();
  const scene=Object.assign(Object.create(SanctuaryStage.prototype),{
    camera,recovery:new QualityRecovery(),crossing:new PassingView(),horizon:new WalkingHorizon(),npcs:[],peerSlots:[],
    viewpoint:{step(){},apply(){}},nightView:{},detail:{},observation:{},
    arch:{lights:{},studio:{workshop:{section:new Vector4()}}},
    catchPose:new CatchPose(),greeting:new GreetingFrame(),paperLens:new PaperLens(),pairLens:new WalkingPair(),
    callbacks:{},pondCamBlend:0,playerSpeed:0,playerYaw:Math.PI,
    playerRig:{mantleWidth:.83,robeHeight:1,group:{visible:true,position:origin},body:{material:{opacity:1}}},
    isCoarse:coarse,isMobile:w<=760,viewW:w,viewH:h,lowerRail:65,inPondMode:false,cameraDetached:false,
    lastPassage:1,pathQueue:[],guideView:null,reduceMotion:false
  });
  const pose=(x:number,z:number,yaw:number,pitch=.155,d=coarse?10.6:9.4)=>{
    scene.camTargetX=scene.playerX=x;scene.camTargetZ=scene.playerZ=z;
    scene.camTargetY=(scene.playerY=paving(x,z))+1.52;
    origin.set(x,scene.playerY,z);
    scene.setOrbit(yaw,pitch,d);
  };
  const cast=(u:number,v:number)=>{
    scene.pointRay(ndc.set(u,v),ray);
    return ray.ray;
  };
  return {scene,camera,origin,cast,pose};
}
const nav=new OpenWorldNavGrid();
describe("third-person framing",()=>{
  it("allows room for both shoes and the roof above a landscape phone's controls",()=>{
    const point=new Vector3(),hit=new Vector3();
    for(const [w,h,rail] of [[568,320,65],[640,360,65],[667,375,80],[844,390,80],[932,430,80]]){
      const {scene,pose,camera,origin,cast}=rig(w,h,true);
      scene.lowerRail=rail;
      let min=Infinity,top=Infinity,checked=0;
      for(const [x,z] of [[.21,46.6],[1.14,16.9],[.2,-23.4],[2.73,-5.49],[11.2,-19.36],[-.86,.9],[-.1,-137.3],[-21.3,9.12]]){
        for(let i=0;i<16;i++)for(const a of [.07,.168,.314,.412,.544,.915])for(const d of [4.8,5.3,6.32,8.8,10.6,13]){
          const yaw=i*Math.PI/8;
          pose(x,z,yaw,a,d);
          for(const j of [-.274,.274]){
            point.set(Math.sin(yaw)*j,-.021,Math.cos(yaw)*j).add(origin).project(camera);
            min=Math.min(min,(1+point.y)*h*.5-rail);
            point.set(Math.sin(yaw)*j,2.427,Math.cos(yaw)*j).add(origin).project(camera);
            top=Math.min(top,(1-point.y)*h*.5);
          }
          const ray=cast(.372,-.586);
          hit.copy(ray.direction).multiplyScalar(5).add(ray.origin).project(camera);
          if(Math.max(Math.abs(hit.x-.372),Math.abs(hit.y+.586))>1e-8)throw Error("bad landscape pick");
          checked++;
        }
      }
      expect(checked).toBe(4608);
      expect(min).toBeGreaterThan(9);
      expect(top).toBeGreaterThan(25);
      pose(0,46.6,0,.544,13);
      expect(camera.projectionMatrix.elements[9]).toBe(0);
    }
  });

  it("keeps a short step into and out of kneeling steady above a compact dock",()=>{
    for(const hz of [15,24,30,45,60,90,120,144]){
      const pair=new WalkingPair(),lens=new PerspectiveCamera(66,568/320,.12,280);
      const heel=new Vector3(0,-.027,.291);
      let prior=0,rate=0,lowest=Infinity,largest=0;
      for(let j=0;j<=2*hz;j++){
        const t=j/hz,spread=Math.min(1,Math.max(0,Math.min((t-.257)*5,(1.681-t)*5)));
        pair.restore(lens);
        lens.fov=66+12.6*spread;
        lens.position.set(0,2.72,2.26+spread*.27);
        lens.lookAt(0,1.411,0);
        lens.updateProjectionMatrix();lens.updateMatrixWorld(true);
        pair.advance(undefined,0,0,0,j?1/hz:0,false);
        pair.aboveDock(lens,0,0,0,320,65,1);
        const shift=lens.projectionMatrix.elements[9];
        lowest=Math.min(lowest,(1+heel.clone().project(lens).y)*160-65);
        if(j)rate=Math.max(rate,hz*Math.abs(shift-prior));
        largest=Math.max(largest,Math.abs(shift));
        prior=shift;
      }
      expect(lowest).toBeGreaterThan(7.5);
      expect(largest).toBeGreaterThan(.041);
      expect(rate).toBeLessThan(.322);
    }
  });

  it("keeps the visitor clear of the rail, the display tray and the rear door leaf",()=>{
    expect(nav.isWalkable(11.5,-22.08)).toBe(false);
    expect(nav.isWalkable(34,-16.45)).toBe(false);
    expect(nav.isWalkable(38.63,-10.63)).toBe(false);
    expect(nav.isWalkable(-20.5,8.4)).toBe(false);
    for(const s of [1,-1]){
      expect(nav.isWalkable(s*4.58,41)).toBe(false);
      expect(nav.isWalkable(s*2.49,-1)).toBe(false);
      expect(nav.isWalkable(s*2.49,0)).toBe(true);
      expect(nav.isWalkable(s*4.58,42.04)).toBe(true);
      expect(nav.isWalkable(s*2.73,-5.49)).toBe(false);
      expect(nav.isWalkable(s*4.45,-5.49)).toBe(true);
    }
    for(const [x,z] of [[11.2,-19.36],[34,-14.8],[38.5,-8.5],[-20.5,9.4]]){
      expect(nav.isWalkable(x,z)).toBe(true);
    }
  });
  it("walks both rows of the pond bank without putting a shoulder inside a corner pier",()=>{
    for(const z of [9.01,9.99,10.01,10.99]){
      expect(nav.hasLineOfSight(-25.83,z,-15.18,z)).toBe(true);
    }
    const {origin,pose,camera}=rig(1152,735);
    const shoulder=new Vector3(),near=new Vector3(),edge=new Vector3(),ray=new Raycaster().ray;
    for(const [x,z] of COMPOUND_CORNERS){
      const r=CORNER_HALF;
      const pier=new Box3(new Vector3(x-r,0,z-r),new Vector3(x+r,4.1,z+r));
      let approaches=0;
      for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
        const u=x+i*.2498,v=z+j*.2498;
        if(!nav.isWalkable(u,v))continue;
        if(Math.max(Math.abs(u-x),Math.abs(v-z))<r+.83)throw Error("footing "+[u,v]);
        if((i+j)%3!==0)continue;
        approaches++;
        for(let a=0;a<32;a++){
          pose(u,v,a*Math.PI/16,.281,6.61);
          edge.setFromMatrixColumn(camera.matrixWorld,0);
          for(const side of [-.324,0,.324])for(const height of [.2,.992,1.656]){
            shoulder.copy(origin).addScaledVector(edge,side);
            shoulder.y+=height;
            ray.origin.copy(camera.position);
            ray.direction.subVectors(shoulder,ray.origin).normalize();
            if(ray.intersectBox(pier,near)&&near.distanceToSquared(ray.origin)<shoulder.distanceToSquared(ray.origin)
              &&near.project(camera).z> -1)throw Error("pier in front of walker "+[u,v,a,height,side]);
          }
        }
      }
      expect(approaches).toBeGreaterThan(8);
    }
  });
  it("clears the entire relief and retains all four picking rays along either bank",()=>{
    const p=new Vector3(),q=new Vector3();
    let steered=0;
    for(const [w,h] of [[1152,735],[391,844],[844,391],[2560,810]]){
      const {pose,camera,cast,scene}=rig(w,h,w<900);
      const section=new Vector4(0,0,1,0);
      scene.arch.studio.workshop.section=section;
      for(const sign of [-1,1])for(const z of [9.006,9.358,10.048]){
        const x=sign*19.36;
        for(const t of [.108,.231,.586])for(let i=-37;i<=37;i++){
          pose(x,z,Math.PI+i*Math.PI/72,t,6.005);
          expect(camera.projectionMatrix.elements[2]).toBe(0);
          if(!section.x&&!section.y)continue;
          const dir=camera.getWorldDirection(p);
          for(const u of [-.997,.997])for(const v of [-.999,.999]){
            const ray=cast(u,v);
            const hit=ray.at(11,q).project(camera);
            if(ray.direction.dot(dir)<.18||Math.abs(hit.x-u)>1e-5||Math.abs(hit.y-v)>1e-5||
              ray.origin.distanceTo(camera.position)>=camera.far)
              throw Error("pick "+[w,h,sign,i,t,z,hit.x,hit.y]);
          }
          if(w/h>1.6||Math.abs(i)>6)continue;
          steered++;
          for(const dx of [-1,1])for(const h of [0,1.256,2.315]){
            p.set(x+dx*1.614,h,8.047).project(camera);
            if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z>=-1&&p.z<=1&&
              (section.w<.999||section.x*(x+dx*1.614)+section.y*8.047+section.z>=0))
              throw Error("sliver "+[w,h,sign,z,i,t,p.z]);
          }
        }
      }
    }
    expect(steered).toBeGreaterThan(330);
  });
  it("uses the face of the return when the walker is in line with a wall ending",()=>{
    const {scene,camera,pose}=rig(1152,735);
    const section=new Vector4(0,0,1,0),point=new Vector3();
    scene.arch.studio.workshop.section=section;
    for(const side of [-1,1])for(const end of [21.132,21.991,22.013,22.425,22.711]){
      for(const angle of [111,115,121,141,155,168,174]){
        pose(end*side,9.045,-side*angle*Math.PI/180,.284,6.411);
        for(const x of [21.075,21.925,22.125])for(const z of [7.925,8.125]){
          point.set(x*side,1.15,z).project(camera);
          if(point.z< -1||point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1)continue;
          if(section.w<.999||section.x*x*side+section.y*z+section.z>=0)
            throw Error("return "+[side,end,angle,x,z,section.toArray()]);
        }
      }
    }
  });
  it("connects every open tile to the entrance and all the stops to one another",()=>{
    const key=(x:number,z:number)=>x+z*512;
    const visited=new Set<number>();
    const open=[[.5,47.5]];
    visited.add(key(.5,47.5));
    for(let i=0;i<open.length;i++){
      const [x,z]=open[i];
      for(const [u,v] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
        if(!nav.isWalkable(u,v)||visited.has(key(u,v)))continue;
        visited.add(key(u,v));open.push([u,v]);
      }
    }
    for(let x=WORLD_MIN_X+.5;x<WORLD_MAX_X;x++)for(let z=WORLD_MIN_Z+.5;z<WORLD_MAX_Z;z++){
      if(nav.isWalkable(x,z)&&!visited.has(key(x,z)))throw Error("isolated "+[x,z]);
    }
    expect(visited.size).toBeGreaterThan(13000);
    for(const a of WORLD_STATIONS)for(const b of WORLD_STATIONS){
      if(a===b)continue;
      expect(nav.isWalkable(b.x,b.z),b.id).toBe(true);
      const path=nav.findPath(a.x,a.z,b.x,b.z);
      const goal=path.at(-1);
      if(!goal||Math.hypot(goal.x-b.x,goal.z-b.z)>.01)throw Error([a.id,b.id].join(" -> "));
    }
  });
  it("anticipates a corner without allowing a wall through the lens",()=>{
    const wall=[[.92,1.7,.21,.24]] as const;
    let last=0,jump=0;
    for(let i=0;i<4096;i++){
      const dx=Math.sin(i*Math.PI/2048),dz=Math.cos(i*Math.PI/2048);
      const args=[9.4,0,1.52,0,dx,.041,dz] as const;
      const d=glidingLens(wall,...args);
      if(i)jump=Math.max(jump,Math.abs(d-last));
      last=d;
      if(d>lensLimit(wall,...args)+.011)throw Error("camera beyond the post");
    }
    expect(jump).toBeLessThan(.074);
    // The long central approaches remain free of artificial zoom.
    for(const [x,z] of [[0,31.74],[17.76,-55.6],[-17.76,-55.6],[0,-72.34]]){
      const limit=glidingLens(LENS_BLOCKERS,9.4,x,1.52+paving(x,z),z,0,.041,.988);
      expect(limit).toBeCloseTo(9.4);
    }
  });
  it("keeps the walker clear of the carved posts during a turn on the main stairs",()=>{
    const point=new Vector3(),hit=new Vector3();
    const [south,north]=[-24.2,-27.332],step=(north-south)/3;
    let tested=0;
    for(const [w,h] of [[1120,680],[391,844],[568,320]]){
      const {pose,camera,origin,cast}=rig(w,h,w<900);
      for(const s of [-1,1])for(let n=0;n<4;n++){
        const px=s*5.6,pz=south+n*step;
        // The widest horizontal section of the lotus moulding is
        // approximately one metre above the base of its upright.
        const top=.144+(south-pz)*1.15/3.8+1.063*1.16;
        const post=new Box3(new Vector3(px-.16,0,pz-.16),new Vector3(px+.16,top,pz+.16));
        for(const x of [-.54,0,1.16,1.58,2.025,2.49,3.54,4.58]){
          for(let j=0;j<=16;j++){
            const z=-28+j*.25;
            if(!nav.isWalkable(x*s,z))continue;
            const face=Math.atan2(px-x*s,pz-z);
            for(const bias of [-.02,0,.02])for(const tilt of [.07,.155,.254,.39]){
              pose(x*s,z,face+bias,tilt,9.4);
              point.copy(origin);point.y+=1.59;
              const depth=point.distanceToSquared(camera.position);
              point.project(camera);
              const ray=cast(point.x,point.y);
              if(ray.intersectBox(post,hit)&&hit.distanceToSquared(ray.origin)<depth)
                throw Error("stone obscures a face at "+[w,x*s,z,n,face,bias,tilt]);
              tested++;
            }
          }
        }
      }
    }
    expect(tested).toBeGreaterThan(30000);
  });
  it("fits the crown and feet and projects clicks forwards on both sides of a door",()=>{
    const eye=new Vector3(),pt=new Vector3();
    let cuts=0,visits=0;
    for(const [w,h] of [[1280,740],[391,844],[844,391]]){
      const {scene,camera,origin,pose,cast}=rig(w,h,w<940);
      for(const station of WORLD_STATIONS)for(const dx of [0,-1.7,1.7])for(const dz of [0,-1,1.3]){
        const x=station.x+dx,z=station.z+dz;
        if(!nav.isWalkable(x,z))continue;
        for(const [tilt,d] of [[.07,4.8],[.155,9.4],[.92,17.6]])for(let i=0;i<24;i++){
          pose(x,z,i*Math.PI/12,tilt,d);
          const f=scene.cameraFrame();
          const head=pt.copy(origin);head.y+=2.088;head.project(camera);
          if(!Number.isFinite(f.center+head.y)||head.y>1||f.bottom< -1||Math.abs(f.center)>.96||
              !f.present||camera.position.distanceToSquared(origin)<4.538)
            throw Error("framing "+[x,z,i,tilt,d]);
          visits++;
          if(!scene.cutBack)continue;
          cuts++;
          camera.getWorldDirection(eye);
          for(const side of [1,-1]){
            const ray=cast(.952*side,-.997*side);
            const projected=ray.at(1.96,pt).project(camera);
            if(ray.direction.dot(eye)<.235||Math.abs(projected.x-.952*side)>1e-6||
              Math.abs(projected.y+.997*side)>1e-6)throw Error("pick "+[x,z,i,tilt,d]);
          }
          pt.copy(origin);pt.y+=1.64;
          const depth=pt.project(camera).z;
          if(depth< -1||depth>1)throw Error("near plane above the shoulders");
        }
      }
      pose(0,47.5,0);
      expect(camera.projectionMatrix.elements[6]).toBe(0);
      expect(camera.near).toBe(.25);
    }
    expect(cuts).toBeGreaterThan(1800);
    expect(visits).toBeGreaterThan(30000);
  });
  it("separates the crest of the cap and the seated faces through the central approaches",()=>{
    const line=new Vector3();
    const halls=[
      [14.5,-1.5,-4.234,3.407,.357],
      [-15,-39,-43.06,5.867,.52],
      [-54,-73,-77.07,4.438,.372],
      [-92,-110,-114.6,7.19,.74]
    ];
    for(const [w,h] of [[1120,680],[391,844]]){
      const {pose,origin,camera}=rig(w,h,w<600);
      let count=0,least=1,jump=0;
      for(const [start,end,depth,height,r] of halls)for(const d of [5,9.4,14]){
        let previous=0;
        for(let z=start;z>=end;z-=.25){
          if(!nav.isWalkable(0,z)){previous=0;continue}
          pose(0,z,0,.155,d);
          const cap=line.set(0,origin.y+2.057,z).project(camera).y;
          const foot=line.copy(origin).project(camera).y;
          const chin=line.set(0,height-r,depth).project(camera).y;
          const brow=line.set(0,height+r,depth).project(camera).y;
          if(foot<-.818||brow>.928)throw Error("outside safe area "+[w,d,z,foot,brow]);
          least=Math.min(least,(chin-cap)/2);
          if(previous)jump=Math.max(jump,Math.abs(previous-camera.fov));
          previous=camera.fov;
          count++;
        }
      }
      expect(count).toBeGreaterThan(900);
      expect(least).toBeGreaterThan(.019);
      expect(jump).toBeLessThan(2.15);
    }
  });
  it("crosses the lintel at Wanfu before presenting the standing image",()=>{
    const line=new Vector3();
    for(const [w,h] of [[1120,680],[391,844],[844,391]]){
      const {pose,camera,origin}=rig(w,h,w<950);
      for(const d of [4.8,9.4,14,21])for(const z of [-152.79,-153.81,-154.5,-155]){
        pose(0,z,0,.155,d);
        expect(camera.position.z).toBeLessThan(-149.786);
        const crown=line.set(0,20.629,-160).project(camera).y;
        const eye=line.set(0,17.73,-160).project(camera).y;
        const cap=line.set(0,origin.y+2.057,z).project(camera).y;
        expect(crown).toBeLessThan(.91);
        expect(eye).toBeLessThan(.763);
        expect(eye-cap).toBeGreaterThan(.45);
        expect(line.copy(origin).project(camera).y).toBeGreaterThan(-.76);
      }
    }
  });
  it("picks a three-dimensional point on a walking paper and restores the dry frame",()=>{
    for(const [w,h] of [[320,568],[391,844],[844,390],[1260,734]]){
      const {scene,camera,cast,pose}=rig(w,h,w<900);
      const mark=new Vector3(.572,1.235,46.419);
      pose(0,46.66,-2.797,.168,4.8);
      const dry=camera.projectionMatrix.clone();
      for(let i=0;i<337;i++){
        scene.paperLens.advance(i<96,1/60,false);
        scene.paperLens.track(1/60,false,i<73,Math.PI+i*.094);
        pose(0,46.66,-2.797,.168,4.8);
        const point=mark.clone().project(camera);
        expect(cast(point.x,point.y).distanceToPoint(mark)).toBeLessThan(1e-8);
        if(w<500&&i===92)expect(camera.projectionMatrix.elements[0]).toBeLessThan(dry.elements[0]);
      }
      expect(camera.projectionMatrix.elements).toEqual(dry.elements);
    }
  });

  it("keeps a cat under a raised umbrella pickable from both sides and fully releases the frame",()=>{
    for(const [w,h] of [[320,568],[391,844],[844,390],[1260,734]]){
      const {scene,camera,cast,pose}=rig(w,h,w<900);
      const reset=()=>pose(0,46.6,0,.244,6.74);
      reset();
      const dry=camera.projectionMatrix.clone();
      for(const side of [-1,1]){
        const mark=new Vector3(1.047*side,.49,46.5);
        for(let i=0;i<196;i++){
          scene.pairLens.advance({x:1.324*side,z:46.5},0,46.6,0,1/60,false);
          scene.paperLens.advance(i>60,1/60,false);
          scene.paperLens.track(1/60,false,i<73,Math.PI+i*.094);
          reset();
          const point=mark.clone().project(camera);
          expect(cast(point.x,point.y).distanceToPoint(mark)).toBeLessThan(1e-8);
          if(i>48){
            expect(Math.abs(point.x)).toBeLessThan(.92);
            expect(Math.abs(point.y)).toBeLessThan(.9);
          }
        }
        scene.pairLens.advance(undefined,0,46.6,0,1/60,true);
        // Keep the rain margin through a brief shelter, then verify
        // the independent release of the paper framing as well.
        for(let i=0;i<150;i++){
          scene.paperLens.advance(false,1/60,true);
          reset();
          if(!i&&w<500)expect(camera.projectionMatrix.elements[0]).toBeLessThan(dry.elements[0]);
        }
        expect(camera.projectionMatrix.elements).toEqual(dry.elements);
      }
    }
  });

  it("applies wheel inertia proportionally and eases button zoom along the same orbit",()=>{
    const {scene,pose}=rig(1280,740);
    pose(0,47.5,0,.155,10);
    scene.isDialogOpen=()=>false;
    const scroll=(deltaY:number,deltaMode=0)=>scene.handleWheel({preventDefault(){},deltaY,deltaMode});
    for(let i=0;i<20;i++)scroll(.25);
    expect(scene.targetCamDist).toBeCloseTo(10+.0575,4);
    expect(scene.camDist).toBe(10);
    scroll(-5);scroll(-3,1);scroll(93);scroll(1,2);scroll(-100);
    scroll(Infinity);scroll(NaN);scroll(0);
    expect(scene.targetCamDist).toBeCloseTo(10,4);
    scene.desiredYaw=.8;
    scene.adjustZoom(-1.5);
    expect(scene.camDist).toBe(10);
    scene.updateCamera(1/60,true);
    expect(scene.camDist).toBeGreaterThan(9.75);
    expect(scene.camDist).toBeLessThan(10);
    expect(scene.desiredYaw).toBe(.8);
    scroll(-860);
    expect(scene.targetCamDist).toBeCloseTo(6.08);
    scene.reduceMotion=true;
    scene.adjustZoom(-100);
    scene.updateCamera(1/60,true);
    expect(scene.camDist).toBe(4.8);
    scene.inPondMode=true;
    scene.adjustZoom(100);
    expect(scene.targetCamDist).toBe(4.8);
  });
  it("does not rush up to a shoulder on the predicted path past a post",()=>{
    // A lateral dash south of the hall turns back before the pillar.
    // The projected obstruction is real but never enters the camera.
    for(const hz of [30,60,90,120,144]){
      const {scene,origin,pose}=rig(391,844,true);
      pose(0,-24.55,0,.178,9.4);
      const dt=1/hz;
      let speed=0,closest=Infinity,farthest=0;
      for(let i=1;i<=hz*2;i++){
        const t=i*dt;
        origin.x=scene.playerX=Math.max(0,2.4-6.32*Math.abs(t-.38));
        scene.playerSpeed=t<.76?6.32:0;
        const before=scene.effectiveCamDist;
        scene.updateCamera(dt,true);
        const length=scene.effectiveCamDist;
        speed=Math.max(speed,Math.abs(length-before)*hz);
        closest=Math.min(closest,length);
        farthest=Math.max(farthest,length);
      }
      expect(closest).toBeGreaterThan(7.43);
      expect(farthest).toBeGreaterThan(9.38);
      expect(speed).toBeLessThan(9.64);
      expect(speed).toBeGreaterThan(2);
      expect(scene.effectiveCamDist).toBeCloseTo(9.4,2);
    }
  });

  it("lowers the lens before a beam when backing past a visitor",()=>{
    for(const [w,h] of [[1260,734],[391,844],[844,391]])for(const hz of [30,60,120]){
      const {scene,camera,pose,origin}=rig(w,h,w<900);
      const dt=1/hz;
      // The walker slips to the right of the bronze on this route.
      pose(2.474,-17.6,0);
      const stride=new Stride();
      scene.npcs.push({x:3.37,z:-6.3},{x:5.86,z:-3.8});
      let peak=0,lift=0,feet=0;
      for(let f=0;f<=hz*4;f++){
        const [u,v]=axialHeading(origin.x,origin.z,0,4.12);
        const [vx,vz]=stride.step(u,v,dt);
        const {x,z}=nav.moveWithSlide(origin.x,origin.z,vx*dt,vz*dt);
        origin.x=scene.playerX=x;
        origin.z=scene.playerZ=z;
        origin.y=scene.playerY=paving(x,z);
        scene.playerSpeed=4.12;
        const before=camera.position.y;
        scene.updateCamera(dt,true);
        if(z< -10.52||z> -5.42)continue;
        peak=Math.max(peak,Math.abs(camera.position.y-before)*hz);
        lift=Math.max(lift,scene.crossing.level);
        feet=Math.min(feet,origin.clone().project(camera).y);
      }
      expect(lift).toBeGreaterThan(.48);
      expect(peak).toBeLessThan(7.5);
      expect(feet).toBeGreaterThan(-.985);
    }
  });

  it("avoids abrupt jumps on a complete orbit at real doorways and desks",()=>{
    const {scene,camera,pose}=rig(1280,740);
    const last=new Vector3(),to=new Vector3(),before=new Vector3();
    let jump=0,turn=0;
    for(const spot of WORLD_STATIONS){
      if(!nav.isWalkable(spot.x,spot.z))continue;
      pose(spot.x,spot.z,0);
      for(let i=0;i<=360;i++){
        last.copy(camera.position);camera.getWorldDirection(before);
        scene.desiredYaw=i*Math.PI/180;
        scene.updateCamera(1/60,true);
        jump=Math.max(jump,last.distanceTo(camera.position));
        turn=Math.max(turn,before.angleTo(camera.getWorldDirection(to)));
      }
    }
    // Sampling an unprojected orbit always returns zero movement.
    expect(jump).toBeGreaterThan(.1);
    expect(turn).toBeGreaterThan(.015);
    expect(jump).toBeLessThan(.45);
    expect(turn).toBeLessThan(.098);
  });
});
