import * as T from "three";
import { HALL_COLUMNS, PILLAR } from "../../world/worldLayout";
import {glancingLight,type RakingLight} from "./rakingLight";
import type { Studio } from "./studio";
import { Carver, gauss, mix, smooth, tau } from "./carver";

const lotus=1, cinnabar=2, gilt=3, enamel=4;
const petals=16;
type Course=[rise:number,radius:number,light:number];

// A continuous turned profile leaves no slits between petals or through
// the pearl band. Both levels of detail sit within the sightline cones.
function foot() {
  const count=24, bowl=26, beads=9;
  const steps:Course[]=[
    [0,.552,.18],[.017,.552,.46],[.025,.549,.9],[.03,.54,1.05],
    [.031,.525,.77],[.035,.52,.33],[.039,.522,.57],[.042,.529,.85],
    [.047,.531,1.04],[.052,.528,.96],[.055,.518,.5],
  ];
  const start=steps.length-1;
  for(let i=1;i<=bowl;i++){
    const v=i/bowl;
    steps.push([.055+.144*v,.518-.073*v-.013*Math.sin(v*Math.PI),.71]);
  }
  steps.push([.203,.453,.86],[.206,.462,1.07],[.212,.462,.94],[.215,.457,.65],[.217,.441,.31]);
  const string=steps.length-1;
  for(let i=1;i<=beads;i++)steps.push([.217+.036*i/beads,.441,.66]);
  steps.push([.256,.454,.84],[.259,.461,1.04],[.264,.461,1.02],
    [.273,.456,.96],[.279,.445,.98],[.28,.434,.99],
    [.28,.422,.91],[.2787,.418,.53],[.28,.414,.93],[.28,.369,.69],[.28,.345,.51],[.28,.321,.2],[.28,.292,.09]);
  // The continuous ring has the lotus coordinate only in the bowl.
  // Leave the bordering fillets unpainted at both ends of a repeat.
  const rings=steps.map((_,j)=>j>=start&&j<=start+bowl?count*petals:
    j>=string&&j<=string+beads?288:96);
  return Carver.turnedStone(rings,"#9b9383",lotus,(u,_v,i,j)=>{
    let angle=u;
    const [y,core,ao]=steps[j];
    let radius=core,light=ao,t=-1;
    if(j>=start&&j<=start+bowl){
      t=(j-start)/bowl;
      // Bend the meridians around the shoulder of each petal. Equal
      // angular spacing would cut little teeth into the curving crease.
      const k=2*((i%count)/count)-1,p=Math.abs(k);
      const w=.96*Math.pow(Math.sin(Math.PI*(.021+.94*t)),.31);
      const bend=.75+(w-.75)*smooth(0,.097,t)*smooth(1,.893,t);
      const x=p<.75?p*bend/.75:bend+(p-.75)*(1-bend)*4;
      angle+=Math.sign(k)*(x-p)/2/petals;
      const edge=w-x;
      const curl=Math.sin(Math.PI*t);
      const ridge=gauss(edge-.14,.13);
      const pair=gauss(x-.33,.26);
      const leaf=smooth(-.04,.18,edge);
      const arch=leaf*(.013+.006*pair+.0055*gauss(x,.087))+.013*ridge;
      const bud=(1-leaf)*gauss(1-x,.31)*(.4+.56*curl);
      radius+=curl*(arch+.0175*bud-.003*gauss(edge,.055))+.0045*leaf*gauss(t-.12,.086)*curl;
      light=(.425+.43*leaf+.14*ridge+.23*bud+.085*pair-.22*gauss(edge,.065))*
        (.73+.27*smooth(0,.15,t))*(1-.37*smooth(.87,1,t));
    }else if(j>=string&&j<=string+beads){
      const v=(j-string)/beads;
      const arc=Math.sin(3*petals*tau*u*.5);
      const rise=Math.sin(Math.PI*v)*Math.abs(arc);
      radius+=.025*Math.pow(rise,.72);
      light=.335+.72*Math.pow(rise,.47);
    }
    return [radius*Math.sin(tau*angle),y,radius*Math.cos(tau*angle),light,petals*angle,t];
  });
}

