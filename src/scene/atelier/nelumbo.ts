import * as T from "three";
import {darters} from "./darters";
import type {Season,WeatherType} from "../../types/sanctuary";
import {spentLotus} from "./lotusPods";
import {standard,winterCup} from "./lotusLamps";
import {Model,Studio,white} from "./studio";
import {tau,gauss,smooth,type P} from "./carver";
import {finish as F} from "./patina";
import {WORLD_PROPS,WISHPOND_COVE as c} from "../../world/worldLayout";

import {rainPin,rainSize,shower} from "../../rituals/fourSounds";

const pi=Math.PI;
const surface=.055;
type Shade=[x:number,z:number,r:number,d:number];
const leafStalk="#526529";
const roll=(i:number)=>.5+.5*Math.sin(i*143.71+Math.sin(i*47.3)*9.1);

function stem(g:Model,x:number,z:number,h:number,r:number,a:number){
  g.line(leafStalk,[[x+.231*Math.sin(a),-.74,z+.393*Math.cos(a)],
    [x+.126*Math.cos(a),-.201,z-.127*Math.sin(a)],[x+.037*Math.cos(a),h*.412,z-.042*Math.sin(a)],[x,h,z]],
    [r*.87,r,r*.761,r*.87],F.leaf,6,3);
}

function leaf(g:Model,x:number,z:number,r:number,h:number,seed:number,n:number){
  // Umbilicate leaves with a rolled, uneven edge, a depression where the
  // stalk meets the blade, and veins continuing all the way to the rim.
  const phi=seed*2.383;
  const surge=.019+.071*roll(seed+11);
  const tilt=h>.229?.112+.043*Math.sin(seed*1.71):.029;
  const at=(a:number,t:number):P=>{
    const e=1+.042*Math.cos(3*a+phi)+.028*Math.cos(8*a-phi*.36)+.021*Math.sin(17*a-2.31);
    const p=a+phi,b=t*r*e*(1-.141*gauss(Math.sin(.5*a),.064)*t**3);
    const rise=.106*t**3+surge*.513*Math.cos(a*4+phi)*t**3-.041*gauss(t,.135);
    const edge=t**4*(.041*Math.sin(6*a+phi*.73)+.024*Math.sin(13*a+phi))+.012*t*Math.cos(a*18);
    return [x+Math.sin(p)*b,h+r*(rise+edge)+tilt*b*Math.cos(a),z+Math.cos(p)*b*.921];
  };
  // The stem ends inside the dimple, below the top face of the blade.
  stem(g,x,z,h-.034*r,r*.027,phi);
  const tint=["#c8e79e","#d7fff9","#edffcb","#a9d7c4","#feefa7"][seed%5];
  g.patch(n,n>=48?9:5,tint,F.pad,(u,v)=>{
    const a=u*tau;
    return [...at(a,v),.905+.182*v+.128*Math.cos(a+phi),.505+v*.484*Math.sin(a),.498+.483*v*Math.cos(a)];
  },true,true);
  if(n>=48){
    const rim=Array.from({length:n+1},(_,j)=>at(tau*j/n,1));
    g.line("#97a658",rim,.0041,F.leaf,4);
    for(let j=0;j<3;j++){
      const d=r*(j===0?.041:.017)*(.78+.31*roll(17*seed));
      const p=at(pi+.15*Math.sin(seed)+.18*j,.314+roll(seed)*.18+j*.019);
      p[1]+=d*.26;
      g.dome("#d0e69d",p,[d,.69*d,1.02*d],F.beadDrop,9,5);
      g.dome(white,[p[0]+d*.23,p[1]+d*.52,p[2]-d*.45],[.23*d,.146*d,.22*d],F.riceLight,5,3);
    }
  }
}

