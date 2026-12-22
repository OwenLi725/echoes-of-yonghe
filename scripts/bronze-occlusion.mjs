// Bake hemispherical visibility for the static casting, once per revision.
// Run from yonghe-echo with node --experimental-strip-types scripts/bronze-occlusion.mjs
// This is offline. No depth render passes or ray queries are needed at runtime.
import { writeFileSync,readFileSync } from 'node:fs';
import {standingBronze,STANDING,DISTANCES} from "../src/scene/standingBronzes.ts";
import {carveBudai} from "../src/scene/gateSculpture.ts";
import {carveIcon,ICONS} from "../src/scene/northSculpture.ts";
import { carveBronze } from '../src/scene/bronzeSculpture.ts';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
const size=896;
const samples=112;
const { cos,sin,sqrt,abs,min,max,floor,ceil }=Math;
function bake(g,center=600,spanY=1570){
 const positions=g.attributes.position.array,normals=g.attributes.normal.array;
 const n=positions.length/3;
 const idx=g.index.array;
 const z=new Float32Array(size*size);
 const x1=new Float32Array(n),y1=new Float32Array(n),z1=new Float32Array(n);
 const hits=new Float32Array(n),weights=new Float32Array(n);
 for(let s=0;s<samples;s++){
  // Fibonacci sphere, tilted to keep the integration stable on flat rings.
  const b=s*(3-Math.sqrt(5))*Math.PI+.223;
  const up=(s+.5)*2/samples-1, span=sqrt(1-up*up);
  const co=cos(b),si=sin(b);
  z.fill(-2000);
  for(let i=0;i<n;i++){
   const x=positions[i*3],y=positions[i*3+1]-center,h=positions[i*3+2];
   const w=si*x+co*h;
   x1[i]=size*(.5+(x*co-h*si)/spanY);
   y1[i]=size*(.5+(y*span-up*w)/spanY);
   z1[i]=span*w+up*y;
  }
  for(let t=0;t<idx.length;t+=3){
   const a=idx[t],b=idx[t+1],c=idx[t+2];
   const x=x1[a],y=y1[a],d=z1[a];
   const bx=x1[b]-x,by=y1[b]-y,bd=z1[b]-d;
   const cx=x1[c]-x,cy=y1[c]-y,cd=z1[c]-d;
   const det=bx*cy-cx*by;
   if(abs(det)<.00005)continue;
   const u1=cy/det,u2=-cx/det,v1=-by/det,v2=bx/det;
   const left=ceil(min(x,x1[b],x1[c])),right=floor(max(x,x1[b],x1[c]));
   const top=ceil(min(y,y1[b],y1[c])),bottom=floor(max(y,y1[b],y1[c]));
   for(let row=top;row<=bottom;row++){
    let u=u1*(left-x)+u2*(row-y),v=v1*(left-x)+v2*(row-y);
    for(let col=left;col<=right;col++,u+=u1,v+=v1){
     if(u<0||v<0||u+v>1)continue;
     const k=row*size+col;
     z[k]=max(z[k],d+bd*u+cd*v);
    }
   }
  }
  for(let i=0;i<n;i++){
   const dot=abs((normals[3*i]*si+normals[3*i+2]*co)*span+normals[3*i+1]*up);
   const k=Math.round(y1[i])*size+Math.round(x1[i]);
   const amount=max(.05,dot);
   const exposed=z[k]-z1[i]<1.8/(dot+.05);
   weights[i]+=amount;
   if(exposed)hits[i]+=amount;
  }
 }
 let values=Float32Array.from(hits,(h,i)=>min(1,2.02*h/weights[i]));
 // Relax any sub-texel noise without crossing narrow physical gaps.
 for(let pass=0;pass<2;pass++){
  const sums=new Float32Array(n),num=new Uint16Array(n);
  for(let t=0;t<idx.length;t+=3)for(let k=0;k<3;k++){
   const a=idx[t+k],b=idx[t+(k+1)%3];
   sums[a]+=values[b];num[a]++;sums[b]+=values[a];num[b]++;
  }
  values=values.map((v,i)=>v*.43+.57*sums[i]/(num[i]||1));
 }
 return Buffer.from(values.map(v=>Math.round(255*v)));
}
// The same hemispherical sampler works for details at the scale of a
// roof tile. Express them in millimetres before applying the depth bias.
async function fire(){
 const {createServer}=await import("vite");
 const sandbox=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},
   optimizeDeps:{noDiscovery:true,include:[]},logLevel:"error"});
 const path="src/assets/palace/raking.json",data={};
 try{
  const {Model}=await sandbox.ssrLoadModule("/src/scene/atelier/studio.ts");
  const {chiwen}=await sandbox.ssrLoadModule("/src/scene/atelier/chiwen.ts");
  const {carveBeast}=await sandbox.ssrLoadModule("/src/scene/atelier/roofBeasts.ts");
  const {procession}=await sandbox.ssrLoadModule("/src/scene/atelier/ridgeMarks.ts");
  for(const kind of [...procession,"chiwen"]){
    data[kind]=[];
    for(const light of [false,true]){
      const g=new Model(false,light);
      if(kind==="chiwen")chiwen(g);else carveBeast(g,kind);
      const geometry=g.geometry().scale(1000,1000,1000);
      const visibility=bake(geometry,422,1614);
      data[kind].push(visibility.toString("base64"));
      console.log(kind,light?"far":"near",g.count,"fired vertices");
      geometry.dispose();
    }
  }
  const bytes=JSON.stringify(data).replaceAll('],"','],\n"')+"\n";
  if(process.argv.includes("--check"))assert.ok(bytes===readFileSync(path,"utf8"));
  else writeFileSync(path,bytes);
 }finally{await sandbox.close()}
}

