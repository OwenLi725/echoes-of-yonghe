import assert from "node:assert/strict";
import {visit} from "./compiledCourt.mjs";

// A low, oblique camera can reveal a beam that cuts through the front
// of a sign. Inspect the final merged geometry at both levels of detail.
await visit("plaqueClearance","1334",async({p,width})=>{
 const result=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage,arch=s.arch.root;
   const point=s.camera.position.clone(),q=point.clone();
   const local=s.camera.matrixWorld.clone(),toWorld=local.clone(),rot=local.clone(),read=local.clone();
   const signs=[],panels=[],seen=new Set(),things=[];
   arch.updateWorldMatrix(true,true);
   arch.traverse(o=>{
     // Ignore the GPU draw batch. Its sources below retain the original
     // instance matrices and the selected near or far geometry.
     const g=o.geometry;if(!o.isMesh||!g||!g.attributes.position||o.isSkinnedMesh||o.isBatchedMesh||o.name==="Polychrome fittings")return;
     const m=o.material;
     const image=m?.map?.image;
     if(image?.width===1536&&image?.height===2640){
       panels.push(o);
       const {position,uv}=g.attributes;
       for(let at=16;at<position.count;at+=24){
         const v=i=>q.clone().fromBufferAttribute(position,at+i).applyMatrix4(o.matrixWorld);
         const u=v(0),d=v(3),x=v(1).sub(u),y=v(2).sub(u);
         const w=x.length(),h=y.length(),mid=u.lerp(d,.5);
         const tx=uv.getX(at),ty=1-uv.getY(at);
         const slot=Math.floor(tx*2)+Math.floor(ty*11)*2;
         seen.add(slot);
         x.normalize();y.normalize();
         const z=y.clone().cross(x);
         signs.push({number:slot,x,y,z,mid,w,h});
       }
       return;
     }
     if(m?.depthWrite===false||m?.opacity<.1||m?.alphaTest>.2)return;
     if(!g.boundingSphere)g.computeBoundingSphere();
     things.push(o);
   });
   const analysed=[];
   for(const {number,x,y,z,mid,w,h} of signs)for(const near of [true,false]){
     s.arch.studio.update(mid.x,mid.z+(near?0:62));
     arch.updateWorldMatrix(true,true);
     local.makeBasis(x,y,z).setPosition(mid).invert();
     const cx=Math.ceil(91*w/h),cy=91;
     const cover=new Uint8Array(cx*cy),support=new Uint8Array(cx*cy);
     const items=new Set();
     const skip=Math.max(.014,Math.min(w,h)*.019),W=w/2-skip,H=h/2-skip;
     const scan=(o,mat)=>{
       const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
       const m=g.boundingSphere;
       const name=(o.name||o.material?.name||("mesh"+o.id))+"/"+(o.parent?.name||"-");
       point.copy(m.center).applyMatrix4(mat);
       const r=m.radius*mat.getMaxScaleOnAxis();
       if(Math.abs(point.x)>r+w*.5||Math.abs(point.y)>r+h*.5||point.z>r+.583||point.z<-r-.761)return;
       const pos=g.attributes.position,attr=g.index;
       const count=pos.count,inds=attr?.array;
       const total=inds?inds.length:count,buffer=new Float32Array(count*3);
       for(let i=0;i<count;i++){
         point.fromBufferAttribute(pos,i).applyMatrix4(mat);
         buffer[3*i]=point.x;buffer[3*i+1]=point.y;buffer[3*i+2]=point.z;
       }
       const I=inds;
       for(let i=0;i<total;i+=3){
         const A=(I?I[i]:i)*3,B=(I?I[i+1]:i+1)*3,C=(I?I[i+2]:i+2)*3;
         const z1=buffer[A+2],z2=buffer[B+2],z3=buffer[C+2];
         if(Math.max(z1,z2,z3)<-.761||Math.min(z1,z2,z3)>.583)continue;
         const x1=buffer[A],x2=buffer[B],x3=buffer[C];
         const xMin=Math.min(x1,x2,x3),xMax=Math.max(x1,x2,x3);
         if(xMax<-W||xMin>W)continue;
         const y1=buffer[A+1],y2=buffer[B+1],y3=buffer[C+1];
         const yMin=Math.min(y1,y2,y3),yMax=Math.max(y1,y2,y3);
         if(yMax<-H||yMin>H)continue;
         const X=x2-x1,Y=y2-y1,U=x3-x1,V=y3-y1;
         const det=X*V-Y*U;
         if(Math.abs(det)<.0000001)continue;
         const xlo=Math.max(0,Math.floor((xMin+W)*cx/(2*W))),xhi=Math.min(cx-1,Math.floor((xMax+W)*cx/(2*W)));
         const ylo=Math.max(0,Math.floor((yMin+H)*cy/(2*H))),yhi=Math.min(cy-1,Math.floor((yMax+H)*cy/(2*H)));
         for(let j=ylo;j<=yhi;j++)for(let k=xlo;k<=xhi;k++){
           const p=(k+.5)*2*W/cx-W-x1,q=(j+.5)*2*H/cy-H-y1;
           const u=(p*V-q*U)/det,v=(q*X-p*Y)/det;
           if(u<0||v<0||u+v>1)continue;
           const depth=z1+(z2-z1)*u+(z3-z1)*v;
           if(depth<=-.008&&depth>=-.179)support[j*cx+k]=1;
           if(depth<-.0002||depth>.583)continue;
           cover[j*cx+k]=1;
           items.add(name);
         }
       }
     };
     for(const o of things){
       toWorld.multiplyMatrices(local,o.matrixWorld);
       if(o.isInstancedMesh){
         for(let i=0;i<o.count;i++){
           o.getMatrixAt(i,read);rot.multiplyMatrices(toWorld,read);scan(o,rot);
         }
       }else scan(o,toWorld);
     }
     const sum=x=>x.reduce((a,b)=>a+b,0);
     analysed.push({slot:number,near,samples:cx*cy,covered:sum(cover),support:sum(support),items:[...items]});
   }
   return {panels:panels.length,boards:signs.length,labels:seen.size,analysed};
 });
 assert.deepEqual([result.panels,result.boards,result.labels,result.analysed.length],[2,21,20,42]);
 let samples=0,minSupport=Infinity;
 for(const row of result.analysed){
   assert.equal(row.covered,0,JSON.stringify(row));
   assert(row.support>0,JSON.stringify(row));
   samples+=row.samples;
   minSupport=Math.min(row.support,minSupport);
 }
 console.log("Clear inscriptions",width,result.boards,result.labels,samples,minSupport);
 // Keep both levels of the upper galleries closed from outside. A solid
 // cap over the interior would hide the tall figure from someone below.
 const results=await p.evaluate(()=>{
   const s=window.__yongheSanctuary.stage,arch=s.arch.root,studio=s.arch.studio;
   const point=s.camera.position.clone(),tool=new s.raycaster.constructor();
   const checks=[];
   const focus=[
    [0,-158,"wanfu_pavilion / five bays","wanfu_pavilion / glazed crown",6.64,22.07,5.25],
    [26.16,-158,"Balcony tower",null,6.382,13,3.29],
    [-26.16,-158,"Balcony tower",null,6.382,13,3.29]
   ];
   for(const [x,z,house,roof,low,high,keep] of focus)for(const near of [true,false]){
     studio.update(x,near?z:z+61);arch.updateWorldMatrix(true,true);
     const set=[];let area=0;
     arch.traverse(o=>{
       if(o.name!==house&&o.name!==roof)return;
       const m=o.matrixWorld.elements;
       if(Math.abs(x-m[12])+Math.abs(z-m[14])>.2)return;
       if(o.geometry){set.push(o);area+=o.geometry.index.count/3}
     });
     const grid=72,rows=309,axes=[0,Math.PI/2,Math.PI,3*Math.PI/2],sweeps=[];
     for(const slope of [-.314,0,.314]){
      for(const theta of axes){
       const hits=new Uint8Array((grid+1)*rows);const sin=Math.sin(theta),cos=Math.cos(theta);
       // Orthographic rows on each face. Project to a plane through the
       // centre of the structure, keeping only the near half.
       for(const o of set){
         const g=o.geometry,idx=g.index.array,P=g.attributes.position;
         const X=new Float32Array(P.count),Y=new Float32Array(P.count),Z=new Float32Array(P.count);
         for(let i=0;i<P.count;i++){
           point.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);
           const u=point.x-x,v=point.z-z;
           const depth=Z[i]=u*sin+v*cos;
           X[i]=((u*cos-v*sin)/keep+1)*grid/2;
           Y[i]=(point.y-slope*(depth-(house==="Balcony tower"?5:8))-low)/(high-low)*rows;
         }
         for(let i=0;i<idx.length;i+=3){
           const a=idx[i],b=idx[i+1],c=idx[i+2];
           if(Math.max(Z[a],Z[b],Z[c])<.78)continue;
           const x0=X[a],y0=Y[a],x1=X[b],y1=Y[b],x2=X[c],y2=Y[c];
           const u=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),v=Math.min(grid,Math.floor(Math.max(x0,x1,x2)));
           if(v<u)continue;
           const f=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),r=Math.min(rows-1,Math.floor(Math.max(y0,y1,y2)));
           if(r<f)continue;
           const du=x1-x0,dv=x2-x0,df=y1-y0,dr=y2-y0,area=du*dr-dv*df;
           if(Math.abs(area)<1e-8)continue;
           for(let j=f;j<=r;j++)for(let k=u;k<=v;k++){
             const l=((k-x0)*dr-(j-y0)*dv)/area,t=((j-y0)*du-(k-x0)*df)/area;
             if(l>=0&&t>=0&&l+t<=1&&Z[a]+(Z[b]-Z[a])*l+(Z[c]-Z[a])*t>.78)hits[j*(grid+1)+k]=1;
           }
         }
       }
       const miss=[];let empty=0;
       for(let j=0;j<rows;j++){
         const count=hits.slice(j*(grid+1),(j+1)*(grid+1)).reduce((a,b)=>a+b,0);
         if(count<=grid){miss.push(low+(high-low)*j/rows);empty+=grid+1-count}
       }
       if(empty)sweeps.push([slope,axes.indexOf(theta),empty,+miss[0].toFixed(3),+miss.at(-1).toFixed(3)]);
      }
     }
     let center=0,probes=0;
     if(roof){
       tool.far=14;
       for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
         probes++;
         tool.ray.origin.set(x+i*.712,6.79,z+j*.736);
         tool.ray.direction.set(0,1,0);if(tool.intersectObjects(set,false).length)center++;
       }
     }
     checks.push({x,near,n:set.length,area,rays:12*rows*(grid+1),empty:sweeps.reduce((a,b)=>a+b[2],0),center,probes,sweeps});
   }
   return checks;
 });
 assert.equal(results.length,6);
 for(const row of results){
   assert.equal(row.n,row.x===0?2:1,JSON.stringify(row));
   assert.equal(row.empty,0,JSON.stringify(row));
   assert.equal(row.center,0,JSON.stringify(row));
   assert.equal(row.probes,row.x===0?121:0,JSON.stringify(row));
 }
 console.log("Closed galleries",width,results.reduce((a,b)=>a+b.rays,0),results.reduce((a,b)=>a+b.probes,0));
});
