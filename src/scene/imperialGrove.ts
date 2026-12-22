import {growEvergreens,type EvergreenOrder,type GroveOrder} from "./atelier/groveOrder";
import {plantPines} from "./atelier/pineLight";
import {pineRow,trainTree} from "./atelier/trainTree";
import {meadow} from "./atelier/meadow";
import {plantBamboo} from "./atelier/bambooLight";
import {plantMagnolias} from "./atelier/yulan";
import {magnolias} from "../world/magnolias";
import {winterTwigs} from "./atelier/ramage";
import {embeddedArt} from "./embeddedArt";
import * as THREE from "three";
import {screenGrove,gradedGrove,gradedBed,nearFoliage} from "./groveVisibility";
import {fanSprigs,goldenLeaves,type GinkgoSpur} from "./atelier/ginkgo";
import boughs from "../assets/palace/boughs.webp?inline";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { WORLD_PROPS } from "../world/worldLayout";
import { createPainterlyMaterial, resolveAtmospherePreset, type PainterlyAtmosphereUniforms } from "./celShaders";
import type { TimeOfDay, WeatherType, Season } from "../types/sanctuary";

type Species = "ginkgo_golden" | "weeping_willow";
type Brush = Species | "shrub";
type Track = <T extends { dispose: () => void }>(item: T) => T;
type Random = () => number;
const V = THREE.Vector3;
const TAU = Math.PI * 2;

function seeded(seed: number): Random {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}

/** Taper in the spline's normal plane. Deep seams and alternating flutes
 * continue down the bark that is wrapped around each branch. */
function bough(path: THREE.Vector3[], root: number, tip: number, rings: number, sides: number) {
  const curve = new THREE.CatmullRomCurve3(path);
  const geo = new THREE.TubeGeometry(curve,rings,1,sides,false);
  const p = geo.getAttribute("position");
  const colors: number[] = [];
  const v = new V();
  const tint = new THREE.Color();
  for (let i=0;i<=rings;i++) {
    const t=i/rings, center=curve.getPointAt(t);
    for (let j=0; j<=sides;j++) {
      const idx = i*(sides+1)+j;
      const a=TAU*j/sides;
      const rib = Math.cos(5*a+t*2) * 0.06 + Math.sin(9*a-t*3) * 0.045;
      const radius = THREE.MathUtils.lerp(root,tip,t) * (1+rib);
      v.fromBufferAttribute(p,idx).sub(center).multiplyScalar(radius).add(center);
      p.setXYZ(idx,v.x,v.y,v.z);
      geo.getAttribute("uv").setXY(idx,.011+.478*j/sides,.49-.478*t);
      tint.set("#ffe9ca").multiplyScalar((1.25 + rib*2.8) * (0.61+0.39*Math.min(1,center.y/1.5)));
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors,3));
  // Preserve the radial TubeGeometry normals across the cylindrical seam.
  return geo;
}

interface Spray { at: THREE.Vector3; size: number; angle: number; }

/** A ten-metre skeleton with branch-specific leaf sockets. Instances vary
 * in silhouette via rotation, crown width and placement. */
function specimen(kind: Species) {
  const rand = seeded(234);
  const willow = kind === "weeping_willow";
  const parts: THREE.BufferGeometry[] = [],silhouette: THREE.BufferGeometry[]=[];
  const tips: Spray[] = [],knots:Spray[]=[];
  const spurs:GinkgoSpur[]=[];
  const limb=(path:THREE.Vector3[],base:number,end:number,rings:number,sides:number)=>{
    parts.push(bough(path,base,end,rings,sides));
    // Keep the branch tips in the same place. The horizon version has
    // fewer grooves and follows the main knots with a shorter tube.
    const trunk=sides>=10,twig=sides<=4;
    silhouette.push(bough(path,base,end,trunk?10:twig?1:rings>4?3:2,trunk?7:3));
  };
  const stem = [new V(0,-0.16,0), new V(0.07,1.5,-0.12), new V(-0.25,3.8,0.12),
       new V(0.15,6,0.17), new V(0.25,7.5,-0.1), new V(-0.25,9.1,0.23)];
  const trunk = new THREE.CatmullRomCurve3(stem);
  limb(stem,0.49,0.035,18,18);
  for (let i=0;i<9;i++) {
    const a = i*2.4;
    const d = new V(Math.cos(a),0,Math.sin(a));
    limb([
      new V(0,0.55 + rand()*0.65,0),
      d.clone().multiplyScalar(0.48).setY(0.19),
      d.clone().multiplyScalar(0.94+rand()*0.58).setY(-0.12)
    ],0.24,0.055,4,6);
  }

  const limbs = 14;
  for (let i=0; i<limbs; i++) {
    const h = i/limbs;
    const base=trunk.getPointAt(0.245+h*0.65);
    const theta = i*2.39996 + rand()*0.55;
    const length = (1-h*h*0.77) * (2.9 + rand()*1.06);
    const local = (s: number,y: number,turn=0) =>
      new V(Math.sin(theta+turn)*length*s,y,Math.cos(theta+turn)*length*s).add(base);
    const lift = (1.9 + rand()*1.24) * (1-h*0.51);
    const joint = local(0.52,lift*0.56,rand()*0.42-0.21);
    const end = local(1,lift);
    const trunkLimb=[base,local(0.22,lift*0.32),joint,local(0.84,lift*0.65),end];
    const fan=kind==="ginkgo_golden"&&i<9;
    if(fan){
      const curve=new THREE.CatmullRomCurve3(trunkLimb);
      spurs.push({joint:curve.getPointAt(.5),fruiting:curve.getPointAt(8/12),angle:theta});
    }
    limb(trunkLimb,(fan?.149:.17)*(1-h*.66),fan?.019:.036,fan?12:7,6);
    tips.push({at:end,size:1.08,angle:theta});knots.push(tips[tips.length-1]);
    for (const sign of [-1,1]) {
      const offset=sign*(0.22+rand()*0.33);
      const bud=local(0.73+rand()*0.24,lift+(rand()-0.3)*1.82,offset);
      limb([joint,joint.clone().lerp(bud,0.52).add(new V(0,-0.25,0)),bud],0.069,0.016,4,4);
      tips.push({at:bud, size:0.7+rand()*0.4, angle:theta+offset});knots.push(tips[tips.length-1]);
    }
    if (!willow) tips.push({at:joint.clone().add(new V(0,0.77,0)),size:0.87,angle:theta});
  }
  tips.push({at:stem[stem.length-1], size:1.24,angle:0});
  const wood = mergeGeometries(parts,false)!;
  const lean=mergeGeometries(silhouette,false)!;
  for(const g of [...parts,...silhouette])g.dispose();
  knots.push(tips[tips.length-1]);
  return {wood,lean,tips,spurs,knots};
}

