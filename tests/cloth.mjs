// Run against the local development server. Capture the actual animated
// vertices on the GPU, then cast a radial ray from every dressed foot
// through the enclosing skirt at the same height. A toe below the bottom
// edge is visible by design. A toe beyond a triangle is a penetration.
import {strict as assert} from "node:assert";
import {collectStone} from "./measuredFloor.mjs";
import {chromium} from "playwright";

const url=new URL("/cloth-check.html",process.argv[2]??"http://127.0.0.1:5190/");
assert.equal(url.hostname,"127.0.0.1");
const steps=Number(process.argv[3]||36);
assert(Number.isInteger(steps)&&steps>=16&&steps<=192);
const turns=process.argv.includes("turns"),examine=process.argv.includes("hands");
const overshoot=process.argv.includes("overshoot");
const cadence=overshoot||process.argv.includes("cadence");
const player=cadence||process.argv.includes("player");
const terrace=process.argv.includes("stairs")||turns||player;
const replies=process.argv.includes("replies");
if(replies)assert(terrace&&examine&&!turns&&steps>=96);
if(cadence)assert(examine&&steps===64&&!turns&&!replies);
if(turns)assert(examine&&steps>=192);
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?
  ["--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on("pageerror",e=>errors.push(e.name));
  // No hooks or global state are added to the application.
  if(terrace&&!turns)await collectStone(page,new URL("/?e2e=1",url));
  else{
    await page.route(url.href,r=>r.fulfill({contentType:"text/html",body:"<!doctype html><html lang=en></html>"}));
    await page.goto(url.href);
  }
  const checks=await page.evaluate(async ({steps,examine,terrace,replies,turns,player,cadence,overshoot})=>{
    const {Courtesy}=await import("/src/world/courtesy.ts");
    const {OpenWorldNavGrid}=await import("/src/world/navGrid.ts");
    const grid=new OpenWorldNavGrid();
    const {paving}=await import("/src/world/footing.ts");
    const {strideArc,WalkTurn,Stride}=await import("/src/world/walk.ts");
    const {CatchPose}=await import("/src/scene/atelier/catchPose.ts");
    const {HumanAvatarRig}=await import("/src/scene/atelier/walker.ts");
    const {createDefaultPublicLook,OUTFIT_STYLE_OPTIONS}=await import("/src/state/avatarStudio.ts");
    const {solePhase}=await import("/src/scene/atelier/steps.ts");
    const {drape,SKIN}=await import("/src/scene/atelier/wardrobe.ts");
    const gl=document.createElement("canvas").getContext("webgl2");
    if(!gl)throw Error("WebGL2 required");
    const program=gl.createProgram();
    const compile=(type,body)=>{
      const shader=gl.createShader(type);
      gl.shaderSource(shader,"#version 300 es\nprecision highp float;\n"+body);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    };
    compile(gl.VERTEX_SHADER,`
      #define attribute in
      #define varying out
      ${drape}
      layout(location=0) in vec3 point;
      out vec3 bent;
      uniform int tied;
      void main(){bent=gl_VertexID>=tied?looseEnds(point):dressLegs(point);gl_Position=vec4(bent,1.);}
    `);
    compile(gl.FRAGMENT_SHADER,"out vec4 col;void main(){col=vec4(1.);}");
    gl.transformFeedbackVaryings(program,["bent"],gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const limbs=gl.getUniformLocation(program,"uLimbs[0]");
    const floor=gl.getUniformLocation(program,"uFloor");
    const feetField=gl.getUniformLocation(program,"uFeet[0]");
    const gait=gl.getUniformLocation(program,"uGait");
    const tied=gl.getUniformLocation(program,"tied");
    const src=gl.createBuffer(),dest=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,src);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,dest);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,dest);
    gl.enable(gl.RASTERIZER_DISCARD);

    // Ring geometry is indexed with a seam at the back. Locate the main
    // robe by its texture origin, skipping the projecting underdress.
    function layout(g){
      const {skinIndex:bone,surface:uv,position:p}=g.attributes;
      const shoes=[];
      let start=-1,lining=-1;
      for(let i=0;i<bone.count;i++){
        if(lining<0&&bone.getX(i)===19)lining=i;
        if(bone.getX(i)===19&&uv.getX(i)===0&&uv.getY(i)===0){start=i;break;}
        if(bone.getX(i)>=11&&bone.getX(i)<=16)shoes.push(i);
      }
      if(start<1||shoes.length<80||uv.getZ(start)%1<.2)throw Error("Incomplete leg model");
      let pitch=1,rows=1;
      while(uv.getY(start+pitch)===0)pitch++;
      while(uv.getY(start+pitch*rows)>uv.getY(start+pitch*(rows-1)))rows++;
      if(pitch<20||rows<10)throw Error("Incomplete dress");
      if(start-lining<2*pitch)throw Error("Missing underdress");
      const edge=start+pitch*rows;
      let end=edge;
      const layers=[],vertices=[];
      if(examine){
        while(end<p.count&&bone.getX(end)===19&&uv.getZ(end)%1<.3)end++;
        for(let k=0;k<p.count;k++){
          const id=bone.getX(k);
          if((id===7||id===10||id>=25)&&uv.getZ(k)===SKIN)vertices.push(k);
        }
        for(let k=0;k<g.index.count;k+=3){
          const a=g.index.getX(k),b=g.index.getX(k+1),c=g.index.getX(k+2);
          if(Math.min(a,b,c)>=lining&&Math.max(a,b,c)<end)layers.push(a-lining,b-lining,c-lining);
        }
        if(vertices.length<170||layers.length<(rows-1)*(pitch-1)*6)throw Error("Missing hand or border");
      }
      let finish=end;
      if(examine)while(finish<p.count&&bone.getX(finish)===19&&uv.getZ(finish)%1>.3)finish++;
      return {shoes,pitch,rows,skirt:3*(start-lining),rest:p.array.slice(lining*3,finish*3),
        hem:3*(edge-lining),vertices,layers,at:new Float32Array(end-lining)};
    }

    // Intersect in the vertical plane of the ray. The projection of a
    // triangle onto that plane yields barycentric weights at the given y.
    function hit(data,i,j,k,x,y,z){
      const ax=data[i]*z-data[i+2]*x,bx=data[j]*z-data[j+2]*x,cx=data[k]*z-data[k+2]*x;
      if(ax>0&&bx>0&&cx>0||ax<0&&bx<0&&cx<0)return 0;
      const a=data[i+1],b=data[j+1],c=data[k+1];
      const det=(bx-cx)*(a-c)+(c-b)*(ax-cx);
      if(Math.abs(det)<1e-12)return 0;
      const u=((bx-cx)*(y-c)+(b-c)*cx)/det;
      const v=((a-c)*cx+(ax-cx)*(y-c))/det;
      if(u<-.00001||v<-.00001||u+v>1.00001)return 0;
      return u*(data[i]*x+data[i+2]*z)+v*(data[j]*x+data[j+2]*z)
        +(1-u-v)*(data[k]*x+data[k+2]*z);
    }
    // Each hand vertex must be outside every part of the skirt, including
    // the short scalloped over-skirt and its raised piping. Work in the
    // frame of the dress bone as for the sole test. Group angular/vertical
    // neighbours so that a fingertip only tests nearby triangles.
    const groups=Array.from({length:64*18},()=>[]);
    const turn=(x,z)=>32*(1+Math.atan2(x,z)/Math.PI);
    const level=y=>Math.max(0,Math.min(17,Math.floor(16*y)));
    function checkClearance(layers,at,baked,i,rest,vertices,hands,fingers,ends,tag){
      const start=i*rest.length;
      for(const bucket of groups)bucket.length=0;
      for(let j=0;j<at.length;j++){
        const a=j*3+start;
        at[j]=turn(baked[a],baked[a+2]);
      }
      for(let j=0;j<layers.length;j+=3){
        const a=layers[j],b=layers[j+1],c=layers[j+2];
        const ay=baked[start+a*3+1],by=baked[start+b*3+1],cy=baked[start+c*3+1];
        const y0=level(Math.min(ay,by,cy)),y1=level(Math.max(ay,by,cy));
        let t=at[a],u=at[b],v=at[c];
        if(Math.abs(u-t)>32)u+=u<t?64:-64;
        if(Math.abs(v-t)>32)v+=v<t?64:-64;
        const left=Math.floor(Math.min(t,u,v)),right=Math.floor(Math.max(t,u,v));
        for(let y=y0;y<=y1;y++){
          for(let bin=left;bin<=right;bin++)groups[64*y+((bin+64)&63)].push(j);
        }
      }
      function sample(points,from,to,result){
        let bad=false;
        for(let index=from;index<to;index+=3){
          const x=points[index],y=points[index+1],z=points[index+2];
          if(result===ends&&y>1.082)continue; // sewn inside the waistband
          const sq=x*x+z*z;
          let radius=0;
          const bin=64*level(y)+(Math.floor(turn(x,z))&63);
          for(const k of groups[bin]){
            radius=Math.max(radius,hit(baked,start+layers[k]*3,start+layers[k+1]*3,start+layers[k+2]*3,x,y,z));
          }
          if(radius>0){
            result.hits++;
            const clearance=(sq-radius)/Math.sqrt(sq);
            if(clearance<0)bad=true;
            if(clearance<result.gap){
              result.gap=clearance;
              result.where=[...tag,i,(index-from)/3,x,y,z];
            }
          }
        }
        if(bad)result.collisions++;
        result.poses++;
      }
      sample(hands,3*i*vertices.length,3*(i+1)*vertices.length,fingers);
      if(at.length*3<rest.length)sample(baked,start+at.length*3,start+rest.length,ends);
    }

    const output=[];
    const routes=[
      ["balanced",1.34,0,0],["tall",2.71,0,0],["slim",5.45,0,0],
      ["petite",5.45,.245,0],["balanced",5.45,-.32,0],["tall",5.45,.45,0],
      ["slim",4.12,-.45,0],["petite",5.45,.45,1.24],["tall",5.45,-.45,-1.27],
      ["petite",1.86,.445,-1.57],["balanced",2.71,.4,1.57],["slim",4.12,-.39,.7],
    ];
    if(examine)routes.push(["balanced",0,0,0],["petite",0,-.397,1.57],
      ["petite",1.59,.12,1.34,1.42],["balanced",2.84,-.36,1.44,-1.44],["balanced",2.71,.45,0,1.11],
      ["slim",2.15,0,1.19,.72],["tall",1.42,0,0,-2.05],["balanced",1.24,.21,1.28,2.81]);
    const onStone=[
      ["balanced",1.32,-33,-48.27,0],["slim",2.71,-33,-47.77,.57],
      ["tall",4.12,-27.9,24.8,Math.PI*.53],["petite",6.32,-34.5,-35.112,Math.PI],
      ["balanced",6.32,2.13,-25.73,Math.PI],["slim",6.32,0,-66.18,Math.PI],
      ["petite",4.12,2,-101.52,0],["tall",5.45,0,-145.15,0],
      ["balanced",4.12,0,5.291,Math.PI],["tall",2.61,20.504,-136.824,Math.PI/2],
      ["petite",0,-33,-48.27,2.61],["balanced",0,-27.9,24.8,.721],
      ["tall",0,2.13,-25.73,Math.PI],["slim",0,0,-145.15,0],
      ["slim",0,-20.5,10.155,-2.62],["tall",0,-33,-47.77,1.396]
    ];
    if(player)onStone.push(
      ["tall",6.32,3.902,45.03,-1.47],["balanced",4.12,-3.66,39.6,-1.97],
      ["slim",2.63,3.81,-18.54,.8],["petite",6.32,-3.72,-12.293,.913],
      ["balanced",6.32,-3.657,-22.976,3.57],["slim",1.32,-3.61,57.2,0],
      ["tall",1.31,21.5,-22.49,Math.PI],["petite",4.12,-27.04,-27.5,1.411],
      ["balanced",0,3.523,43.776,2.911],["slim",0,-3.624,46.714,-.31],
      ["tall",0,3.44,57.16,-.641],["petite",0,-3.67,-9.41,.917]
    );
    // Each route gives a body, a speed, the centre of a flight and its
    // heading. At speed zero, turn around and back for a photograph.
    const bow=onStone.map(([build,,x,z,f])=>[build,0,x,z,f]);
    bow.push(["petite",0,0,47.5,0],["slim",0,0,47.5,1.31],["balanced",0,0,47.5,-1.62],["tall",0,0,47.5,-1.99]);
    // For turns, use the same local stepping, acceleration and braking as
    // the visitor. Fields three to five select a phase, a rate and a start yaw.
    const corners=["slim","balanced","petite","tall"].flatMap((type,k)=>
      [4.12,6.32].flatMap(v=>[0,2.52,4.52].map((p,m)=>[type,v,k,m,p])));
    // A diagonal crossing can put the highest point of a stride between
    // two of the spatial samples. Also run at actual frame intervals,
    // with an independent starting phase and several breaths during a
    // turn at the edge of a stone. Keep the 64-sample approach as well.
    const paths=[
      [-3.657,-22.976,3.57],[3.62,-23.48,2.614],[2.13,-25.73,2.86],
      [3.902,45.03,-1.47],[-3.66,39.6,-1.97],[-3.72,-12.293,.913],
      [0,-66.18,3.141],[-33,-48.27,.66]
    ];
    const crossing=paths.flatMap(([x,z,heading],k)=>["balanced","petite","tall","slim"].map((size,j)=>{
      const p=(k+j)%4;
      return [size,[6.32,4.12,2.52,6.32][p],x,z,heading+[-.002,.249,-.314,.019][p],
        [60,90,120,144][p],1.2+(k%4)*1.571+j*.742];
    }));
    crossing.push(["balanced",6.32,-3.657,-22.976,3.57],["tall",6.32,3.902,45.03,-1.47]);
    for(const seed of [0,1.26,2.5,3.77,5.035])crossing.push(["petite",0,-3.67,-9.41,.917,0,1.2,seed]);
    const runs=cadence?crossing:turns?corners:replies?bow:terrace?onStone:routes;
    // Approach each crossing from both directions on the real map.
    // Continue the stride along a rail instead of pushing the visitor
    // through the stone. The dense spatial sweep remains independent.
    function path(speed,x,z,angle,hz,phase){
      const vx=Math.sin(angle)*speed/hz,vz=Math.cos(angle)*speed/hz,half=steps/2;
      if(!grid.isWalkable(x,z)){
        const near=grid.findNearestWalkable(x,z,2);
        if(!near)throw Error("No approach");
        ({x,z}=grid.cellToWorld(near.c,near.r));
      }
      const result=new Map();
      for(const sign of [-1,1]){
        let a=x,b=z,arc=phase;
        for(let i=half;i>=-28&&i<steps;i+=sign){
          const p=grid.moveWithSlide(a,b,vx*sign,vz*sign);
          if(!grid.isWalkable(p.x,p.z))throw Error("Invalid route");
          const d=Math.hypot(p.x-a,p.z-b);
          result.set(i,{x:a,z:b,speed:d*hz,arc});
          arc+=sign*strideArc(d,1/hz);
          a=p.x;b=p.z;
        }
      }
      // A forward step takes its speed from the preceding sample.
      for(let i=half;i<steps;i++){
        const a=result.get(i-1),b=result.get(i);
        b.speed=hz*Math.hypot(b.x-a.x,b.z-a.z);
      }
      return result;
    }
    const outfits=OUTFIT_STYLE_OPTIONS.map(o=>o.id);
    if(!turns&&!player)outfits.push("monk");
    for(const outfit of outfits){
      for(const distant of [false,true]){
        const look={...createDefaultPublicLook(),outfit:outfit==="monk"?"zenRobe":outfit};
        // Exercise both dry and rolled sleeves on the player's full mesh.
        const rig=turns||player?new HumanAvatarRig(look,undefined,false,undefined,distant):
          new HumanAvatarRig(look,undefined,distant,outfit==="monk"?"sweeping_monk":undefined);
        const body=rig.body,{shoes,pitch,rows,skirt,rest,vertices,layers,at,hem}=layout(body.geometry);
        gl.uniform1i(tied,at.length);
        const ends={hits:0,collisions:0,poses:0,gap:1};
        const hands=new Float32Array(steps*vertices.length*3);
        const fingers={hits:0,collisions:0,poses:0,gap:1};
        const baked=new Float32Array(steps*rest.length);
        gl.bufferData(gl.ARRAY_BUFFER,rest,gl.STATIC_DRAW);
        gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,baked.byteLength,gl.DYNAMIC_READ);
        const matrix=body.skeleton.bones.map(b=>b.matrixWorld.clone());
        const inv=body.matrixWorld.clone(),a=body.position.clone(),b=a.clone(),toWorld=inv.clone();
        const n=pitch-1,stride=3*pitch;
        const feet=new Float32Array(steps*shoes.length*3);
        let casts=0,worst=-Infinity,where,failures=0;
        let cloth=Infinity,low=Infinity,high=-Infinity,footstep;
        const planes=Array.from({length:steps},()=>rig.legs.ground.value.clone());
        const world=Array.from({length:steps},()=>inv.clone()),strips=[];
        let worstStone;
        for(const [type,speed,grade,yaw,angle=0,hz,offset=1.2,seed] of runs){
          const direction=terrace?0:angle,pose=new CatchPose();
          // Stress the same lines past the navigation boundary as well.
          // In this pass the cloth must clear even the stone railing.
          const lane=hz&&!overshoot?path(speed,grade,yaw,angle,hz,offset):undefined;
          const route=runs.findIndex(r=>r[0]===type&&r[2]===grade&&r[3]===yaw&&r[4]===angle);
          const turn=[3.141,-2.631,1.316,2.426,-2.013][route%5];
          const response=replies?new Courtesy(angle,angle+turn,2.46,route*.74,route%2?"bowing":"greeting"):undefined;
          const dt=hz?1/hz:turns?1/[24,60,90][yaw]:response?(response.end+.22)/steps:speed?Math.min(1/48,3/(steps*speed)):3.221/steps;
          const spin=new WalkTurn(),stride1=new Stride();
          let x=0,z=47.5,bearing=angle+grade*.81,cycle=3.142*angle;
          const dirs=[[0,.37],[Math.PI,.397],[Math.PI/2,.345],[-Math.PI/2,.439],[null,.207],[.82,.38],[-2.31,.37],[null,.509]];
          rig.applyLook({...look,body:type});
          rig.stepSideways(direction);
          rig.slope={forward:grade*Math.cos(yaw),side:grade*Math.sin(yaw)};
          const {bones,boneInverses}=body.skeleton;
          const {position,skinIndex,skinWeight}=body.geometry.attributes;
          gl.beginTransformFeedback(gl.POINTS);
          for(let i=-28;i<steps;i++){
            if(turns){
              let time=i*dt,command;
              if(i>=0)for(const [heading,span]of dirs){
                if(time<span){command=heading??undefined;break}
                time-=span;
              }
              const power=command===undefined?0:spin.pressure(command-bearing);
              const [vx,vz]=stride1.step(Math.sin(command??0)*power*speed,Math.cos(command??0)*power*speed,dt);
              const velocity=Math.hypot(vx,vz),start=bearing;
              bearing=spin.step(bearing,command,dt);
              x+=vx*dt;z+=vz*dt;
              cycle+=Math.max(1.565*Math.abs(start-bearing),strideArc(velocity*dt,dt));
              rig.group.position.set(x,paving(x,z),z);
              rig.group.rotation.y=bearing;
              rig.turning(Math.abs(spin.lead));rig.stepSideways(.227*spin.lead);
              rig.slope={side:0,forward:0};
              rig.animate(velocity>.15?"walking":"still",cycle,2+i*dt,i===-28,dt,velocity);
            }else if(terrace){
              const busy=response&&i>=0&&response.step(dt);
              if(!response&&!speed){
                if(i===1)pose.open(angle,angle+3.031);
                if(i===Math.floor(.589*steps))pose.release();
                pose.advance(dt,false);
              }
              const distance=(i-steps/2)*speed*dt;
              const point=lane?.get(i);
              const x=point?.x??grade+Math.sin(angle)*distance,z=point?.z??yaw+Math.cos(angle)*distance;
              rig.group.position.set(x,paving(x,z),z);
              rig.group.rotation.y=response?.yaw??angle+pose.travel;
              rig.responding(busy?response:undefined);
              rig.receiving(pose.live?pose:undefined);
              if(player)rig.turning(0);
              rig.onPaving(window.stones);
              const arc=point?.arc??(hz?i-steps/2:i)*strideArc(speed*dt,dt)+offset;
              const pace=point?.speed??speed;
              rig.animate(busy?response.action:pace>.15?"walking":"still",arc,2+i*dt,i===-28,dt,pace,seed);
              if(i>=0)strips[i]=window.stones.at(x,z);
            }else rig.animate(speed>0?"walking":"still",2*Math.PI*i/steps,2+i/24,false,1/24,speed);
            if(i<0)continue;
            gl.uniform4fv(limbs,rig.legs.value.flatMap(v=>v.toArray()));
            gl.uniform4fv(floor,rig.legs.ground.value.toArray());
            gl.uniform4fv(feetField,rig.legs.feet.value.flatMap(v=>v.toArray()));
            gl.uniform1f(gait,rig.legs.feet.motion.value);
            gl.drawArrays(gl.POINTS,0,rest.length/3);
            rig.group.updateMatrixWorld(true);
            inv.multiplyMatrices(bones[19].matrixWorld,boneInverses[19]).invert();
            // An independent measurement from the bone matrices, separate
            // from the plane the cloth shader was given.
            toWorld.copy(inv).invert();
            if(terrace)world[i].copy(toWorld);
            else planes[i].set(-rig.slope.side,1,-rig.slope.forward,0).applyMatrix4(matrix[19].copy(toWorld).transpose());
            for(let k=11;k<=16;k++)matrix[k].multiplyMatrices(bones[k].matrixWorld,boneInverses[k]).premultiply(inv);
            if(examine){
              for(let k=6;k<bones.length;k++){
                if(k===7||k===10||k===6||k===9||k>=25)matrix[k].multiplyMatrices(bones[k].matrixWorld,boneInverses[k]).premultiply(inv);
              }
              let cursor=i*vertices.length*3;
              for(const vertex of vertices){
                const w=skinWeight.getY(vertex);
                a.fromBufferAttribute(position,vertex).applyMatrix4(matrix[skinIndex.getX(vertex)]);
                if(w>0)a.lerp(b.fromBufferAttribute(position,vertex).applyMatrix4(matrix[skinIndex.getY(vertex)]),w);
                a.toArray(hands,cursor);
                cursor+=3;
              }
            }
            const s=rig.pose.scale;
            const contact=solePhase(2*Math.PI*i/steps,1,speed,s.z/.83,rig.slope.forward*s.z/s.y);
            let index=i*shoes.length*3,sole=Infinity;
            for(const vertex of shoes){
              const w=skinWeight.getY(vertex);
              a.fromBufferAttribute(position,vertex).applyMatrix4(matrix[skinIndex.getX(vertex)]);
              if(w>0)a.lerp(b.fromBufferAttribute(position,vertex).applyMatrix4(matrix[skinIndex.getY(vertex)]),w);
              b.copy(a).applyMatrix4(toWorld);
              if(terrace)sole=Math.min(sole,b.y-(strips[i]?.height(b.x,b.z)??paving(b.x,b.z)));
              else sole=Math.min(sole,b.y-rig.slope.side*b.x-rig.slope.forward*b.z);
              a.toArray(feet,index);
              index+=3;
            }
            if(!terrace&&(!speed||direction))continue;
            if(sole<low){low=sole;footstep={step:i,type,speed,grade,yaw};}
            if((contact.t%.5)<contact.stance)high=Math.max(high,sole);
          }
          gl.endTransformFeedback();
          gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,baked);
          if(gl.getError()!==gl.NO_ERROR||!baked.every(Number.isFinite))throw Error("GPU readback failed");
          for(let i=0;i<steps;i++){
            if(examine)checkClearance(layers,at,baked,i,rest,vertices,hands,fingers,ends,[type,speed,grade,yaw]);
            if(!terrace&&(!speed||direction))continue;
            const start=i*rest.length+skirt,end=start+hem-skirt-stride;
            const d=planes[i];
            for(let j=i*rest.length;j<end+stride;j+=3){
              if(terrace){
                if(baked[j+1]>.6)continue;
                a.fromArray(baked,j).applyMatrix4(world[i]);
                const dy=a.y-(strips[i]?.height(a.x,a.z)??paving(a.x,a.z));
                if(dy<cloth){cloth=dy;worstStone=[type,speed,grade,yaw,angle,i]}
              }else cloth=Math.min(cloth,d.x*baked[j]+d.y*baked[j+1]+d.z*baked[j+2]+d.w);
            }
            for(let id=0;id<shoes.length;id++){
              const w=(i*shoes.length+id)*3;
              const x=feet[w],y=feet[w+1],z=feet[w+2];
              const sq=x*x+z*z;
              if(y<.08||sq<.01)continue;
              const az=Math.floor(n*(.5+Math.atan2(x,z)/(2*Math.PI)));
              // Include both sides of a displaced or folded seam.
              const margin=Math.ceil(.14*n);
              let radius=0;
              for(let k=az-margin;k<=az+margin;k++){
                for(let p=start+3*((k+n)%n);p<end;p+=stride){
                  if(y<Math.min(baked[p+1],baked[p+4]))break;
                  if(y>Math.max(baked[p+stride+1],baked[p+stride+4]))continue;
                  radius=Math.max(radius,
                    hit(baked,p,p+3,p+stride+3,x,y,z),hit(baked,p,p+stride+3,p+stride,x,y,z));
                }
              }
              if(radius>0){
                const beyond=(sq-radius)/Math.sqrt(sq);
                casts++;
                if(beyond>0)failures++;
                if(beyond>worst){worst=beyond;where={type,speed,grade,yaw,angle,hz,offset,seed,step:i,vertex:shoes[id]};}
              }
            }
          }
        }
        output.push({outfit,distant,poses:(terrace?runs.length:routes.filter(r=>r[1]>0&&!r[4]).length)*steps,casts,failures,worst,where,cloth,worstStone,low,high,footstep,fingers,ends});
        rig.dispose();
      }
    }
    return output;
  },{steps,examine,terrace,replies,turns,player,cadence,overshoot});
  const sum=key=>checks.reduce((n,row)=>n+row[key],0);
  console.log(checks.length,"meshes",sum("poses"),"poses",sum("casts"),"ray hits",sum("failures"),"protruding vertices");
  console.log("Closest approach",checks.sort((a,b)=>b.worst-a.worst)[0]);
  console.log("Smallest hem gap",Math.min(...checks.map(c=>c.cloth)));
  console.log("Sole range",Math.min(...checks.map(c=>c.low)),Math.max(...checks.map(c=>c.high)));
  console.log("Lowest foot",checks.sort((a,b)=>a.low-b.low)[0].footstep);
  if(examine){
    for(const c of checks){
      const f=c.fingers;
      if(c.ends.poses)console.log("Tie",c.outfit,c.distant?1:0,c.ends.collisions,Math.round(c.ends.gap*10000)/10,
        c.ends.where.map(v=>typeof v==="number"?Math.round(v*1000)/1000:v).join(" "));
      console.log("Hand",c.outfit,c.distant?1:0,f.collisions,Math.round(f.gap*10000)/10,
        f.where.map(v=>typeof v==="number"?Math.round(v*1000)/1000:v).join(" "));
    }
    for(const k of ["hits","collisions","poses"])console.log("finger",k,checks.reduce((s,c)=>s+c.fingers[k],0));
    for(const k of ["hits","collisions","poses"])console.log("ribbon",k,checks.reduce((s,c)=>s+c.ends[k],0));
    assert(checks.every(c=>!c.ends.collisions));
    assert(checks.every(c=>c.fingers.hits>steps*1000&&!c.fingers.collisions));
  }
  assert.deepEqual(errors,[]);
  assert(checks.every(c=>c.casts>steps*120&&c.poses>steps*6));
  assert.deepEqual(checks.filter(c=>c.failures),[]);
  if(terrace)assert.deepEqual(checks.filter(c=>!(c.cloth>0&&c.low>-.009)),[]);
  else assert.deepEqual(checks.filter(c=>!(c.cloth>.067&&c.low>-.008&&c.high<.031)),[]);
}finally{await browser.close()}
