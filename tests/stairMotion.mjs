// Brake on a stair, turn for a garden portrait, face back and set off.
// With replies, test a greeting in the same spots and on level paving.
// Exercise actual acceleration and release. A still cannot reveal a foot
// jumping between two treads or a boot passing through its partner.
import {strict as assert} from "node:assert";
import {collectStone} from "./measuredFloor.mjs";
import {chromium} from "playwright";
const url=new URL(process.argv[2]??"http://127.0.0.1:5190/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const p=await browser.newPage({viewport:{width:1040,height:644},locale:"zh-CN"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.name));
  await collectStone(p,url);
  const avenues=process.argv.includes("avenues"),player=process.argv.includes("player")||avenues;
  assert(!player||!process.argv.includes("replies"));
  const checks=await p.evaluate(async ({hz,full,replies,player,avenues})=>{
    const {Courtesy}=await import("/src/world/courtesy.ts");
    const {HumanAvatarRig}=await import("/src/scene/atelier/walker.ts");
    const {CatchPose}=await import("/src/scene/atelier/catchPose.ts");
    const {createDefaultPublicLook}=await import("/src/state/avatarStudio.ts");
    const {OpenWorldNavGrid}=await import("/src/world/navGrid.ts");
    const {paving}=await import("/src/world/footing.ts");
    const {Stride,strideArc}=await import("/src/world/walk.ts");
    const grid=new OpenWorldNavGrid(),look=createDefaultPublicLook();
    const rig=new HumanAvatarRig(look),treads=window.stones,temp=rig.group.position.clone();
    const {measuredFloor}=await import("/tests/measuredFloor.mjs");
    const {get,bones,position,skinIndex,boneInverses}=await measuredFloor(rig);
    const centres=[temp.clone(),temp.clone()],history=centres.map(v=>v.clone());
    const curbs=[ [3.518,43.776],[-3.624,46.714],[3.77,-17.811],[-3.629,-13.972],
      [3.44,57.16],[-3.61,57.2],[15.999,-20.4],[21.5,-22.49],[-21.5,-25.855],
      [-27.04,-27.5],[3.62,-23.48],[-3.657,-22.976],[-3.67,-9.41],[3.403,28.2],
      [3.902,45.03],[-3.066,43.871],[3.81,-18.54],[-4.023,-18.441],
      [3.31,38.67],[-3.65,33.327],[3.753,47.165],[-3.646,35.807]
    ];
    const cases=avenues?curbs:[ [0,47.5],[0,-146.177],[-33,-47.71],[0,-28.073],
      [0,-145.15],[2.13,-25.73],[-33,-47.77],[-27.9,24.8],[0,-66.263],
      [0,-145.51],[-20.5,10.494],[2.267,-27.033],[34,-15.99],[20.372,-136.824],
      [0,-66.18],[0,5.291],[0,5.708],[0,5.971],[31.5,39.824],[-34.5,-35.223],
      [0,-28.171],[-30.49,25.89],[0,-103.01],[-29,25.90],[2.267,-25.4],[-33,-48.270]
    ];
    // Find a separating plane for all vertices of both leather shoes,
    // including the widest part of the welt. Reuse local coordinates.
    const boots=[13,16].map(k=>{
      const points=[];
      for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===k&&position.getY(i)<.209){
        const p=temp.fromBufferAttribute(position,i).applyMatrix4(boneInverses[k]);
        points.push(p.x,p.y,p.z);
      }
      return points;
    });
    function separation(yaw){
      let best=-1;
      const A=bones[13].matrixWorld.elements,B=bones[16].matrixWorld.elements;
      const lower=(shoe,m,x,y,z)=>{
        const u=x*m[0]+y*m[1]+z*m[2],v=x*m[4]+y*m[5]+z*m[6],w=x*m[8]+y*m[9]+z*m[10];
        let d=1;
        for(let i=0;i<shoe.length;i+=3)d=Math.min(d,u*shoe[i]+v*shoe[i+1]+w*shoe[i+2]);
        return d+x*m[12]+y*m[13]+z*m[14];
      };
      for(let i=0;i<=24;i++)for(let j=0;j<=16;j++){
        const angle=yaw+.102*Math.ceil(i/2)*(i%2===1?-1:1);
        const slope=.136*Math.ceil(j/2)*(j%2===1?-1:1);
        const x=Math.cos(angle)*Math.cos(slope),z=-Math.sin(angle)*Math.cos(slope),y=Math.sin(slope);
        best=Math.max(best,lower(boots[0],A,x,y,z)+lower(boots[1],B,-x,-y,-z));
        if(best>.009)return best;
      }
      return best;
    }
    const dt=1/hz,steps={},q=bones[13].quaternion.clone(),prior=[q.clone(),q.clone()];
    const marks=[17,46,141,192,275,298,311].map(n=>Math.round(n*hz/60));
    for(const body of ["balanced","slim","petite","tall"]){
      rig.applyLook({...look,body});
      for(const [x,z] of cases)for(let j=0;j<16;j+=full?1:3){
        const face=j*Math.PI/8,sp=[1.32,2.61,4.12,6.32][Math.floor(j/2)%4],pose=new CatchPose();
        const arc=(j%4===0?-1:1)*[1.315,2.631,3.137,.924,2.339][j%5];
        const reply=replies?new Courtesy(face,face+arc,2.53,1.81+j*.41,j%3?"bowing":"greeting"):undefined;
        const [warm,open,hold,back,start,free,end]=reply?
          [17,21,21+60*Math.max(reply.begin+.932,reply.lead+reply.duration+.184),21+60*(reply.release-.044),
            25+60*reply.end,48+60*reply.end,61+60*reply.end].map(n=>Math.round(n*hz/60)):marks;
        const a=Math.sin(face),b=Math.cos(face),phase=(x+z*.213+j*1.78)*3.71;
        const stride=new Stride();
        stride.step(0,sp,dt,true);
        const plan=[];let move=0,theta=phase;
        for(let l=-warm;l<end;l++){
          const speed=stride.step(0,l<0||l>=start?sp:0,dt)[1];
          if(speed>.1){move+=speed*dt;theta+=strideArc(speed*dt,dt)}
          plan.push({speed,move,theta});
        }
        const sink=plan[warm+open];
        const dir=j%4===0?-1:1;
        for(let l=-warm;l<end;l++){
          const saluting=reply&&l>=open&&reply.step(dt);
          if(!reply&&l===open)pose.open(face,face+dir*(j%6===0?2.505:3.083));
          if(!reply&&l===back)pose.release();
          if(pose.live)pose.advance(dt,false);
          const state=plan[l+warm],walking=state.speed>.15;
          const X=x+a*(state.move-sink.move),Z=z+b*(state.move-sink.move),yaw=reply?.yaw??face+pose.travel;
          rig.group.position.set(X,paving(X,Z),Z);
          rig.group.rotation.y=yaw;
          rig.onPaving(treads);rig.receiving(pose.live?pose:undefined);
          if(player)rig.turning(0);
          rig.responding(saluting?reply:undefined);
          rig.animate(saluting?reply.action:walking?"walking":"still",state.theta,2+l*dt,l===-warm,dt,state.speed);
          rig.group.updateMatrixWorld(true);
          const kind=l<0?"walk":l<open?"stop":l<hold?"turn":l<back?"hold":l<start?"back":l<free?"start":"walk";
          const stats=steps[kind]??={n:0,angle:0,jump:0,drop:0,lowest:0,highest:0,gap:1,late:0,bad:0};
          // The simulator follows a straight line. The navigation grid
          // excludes an outbound path behind a wall or along a pond.
          const keep=!walking||(grid.isWalkable(X,Z)&&grid.isWalkable(X-a*sp*dt,Z-b*sp*dt));
          if(keep){
            const gap=separation(yaw);
            if(gap<stats.gap){stats.gap=gap;stats.close=[x,z,j,l,body]}
            if(gap<0)stats.bad++;
          }
          for(let foot=0;foot<2;foot++){
            const k=foot?13:16;
            const pivot=bones[k];pivot.getWorldQuaternion(q).normalize();
            const p=centres[foot].set(0,-.099,.064).applyMatrix4(pivot.matrixWorld);
            if(l!==-warm&&keep){
              const d=p.distanceTo(history[foot]),gap=get(k);
              if(gap<stats.lowest){stats.lowest=gap;stats.low=[x,z,j,l,k,body]}
              stats.highest=Math.max(stats.highest,gap);
              stats.n++;
              if(l*dt>=.27&&l<open&&d>stats.late){stats.late=d;stats.delay=[x,z,j,l,k,body]}
              const ang=q.angleTo(prior[foot])*180/Math.PI;
              if(ang>stats.angle){stats.angle=ang;stats.turn=[x,z,j,l,k,body]}
              const up=Math.abs(p.y-history[foot].y);
              if(up>stats.drop){stats.drop=up;stats.up=[x,z,j,l,k,body]}
              if(d>stats.jump){stats.jump=d;stats.worst=[x,z,j,l,k,body]}
            }
            history[foot].copy(p);prior[foot].copy(q);
          }
        }
      }
    }
    rig.dispose();return steps;
  },{player,avenues,hz:Number(process.argv[3]||60),full:process.argv.includes("full"),replies:process.argv.includes("replies")});
  assert.deepEqual(errors,[]);
  const hz=Number(process.argv[3]||60);
  for(const [k,v] of Object.entries(checks)){
    console.log(k,JSON.stringify(v,(_,n)=>typeof n==="number"?Math.round(n*1e5)/1e5:n));
  }
  for(const [k,v] of Object.entries(checks)){
    assert(v.n>2000&&v.lowest>=-6.1,k+" stone contact");
    assert.equal(v.bad,0,k+" intersecting boots");
    if(k==="walk"&&player)assert(v.jump*hz<12.88&&v.drop*hz<5.39,k+" entering a flight");
    if(k==="start")assert(v.jump*hz<12.36&&v.drop*hz<5.13,k+" sudden stride");
    if(k==="back"||k==="turn"){
      assert(v.jump*hz<3.51&&v.drop*hz<2.394,k+" jumped a tread");
      assert(v.angle*hz<884,k+" flipped a shoe");
    }
  }
  assert(checks.hold.jump<.001&&checks.hold.highest<15);
  assert(checks.stop.late*hz<3.51);
}finally{await browser.close()}