async function mirror(){
 const {createServer}=await import("vite");
 const sandbox=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},
   optimizeDeps:{noDiscovery:true,include:[]},logLevel:"error"});
 const path="src/assets/palace/caisson.json";
 try{
   const {Model}=await sandbox.ssrLoadModule("/src/scene/atelier/studio.ts");
   const {palaceDragon}=await sandbox.ssrLoadModule("/src/scene/atelier/palaceDragon.ts");
   const {scroll}=await sandbox.ssrLoadModule("/src/scene/atelier/palaceScroll.ts");
   const carving=new Model(),wood=new Model();
   palaceDragon(carving);
   scroll(wood);
   const geometry=carving.geometry().scale(1000,1000,1000);
   const shadow=bake(geometry,0,3910);
   geometry.dispose();
   const timber=wood.geometry().translate(-.712,.171,0).scale(1000,1000,1000);
   const gold=bake(timber,0,1315);
   timber.dispose();
   const bytes=JSON.stringify({dragon:shadow.toString("base64"),scroll:gold.toString("base64")})+"\n";
   console.log(carving.count,"mirror vertices",wood.count,"scroll vertices",createHash("sha256").update(bytes).digest("hex"));
   if(process.argv.includes("--check"))assert.ok(bytes===readFileSync(path,"utf8"));
   else writeFileSync(path,bytes);
 }finally{await sandbox.close()}
}

if(process.argv.includes("--ceiling"))await mirror();
else if(process.argv.includes("--roofs"))await fire();
else bakeBronze();

function bakeBronze(){
 const all=[];
 const north=process.argv.includes('--north');
 const gate=process.argv.includes('--gate');
 const shrine=process.argv.includes('--shrine');
 if(shrine)for(const name of STANDING)for(const detail of DISTANCES){
  const ao=bake(standingBronze(name,detail),333,1900);
  console.log(name,detail,ao.length,'vertices',createHash('sha256').update(ao).digest('hex'));
  all.push(ao);
 }else if(gate){
  const ao=bake(carveBudai(),600,1680);
  console.log('gate',ao.length,'vertices',createHash('sha256').update(ao).digest('hex'));
  all.push(ao);
 }else if(north)for(const icon of ICONS){
  const g=carveIcon(icon);
  const ao=icon==='standing'?bake(g,430,1950):bake(g,640,1640);
  console.log(icon,ao.length,'vertices',createHash('sha256').update(ao).digest('hex'));
  all.push(ao);
 } else for(const epoch of [-1,0,1]){
  const g=carveBronze(epoch);
  const ao=bake(g);
  console.log('bronze',epoch,ao.length,'vertices',createHash('sha256').update(ao).digest('hex'));
  all.push(ao);
 }
 const start=Buffer.alloc(4*all.length);
 let offset=start.length;
 all.forEach((part,i)=>{start.writeUInt32LE(offset,4*i);offset+=part.length;});
 all.unshift(start);
 const out=shrine?'src/assets/palace/bronzes.bin':gate?'src/assets/palace/welcome.bin':north?'src/assets/palace/occlusion.bin':'src/assets/sanctum/visibility.bin';
 if(process.argv.includes('--check')) assert.ok(Buffer.concat(all).equals(readFileSync(out)));
 else writeFileSync(out,Buffer.concat(all));
}