// The same weight is used for a tree's wood and every spray in its crown.
// Fade only the intervening tree. A gate, the tree behind the walker and
// the shadows stay in place, so stepping past a trunk never jolts the lens.
const foregroundTree = `
  uniform vec4 uWalker;
  float branchVisibility(){
    if(uWalker.w<.5)return 1.;
    vec2 ray=cameraPosition.xz-uWalker.xz;
    vec2 offset=instanceMatrix[3].xz-uWalker.xz;
    float t=dot(offset,ray)/max(.0001,dot(ray,ray));
    float distance=length(offset-ray*clamp(t,.0,1.));
    float behind=1.-smoothstep(-.09,.14,t);
    float clearance=mix(1.05,2.48,clamp(t,0.,1.));
    return max(behind,smoothstep(clearance-.17,clearance+.41,distance));
  }
`;

export function plantGrove(root: THREE.Group, atmosphere: PainterlyAtmosphereUniforms, track: Track, garden:THREE.Texture) {
  let rand = seeded(799);
  const sprays=track(embeddedArt(boughs));
  sprays.flipY=false;
  sprays.colorSpace=THREE.SRGBColorSpace;
  sprays.anisotropy=4;
  const bark = track(createPainterlyMaterial({
    map:garden,bumpMap:garden,bumpScale:.014,
    color:"#fff6e9",vertexColors:true,roughness:0.95,rimScale:0.16,
    celStrength:0.15,worldNoiseStrength:0.09,worldNoiseScale:1.8,atmosphere
  }));
  const sky={value:new V(.81,.68,.26).normalize()};
  let pines:THREE.Matrix4[]=[];
  const deciduous:THREE.Object3D[]=[],tracery:THREE.Object3D[]=[];
  const tint=new THREE.Color();
  // Only solid wood casts this depth. Bark colour and relief stay in
  // the eye pass. The leaf sprays keep their separate alpha masks.
  const solidWood=track(new THREE.MeshBasicMaterial({side:bark.side,shadowSide:bark.shadowSide}));
  const shadeBark=bark.onBeforeCompile.bind(bark);
  const key=bark.customProgramCacheKey();
  bark.customProgramCacheKey=()=>key+"-occluded-bough";
  bark.onBeforeCompile=(shader,renderer)=>{
    shadeBark(shader,renderer);
    shader.uniforms.uWalker=atmosphere.uWalker;
    shader.uniforms.uBarkTint={value:tint};
    shader.uniforms.uFrost=snow;
    shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\n"+foregroundTree+"\nvarying float showTree;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nshowTree=branchVisibility();");
    shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nvarying float showTree;\nuniform vec3 uBarkTint; uniform float uFrost;")
      .replace("#include <opaque_fragment>",`
        // Reflected light between the branches shows the grain in
        // the lee of the canopy, especially against a bright leaf.
        float lift=smoothstep(.57,3.57,vPainterlyWorldPos.y);
        float grain=.32+.68*smoothstep(.008,.092,diffuseColor.r);
        vec3 amber=mix(vec3(.011,.016,.008),vec3(.059,.026,.012),lift);
        outgoingLight+=uBarkTint*amber*grain*(1.-smoothstep(21.,79.,vPainterlyViewDist));
        float cap=smoothstep(.45,.83,dot(normal,viewMatrix[1].xyz));
        outgoingLight=mix(outgoingLight,vec3(.91,.986,1.04)*uBarkTint,cap*uFrost);
        #include <opaque_fragment>
      `)
      .replace("#include <map_fragment>",`
        float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if(showTree<.999&&showTree<=dither)discard;
        #include <map_fragment>
      `);
  };
  const snow = {value:0};
  const transform = new THREE.Object3D();
  const patches: THREE.Matrix4[] = [];
  const beds: THREE.Matrix4[] = [];
  function hedge(x: number,z: number,w: number,d:number) {
    beds.push(new THREE.Matrix4().makeScale(w,1,d).setPosition(x,0.011,z));
  }
  function plantSedge(x: number,z: number,h: number,heading=rand()*TAU) {
    transform.position.set(x,.002,z);
    transform.scale.set(h,h,h);
    transform.rotation.set(0,heading,0);
    transform.updateMatrix();
    patches.push(transform.matrix.clone());
  }

  // The crown's lighting is baked per spray. Thin leaves transmit light from
  // both sides and have a different response from the heavy timber below.
  function leaves(kind: Brush) {
    const map = sprays;
    const mat = track(new THREE.MeshBasicMaterial({
      color:0xffffff, map,side:THREE.DoubleSide,alphaTest:0.29,vertexColors:kind!=="shrub"
    }));
    mat.customProgramCacheKey = () => "grove-ink-3-"+kind;
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,{
        uTime: atmosphere.uTime,uWind:atmosphere.uWindStrength,
        uFogD:atmosphere.uMistDensity,uFogColor:atmosphere.uMistColor,
        uTint:{value:tint},uSeason:atmosphere.uSeason,uSnow:snow,uWalker:atmosphere.uWalker,uSky:sky
      });
      shader.vertexShader = shader.vertexShader.replace("#include <common>",`
        #include <common>
        ${foregroundTree}
        uniform float uWind, uTime, uFogD;
        uniform vec3 uSky;
        varying float air, viewWeight, topLight, sunlight;
      `).replace("#include <project_vertex>",`
        vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
        // The outer sunward sprays turn citron. A dense core and
        // the underside stay amber with a little transmitted light.
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        vec3 radial=world-instanceMatrix[3].xyz;
        radial.y-=6.8*length(instanceMatrix[1].xyz);
        float exposure=dot(radial,uSky);
        sunlight=smoothstep(-2.86,3.891,exposure+.84*abs(dot(n,uSky)));
        // Do not expose edge-on cards as long flat spikes through other branches.
        vec3 eye = normalize(cameraPosition-world);
        // Fade near-camera branch tips before they can fill the lens.
        viewWeight = smoothstep(0.12,0.39,abs(dot(n,eye))) * smoothstep(2.6,5.1,length(cameraPosition-world));
        viewWeight*=branchVisibility();
        vec3 ray=uWalker.xyz-cameraPosition;
        vec3 offset=world-cameraPosition;
        float along=clamp(dot(ray,offset)/max(.01,dot(ray,ray)),0.,1.);
        if(uWalker.w>.5)viewWeight*=smoothstep(1.55,3.84,length(offset-ray*along));
        float phase = dot(world.xz,vec2(0.41,0.33));
        float slow = sin(phase+uTime*1.27) + 0.4*sin(phase*1.86+uTime*2.07);
        float flutter = sin(phase*3.4 + transformed.y*2.6 + uTime*3.1);
        topLight=${kind==="weeping_willow"||kind==="shrub"?"1.-(uv.y-.5)*2.":"1.-uv.y*2."};
        float w = ${kind==="weeping_willow"?"1.-topLight":kind==="shrub"?"topLight":".22+.78*topLight"};
        float loose=sin(phase*2.+uv.x*8.+uTime*2.4)*.034*topLight;
        transformed.y+=loose*w*uWind;
        transformed.x += (slow*0.068 + flutter*0.026)*w*uWind;
        transformed.z += (slow*0.037 - flutter*0.036)*w*uWind;
        air=clamp(1.-exp(-length(cameraPosition-world)*uFogD*0.58),0.,0.83);
        #include <project_vertex>
      `);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>",`
        #include <common>
        varying float air, viewWeight, topLight, sunlight;
        uniform vec3 uTint, uFogColor, uSeason;
        uniform float uSnow;
      `).replace("#include <alphatest_fragment>",`
        diffuseColor.a *= viewWeight;
        #include <alphatest_fragment>
      `).replace("#include <opaque_fragment>",`
        ${kind==="ginkgo_golden"?`
          outgoingLight*=mix(vec3(.669,.521,.72),vec3(1.41,1.645,1.153),sunlight);
          outgoingLight+=vec3(.058,.015,.003)*(.42+.581*topLight);
          outgoingLight+=vec3(.097,.051,.008)*sunlight*sunlight;
          float wash=outgoingLight.r*.756+outgoingLight.g*.369;
          vec3 young=vec3(.043,.084,.024)+wash*mix(vec3(.126,.362,.171),vec3(.521,.946,.173),sunlight);
          vec3 deep=vec3(.009,.035,.026)+wash*mix(vec3(.058,.26,.143),vec3(.224,.602,.098),sunlight);
          outgoingLight=mix(mix(outgoingLight,young,uSeason.x),deep,uSeason.y);
        `:kind==="shrub"?`
          float green=dot(diffuseColor.rgb,vec3(.34,.47,.19));
          outgoingLight=(outgoingLight*1.22+green*.157+.002)*vec3(.85,1.041,1.24);
          outgoingLight=mix(outgoingLight,green*vec3(1.019,1.826,.559),uSeason.x);
          outgoingLight=mix(outgoingLight,green*vec3(.584,1.521,.825),uSeason.y);
          outgoingLight=mix(outgoingLight,green*vec3(.638,.81,.783),uSeason.z);
        `:kind==="weeping_willow"?`
          outgoingLight=outgoingLight*vec3(.69,1.03,1.118)+vec3(.013,.027,.019);
          outgoingLight*=mix(vec3(1.),vec3(.79,.98,1.26),uSeason.y);
        `:""}
        outgoingLight = mix(outgoingLight,vec3(0.88,0.93,1.),smoothstep(0.51,0.99,topLight)*uSnow);
        outgoingLight = mix(outgoingLight*uTint,uFogColor,air);
        #include <opaque_fragment>
      `);
    };
    return mat;
  }

  for (const kind of ["ginkgo_golden","ancient_pine","weeping_willow"] as const) {
    const trees: { x:number;z:number;height:number;tint?:number }[] = WORLD_PROPS.filter(p=>p.kind===kind);
    // Carry tree lines around the horizon, well outside the navigation grid.
    if (kind==="ancient_pine" || kind==="ginkgo_golden") {
      const edge=seeded(181);
      for(let k=0;k<72;k++) {
        const side=k%2 ? -1:1, isPine=k%4!==1 && k%5!==2;
        if (isPine !== (kind==="ancient_pine")) continue;
        const x=k<28 ? side*(54+edge()*3) : -46+Math.floor((k-28)/2)*4.35;
        const z=k<28 ? Math.floor(k/2)*8.45-56 : k%2 ? -182.96 : 68.7;
        if (z>10 && z<24) continue;
        trees.push({x,z,height:7+edge()*6,tint:isPine?0xb2dee2:0xf3935d});
      }
    }
    const pine = kind==="ancient_pine", willow=kind==="weeping_willow";
    for(let i=0;i<29&&!willow;i++){
      const pick=(i*17%13)<8;
      if(pick!==pine)continue;
      trees.push({x:(i%2?1:-1)*((i<2?54.24:49.994)+rand()*3.04),z:-59.62-i*3.995,height:9.87+rand()*4.865});
    }
    // Each species has its own planting sequence. Reworking the crown
    // of an old pine leaves the river willows and ground cover in place.
    if(kind==="ancient_pine"){
      const {poses,rand:next}=pineRow(trees,hedge,plantSedge);
      rand=next;
      pines=poses;
      continue;
    }
    const {wood,lean,tips,spurs,knots}=specimen(kind);
    const trunk=track(new THREE.InstancedMesh(track(wood),bark,trees.length));
    trunk.name = kind + " • boughs";
    trunk.receiveShadow=trunk.castShadow=true;
    const p:number[]=[], uv:number[]=[], rgb:number[]=[], faces:number[]=[],rim:number[]=[];
    for (const {at,size,angle} of tips) {
      const reach=Math.hypot(at.x,at.z);
      const power = THREE.MathUtils.clamp(0.34 + 0.052*at.y + 0.074*reach + (at.x+at.z)*0.055 + rand()*0.28,0.35,1.32);
      // Each spray of leaves wraps a different curved patch.
      for (let i=0; i<3; i++) {
        const yaw=angle + i*1.047 + rand()*0.46;
        const pitch=willow ? 0.23 : ((i-1)*0.82+rand()*0.56-0.28);
        const sx=(willow?2.69:2.41)*size;
        const sy=(willow ? (2.66+rand()*1.67):2.18)*size;
        const rotation=new THREE.Euler(pitch,yaw,(rand()-0.5)*(willow?0.22:0.78),"YXZ");
        const origin=at.clone().add(new V(rand()*0.5-0.25,willow?0.09:0.28,rand()*0.5-0.25));
        const offset=p.length/3;
        // Distant sprays retain their arched centre and the four
        // corner normals from the same leaf painting.
        for(const j of [0,2,8,6]){
          const k=j===0?2:j===2?8:j===8?6:0;
          rim.push(offset+j,offset+k,offset+4);
        }
        for(let j=0;j<=2;j++)for(let k=0;k<=2;k++){
          const x=k*.5, y=j*.5;
          const z=1-(2*x-1)**2;
          const arc=z*(willow?.199+.347*(1-y):.232+.19*Math.sin(Math.PI*y));
          const v=new V((x-.5)*sx,(y-(willow?1:.5))*sy,arc).applyEuler(rotation).add(origin);
          p.push(v.x,v.y,v.z);
          const u=i===1?1-x:x;
          uv.push(.004+.489*u,(willow?.505:.005)+.488*(1-y));
          const c=power*(.62+y*.54)*(.91+.09*z);
          rgb.push(c,c*(.86+.14*y),c*(.89+.11*y));
          if(k<2&&j<2){
            const a=offset+j*3+k;
            faces.push(a,a+1,a+3,a+1,a+4,a+3);
          }
        }
      }
    }
    const canopy=track(new THREE.BufferGeometry());
    canopy.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
    canopy.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    canopy.setAttribute("color",new THREE.Float32BufferAttribute(rgb,3));
    canopy.setIndex(faces);
    canopy.computeVertexNormals();
    const crowns=track(new THREE.InstancedMesh(canopy,leaves(kind),trees.length));
    crowns.name=kind+" • wind in the leaves";
    crowns.castShadow=true;
    const sprays=spurs.length?track(new THREE.InstancedMesh(track(fanSprigs(spurs)),
      track(goldenLeaves(atmosphere,tint,snow,foregroundTree)),trees.length)):null;
    const scatter=seeded(3401);
    trees.forEach((tree,index)=>{
      const h=tree.height/10;
      const avenue=kind==="ginkgo_golden"&&tree.z>26&&Math.abs(tree.x)<14;
      const w=h*(avenue ? 1.24 : 0.87+rand()*0.2);
      trainTree(transform,tree.x,tree.z,rand()*TAU,w,h);
      crowns.setMatrixAt(index,transform.matrix);
      sprays?.setMatrixAt(index,transform.matrix);
      trunk.setMatrixAt(index,transform.matrix);
      crowns.setColorAt(index,new THREE.Color(tree.tint??0xffffff));
      if (Math.abs(tree.x)>44 || tree.z>56 || tree.z< -173) return;
      hedge(tree.x,tree.z,5.9,5.9);
      for (let i=0;i<34;i++) {
        const a=i*2.4, r=0.49+scatter()*1.48;
        plantSedge(tree.x+r*Math.cos(a),tree.z+r*Math.sin(a),0.30+scatter()*0.49);
      }
    });
    const {further,shade}=gradedGrove(trunk,track(lean),26);
    shade.material=solidWood;
    root.add(trunk,crowns,track(further),track(shade));
    if(sprays){
      sprays.name="Ginkgo • notched fans";
      nearFoliage(sprays,27);
      root.add(sprays);
    }
    if(willow){
      const shade=track(screenGrove(crowns));
      root.add(shade);deciduous.push(crowns,shade);
    }
    else{
      const far=track(new THREE.BufferGeometry());
      for(const key of ["position","normal","color","uv"])far.setAttribute(key,canopy.getAttribute(key));
      far.setIndex(rim);
      const sky=gradedGrove(crowns,far,48);
      root.add(track(sky.further),track(sky.shade));
      deciduous.push(crowns,sky.further,sky.shade);
    }
    if(sprays)deciduous.push(sprays);
    {
      const {shape,small}=winterTwigs(knots,willow);
      let timber=bark;
      if(willow){
        timber=track(bark.clone());
        timber.customProgramCacheKey=()=>bark.customProgramCacheKey()+"-fine-willow";
        timber.onBeforeCompile=(shader,renderer)=>{
          bark.onBeforeCompile(shader,renderer);
          shader.uniforms.uTrailTime=atmosphere.uTime;
          shader.uniforms.uTrailWind=atmosphere.uWindStrength;
          shader.vertexShader=shader.vertexShader.replace("#include <common>",`
            #include <common>
            attribute float trail;
            uniform float uTrailTime, uTrailWind;
          `).replace("#include <project_vertex>",`
            vec3 knot=(instanceMatrix*vec4(transformed,1.)).xyz;
            float sway=dot(knot.xz,vec2(.41,.33));
            float wave=sin(sway+1.27*uTrailTime-.29*trail)
              +.4*sin(1.86*sway+2.07*uTrailTime-.41*trail);
            transformed.xz+=vec2(.043,.024)*trail*wave*uTrailWind;
            showTree*=smoothstep(1.55,3.8,length(cameraPosition-knot));
            #include <project_vertex>
          `);
        };
      }
      const branch=track(new THREE.InstancedMesh(track(shape),timber,trees.length));
      branch.name=kind+" • winter silhouette";
      branch.instanceMatrix.copy(trunk.instanceMatrix);
      branch.receiveShadow=true;
      const slim=track(gradedBed(branch,track(small),31));
      branch.visible=slim.visible=false;
      tracery.push(branch,slim);root.add(branch,slim);
    }
  }
  // At the water edge the full 3D reeds and irises live in waterside.ts.
  for (const side of [-1,1]) {
    for(let z=25;z<55;z+=0.95) hedge(side*4.32,z,1.8,3.7);
    for(let z=25;z<55;z+=0.09) {
      const x=4.02+rand()*0.74;
      const height=0.18+Math.sin(z*1.1+side)*0.09+rand()*0.25;
      if (height>0.16) plantSedge(side*x,z,height);
    }
  }
  // Keep the middle of walkways free. Use low plants beside the route and
  // broad distant masses behind the last row of tree trunks, out of bounds.
  const lay = seeded(3480);
  const shrubs: {matrix:THREE.Matrix4; dye:number}[]=[];
  const pebbles:THREE.Matrix4[]=[];
  const dyes=[0x64a49a,0xd5d08b,0x90c9bd,0xefd888,0xf65138,0xff703c,0xd43e39];
  function border(x:number,z:number,w:number,h:number,tone:number) {
    const outer=Math.abs(x)>44 || z>55 || z< -56;
    hedge(x,z,outer ? 2.3*w:3.1*w,outer ? 2.05*w:2.7*w);
    const dye=dyes[tone];
    const sprays = outer ? 6 : 10;
    for(let i=0;i<sprays;i++) {
      const a=i*2.4, r=(i/sprays)**0.65;
      transform.position.set(x+Math.sin(a)*w*r*0.62,h*(0.14-0.31*r),z+Math.cos(a)*w*r*0.52);
      transform.rotation.set(-0.18+lay()*0.4,a+lay()*0.7,lay()*0.36-0.18,"YXZ");
      transform.scale.set(w*(0.91+lay()*0.48),h*(0.88+lay()*0.28),w);
      transform.updateMatrix();
      shrubs.push({matrix:transform.matrix.clone(),dye});
    }
    if(outer) return;
    for(let i=0;i<12;i++) {
      const a=i*2.4;
      const px=x+Math.sin(a)*w*0.88,pz=z+Math.cos(a)*w*0.80;
      if(i%3) plantSedge(px,pz,0.19+lay()*0.32);
      else {
        const size=0.11+lay()*0.26;
        transform.position.set(px,0.01,pz);
        transform.rotation.set(0.11,lay()*TAU,0.05);
        transform.scale.set(size,size*(0.46+lay()*0.5),size*0.77);
        transform.updateMatrix();
        pebbles.push(transform.matrix.clone());
      }
    }
  }
  for(const p of WORLD_PROPS){
    if(p.z> -56||!(p.kind==="ginkgo_golden"||p.kind==="ancient_pine"))continue;
    for(let j=0;j<4;j++){
      const a=j*2.39+lay(),d=.83+lay()*.657;
      border(p.x+Math.sin(a)*d,p.z+Math.cos(a)*d,1.153+lay()*.43,.62+lay()*.516,(j+Math.floor(lay()*4))%6);
    }
  }
  for(const side of [-1,1]) {
    for(let i=0;i<52;i++){
      const z=-57.88-2.22*i;
      border(side*41.22,z,1.443+lay()*.64,.832+lay()*.777,Math.floor(lay()*4));
    }
    // Flank the covered walkways with low shrubs. Keep openings in front of
    // the windows so the sunset is visible down each arm of the gallery.
    for(let z=-56;z<=55;z+=1.56) {
      if ((z>10 && z<24) || Math.cos(z*0.59)>0.65) continue;
      border(side*44.67,z,1.06+lay()*0.54,0.70+lay()*0.67,Math.floor(lay()*5));
    }
    for(let x=-44;x<45;x+=1.87) {
      if(side>0 && (Math.abs(x)<4.3 || Math.cos(x*0.59)>0.79)) continue;
      if(side<0 && Math.abs(x)<23) continue;
      if(side>0) border(x,56.37,1.25+lay()*0.34,0.72+lay()*0.61,Math.floor(lay()*5));
      else {
        const hollow=Math.max(0,Math.min(1,1.324-Math.abs(x+33.5)/6));
        border(x,-59,2+lay()*1.2,(1.7+lay()*1.77)*(1-.831*hollow),Math.floor(lay()*4));
      }
    }
    for(let i=0;i<8;i++) {
      border(side*(6.68+0.95*i),-26.09+lay()*0.6,1.03,0.45+lay()*0.46,i%3===0?5:1);
      border(side*20.1,-4.8-i*1.34,1.15,0.64+lay()*0.53,i%3);
    }
    // The little path-side collars sit beneath each existing lamp.
    border(side*6.2,42.6,0.73,0.47,0);
    border(side*5.8,9.4,0.68,0.43,0);
    border(side*6.2,-23,0.64,0.40,1);
    for(let i=0;i<4;i++) {
      // Broad masses of red autumn foliage between pillars and ginkgos.
      border(side*(11+i*0.84),41+Math.sin(i*1.4),1.0+lay()*0.38,0.5+lay()*0.42,i%2?4:0);
      border(side*(10.4+i),29+Math.sin(i*1.4),1.0+lay()*0.37,0.5+lay()*0.37,i%2?1:5);
    }
    for(let i=0;i<6;i++) {
      const angle=i*TAU/6;
      border((side>0?37.79:28.15)+Math.cos(angle)*.841,(side>0?-14.24:-16.77)+Math.sin(angle)*.765,0.74,0.38+lay()*0.29,i%3);
    }
    for(const [x,z] of [[31.5,37],[-34.5,-38.8],[34,-19.5],[-29,26.5]]) {
      for(let i=0;i<4;i++) {
        border(x+side*(4.3+lay()*0.6),z+(i-1)*1.21,1.1,0.52+lay()*0.26,i===2?6:1);
      }
    }
  }
  for(const {x,z,kind} of WORLD_PROPS) {
    if (kind==="emerald_bamboo") {
      for(let i=0;i<4;i++) {
        const a=TAU*i/4;
        border(x+Math.cos(a),z+Math.sin(a),1.2,0.45+lay()*0.55,i);
      }
    }
    if ((kind==="ginkgo_golden" || kind==="weeping_willow" || kind==="ancient_pine") && Math.abs(x)>17 && z> -50) {
      for(let i=0;i<3;i++) {
        const a=TAU*i/3;
        border(x+Math.cos(a)*1.05,z+Math.sin(a)*1.2,1.55,0.55+lay()*0.45,Math.floor(lay()*6));
      }
    }
  }
  const privet=track(new THREE.PlaneGeometry(1,1,2,2).translate(0,0.47,0));
  for(let i=0;i<9;i++){
    const uv=privet.getAttribute("uv"),pos=privet.getAttribute("position");
    pos.setZ(i,.12*Math.cos(pos.getX(i)*Math.PI)*Math.sin(uv.getY(i)*Math.PI));
    uv.setXY(i,.507+.486*uv.getX(i),.992-.484*uv.getY(i));
  }
  privet.computeVertexNormals();
  const brush=track(new THREE.InstancedMesh(privet,leaves("shrub"),shrubs.length));
  const dye=new THREE.Color();
  shrubs.forEach(({matrix,dye:rgb},i)=>{
    brush.setMatrixAt(i,matrix);
    brush.setColorAt(i,dye.set(rgb).multiplyScalar(0.83+lay()*0.39));
  });
  brush.name="Banks of colour";
  screenGrove(brush,false,.221);
  root.add(brush);
  // Wet cobbles use the top-right limestone swatch. Project over the
  // exposed surface so the marble veins meet at the crown and UV seam.
  // Evaluate the same surface and its analytical normal at both scales.
  // Only the number of contour samples changes beyond the bank.
  function cobblestone(across:number,over:number){
    const pebbleGeo=track(new THREE.SphereGeometry(1,across,over));
    const cobble=pebbleGeo.getAttribute("position"),skin=pebbleGeo.getAttribute("uv");
    const clay=new THREE.BufferAttribute(new Float32Array(cobble.count*3),3);
    const face=pebbleGeo.getAttribute("normal");
    for(let i=0;i<cobble.count;i++) {
      const x=cobble.getX(i),y=cobble.getY(i),z=cobble.getZ(i);
      const a=2.65*x+2*z,b=5.33*y-x,c=4.7*z-1.8*x-2.79*y;
      const swell=1+.112*Math.sin(a)+.037*Math.sin(b)+.023*Math.sin(c);
      const dx=.2968*Math.cos(a)-.037*Math.cos(b)-.0414*Math.cos(c);
      const dy=.19721*Math.cos(b)-.06417*Math.cos(c);
      const dz=.224*Math.cos(a)+.1081*Math.cos(c);
      const r=swell+x*dx+y*dy+z*dz;
      face.setXYZ(i,r*x-dx,r*y-dy,r*z-dz);
      cobble.setXYZ(i,x*swell,y*swell,z*swell);
      skin.setXY(i,.748+.176*x+.017*y,.256+.167*z+.054*y);
      const sky=THREE.MathUtils.smoothstep(y,.01,.8);
      const moss=1-THREE.MathUtils.smoothstep(y+.081*Math.sin(9*x+4*z),.09,.46);
      clay.setXYZ(i,.71+.44*sky-.26*moss,.697+.451*sky-.087*moss,.682+.479*sky-.34*moss);
    }
    pebbleGeo.normalizeNormals();
    pebbleGeo.setAttribute("color",clay);
    return pebbleGeo;
  }
  const pebbleGeo=cobblestone(19,12);
  const stones=track(new THREE.InstancedMesh(pebbleGeo,track(createPainterlyMaterial({
    map:garden,bumpMap:garden,bumpScale:.011,roughness:.861,vertexColors:true,
    celStrength:.138,rimScale:.056,atmosphere
  })),pebbles.length));
  pebbles.forEach((m,i)=>{
    stones.setMatrixAt(i,m);
    stones.setColorAt(i,dye.set(i%2?"#d0dcdd":"#efd7c2").multiplyScalar(.571+lay()*.794));
  });
  stones.name="Pebbles";
  root.add(stones,track(gradedBed(stones,cobblestone(7,5),17)));
  // Soft leaf litter, contact colour and a broken edge where grass meets stone.
  const mulch=document.createElement("canvas");
  mulch.width=mulch.height=256;
  const soil=mulch.getContext("2d")!;
  const gradient=soil.createRadialGradient(128,128,2,128,128,126);
  gradient.addColorStop(0,"#281d19f9");
  gradient.addColorStop(0.44,"#494327db");
  gradient.addColorStop(0.68,"#5f4a30a0");
  gradient.addColorStop(1,"#6e642500");
  soil.fillStyle=gradient;
  soil.fillRect(0,0,256,256);
  for(let i=0;i<1024;i++) {
    const angle=rand()*TAU, r=22+Math.sqrt(rand())*90;
    soil.fillStyle=i%3 ? "#9e80184d":"#21191340";
    soil.beginPath();
    soil.ellipse(128+Math.sin(angle)*r,128+Math.cos(angle)*r,rand()*4,rand()*2.9,rand()*TAU,0,TAU);
    soil.fill();
  }
  const soilMap=track(new THREE.CanvasTexture(mulch));
  soilMap.colorSpace=THREE.SRGBColorSpace;
  const soilMat=track(new THREE.MeshBasicMaterial({map:soilMap,transparent:true,depthWrite:false}));
  soilMat.onBeforeCompile=shader=>{
    shader.uniforms.garden={value:garden};
    shader.uniforms.climate=atmosphere.uClimate;
    shader.uniforms.cover=atmosphere.uFrost;
    shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 patchGround;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\npatchGround=(instanceMatrix*vec4(position,1.)).xz;");
    shader.fragmentShader=shader.fragmentShader.replace("#include <common>",`
      #include <common>
      uniform sampler2D garden;
      uniform vec3 climate;
      uniform float cover;
      varying vec2 patchGround;
      vec2 scatter(vec2 p){return abs(2.*fract(p*.5)-1.);}
    `).replace("#include <map_fragment>",`
      vec4 under=texture2D(map,vMapUv);
      vec2 spot=patchGround*.47;
      vec3 moss=texture2D(garden,vec2(.008,.508)+.482*scatter(spot)).rgb;
      vec3 loam=texture2D(garden,vec2(.508)+.482*scatter(spot*.908)).rgb;
      float litter=smoothstep(.65,.98,under.a);
      float boundary=distance(vMapUv,vec2(.5))+.21*(moss.g-.096);
      diffuseColor.a=1.-smoothstep(.235,.472,boundary);
      vec3 shaded=mix(moss*1.23,loam,.1+.75*litter);
      shaded*=1.-climate.x*.31;
      diffuseColor.rgb*=mix(shaded,vec3(.65,.78,.81),cover*(.42+smoothstep(.1,.34,boundary)*.47));
    `);
  };
  const yulan=plantMagnolias(root,atmosphere,tint,sky,track,foregroundTree,garden);
  for(const [x,z,r] of magnolias){
    hedge(x,z,2.77*r,2.77*r);
    for(let i=0;i<17;i++){
      const radius=.56+rand()*.316;
      plantSedge(x+Math.sin(i*2.4)*radius,z+Math.cos(i*2.4)*radius,.184+.14*rand());
    }
  }
  const bedMesh=track(new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),soilMat,beds.length));
  beds.forEach((m,i)=>bedMesh.setMatrixAt(i,m));
  bedMesh.name="Mulch";
  screenGrove(bedMesh,false,.014);
  root.add(bedMesh);
  const {stir,brush:brushing}=meadow(root,patches,sky,tint,atmosphere,track);
  let ready=false;
  const grow=(flowers?:GroveOrder,evergreen?:EvergreenOrder)=>{
    if(ready)return;
    const set=evergreen??growEvergreens();
    plantPines(root,atmosphere,tint,sky,track,foregroundTree,pines,set);
    plantBamboo(root,atmosphere,tint,sky,track,set);
    yulan.grow(flowers);
    ready=true;
  };
  const setGroveLight=(time:TimeOfDay,weather:WeatherType,season:Season) => {
    sky.value.set(...resolveAtmospherePreset(time,weather).sunDir).normalize();
    tint.set(time==="night"?"#686ea2":time==="dusk"?"#efa199":time==="dawn"?"#ffd4c0":"#fffef6");
    if (weather==="rain") tint.multiplyScalar(0.63);
    soilMat.color.copy(tint);
    snow.value=atmosphere.uFrost.value*.94;
    if(!ready)grow();
    yulan.display(season);
    for(const group of deciduous)group.visible=season!=="winter";
    for(const group of tracery)group.visible=season==="winter";
  };
  return {stir,brush:brushing,setGroveLight,grow};
}
