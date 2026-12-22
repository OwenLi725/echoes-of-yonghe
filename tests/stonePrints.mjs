// The colour pass is the live print shader, with just its final colour
// replaced by a height check. Alpha and clip decisions are left intact.
import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
await visit("printsOnStone","1260,391",async({p,width,wait,shot,dir})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","snow");g.teleportTo(.318,49);g.setOrbit(0,.633,5.6);
  });
  await wait(757);
  const rows=await p.evaluate(()=>{
    const s=window.__yongheSanctuary.stage,gl=s.renderer;
    const tracks=s.arch.tracks,ink=tracks.ink,original=ink.material;
    const cam=s.camera.clone(),before=gl.getRenderTarget();
    const colour=gl.getClearColor(s.sunLight.color.clone());
    const alpha=gl.getClearAlpha(),n=156;
    const out=new s.sunLight.shadow.map.constructor(n,n,{depthBuffer:true});
    const bytes=new Uint8Array(n*n*4);
    const mat=original.clone();
    mat.uniforms=original.uniforms;
    mat.vertexShader="varying vec3 locationOnStone;\n"+mat.vertexShader.replace("gl_Position=projectionMatrix","locationOnStone=p;gl_Position=projectionMatrix");
    const focus={value:ink.geometry.attributes.foot.array.slice(0,4)};
    const border={value:focus.value.slice()};
    mat.uniforms.testStreet=focus;mat.uniforms.testBorder=border;
    mat.fragmentShader="varying vec3 locationOnStone;\nuniform vec4 testStreet;\nuniform vec4 testBorder;\n"+mat.fragmentShader.replace("#include <colorspace_fragment>",`
      vec2 u=abs(locationOnStone.xz-testStreet.xy);
      float y=0.;
      if(u.x<testStreet.z&&u.y<testStreet.w)y=testBorder.w;
      if(abs(u.x-testBorder.x)<testBorder.y&&u.y<testBorder.z)y=.12;
      if(testStreet.z<0.){
        float t=clamp((locationOnStone.z-9.8)/.6,0.,24.);
        y=.043+1.65*mix(sin(.130899694*floor(t)),sin(.130899694*ceil(t)),fract(t));
        if(locationOnStone.z>23.75)y=max(.055,y);
      }
      float error=locationOnStone.y-y-.006;
      gl_FragColor.rgb=vec3(float(error<-.0015),float(error>.0015),float(abs(error)<=.0015));
    `);
    mat.blending=0;mat.needsUpdate=true;
    const rows=[];
    try{
      ink.material=mat;
      gl.setRenderTarget(out);
      gl.setClearColor(0,0);
      cam.near=.1;cam.far=6;cam.aspect=1;
      cam.up.set(0,0,-1);
      const cases=[
        ["south",0,40.5,3.4,16.75,3.52,.14,16.7,.055],
        ["court",0,-8.8,3.6,16.5,3.72,.14,16.4,.055],
        ["east",21.5,-20.8,5.5,1.7,0,0,0,.045],
        ["west",-21.5,-27.5,5.5,1.7,0,0,0,.045],
        ["bridge",0,17,-1,0,0,0,0,0]
      ];
      for(const [name,cx,cz,w,d,ax,aw,ad,road]of cases){
        focus.value.set([cx,cz,w,d]);border.value.set([ax,aw,ad,road]);
        const layer=(x,z)=>name==="bridge"?.043+1.65*Math.sin(Math.PI*(z-9.8)/14.4):
          Math.abs(Math.abs(x-cx)-ax)<=aw&&Math.abs(z-cz)<=ad?.12:
          Math.abs(x-cx)<=w&&Math.abs(z-cz)<=d?road:0;
        const places=[];
        if(name==="bridge"){
          for(let i=0;i<24;i++)for(const dz of [.007,.027,.131,.296,.546,.592])
            places.push([-.397,9.8+.6*i+dz,.47+i*.349]);
        }else for(const sign of [-1,1]){
          const line=ax?ax+aw:w;
          for(const dx of ax?[-.71,-.346,-.221,-.066,.062,.36]:[-.41,-.052,.049,.33])
            for(const z of name==="south"?[45.8,53.064,28.6]:name==="court"?[-21.74,-14.42,2.38]:[cz-.74,cz+.318]){
              places.push([cx+sign*(line+dx),z,sign<0?1.13:.25]);
            }
          const u=(cx<0?-1:1)*(ax?ax:w-.07);
          for(const dz of [-.049,.06]){
            const z=cz+sign*((ad||d)+dz);
            if(name==="south"||name==="court")continue;
            places.push([cx+u,z,sign*.91]);
          }
        }
        for(const [x,z,yaw]of places)for(const sky of ["snow","rain"])for(const paw of [false,true]){
          const y=layer(x,z);
          const walker={soleCycle:.051,soleContact(side,heel,toe,touch){
            heel.set(x,y,z);toe.set(x+.132*Math.sin(yaw),y,z+.132*Math.cos(yaw));
            touch?.set(x,y,z);
          }};
          tracks.frame(0,"sunny",false);
          tracks.frame(1,sky,false);
          if(paw)tracks.paw(x,z,yaw,x<cx?-1:1,x,z);
          else tracks.touch(walker,3.31);
          tracks.frame(sky==="snow"?1.312:1.324,sky,false);
          const count=ink.geometry.instanceCount;
          if((count===0)!==(s.arch.studio.floor.shelter(x,z)>.379))throw Error("Trail and shelter disagree");
          if(!count){rows.push({name,x,z,sky,paw,skipped:true});continue}
          cam.position.set(x,3+y,z);cam.lookAt(x,y,z);
          cam.fov=Math.atan((sky==="snow"?.264:.545)/3)*360/Math.PI;
          cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
          gl.clear();gl.render(ink,cam);
          gl.readRenderTargetPixels(out,0,0,n,n,bytes);
          let under=0,above=0,on=0;
          for(let i=0;i<bytes.length;i+=4){
            if(bytes[i+3]<5)continue;
            if(bytes[i])under++;
            if(bytes[i+1])above++;
            if(bytes[i+2])on++;
          }
          rows.push({name,x,z,sky,paw,y,stamp:ink.geometry.attributes.foot.getY(0),under,above,on});
        }
      }
    }finally{
      gl.setRenderTarget(before);gl.setClearColor(colour,alpha);
      ink.material=original;mat.dispose();out.dispose();
      tracks.frame(s.elapsed,"sunny",false);tracks.frame(s.elapsed,"snow",false);
    }
    return rows;
  });
  writeFileSync(join(dir,width+"-profile.json"),JSON.stringify(rows));
  for(const name of ["south","court","east","west","bridge"]){
    const group=rows.filter(r=>r.name===name);
    const sum=k=>group.reduce((n,r)=>n+(r[k]??0),0);
    console.log(width,name,group.length,group.filter(r=>r.skipped).length,"low",sum("under"),"high",sum("above"),"on",sum("on"));
  }
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary,s=g.stage;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","snow");
    g.teleportTo(3.371,52.4);g.setOrbit(0,.614,6.1);
    const original=s.callbacks.onFootstep;
    const steps=window.curbSteps=[];
    s.callbacks.onFootstep=(inside,material,touch)=>{
      original(inside,material,touch);
      const hand=touch.side;
      const heel=s.camera.position.clone(),tip=heel.clone(),support=heel.clone();
      s.playerRig.soleContact(hand,heel,tip,support);
      const {geometry:g}=s.arch.tracks.ink;
      const {foot,heading,border}=g.attributes;
      const at=[];
      for(let i=0;i<g.instanceCount;i++)if(
        Math.abs(foot.getW(i)-s.elapsed)<.00025&&heading.getZ(i)===hand&&Math.hypot(foot.getX(i)-heel.x,foot.getZ(i)-heel.z)<.00007){
        at.push([foot.getX(i),foot.getY(i),foot.getZ(i),border?.getW(i)??-1]);
      }
      steps.push({hand,heel:heel.toArray(),support:support.toArray(),material,at});
    };
  });
  await wait(527);await p.keyboard.down("w");
  try{
    await p.waitForFunction(()=>window.__yongheSanctuary.stage.playerZ<43.644,null,{timeout:5300});
  }finally{await p.keyboard.up("w")}
  const steps=await p.evaluate(()=>window.curbSteps);
  writeFileSync(join(dir,width+".json"),JSON.stringify(steps));
  const snaps=[["trail",-2.123,.811,8.385],["near",-1.865,.863,5.379],["path",-2.46,.771,6.446]];
  for(const [name,yaw,pitch,d]of snaps){
    await p.evaluate(([a,b,c])=>window.__yongheSanctuary.setOrbit(a,b,c),[yaw,pitch,d]);
    await wait(489);await shot(name)
  }
  const bad=rows.filter(r=>!r.skipped&&(r.above||r.under||r.on<30));
  assert.deepEqual(bad.slice(0,3),[]);
  for(const paw of [true,false]){
    const group=rows.filter(r=>r.paw===paw);
    assert.equal(group.length,512);
    assert(group.filter(r=>!r.skipped).length>=448);
  }
  assert(steps.length>=7);
  const levels=new Set();
  for(const [i,t] of steps.entries()){
    if(i)assert.notEqual(t.hand,steps[i-1].hand);
    assert.equal(t.at.length,1);
    const [x,y,z,level]=t.at[0];
    const stone=t.support[0]>=3.38&&t.support[0]<=3.66;
    assert.equal(level,stone?2:1);
    assert(Math.abs(y-(stone?.126:.061))<.00001);
    assert(Math.abs(x-t.heel[0])+Math.abs(z-t.heel[2])<.00001);
    levels.add(level);
  }
  assert.equal(levels.size,2);
  console.log(width,"actual steps",steps.length,"on two surfaces");
});
