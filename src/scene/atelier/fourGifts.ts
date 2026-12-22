import * as T from "three";
import {mix,smooth,type P,tau} from "./carver";
import {dragon,wings} from "./darters";
import {magnoliaBlossoms} from "./yulan";
import type {Model,Studio} from "./studio";
import type {Season} from "../../types/sanctuary";
import type {CatchPose} from "./catchPose";

// A single large fan leaf. The two sides of the notch are separate
// surfaces. Follow the corrugated fan all the way to each curling tip.
export function fanLeaf(g:Model){
  g.line("#995730",[[.025,.004,-.096],[.014,.003,-.047],[0,.008,0]],[.0014,.0022,.0027],0,6,3);
  for(const s of [-1,1]){
    const blade=(u:number,v:number):P=>{
      const a=s*(.008+u*1.374);
      const notch=1-.31*Math.exp(-32*u);
      const lip=1+.026*Math.sin(9*u+s)+.012*Math.sin(39*u)-.179*smooth(.762,1,u);
      const r=.002+v*.146*lip*notch;
      const x=r*Math.sin(a),z=r*Math.cos(a);
      return [x,.008+.407*z-.101*x*s+.373*v*z+.027*x+.243*x*x+
        .0028*v*Math.sin(21*u*Math.PI)+.011*v*v*Math.sin(u*6.28+.4),z];
    };
    g.patch(65,13,s>0?"#f7b622":"#ffc42d",0,(u,v)=>{
      const [x,y,z]=blade(u,v);
      return [x,y,z,.632+.451*v+.113*Math.cos(Math.PI*21*u+.93*v)];
    },false,true);
    for(let i=0;i<14;i++){
      const u=(i+.181)/14;
      const vein=(v:number,offset=0):P=>{
        const [x,y,z]=blade(u+offset,v);return [x,y+.0003,z];
      };
      g.line("#ffe383",[vein(.038),vein(.419),vein(.743),vein(.981)],
        [.00095,.00083,.00057,.00023],0,4,2);
      g.line("#e99b18",[vein(.419),vein(.71,.029),vein(.963,.046)],
        [.00057,.00042,.00017],0,4,2);
    }
    const edge:P[]=[];
    for(let i=0;i<=53;i++)edge.push(blade(i/53,1));
    g.line("#f9de70",edge,.0012,0,4);
  }
}

// The little star has six main branches. Powder sits beneath it rather
// than balancing a flat white mark on one edge of the thumb.
export function snowStar(g:Model){
  for(let i=0;i<13;i++){
    const a=2.4*i,r=.008*Math.sqrt(i);
    g.dome(i%2?"#dcebf6":"#fffaf3",[Math.sin(a)*r,.006+(.026-r*.71),Math.cos(a)*r],
      [.016,.013,.018],0,8,6);
  }
  g.dome("#fffafa",[0,.012,0],[.041,.014,.038],0,14,9);
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    const at=(r:number,w=0):P=>[r*Math.sin(a)+w*Math.cos(a),.088+.878*(r*Math.cos(a)-w*Math.sin(a)),
      .011+.48*(r*Math.cos(a)-w*Math.sin(a))];
    g.line("#68b9e3",[at(.002),at(.026),at(.077)],[.005,.0046,.0023],0,6);
    g.dome("#fffdf8",at(.078),[.005,.006,.005],0,7,5);
    g.line("#fbffff",[at(.019),at(.023,.013),at(.017,.022)],.0027,0,6);
    for(const s of [-1,1]){
      g.line("#b8e4f9",[at(.032),at(.053,.021*s),at(.058,.024*s)],
        [.0038,.0029,.0019],0,5);
      g.line("#8ad2ee",[at(.054),at(.069,.014*s)],[.003,.0022],0,5);
    }
  }
  g.dome("#fbffff",[0,.088,.011],[.011,.011,.011],0,12,8);
}