export function blossom(g:Model,bud:boolean,detailed=true){
  // A flower is a nested spiral. Only the outside ring reflexes away from
  // the stamens. The upper surface of every petal remains visible from above.
  // Bind the lower ring to the narrow pedicel. The taper also encloses
  // the bases of the stamens when seen from just above the waterline.
  g.turned(F.leaf,[0,0,0],[[-.073,.007],[-.046,.023],[-.022,.059],[-.004,.074],
    [.014,bud?.055:.085],[.038,bud?.024:.071],[.049,.006]],"#a0a142",detailed?16:10);
  const turns=bud?2:3;
  for(let k=0;k<turns;k++){
    const petals=bud?5:[10,9,8][k];
    for(let j=0;j<petals;j++){
      const phase=j*1.531+k*4.2;
      g.place([0,k*.009,0],tau*j/petals+k*2.4,()=>{
        const span=bud?.082:.154-.019*k;
        const reach=bud?.022:.333-.096*k+.027*Math.cos(phase);
        const rise=bud?.334+.045*k:.077+k*.082+.032*Math.sin(phase);
        g.patch(detailed?8:5,detailed?11:7,k===0?"#ffdad3":"#fffdf1",F.corolla,(u,v)=>{
          const l=2*u-1,w=Math.pow(Math.max(.002,Math.sin(v*pi)),.68);
          const curl=1-smooth(.46,1,v);
          const width=l*span*w*(.976+.143*Math.cos(phase));
          const edge=l*l*w;
          const r=.026+(bud?.02:.011*(2-k))+reach*v+(bud?.086:.057)*w-edge*(bud?.046:.029+k*.005);
          const y=rise*v+.019*Math.sin(tau*v)+edge*(.038-.008*k)+.015*width*Math.sin(phase)
            +-.011*v*v*curl-.018*(1-v);
          return [width+.013*v**2*Math.sin(phase),y,r,.592+.472*v+.109*w,u,v];
        },false,true);
      });
    }
  }
  if(bud){
    for(let i=0;i<5;i++)g.place([0,0,0],tau*(i+.5)/5,()=>{
      g.patch(6,6,"#91a152",F.leaf,(u,v)=>{
        const w=Math.sin(v*pi),l=u*2-1;
        return [.061*l*w,v*.197-.022,.026+.102*v+.047*w-.021*l*l,.69+.251*v];
      });
    });
    return;
  }
  g.turned(F.glaze,[0,0,0],[[.023,.036],[.108,.081],[.141,.072],[.149,.002]],"#f6bd2f",16);
  for(let j=0;j<10;j++){
    const a=j*2.4,d=Math.sqrt(j)*.0185;
    g.dome("#c9741c",[Math.cos(a)*d,.148,Math.sin(a)*d],[.008,.007,.008],F.glaze,5,3);
  }
  const n=detailed?39:21;
  for(let j=0;j<n;j++){
    const a=tau*j/n,h=.118+.044*roll(j),r=.097+.038*roll(j*14);
    const tip:P=[Math.sin(a)*r,h,Math.cos(a)*r];
    g.shaft(F.glaze,[.065*Math.sin(a),.036,.065*Math.cos(a)],tip,.0046,"#ffcd62",4);
    g.dome("#f5a02c",tip,[.009,.019,.009],F.glaze,5,3);
  }
}