function column(m:Carver) {
  const n=72;
  const taper=(y:number)=>mix(PILLAR.foot,PILLAR.top,y/PILLAR.height);
  function wheel(col:string,kind:number,turns:Course[],repeat=1){
    const first=turns[0][0],span=turns.at(-1)![0]-first;
    m.patch(n,turns.length-1,col,kind,(u,_v,_i,j)=>{
      const [y,depth,light]=turns[j],r=taper(y)-depth,a=tau*u;
      return [r*Math.sin(a),y,r*Math.cos(a),light,u*repeat,(y-first)/span];
    },true);
  }
  wheel("#893d2b",cinnabar,[
    [.251,.015,.29],[.46,.015,.38],[.484,.015,.62],[.536,.015,.81],
    [.78,.015,.94],[1.46,.015,1.],[3.96,.015,.952],[4.61,.015,.84],
    [4.76,.015,.66],[4.83,.015,.35],[5.02,.015,.63],[5.16,.015,.4],[PILLAR.height,.015,.38]
  ]);
  const lip=(y:number,width:number,patina:string)=>{
    const profile:Course[]=[
      [y,.018,.25],[y+.034*width,.004,.56],[y+.13*width,.0008,.92],
      [y+.35*width,.0008,1.125],[y+.47*width,.003,.68],[y+.51*width,.006,.42],
      [y+.66*width,.003,.91],[y+.86*width,.003,1.035],[y+.97*width,.005,.72],
      [y+width,.018,.27]
    ];
    wheel(patina,gilt,profile);
  };
  function girdle(y:number,height:number,repeats:number) {
    const x=y+height,brass="#b58039";
    lip(y,.033,brass);
    wheel("#ffffff",enamel,[[y+.028,.011,.47],[y+.041,.009,.94],
      [x-.041,.009,.96],[x-.028,.011,.47]],repeats);
    lip(x-.033,.033,brass);
  }
  girdle(.279,.172,9);
  girdle(4.795,.278,6);
  lip(.46,.011,"#b8762e");lip(4.773,.012,"#c18a3d");
}

export function hallColumn(part:"foot"|"post") {
  if(part==="foot")return foot();
  const m=new Carver();
  column(m);
  return m.geometry();
}

// The upper register holds a chased bronze collar. The lower register
// stores only lights and cuts, so the carving inherits the surrounding
// stone's variation and turns with the petal.
function frieze(){
  const page=document.createElement("canvas");
  page.width=768;page.height=896;
  const c=page.getContext("2d")!;
  c.lineCap=c.lineJoin="round";
  function trace(d:string,ink:string,w:number,fill?:string){
    const path=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(path)}
    c.strokeStyle=ink;c.lineWidth=w;c.stroke(path);
  }
  function disk(x:number,y:number,r:number,color:string){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function both(paint:()=>void){
    c.save();paint();c.scale(-1,1);paint();c.restore();
  }
  const ochre="#c88735",gold="#fad589",glint="#ffebae",pine="#103e42",rubies="#9c3022",dark="#411a0e";
  function wire(d:string,fill?:string,w=10) {
    trace(d,dark,w+9,fill);trace(d,ochre,w+1);trace(d,gold,w*.69);
    c.save();c.translate(-1,-1.7);trace(d,glint,2.2);c.restore();
  }
  c.save();
  c.fillStyle=pine;c.fillRect(0,0,768,384);
  c.translate(384,192);
  both(()=>{
    wire("M385 -129 C259 -128 225 42 323 69 C378 84 390 4 345 1 C319 0 310 33 336 36",undefined,7.3);
    wire("M385 121 C224 130 223 18 174 7 Q135 -4 136 33 C136 61 176 61 165 38",undefined,7.3);
    wire("M176 8 Q227 -120 334 -106 Q231 -36 257 48 Z","#1b6658",7.5);
    wire("M98 -37 Q117 -136 227 -136 Q178 -128 144 -69 Q128 -38 98 -37Z",rubies,6.2);
    wire("M135 66 Q206 63 254 137 Q191 116 171 129 Q154 86 135 66Z","#35776a",6.5);
    wire("M126 6 Q184 -82 225 -78 Q247 -44 216 -43 Q204 -40 209 -54",undefined,4);
    for(const y of [-144,144]){
      for(let x=14;x<384;x+=26){
        disk(x,y,7.9,dark);disk(x,y-1,6.5,ochre);disk(x-.3,y-2.2,4.7,gold);disk(x-2,y-3,2,glint);
      }
    }
  });
  for(let i=0;i<8;i++){
    c.rotate(Math.PI*.25);
    wire("M-12 -17 C-66 -49 -43 -105 0 -134 C38 -105 68 -49 12 -17 Z",i%2?"#26685d":rubies,7.4);
    trace("M-3 -38 Q-29 -54 0 -99 Q25 -72 3 -38 Z",gold,4,ochre);
    trace("M0 -54 Q-1 -70 0 -76",glint,3);
  }
  disk(0,0,46,dark);disk(0,-1,42,gold);disk(0,0,35,dark);disk(0,0,31,rubies);
  disk(0,-1,21,ochre);disk(0,-4,17,gold);disk(-5,-9,7,glint);
  c.restore();

  c.fillStyle="#808080";c.fillRect(0,384,768,512);
  c.translate(384,393);
  function gouge(path:string,w:number){
    c.save();
    c.translate(1,6);trace(path,"#efefef",w+1);
    c.translate(-1,-6);trace(path,"#181818",w);
    c.translate(-.5,-1.5);trace(path,"#5a5a5a",w*.38);
    c.restore();
  }
  both(()=>{
    gouge("M0 427 C-26 342 -222 361 -262 237 C-290 150 -222 60 -177 60 Q-137 61 -136 92",12);
    gouge("M0 393 C-58 322 -202 329 -227 230 Q-243 170 -208 140",6.2);
  });
  gouge("M-154 213 C-103 224 -78 142 -10 150 C47 151 7 211 59 210 C137 211 129 105 53 131 C59 35 -83 47 -104 114 C-164 94 -207 195 -154 213 Z",13);
  gouge("M-137 175 C-170 146 -106 117 -95 147 Q-77 108 -37 107 C12 107 34 134 -3 144",7.5);
  gouge("M-163 249 C-107 249 -69 175 -32 184 Q-14 189 -16 204 C-28 189 -41 216 -23 240 C15 293 189 175 135 118",10.2);
  gouge("M-98 265 Q-72 252 -61 225 Q-44 285 8 276 C83 269 143 257 167 186 Q167 291 41 313 Q9 318 -1 347 Q-6 304 60 290 Q-46 318 -98 265 Z",9.7);
  gouge("M101 87 Q179 68 189 158",8.6);
  const result=new T.CanvasTexture(page);
  result.colorSpace=T.NoColorSpace;
  result.wrapS=T.RepeatWrapping;
  result.anisotropy=4;
  return result;
}

