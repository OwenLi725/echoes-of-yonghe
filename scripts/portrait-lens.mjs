// Bake camera paths for a full cycle of motion, rather than following
// individual strands with a live zoom. Run from the game directory.
import {createServer} from "vite";
import {Vector3,PerspectiveCamera} from "three";
import {writeFileSync,readFileSync} from "node:fs";
import {strict as assert} from "node:assert";

const path="src/scene/atelier/mirror.json";
const n=32, tau=2*Math.PI;
const cs=Array.from({length:n},(_,i)=>Math.cos(i*tau/n)),sn=cs.map((_,i)=>Math.sin(i*tau/n));
// Leave extra room on the sides for a nod and a head turn peaking together.
const ty=Math.tan(Math.PI/10)*.865,tx=.8*Math.tan(Math.PI/10)*.823;
const left=new Float64Array(n),right=left.slice(),below=left.slice(),above=left.slice();
const point=new Vector3();
let count=0;
function sample(rig,ids,m){
  rig.group.updateMatrixWorld(true);
  for(const index of ids){
    rig.body.getVertexPosition(index,point).applyMatrix4(rig.body.matrixWorld);
    const {x,y,z}=point,level=m[5]*y+m[13],depth=m[6]*y+m[14];
    for(let k=0;k<n;k++){
      const h=x*cs[k]+z*sn[k],back=z*cs[k]-x*sn[k];
      const up=level+m[9]*back,d=depth+m[10]*back;
      left[k]=Math.max(left[k],h+tx*d);right[k]=Math.min(right[k],h-tx*d);
      below[k]=Math.max(below[k],up+ty*d);above[k]=Math.min(above[k],up-ty*d);
    }
  }
  count+=ids.length;
}

const bell=(array,j)=>((array[(j+n-2)%n]+array[(j+2)%n])+4*(array[(j+n-1)%n]+array[(j+1)%n])+6*array[j])/16;
function fit(){
  // Intersect the perspective-frustum inequalities at each heading.
  // Prefer a lateral shift to losing detail. Keep the eyes near centre.
  const distance=Array.from(left,(x,i)=>Math.max(0,(x-right[i])/(2*tx),(below[i]-above[i])/(2*ty),
    (Math.max(x,-right[i])-.154)/tx,(Math.max(below[i],-above[i])-.212)/ty));
  const aim=(lo,hi,t)=>distance.map((d,i)=>Math.max(lo[i]-d*t,Math.min(hi[i]+d*t,0)));
  const sx=aim(left,right,tx),sy=aim(below,above,ty);
  const shiftX=sx.map((_,i)=>Math.round(bell(sx,i)*100));
  const shiftY=sy.map((_,i)=>Math.round(bell(sy,i)*100));
  // Ease the move through each corner, then enforce the original margins.
  const retreat=distance.map((_,i)=>{
    const x=shiftX[i]/100,y=shiftY[i]/100;
    return Math.max(0,(left[i]-x)/tx,(x-right[i])/tx,(below[i]-y)/ty,(y-above[i])/ty);
  });
  const result=retreat.flatMap((d,i)=>[shiftX[i],shiftY[i],Math.ceil(Math.max(d,bell(retreat,i))*100)]);
  return result.some(Boolean)?result:[];
}
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},logLevel:"error"});
try {
  const {HumanAvatarRig}=await server.ssrLoadModule("/src/scene/atelier/walker.ts");
  const {createDefaultPublicLook,HAIR_STYLE_OPTIONS,BODY_OPTIONS}=await server.ssrLoadModule("/src/state/avatarStudio.ts");
  const {portraitHeight}=await server.ssrLoadModule("/src/scene/atelier/portraitLens.ts");
  const output={};
  const camera=new PerspectiveCamera(36,.8,.04,20);
  for(const {id:hairStyle} of HAIR_STYLE_OPTIONS){
    const sizes=output[hairStyle]={};
    for(const {id:body} of BODY_OPTIONS){
      const height=portraitHeight[body];
      camera.position.set(0,1.515*height+.124,2.174*Math.sqrt(height));
      camera.lookAt(0,1.515*height,.045);
      camera.updateMatrixWorld();
      left.fill(-100);right.fill(100);above.fill(100);below.fill(-100);
      for(const expression of ["warmSmile","aloof"]){
        const actor=new HumanAvatarRig({...createDefaultPublicLook(),hairStyle,body,expression});
        const skin=actor.body.geometry.getAttribute("skinIndex"),ids=[];
        const names=new Set(["head","locks","tips","silk","pendant","second chain","second drop","left earring","right earring"]);
        for(let i=0;i<skin.count;i++)if(names.has(actor.body.skeleton.bones[skin.getX(i)].name))ids.push(i);
        assert(ids.length>1000);
        for(let j=0;j<28;j++){
          const phase=tau*j/28;
          actor.animate("walking",phase,j/34,true,1/34,2.424,0);
          sample(actor,ids,camera.matrixWorldInverse.elements);
        }
        for(const action of ["still","chanting"]){
          actor.animate(action,0,0,true,1/60,0,0);
          for(let j=0;j<28;j++){
            const time=j*1.643;
            actor.animate(action,0,time,false,.07,0,0);
            actor.animate(action,0,time,false,.07,0,0);
            sample(actor,ids,camera.matrixWorldInverse.elements);
          }
        }
        actor.dispose();
      }
      sizes[body]=fit();
    }
    console.log(hairStyle,count);
  }
  const bytes=JSON.stringify(output).replaceAll('},"','},\n"')+"\n";
  if(process.argv.includes("--check"))assert.equal(bytes,readFileSync(path,"utf8"));
  else writeFileSync(path,bytes);
  console.log(count,"skinned positions",n,"directions",bytes.length,"bytes");
}finally{await server.close()}
