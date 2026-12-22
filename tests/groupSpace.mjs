import {visit} from "./compiledCourt.mjs";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join} from "node:path";

// Project the skin of every sitter through the actual group lens. Keep
// every shoe, hairpin and wrist on the paper. Protect the face against
// other bodies, including a hand or cat in the foreground.
await visit("photoSpace","391",async({p,width,dir})=>{
 const full=process.argv.includes("full");
 await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage;
   const roster=s.companionsForPhoto({talkedNpcs:s.npcs.map(n=>n.def.id),pettedCats:s.cats.map(n=>n.def.id)});
   const c=document.createElement("canvas");c.width=640;c.height=400;
   const local=roster.filter(v=>v.kind==="resident");
   const visitor=roster[0];
   window.stand={local,visitor,c};
 });
 const totals=[];
 const sizes=full?[8,1,3,7,5,4,2,6]:[8,1,5,4,2,7,3,6];
 for(const count of sizes){
   const report=await p.evaluate(({count,full})=>{
     const {local,visitor,c}=window.stand,s=window.__yongheSanctuary.stage;
     const bodies=["petite","tall","slim","balanced"];
     const styles=["bun","ponytail","longFlow","twinBuns","shortModern","zenCrown","braids","wave","lowCoil","workScarf","bob","halfKnot"];
     const robes=["newChinese","hanfuCape","zenRobe","trenchCoat","imperialBroca"];
     const data={count,frames:0,models:0,vertices:0,fur:0,low:1,top:1,edge:1,
       nearest:99,crop:0,hidden:0,taps:0,misses:0,at:[],hair:"",tight:""};
     const toString=(m,i)=>m.person.subject?.id||[i,m.person.look.body,m.person.look.hairStyle].join("/");
     const rod=s.camera.position.clone(),unit=rod.clone(),mid=rod.clone();
     const bars=[];
     const test=(label,subjects,ids,dt=.05,quiet=true,assignment)=>{
       const poses=typeof ids==="number"?subjects.map(()=>ids):ids;
       s.groupPhoto({canvas:c,people:subjects,poses,season:2,assignment});
       const group=s.party,lens=group.camera,cast=group.models;
       const rounds=quiet?1:13;
       for(let turn=0;turn<rounds;turn++){
         group.time+=dt;group.contact.count=0;
         for(const member of cast)group.pose(member,dt,quiet);
       }
       data.frames++;
       const clip=lens.projectionMatrix.clone().multiply(lens.matrixWorldInverse);
       const faces=cast.map((m,i)=>{
         const skin=m.rig.body;
         m.rig.group.updateMatrixWorld(true);
         const bone=skin.skeleton.bones[m.stool?1:3];
         if(m.stool)rod.set(0,.106,.227);
         else rod.set(0,.289,.258);
         rod.applyMatrix4(bone.matrixWorld);
         const depth=-mid.copy(rod).applyMatrix4(lens.matrixWorldInverse).z;
         unit.copy(rod);unit.x+=m.stool?.155:.243;
         unit.applyMatrix4(clip);rod.applyMatrix4(clip);
         const r=Math.abs(unit.x-rod.x)*lens.aspect*.5;
         return {x:rod.x*lens.aspect*.5,y:rod.y*.5,r,depth,i};
       });
       if(assignment){
         group.prior=.1;
         for(let i=0;i<cast.length;i++){
           const point=group.point(i),picked=group.pick(point.x,point.y);
           data.taps++;
           if(picked!==i){
             data.misses++;
             if(data.at.length<7)data.at.push([label,"tap",i,picked,point]);
           }
         }
       }
       for(let i=0;i<cast.length;i++){
         const member=cast[i],skin=member.rig.body,g=skin.geometry;
         const {skinIndex:index,skinWeight:blend,position:raw}=g.attributes;
         const bs=skin.skeleton;
         const bones=bs.bones.map((b,k)=>clip.clone().multiply(b.matrixWorld).multiply(bs.boneInverses[k]).multiply(skin.bindMatrix).elements);
         let left=100,right=-100,top=-100,base=100,depth=99;
         const projected=bars[i]??=new Float32Array(530000);
         if(raw.count*3>projected.length)throw Error("Shape too large");
         for(let j=0,k=0;j<raw.count;j++){
           const a=bones[index.getX(j)],b=bones[index.getY(j)],f=blend.getX(j),r=blend.getY(j);
           const x=raw.getX(j),y=raw.getY(j),z=raw.getZ(j);
           const w=f*(a[3]*x+a[7]*y+a[11]*z+a[15])+r*(b[3]*x+b[7]*y+b[11]*z+b[15]);
           const X=(f*(a[0]*x+a[4]*y+a[8]*z+a[12])+r*(b[0]*x+b[4]*y+b[8]*z+b[12]))/w;
           const Y=(f*(a[1]*x+a[5]*y+a[9]*z+a[13])+r*(b[1]*x+b[5]*y+b[9]*z+b[13]))/w;
           if(X<left)left=X;if(X>right)right=X;if(Y<base)base=Y;if(Y>top)top=Y;if(w<depth)depth=w;
           projected[k++]=X*lens.aspect*.5;projected[k++]=Y*.5;projected[k++]=w;
         }
         data.models++;if(member.stool)data.fur++;
         data.vertices+=raw.count;
         const side=.5-.5*Math.max(-left,right);
         if((1-top)/2<data.top)data.hair=label+" "+toString(member,i);
         data.top=Math.min(data.top,(1-top)*.5);
         data.low=Math.min(data.low,(1+base)*.5);
         data.edge=Math.min(data.edge,side);
         if(top>.963||base<-.951||side<.014){
           data.crop++;if(data.at.length<7)data.at.push([label,"edge",toString(member,i),right,left,top,base]);
         }
         for(const f of faces){
           if(f.i===i||depth>f.depth+.03||f.x+f.r*3<left*lens.aspect*.5||
             f.x-f.r*3>right*lens.aspect*.5||f.y+f.r*3<base*.5||f.y-f.r*3>top*.5)continue;
           let min=999;
           for(let k=0;k<raw.count*3;k+=3)if(projected[k+2]<f.depth+.036){
             const dx=projected[k]-f.x,dy=projected[k+1]-f.y;
             if(min>dx*dx+dy*dy)min=dx*dx+dy*dy;
           }
           const separation=Math.sqrt(min)/f.r;
           if(separation<data.nearest){
             data.nearest=separation;
             data.tight=label+" "+toString(member,i)+" > "+toString(cast[f.i],f.i);
           }
           if(separation<1){
             data.hidden++;if(data.at.length<7)data.at.push([label,"occluded",toString(member,i),toString(cast[f.i],f.i),separation]);
           }
         }
       }
     };
     const cloth=(place,k)=>({...visitor,kind:place?"broadcast":"self",look:{...visitor.look,
       hairStyle:styles[(k+place*5)%12],body:bodies[(Math.floor(k/12)+place)%4],outfit:robes[(k+place)%5]}});
     const phases=full?48:12;
     for(let round=0;round<phases;round++){
       const k=full?round:round+(round%4)*12;
       const models=Array.from({length:count},(_,j)=>cloth(j,k));
       for(let pose=0;pose<4;pose++)test(k+"-"+pose,models,pose);
       if(full&&round%2===1){
         test("wave"+k,models,1,.047,false);
         test("inward"+k,models,2,.043,false);
       }
     }
     if(count>4&&full){
       const cut=Math.floor(count/2);
       for(let hair=0;hair<styles.length;hair++){
         const models=Array.from({length:count},(_,i)=>{
           const m=cloth(i,hair);
           m.look.body=i<cut?"tall":"petite";
           m.look.hairStyle=i<cut?styles[hair]:"shortModern";
           return m;
         });
         for(let pose=0;pose<4;pose++)test("tier"+hair+"-"+pose,models,pose);
         for(let k=0;k<8;k++)test("turn"+hair+"-"+k,models,
           models.map((_,j)=>j<cut?2:k%4),.024+.007*k,false);
       }
     }
     if(count>1){
       for(let start=0;start<local.length;start+=full?1:3){
         const models=[visitor,...Array.from({length:count-1},(_,j)=>local[(start+j)%local.length])];
         for(let pose=0;pose<4;pose++)test("met"+start+"-"+pose,models,pose);
         test("mixed"+start,models,models.map((_,j)=>(j+start)%4),.042,false);
       }
     }
     if(count>1){
       const cats=local.filter(p=>"coatKind" in p.subject);
       if(cats.length<3)throw Error("Fewer than three temple cats");
       for(let hair=0;hair<(full?styles.length:2);hair++){
         for(let places=0;places<count;places++){
           const mixed=Array.from({length:count},(_,i)=>(i+places)%count);
           const crowd=Array.from({length:count},(_,i)=>{
             if(i===1)return cats[(hair+places)%cats.length];
             const m=cloth(i,hair);
             m.look.body=(count<=4||mixed[i]<Math.floor(count/2))?"tall":"petite";
             m.look.hairStyle=m.look.body==="tall"?styles[hair]:"shortModern";
             return m;
           });
           const seq=full?[0,1,2,3,4]:[1,2];
           for(const pose of seq){
             const gestures=crowd.map((_,j)=>pose===4?(j+places)%4:pose);
             test("seat"+places+"-"+hair+"-"+pose,crowd,gestures,.021+.005*(hair%8),pose===0||pose===3,mixed);
           }
           if(count>3){
             const withPets=crowd.slice();
             for(let i=1;i<=3;i++)withPets[i]=cats[i-1];
             test("cats"+places+"-"+hair,withPets,hair%4,.037,false,mixed);
           }
         }
       }
     }
     s.groupPhoto(null);
     return data;
   },{count,full});
   console.log(count,report.frames,report.models,report.vertices,report.fur,"margin",...[report.edge,report.top,report.low,report.nearest].map(v=>v.toFixed(5)),
     report.crop,report.hidden,report.taps,report.misses,report.hair,report.tight);
   if(report.crop||report.hidden||report.misses)console.log("Cases",JSON.stringify(report.at.slice(0,3)));
   totals.push(report);writeFileSync(join(dir,width+".json"),JSON.stringify(totals,null,1));
 }
 assert.ok(totals.every(g=>g.models===g.frames*g.count&&g.vertices>100000&&g.crop===0&&g.hidden===0&&g.misses===0&&g.top>0&&g.low>0&&g.edge>0));
});