function hallPaint(grain:T.Texture,plaque:T.Texture,dim:T.IUniform<number>,inspection:RakingLight){
  return new T.ShaderMaterial({
    uniforms:{grain:{value:grain},plaque:{value:plaque},dim,...inspection},
    vertexColors:true,
    vertexShader:`
      attribute vec3 surface;
      varying vec3 pos,N,at,pigment;
      varying vec2 offset;
      void main(){
        mat4 item=modelMatrix*instanceMatrix;
        vec4 pt=item*vec4(position,1.);
        gl_Position=projectionMatrix*viewMatrix*pt;
        N=mat3(item)*normal;
        pos=pt.xyz;
        at=surface;
        offset=position.xz;
        pigment=color;
      }`,
    fragmentShader:`
      uniform sampler2D grain,plaque;
      uniform float dim;
      ${glancingLight}
      varying vec3 pos,N,at,pigment;
      varying vec2 offset;
      float gleam(vec3 n,vec3 v,vec3 light,float tight){
        return pow(max(.0,dot(n,normalize(v+light))),tight);
      }
      void main(){
        vec3 n=normalize(N),v=normalize(cameraPosition-pos);
        float hand=mix(1.,-1.,step(0.,pos.x));
        vec3 t=vec3(-offset.y,0.,offset.x);
        vec2 uv=pos.xz+pos.y*vec2(-.52,.83);
        vec3 marbling=texture2D(grain,uv*1.63).rgb-.5;
        vec3 fine=texture2D(grain,uv*5.018).rgb-.5;
        vec3 chips=texture2D(grain,uv*9.1).rgb-.5;
        vec3 rubbed=texture2D(grain,vec2(pos.x+pos.z*.68,pos.y*.18)*3.76).rgb-.5;
        float hollow=clamp(.304*marbling.r+.24*fine.r+.2*chips.b+.22*fine.b,-.39,.32);
        float pits=clamp((abs(chips.b)-.29)*1.8,.0,.61);
        float shutter=1.-.64*dim;
        vec3 key=normalize(vec3(hand*.923,.799,.37));
        vec3 glow=normalize(vec3(-.69*hand,.4,.13));
        vec3 sky=normalize(vec3(-pos.x,3.-pos.y,-28.3-pos.z));
        vec3 amber=vec3(1.,.693,.384);
        vec3 fromDoor=mix(vec3(.72,.79,.92),vec3(.39,.465,.81),dim);
        vec3 lit=vec3(.195,.161,.14)*shutter+vec3(.406,.254,.146)*max(.0,dot(n,key))
          +vec3(.085,.073,.064)*max(.0,dot(n,glow))+.342*fromDoor*max(.0,dot(n,sky))
          +vec3(.105,.081,.068)*max(.0,n.y);
        lit*=mix(1.,.736,dim);
        float edge=pow(1.-clamp(dot(n,v),.0,1.),3.);
        vec3 result;
        if(at.z<1.5){
          float carved=texture2D(plaque,vec2(at.x,(10.+481.*clamp(at.y,.0,1.))/896.)).r;
          float vein=abs(marbling.r+fine.r*.61+.18*chips.g-.04);
          float lines=1.-smoothstep(.0,.034,vein);
          float cloudy=1.+hollow+.18*marbling.r-.094*lines-.36*pits;
          float relief=.473+1.052*carved;
          vec3 marble=pigment*vec3(.915,1.092,1.206)*cloudy*relief;
          float polish=.052*gleam(n,v,key,20.)+.048*gleam(n,v,sky,21.)+.037*edge;
          result=marble*lit+polish*(.8+fine.g)*vec3(.76,.67,.55)*shutter;
        }else{
          n=normalize(n+t*(.051*marbling.g+.067*rubbed.g));
          vec3 l=reflect(-v,n);
          float opening=smoothstep(.83,1.,l.z)*(1.-smoothstep(.04,.68,abs(l.y-.21)));
          float lamp=gleam(n,v,key,72.)*.38+gleam(n,v,glow,50.)*.18;
          float metal=step(2.5,at.z);
          float tool=1.+.118*marbling.r+.11*fine.g+.067*chips.g+.12*rubbed.r;
          float sheen=1.;
          vec3 color=pigment;
          if(at.z>3.5){
            vec3 ink=texture2D(plaque,vec2(at.x,(526.+356.*at.y)/896.)).rgb;
            color*=ink*ink;
            sheen=.15+.85*ink.r*ink.g;
          }
          if(metal>.5){
            float emboss=.45+.21*marbling.r+.37*fine.r+.32*chips.b;
            float age=1.-smoothstep(.025,.25,emboss);
            vec3 brass=color*(.67+.435*tool);
            brass=mix(brass,vec3(.051,.042,.022),age*.52);
            vec3 shine=amber*(lamp*1.94+.49*gleam(n,v,sky,22.)+.22*edge)*mix(1.,.69,dim);
            result=brass*lit+shine*(.82+chips.g*.68)*sheen;
          }else{
            float old=.52+.57*tool-.139*fine.b+.264*rubbed.r;
            result=color*lit*old;
            result+=shutter*(.037*fromDoor*opening+.145*lamp*amber+.046*edge*amber)
              *(.91+.37*rubbed.g+.21*fine.b);
          }
        }
        gl_FragColor=vec4(sideLight(result,pos,n,v,at.z>2.5?.71:.103),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

// Pack only the visible instances for each render camera, before Three
// uploads the matrices. Each box includes the rotation of its carving.
export function visibleBays(mesh:T.InstancedMesh,
  sites=HALL_COLUMNS.map(([x,z])=>new T.Matrix4().makeTranslation(x,0,z))){
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const bounds=g.boundingBox!.clone().expandByScalar(.002);
  const local=sites.map(m=>bounds.clone().applyMatrix4(m)),world=new T.Box3();
  const slots=new Int32Array(sites.length).fill(-1);
  mesh.intersectsFrustum=f=>{
    let count=0,dirty=false;
    for(let i=0;i<sites.length;i++){
      if(!f.intersectsBox(world.copy(local[i]).applyMatrix4(mesh.matrixWorld)))continue;
      if(slots[count]!==i){
        slots[count]=i;
        mesh.setMatrixAt(count,sites[i]);
        dirty=true;
      }
      count++;
    }
    if(dirty)mesh.instanceMatrix.needsUpdate=true;
    if(dirty||mesh.count!==count){
      mesh.count=count;
      mesh.computeBoundingSphere();
    }
    return count>0;
  };
}

export function hallPosts(studio:Studio,parent:T.Group,grain:T.Texture,dim:T.IUniform<number>) {
  const {track}=studio;
  const decoration=track(frieze());
  const material=track(hallPaint(grain,decoration,dim,studio.workshop.inspection));
  const stone=track(hallColumn("foot"));
  for(const part of ["post","foot"] as const){
    const geo=part==="foot"?stone:track(hallColumn("post"));
    const mesh=track(new T.InstancedMesh(geo,material,HALL_COLUMNS.length));
    mesh.name=part==="foot"?"Lotus drums":"Cinnabar posts";
    visibleBays(mesh);
    parent.add(mesh);
  }
  return {stone,frieze:decoration.image as HTMLCanvasElement};
}