export class FourGifts {
  readonly root=new T.Group();
  private bloom:T.Mesh;
  private summer:T.Mesh;
  private leaf:T.Mesh;
  private star:T.Mesh;
  private silk:ReturnType<typeof wings>;
  private specks:T.InstancedMesh;
  private grain=new T.Object3D();
  private tint={value:1};
  constructor(private studio:Studio,parent:T.Group){
    this.root.visible=false;
    this.root.name="In the visitor's palm";
    parent.add(this.root);
    const make=(shape:T.BufferGeometry,name:string,glow=0)=>{
      const material=studio.track(new T.MeshStandardMaterial({vertexColors:true,
        side:T.DoubleSide,roughness:.529,metalness:.024,emissive:0xffe6c6,emissiveIntensity:glow}));
      // Like the wash of a face, thin petals transmit light through
      // their backs. Keep a little local colour under dark red eaves.
      material.customProgramCacheKey=()=>"palm-painted-v1";
      material.onBeforeCompile=shader=>{
        shader.uniforms.uPorcelain=this.tint;
        shader.fragmentShader="uniform float uPorcelain;\n"+shader.fragmentShader
          .replace("#include <opaque_fragment>",`
            float sideLight=.5+.5*dot(normal,normalize(vec3(.4,.824,.53)));
            outgoingLight=mix(outgoingLight,diffuseColor.rgb*uPorcelain*(.583+.713*sideLight)+totalEmissiveRadiance,.798);
            #include <opaque_fragment>
          `);
      };
      const mesh=new T.Mesh(shape,material);
      mesh.name=name;mesh.visible=false;
      this.root.add(mesh);return mesh;
    };
    const flower=magnoliaBlossoms([{point:[0,.015,0],angle:1.93,size:.683,open:.952,sun:.893}],true).tree;
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      const x=Math.sin(a)*.024,z=Math.cos(a)*.024;
      flower.line("#d1863a",[[.61*x,.021,.61*z],[x,.078,z]],.0017,0,5);
      flower.dome("#ec9c2c",[x,.078,z],[.0042,.009,.0042],0,7,5);
    }
    // Near the stem the fine veins are a much deeper rose. Preserve
    // a light rim along the turned edge even beneath the dark eaves.
    for(let i=0;i<flower.count;i++){
      const n=i*3;
      if(flower.surface[n+2]!==3)continue;
      const u=flower.surface[n],v=flower.surface[n+1];
      const root=1-smooth(.027,.715,v);
      const rib=Math.sin(49.751*u+.49*v);
      const border=smooth(.349,.529,Math.abs(u-.5));
      flower.tint[n]*=1-.12*root+.07*border;
      flower.tint[n+1]*=1-.62*root+.06*border-.038*rib*root;
      flower.tint[n+2]*=1-.45*root+.052*border-.059*rib*root;
    }
    this.bloom=make(studio.track(flower.geometry(true)),"Fallen magnolia",.038);
    this.summer=make(studio.shape("Vermilion back",g=>dragon(g,false)),"Darter at rest",.053);
    this.silk=wings(studio);
    // Write wing depth so the portrait lens resolves the veins instead
    // of reading the distant temple behind a transparent membrane.
    this.silk.material.depthWrite=true;
    this.summer.add(this.silk);
    this.summer.scale.setScalar(.832);
    this.leaf=make(studio.shape("Folded fan leaf",fanLeaf),"Ginkgo fan",.044);
    this.star=make(studio.shape("Six spokes of ice",snowStar),"New snow",.077);
    const crystal=studio.track(new T.OctahedronGeometry(1));
    const film=studio.track(new T.MeshBasicMaterial({color:0xe9f9ff}));
    this.specks=studio.track(new T.InstancedMesh(crystal,film,18));
    this.specks.frustumCulled=false;
    this.star.add(this.specks);
  }
  display(pose:CatchPose,season:Season,reduced:boolean){
    const show=pose.shown;
    this.tint.value=1.07-.43*this.studio.workshop.afterglow;
    this.root.visible=show>.001;
    if(!this.root.visible)return;
    const distance=pose.flight(this.root.position,reduced);
    const t=reduced?0:pose.rise;
    const spring=this.bloom.visible=season==="spring";
    const summer=this.summer.visible=season==="summer";
    const gold=this.leaf.visible=season==="autumn";
    this.star.visible=season==="winter";
    this.root.scale.setScalar(show);
    this.root.rotation.set(.031*pose.settling+.28*distance*Math.sin(9.73*t),.57*distance*Math.cos(t*7.9),
      .37*distance*Math.sin(4.137*t),"YXZ");
    if(spring){
      // Settle the base of the curved calyx against the pad of the
      // palm. A steep tilt would put the outer lip through a finger.
      this.bloom.position.y=-.015807;
      this.bloom.rotation.set(.067,distance*.917,0);
    }else if(summer){
      this.summer.position.set(0,.0363,.005);
      this.summer.rotation.set(.016,-.847+.19*distance,.024,"YXZ");
      const {phase,fold}=this.silk.material.uniforms;
      fold.value=1-smooth(.002,.119,distance);
      phase.value=(t-2.18)*4.716+Math.min(0,t-1.947)*73.263;
    }else if(gold){
      this.leaf.position.y=-.00553;
      this.leaf.rotation.set(.052,.15+distance*3.481,.018);
    }else{
      this.star.position.y=.00156;
      const dust=this.grain;
      for(let i=0;i<this.specks.count;i++){
        const a=i*2.39+t*.241,u=(i*.722+t*(.403+i*.0071))%1;
        const r=.076+.103*Math.sin(Math.PI*u);
        dust.position.set(Math.sin(a)*r,.042+.251*(1-u),.07*Math.cos(a));
        dust.rotation.set(a,u*6.181,2.1*t);
        dust.scale.setScalar((.0024+.0038*(i%3)/2)*Math.sin(Math.PI*u));
        dust.updateMatrix();this.specks.setMatrixAt(i,dust.matrix);
      }
      this.specks.instanceMatrix.needsUpdate=true;
    }
  }
}