function makeShades(studio:Studio,regions:Shade[]){
  const shapes=new Model();
  for(const [x,z,r,d] of regions){
    shapes.patch(1,1,white,d,(u,v)=>[x+(2*u-1)*r,surface+.003,z+(1-2*v)*r,d,u,v]);
  }
  const material=studio.track(new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 surface;
    varying vec3 fall;
    void main(){
      fall=vec3(surface.xy*2.-1.,surface.z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec3 fall;
    void main(){
      float a=(1.-smoothstep(.19,1.,dot(fall.xy,fall.xy)))*fall.z;
      gl_FragColor=vec4(.004,.026,.019,min(a,.77));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  const shade=new T.Mesh(studio.track(shapes.geometry()),material);
  shade.name="Lotus / pools of reflected shade";
  studio.root.add(shade);
  shade.renderOrder=4;
  return shade;
}

// Two floating leaves and a young one still unrolling, with a bud on the
// tallest stems. Share these small studies across the river.
function shoots(g:Model,v:number){
  leaf(g,.271,.261,.29,surface+.031,v+21,32);
  leaf(g,-.316,-.042,.239,surface+.044,v+6,32);
  const x=.207,z=-.329,y=.183+roll(v+13)*.196;
  stem(g,x,z,y,.014,v);
  g.patch(13,10,"#8cb352",F.leaf,(u,t)=>{
    const a=4.13*pi*u-1.6*t,r=(.019+.019*u)*(.61+.826*t);
    return [x+r*Math.cos(a)+.11*t*t,y-.028+t*.261-.043*Math.cos(4*pi*u)*t**3,z+r*Math.sin(a),.59+.489*t];
  });
  if(v%2===0){
    stem(g,0,0,.341,.015,v+2);
    g.place([0,.341,0],v*.812,()=>blossom(g,true,false),.602,.318,-.21);
  }
}

export function waterGarden(studio:Studio){
  let season:Season|undefined;
  const beds:Record<Season,Shade[]>={spring:[],summer:[],autumn:[],winter:[]};
  const plants:((season:Season)=>void)[]=[];
  let seed=0;
  function group(x:number,z:number,s:number,bud:boolean,far:boolean,angle:number,lift=.27,dryTurn=0){
    const region=new Model(),t=++seed;
    const base=Math.max(bud?.393:.516,lift)*s;
    const shades:Shade[]=[];
    const palm=(dx:number,dz:number,r:number,h:number,i:number)=>{
      const ox=s*(dx*Math.cos(angle)+dz*Math.sin(angle)),oz=s*(dz*Math.cos(angle)-dx*Math.sin(angle));
      leaf(region,ox,oz,r*s,h*s+surface,5*t+i,far?24:54);
      shades.push([x+ox+.061,z+oz+.037,r*s*1.24,h>.09?.38:.69]);
    };
    // Keep alternating shelves of blades below the overhanging petals.
    palm(.389,.322,.421,.043,0);
    palm(-.318,.408,.362,.151,1);
    if(!bud)palm(.814,-.332,.323,.037,2);
    if(!far||t%2===0)palm(-.78,-.199,.391,.224,3);
    if(!far&&t%2===1)palm(-.134,-.565,.348,.039,4);
    stem(region,0,0,base,s*.0197,t);
    region.place([0,base,0],t,()=>blossom(region,bud,!far),s,.127*Math.cos(t),.163*Math.sin(t));
    const cluster=studio.mesh("Nelumbo / "+(bud?"bud":"bloom"),region,false);
    cluster.position.set(x,0,z);
    studio.limit(cluster,x,z,far?33:29);
    shades.push([x,z,.421*s,.283]);
    const v=t%6;
    const full=cluster.geometry;
    const young=studio.shape("Nelumbo / first shoots "+v,g=>shoots(g,v));
    const pod=studio.shape("Nelumbo / spent "+v,g=>spentLotus(g,v));
    const early=t%4===0||t%7===0;
    plants.push(which=>{
      const dry=which==="winter"||(which==="autumn"&&early);
      cluster.geometry=which==="spring"?young:dry?pod:full;
      cluster.scale.setScalar(cluster.geometry===full?1:s);
      cluster.name="Nelumbo / "+(dry?"seed pod":which==="spring"?"first leaf":bud?"bud":"bloom");
    });
    beds.summer.push(...shades);
    const rest:Shade=[x,z,.654*s,.292];
    beds.winter.push(rest);
    beds.spring.push([x,z,.716*s,.447]);
    if(early)beds.autumn.push(rest);
    else beds.autumn.push(...shades);
    studio.onMove((time,air)=>{
      if(!cluster.visible)return;
      const rotation=cluster.geometry===full?0:angle+(cluster.geometry===pod?dryTurn:0);
      const wind=season==="winter"?.249*air:air;
      cluster.rotation.y=rotation+.026*Math.sin(time*1.057+t)*wind;
      cluster.position.y=.008*wind*Math.sin(time*1.94+t);
    });
  }
  for(const p of WORLD_PROPS)if(p.kind==="lotus_bud"||p.kind==="lotus_bloom"||p.kind==="lotus_clump"){
    group(p.x,p.z,.836+.266*roll(seed+37),p.kind==="lotus_bud",true,seed*2.03,.382);
  }
  const drift=[
    // Bent seed heads lean into the space left between summer leaves.
    // dx, dz, size, bud flag, yaw, stem height, extra turn in senescence
    [-2.732,-1.342,.991,0,1.258,.467],[-1.94,-.702,.742,1,1.369,.655],
    [-3.74,-.364,.773,0,2.42,.416],[-3.741,-2.017,.731,0,-2.387,.311,-.284],
    [2.562,-1.174,.884,0,-.855,.424],[3.077,-1.987,.749,1,2.148,.689,.426],
    [2.188,.493,.924,1,4.963,.782],[1.927,1.482,1.141,0,.12,.516,-.142],
    [-2.261,1.734,.823,0,.317,.442],[-3.65,1.455,1.162,1,4.249,.663,-.284],
    [-4.186,4.693,1.38,0,2.94,.42],[-2.926,5.631,.929,1,.87,.852],
    [3.348,5.207,1.093,0,.12,.473],[4.78,4.951,1.124,1,1.41,.611,-.426],
  ];
  for(const [x,z,s,b,a,h,dry] of drift)group(c.centerX+x,c.centerZ+z,s,b===1,z>3,a,h,dry);
  const carpet:Shade[]=[];
  const flowers=rainGarden(studio,carpet);
  for(const s of ["spring","summer","autumn"] as const)beds[s].push(...carpet);
  for(let i=0;i<3;i++){
    const [x,,z]=rainPin(i);
    beds.winter.push([x,z,.513,.611]);
  }
  const shadows=(Object.keys(beds) as Season[]).map(s=>({s,plane:makeShades(studio,beds[s])}));
  const visitors=darters(studio);
  const setSeason=(next:Season,weather:WeatherType)=>{
    visitors.show(next,weather);
    if(next===season)return;
    for(const plant of plants)plant(next);
    for(const {s,plane} of shadows)plane.visible=next===s;
    flowers.useLamps(next==="winter");
    season=next;
  };
  setSeason("autumn","sunny");
  return {
    strike(i:number){visitors.disturb();flowers.strike(i)},
    center:flowers.center,setSeason
  };
}

// On the sunny side of the arch, a trio of lotus blossoms takes a dewdrop
// each. Every flower has its own stem, an overlapping skirt of pads and an
// independent spray of beads. The shock travels from the central receptacle.
function rainGarden(studio:Studio,shades:Shade[]){
  let time=0,lamps=false;
  const garden=new T.Group();
  garden.name="Living lotus bed";
  const lights=new T.Group();
  lights.name="Winter standards";
  studio.root.add(garden,lights);
  const leaves=new Model();
  const bed=[
    [-.978,-1.774,.259,.109],[-.273,-1.769,.393,.193],[.384,-1.832,.365,.105],[1.226,-1.714,.353,.176],
    [-.614,-1.227,.393,.094],[.538,-1.243,.373,.195],
    [-1.244,-.592,.336,.191],[-.343,-.615,.386,.185],[.341,-.618,.392,.096],[1.218,-.777,.424,.112],
    [-.642,.017,.399,.093],[.884,-.107,.436,.198],
    [-1.112,.681,.376,.191],[-.209,.481,.402,.186],[.473,.496,.367,.101],[1.198,.596,.377,.099],
    [-.542,1.177,.343,.097],[.646,1.129,.439,.194],
    [-.126,1.764,.399,.183],[.522,1.772,.383,.104],[1.282,1.628,.365,.102],
  ];
  for(const [j,[dx,dz,r,y]] of bed.entries()){
    const x=6.71+dx,z=17+dz;
    leaf(leaves,x,z,r,y,16+j,j%4===0?36:52);
    shades.push([x+.023,z+.026,r*1.3,y>.132?.52:.74]);
  }
  const part=studio.mesh("Water garden / under the arch",leaves,false,garden);
  studio.limit(part,6.71,17,15.4);
  part.receiveShadow=false;
  const spray=studio.shape("Drops / coronet",g=>{
    for(let j=0;j<15;j++){
      const a=j*2.4;
      const r=.35+.224*roll(11*j),d=.007+.019*roll(18*j);
      const x=r*Math.cos(a),z=r*Math.sin(a),h=.413*roll(17*j)-.264;
      g.dome("#befcff",[x,h,z],[d,d*1.257,d],F.beadDrop,7,5);
      g.dome(white,[x-d*.49,h+d*.72,z+d*.189],[d*.371,d*.333,d*.33],F.riceLight,5,3);
    }
  });
  const drop=studio.shape("Drops / morning dew",g=>{
    g.turned(F.beadDrop,[0,0,0],[[-.063,.003],[-.054,.032],[-.027,.057],[0,.055],[.037,.039],[.117,.002]],"#c3f8fb",17);
    g.dome("#e8fff9",[-.049,.018,.021],[.013,.024,.016],F.riceLight,9,5);
  });
  const ripple=studio.shape("Drops / rings",g=>{
    for(const r of [.764,1])g.torus(F.riceLight,[0,0,0],r,.0068,"#fbebbf",false,41,4);
  });
  const set=[0,1,2].map(i=>{
    const [x,y,z]=rainPin(i),s=rainSize(i);
    const mat=studio.workshop.clone(studio.workshop.material());
    const support=new Model();
    stem(support,x,z,y+.029,.026,i+1);
    const stalk=studio.mesh("Nelumbo / stalk",support,false,garden);
    studio.limit(stalk,x,z,25);
    const design=(g:Model)=>blossom(g,false,!g.simple);
    const base=new Model();
    standard(base,x,y,z);
    studio.limit(studio.mesh("Bronze standard",base,false,lights),x,z,25);
    // One hinge and one picking point for both heads, including the
    // moment the water drops and the cup pitches forward in response.
    const head=studio.limit(new T.Group(),x,z,25);
    head.position.set(x,y,z);head.scale.setScalar(s);
    studio.root.add(head);
    const flower=studio.copy("Water garden / flower "+i,studio.shape("Full flower",design),[0,0,0],0,1,false,head,mat);
    const cup=studio.copy("Water garden / glass "+i,studio.shape("Winter cup",winterCup),[0,0,0],0,1,false,head,mat);
    studio.outline(flower,x,z,7.93,design);
    studio.outline(cup,x,z,8.36,winterCup);
    cup.receiveShadow=flower.receiveShadow=false;
    const beads=studio.copy("Summer rain",spray,[x,y+.22,z],.57*i,1,false);
    const falling=studio.copy("Pearl",drop,[x,y+.212,z],0,1,false);
    const circles=studio.copy("Circles",ripple,[x,surface+.012,z],0,1,false);
    for(const m of [beads,falling,circles])m.visible=m.receiveShadow=false;
    const p=new T.Vector3();
    return {head,flower,cup,beads,falling,circles,mat,p,at:-6,y};
  });
  studio.onMove((now,air)=>{
    time=now;
    for(let i=0;i<3;i++){
      const {head,mat,y,beads,falling,circles,at,p}=set[i];
      const age=Math.max(0,time-at);
      if(!head.visible){
        beads.visible=falling.visible=circles.visible=false;
        continue;
      }
      const w=shower(age,air);
      const drift=lamps?0:air;
      head.position.y=y+w.settle*(lamps?.13:.63)+.008*Math.sin(1.93*time+i)*drift;
      head.rotation.set((lamps?.017:.137)*(i-1)+.021*drift*Math.cos(i+1.564*time),
        .16*(i-1),(lamps?.128:.281)-w.settle+.023*drift*Math.sin(1.83*time+i));
      mat.color.setRGB(1+.64*w.light,1+.38*w.light,1+.259*w.light);
      mat.emissive.setRGB(.472*w.light,.193*w.light,.067*w.light);
      falling.visible=w.active&&age<=.108;
      beads.visible=w.active&&age>.097&&w.scatter<1;
      circles.visible=w.active&&age>.121;
      if(!w.active)continue;
      head.localToWorld(p.set(0,.194,0));
      falling.position.copy(p);falling.position.y+=w.height;
      beads.position.copy(p);beads.position.y+=w.lift;
      beads.scale.setScalar(.159+.935*w.scatter);
      circles.scale.setScalar(.196+.96*(age-.102)/.592);
      if(age>.418)circles.scale.y=Math.max(.01,1-(age-.418)/.245);
    }
  });
  return {
    useLamps(on:boolean){
      lamps=lights.visible=on;
      garden.visible=!on;
      for(const {cup,flower} of set){cup.visible=on;flower.visible=!on}
    },
    strike(i:number){set[i].at=time},
    center(i:number,out:T.Vector3){return set[i].head.localToWorld(out.set(0,.147,0))},
  }
}
