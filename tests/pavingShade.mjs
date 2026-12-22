// Compare the finished frame to the same moment without the five soft
// shadow patches. The paws and the tile relief stay intact on both frames.
import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
await visit("pads","1280,391,568",async({p,width,dir})=>{
 const results=await p.evaluate(()=>{
  const g=window.__yongheSanctuary,s=g.stage;
  g.setCoPresenceMode("solo");
  g.setAtmosphere("noon","sunny");
  const tick=s.tick.bind(s);s.tick=()=>{};
  const post=s.postProcessing,finish=post.render.bind(post);
  post.render=()=>{};
  const c=s.camera,gl=s.renderer.getContext(),sites=[];
  const canvas=document.createElement("canvas"),ratio=c.aspect;
  const w=canvas.width=Math.round(856*Math.min(1,ratio));
  const h=canvas.height=Math.round(w/ratio);
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  const actor=s.cats[0].rig;
  const poses=[
    ["west",-4.5,-4.5,0],["east",4.47,-3.268,0],["joint",4.149,-4.99,-.67],
    ["south",4.497,-1.774,.06],["north",4.583,-7.11,3.126],["centre",0,-2.14,.185],
    ["stairs",-4.4,-.347,.13],["river",-20.5,9.26,-1.331],["gazebo",-26.4,28.493,.19],
    ["ford",-27.93,24.76,.126],["bridge",.931,18.825,.213],["foot",1.77,24.461,-.792],
    ["way",-.8,42,1.04],["kerb",3.473,47.73,-.632],["garden",-7.47,44.11,-.321],
    ["eaves",1.53,7.56,0],["steps",2.84,-25.271,.067],["entry",2.119,-30.694,0],
    ["mat",-.439,-36.25,1.53],["main",4.62,-35.217,0],["aisle",-2.486,-35.762,0],
    ["bell",28.3,-13.159,-1.03],["prayer",8.37,-19.58,.44],["tea",31.74,40.561,.32],
    ["second",-1.92,-63.198,.138],["third",1.073,-74.163,.09],
    ["field",.5,-94.5,.642],["fourth",0,-108.7,0],["scroll",22.432,-136.824,-1.524],
    ["last",.28,-151.097,.04],["after",-2.294,-136.643,-.06],
  ];
  for(const [name,x,z,a]of poses){
    g.teleportTo(x,z);
    for(let i=0;i<21;i++)tick(1/40);
    s.playerRig.group.visible=false;
    for(const n of [...s.npcs,...s.peerSlots,...s.cats])n.rig.group.visible=false;
    const o=actor.group.position.copy(s.playerRig.group.position);
    actor.group.visible=true;actor.body.visible=true;
    actor.group.rotation.y=a+.826;
    actor.onPaving(s.arch.studio.treads);
    actor.animate(s.elapsed,0,false,1/60,true);
    for(let i=0;i<22;i++)actor.animate(s.elapsed+i/60,0,false,1/60);
    const d=Math.max(2.65,1.746/ratio);
    c.position.set(o.x+Math.sin(a)*d,o.y+d*.318,o.z+Math.cos(a)*d);c.lookAt(o.x,o.y+.303,o.z);
    c.fov=27;c.near=.042;c.updateProjectionMatrix();c.updateMatrixWorld(true);
    const snap=(shade,body)=>{
      actor.shadow.visible=shade;actor.body.visible=body;
      finish(0,0,0);ctx.drawImage(s.renderer.domElement,0,0,w,h);
      return ctx.getImageData(0,0,w,h).data;
    };
    const dark=snap(true,true),photo=canvas.toDataURL("image/jpeg",.938),clear=snap(false,true),empty=snap(false,false);
    const repeat=snap(true,true);
    let delta=0,ink=0,blow=0,cost=0,dimmest=0,drift=0,above=0;
    for(let i=0;i<dark.length;i+=4){
      const diff=(a,b)=>a[i]-b[i]+a[i+1]-b[i+1]+a[i+2]-b[i+2];
      if(Math.abs(diff(clear,empty))>21)ink++;
      if(Math.abs(diff(dark,repeat))>9)drift++;
      const v=diff(clear,dark);
      if(v< -10)blow++;
      if(v<=7)continue;
      delta++;cost+=v;dimmest=Math.max(v,dimmest);
      if(i/(w*4)<.328*h)above++;
    }
    sites.push({name,x:o.x,z:o.z,y:o.y,delta,ink,blow,cost,dimmest,drift,above,error:gl.getError(),photo});
  }
  return sites;
 });
 for(const {photo,name,...v} of results){
   writeFileSync(join(dir,width+"-"+name+".jpg"),Buffer.from(photo.split(",")[1],"base64"));
   console.log(width,name,...Object.values(v).map(n=>Number.isInteger(n)?n:n.toFixed(3)));
 }
 writeFileSync(join(dir,width+"-light.json"),JSON.stringify(results.map(({photo,...v})=>v)));
 for(const {photo,name,ink,delta,cost,dimmest,drift,above,error,blow} of results){
   const label=width+" "+name;
   assert(ink>7000,label+" subject hidden");
   assert(delta>.113*ink&&cost>ink*2&&dimmest>26,label+" missing shade");
   assert.equal(drift+above+error,0,label+" stationary frames or depth");
   // A narrow sharpening fringe may brighten individual pixels at a
   // decorative border, but cannot form a second bright footprint.
   assert(blow<.0009*delta,label+" bright fringe");
 }
 console.log("PASS",width,results.length,"paving samples");
});
