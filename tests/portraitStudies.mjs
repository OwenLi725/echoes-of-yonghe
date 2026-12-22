import{visit} from "./compiledCourt.mjs";
import{writeFileSync}from"node:fs";
import{join}from"node:path";
import{strict as assert}from"node:assert";
// Inspect real portraits in balanced light from four additional angles.
// An optional fourth argument limits the capture to comma-separated resident IDs.
await visit("face-study","1188",async({p,dir})=>{
 const people=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage;
   s.tick=()=>{};
   const room=s.previewRenderer;
   const paper=document.createElement("canvas");
   paper.width=paper.height=628;
   document.body.appendChild(paper);
   const still=document.createElement("canvas");still.width=still.height=628;
   const ctx=still.getContext("2d",{alpha:false});
   window.snapFace=(id)=>{
      const npc=s.npcs.find(n=>n.def.id===id);
      room.portrait(paper,npc.def);
      const visitor=room.visitor;
      visitor.address(true,"");visitor.glance(0);
      const b=visitor.body.skeleton.bones[3],stage=room.scene,eye=room.camera;
      visitor.group.rotation.y=0;
      for(let i=0;i<42;i++)visitor.animate("still",0,1.3+i/30,true,1/30,0);
      stage.updateMatrixWorld(true);
      const p=eye.position.clone(),q=b.getWorldPosition(p).clone();
      q.y+=.301*visitor.pose.scale.y/.793;
      const scale=visitor.pose.scale.y/.793;
      const chin=b.getWorldPosition(p).y;
      const frames={};
      const mode=(side,v,label)=>{
        eye.position.set(Math.sin(side)*2.77,v,Math.cos(side)*2.77).multiplyScalar(scale).add(q);
        eye.lookAt(q);eye.fov=22.67;eye.aspect=1;
        eye.updateProjectionMatrix();eye.updateMatrixWorld(true);
        room.plate.draw(s.renderer,stage,eye,paper);
        ctx.fillStyle="#cabba1";ctx.fillRect(0,0,628,628);ctx.drawImage(paper,0,0);
        frames[label]=still.toDataURL("image/jpeg",.97).split(",")[1];
      };
      mode(0,.01,"front");mode(-.796,.055,"cheek");mode(-Math.PI/2,.016,"profile");mode(.314,.868,"down");
      room.portrait(null);
      return {id,frames,chin};
   };
   return s.npcs.map(n=>n.def.id)
 });
 const take=process.argv[5]?process.argv[5].split(","):people;
 for(const id of take){
    const row=await p.evaluate(id=>window.snapFace(id),id);
    assert(row.chin>1);
    for(const [label,buf] of Object.entries(row.frames)){
      assert(buf.length>9000);
      writeFileSync(join(dir,id+"-"+label+".jpg"),Buffer.from(buf,"base64"));
    }
    console.log("Face",id,row.chin.toFixed(3));
 }
});
