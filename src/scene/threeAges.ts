import {AGES,ALTAR_Z,NICHE} from "../world/altarPlan";
import type {CastingBench} from "./castingBench";
import {embeddedArt} from "./embeddedArt";
import * as THREE from 'three';
import { incenseTrails } from './incenseTrails';
import {galleryTable,galleryFigure,type Gallery} from "./castingDistance";
import { MAIN_HALL_TERRACE,WORLD_BUTTER_LAMPS } from '../world/worldLayout';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BRONZE_HEIGHT, type Epoch } from './bronzeSculpture';
import { castFigure, gilt, sanctumTextures } from './gilt';
import silkUrl from '../assets/sanctum/silk.webp?inline';

const {sin,cos,PI}=Math;
const twoPi=PI*2;
const gold='#da9646', bright='#f7c877', russet='#893b18', dark='#3c100c',
  black='#181111', teal='#134344', red='#991f12', green='#56b9a2', ivory='#ffe7a3';
type Resource = {dispose():void};
type Track = <T extends Resource>(t:T)=>T;
export {AGES,ALTAR_Z,NICHE} from "../world/altarPlan";
export const ALTAR_FLOOR=1.08;
export const castingHeight=(epoch:Epoch)=>epoch===0?4.36:3.92;

// Jewellery, furniture and canopy trim share one batch. The per-vertex
// finish controls the polish, so wax, lacquer and gold do not shine alike.
function furniture(gallery:Gallery) {
  const parts:THREE.BufferGeometry[]=[],small:THREE.BufferGeometry[]=[];
  const finish=(geo:THREE.BufferGeometry,x:number,y:number,z:number,color:string,gloss=.25,angle=0,
    distant?:THREE.BufferGeometry,far=false):THREE.BufferGeometry => {
    if(angle)geo.rotateY(angle);
    geo.translate(x,y,z);
    const n=geo.attributes.position.count;
    const rgb=new THREE.Color(color);
    const tint=new Float32Array(n*4);
    for(let j=0;j<n;j++){
      tint[4*j]=rgb.r;tint[4*j+1]=rgb.g;tint[4*j+2]=rgb.b;tint[4*j+3]=gloss;
    }
    geo.setAttribute('finish',new THREE.BufferAttribute(tint,4));
    if(far)small.push(geo);
    else{
      parts.push(geo);
      // At the far door a pinhead, fillet or single strand is less than a
      // pixel. Preserve the silhouettes and continuous lines of bright gold.
      if(distant===geo)small.push(geo);
      else if(distant)finish(distant,x,y,z,color,gloss,angle,undefined,true);
    }
    return geo;
  };
  const bar=(x:number,y:number,z:number,w:number,h:number,d:number,color=gold,gloss=.5,angle=0)=>
    {const block=new THREE.BoxGeometry(w,h,d);return finish(block,x,y,z,color,gloss,angle,block)};
  const bead=(x:number,y:number,z:number,r:number,scale:number,color:string,gloss=.7)=>
    finish(new THREE.SphereGeometry(r,9,6).scale(1,scale,1),x,y,z,color,gloss,0,
      r>=.022?new THREE.SphereGeometry(r,5,3).scale(1,scale,1):undefined);
  const turn=(x:number,y:number,z:number,prof:number[][],color=bright,gloss=.79,n=32)=>
    {
      const path=prof.map(([r,h])=>new THREE.Vector2(r,h));
      const steps=Math.min(n,Math.max(...prof.map(p=>p[0]))>.287?14:7);
      return finish(new THREE.LatheGeometry(path,n),x,y,z,color,gloss,0,new THREE.LatheGeometry(path,steps));
    };
  const rim=(x:number,y:number,z:number,r:number,line:number,color=bright)=>
    finish(new THREE.TorusGeometry(r,line,7,78),x,y,z,color,.87,0,r>.09?new THREE.TorusGeometry(r,line,4,28):undefined);
  const band=(x:number,y:number,z:number,w:number,d:number,r:number,color=bright)=>
    finish(new THREE.TorusGeometry(w,r,7,72).rotateX(PI/2).scale(1,1,d/w),x,y,z,color,.85,0,
      r>.009?new THREE.TorusGeometry(w,r,3,w>.55?24:11).rotateX(PI/2).scale(1,1,d/w):undefined);
  const flush=(track:Track,root:THREE.Group)=>{
    const geometry=track(mergeGeometries(parts)!);
    const smaller=track(mergeGeometries(small)!);
    const near=track(galleryTable(geometry,parts));
    for(const p of new Set([...parts,...small]))p.dispose();
    const mat=track(new THREE.ShaderMaterial({
      vertexShader:`
        attribute vec4 finish;
        varying vec4 detail;
        varying vec3 norm,pos;
        void main(){
          detail=finish;
          norm=mat3(modelMatrix)*normal;
          pos=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }
      `,
      fragmentShader:`
        varying vec4 detail;
        varying vec3 norm,pos;
        float lobe(vec3 n,vec3 v,vec3 l,float p) {
          return pow(max(0.,dot(n,normalize(v+normalize(l)))),p);
        }
        void main(){
          vec3 n=normalize(norm);
          vec3 v=normalize(cameraPosition-pos);
          vec3 key=normalize(vec3(-.5,.64,.78));
          float diff=.18+.61*max(dot(n,key),0.)+.11*n.y;
          float freq=sin(pos.x*161.8+sin(pos.y*37.)+pos.y*2.3);
          float patina=.965+.035*freq;
          float lacquer=1.-smoothstep(.11,.51,detail.a);
          patina*=1.+lacquer*.072*sin(199.*pos.x+149.*pos.z+.87*sin(13.7*pos.y));
          // Contact softening at the feet of offerings and along joinery.
          float joins=mix(.58,1.,smoothstep(.0,.06,abs(pos.y-2.012)));
          float height=abs(pos.y-2.22);
          joins*=mix(.75,1.,smoothstep(.01,.051,height));
          patina*=mix(1.,joins,step(-43.14,pos.z));
          vec3 albedo=detail.rgb;
          float sheen=detail.a;
          float gloss=lobe(n,v,key,29.)+.7*lobe(n,v,vec3(.68,.36,.35),74.)
            +.6*lobe(n,v,vec3(.18,-.63,.43),52.);
          vec3 color=albedo*diff*patina+(albedo+vec3(.3,.21,.09))*(sheen*gloss);
          gl_FragColor=vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    }));
    const offering=new THREE.LOD();
    offering.position.set(0,2.8,-42.726);
    for(const g of [geometry,smaller]){
      const table=new THREE.Mesh(g,mat);
      table.name=g===geometry?"Three Ages / knotted offerings":"Three Ages / distant offerings";
      table.position.copy(offering.position).negate();
      offering.addLevel(table,g===geometry?0:21.54,.09);
      if(g===geometry){
        const floor=MAIN_HALL_TERRACE.elevation;
        gallery.add(table,near,0,-40.59,floor,floor+6.24,3.32);
      }
    }
    root.add(offering);
  };
  return {finish,bar,bead,turn,rim,band,flush};
}
type Workshop=ReturnType<typeof furniture>;

// Gilt wheel with enamel centre and protruding beaded rings. Its outer rim
// carries a pierced fire silhouette rather than an additive fog sprite.
export function nimbus(texture:THREE.Texture,track:Track) {
  const group=new THREE.Group();
  const mat=track(new THREE.MeshBasicMaterial({map:texture,alphaTest:.44,side:THREE.DoubleSide,color:0xc09f85}));
  const geo=track(new THREE.PlaneGeometry(2,2,66,66));
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getX(i),p.getY(i));
    const relief=.013+.04*Math.exp(-Math.pow((r-.633)/.16,2))+.023*Math.exp(-Math.pow((r-.87)/.055,2));
    p.setZ(i,relief);
  }
  geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo,mat));
  // A shallow physical lip, chased band and separate turquoise mounts.
  const backing=track(new THREE.CylinderGeometry(.781,.75,.109,80).rotateX(PI/2).translate(0,0,-.048));
  group.add(new THREE.Mesh(backing,track(new THREE.MeshStandardMaterial({
    color:0x6f3814,emissive:0x2a1005,metalness:.63,roughness:.42}))));
  return group;
}

function lampsAndFlowers(w:Workshop,blazes:THREE.Vector3[]){
  const {turn,bead,band,finish}=w;
  for(const sign of [-1,1]){
    // Two tiers of offering lamps outside each niche and a smaller line on
    // the back table. The seven playable butter lamps remain in front.
    for(const x of [sign*1.78,sign*5.31]){
      const z=-42.79;
      turn(x,1.05,z,[[0,0],[.238,0],[.246,.06],[.18,.1],[.144,.22],[.086,.29],
        [.069,.64],[.109,.70],[.084,.76],[.08,1.12],[.174,1.22],[.194,1.27],[0,1.28]],gold);
      for(const [h,r,n] of [[.45,.34,8],[.88,.266,6],[1.28,0,1]]){
        if(r) {
          turn(x,1.06+h,z,[[0,-.05],[r+.06,-.036],[r+.09,0],[r+.09,.025],[0,.025]],russet);
          band(x,1.06+h,z,r+.09,r+.09,.013);
        }
        for(let j=0;j<n;j++){
          const u=twoPi*j/n;
          const px=x+sin(u)*r,pz=z+cos(u)*r;
          turn(px,1.08+h,pz,[[0,0],[.065,0],[.042,.04],[.04,.065],[.085,.101],[.087,.125],[0,.125]],gold,.94,15);
          blazes.push(new THREE.Vector3(px,1.265+h,pz));
        }
      }
    }
    // Two small pierced censers, each with three feet and a lifting ring.
    {
      const x=sign*5.54, z=-41.32, enamel="#114543";
      turn(x,.865,z,[[0,.097],[.155,.096],[.215,.143],[.236,.205],
        [.228,.256],[.176,.307],[.154,.366],[.189,.385],[.193,.408],[0,.411]],enamel,.75);
      turn(x,.865,z,[[0,.411],[.209,.411],[.164,.447],[.122,.497],[.059,.519],[.027,.54],[0,.54]],russet,.67);
      for (const [h,r] of [[.094,.152],[.164,.223],[.246,.232],[.403,.201],[.517,.061]]){
        band(x,.865+h,z,r,r,.013);
      }
      for(let j=0;j<16;j++){
        const a=j*twoPi/16;
        bead(x+.234*sin(a),1.068,z+.234*cos(a),.018,1.45,j%2?gold:green);
        bead(x+.147*sin(a),1.34,z+.147*cos(a),.017,1.2,black,.03);
      }
      for(let j=0;j<3;j++){
        const a=j*twoPi/3;
        bead(x+.153*sin(a),.937,z+.153*cos(a),.036,2.28,gold);
      }
      for(const d of [-1,1])finish(new THREE.TorusGeometry(.071,.016,7,17).scale(.91,1.37,1),x+d*.224,1.173,z,gold,.81);
      finish(new THREE.TorusGeometry(.05,.012,6,16),x,1.453,z,bright,.82);
    }
    // Slender paired cloisonné vases, stems, leaves and open lotuses.
    const x=5.77*sign,z=-43.62;
    turn(x,1.06,z,[[0,0],[.236,0],[.24,.09],[.166,.19],[.32,.42],[.366,.7],
      [.34,.82],[.146,1.06],[.132,1.31],[.235,1.42],[.212,1.46],[.156,1.45],[.094,1.16]],teal,.78);
    for(const [h,r] of [[.05,.246],[.2,.19],[.48,.347],[.81,.342],[1.09,.15],[1.4,.221],[1.455,.216]])band(x,1.06+h,z,r,r,.018);
    for(let j=0;j<14;j++){
      const a=twoPi*j/14;
      finish(new THREE.SphereGeometry(1,8,6).scale(.047,.13,.032),x+.354*sin(a),1.7,z+.354*cos(a),j%2?gold:green,.67,a);
    }
    for(const [dx,h,dz,size] of [[-.29,3.34,.1,1.0],[.19,3.82,.06,.77],[.39,3.03,.2,.89],[-.13,2.92,.26,1.18]]){
      const top=new THREE.Vector3(x+dx*sign,h,z+dz);
      const stem=new THREE.CatmullRomCurve3([new THREE.Vector3(x,2.2,z),
        new THREE.Vector3(x+dx*.37*sign,h*.5+1.08,z+dz*.3),top]);
      finish(new THREE.TubeGeometry(stem,10,.014,6),0,0,0,'#7d7c3d',.1);
      for(let ring=0;ring<2;ring++)for(let j=0;j<9;j++){
        const a=twoPi*(j+.5*ring)/9, slope=ring?.32:.98;
        const petal=new THREE.SphereGeometry(1,9,8).scale(.081*size,.164*size,.03*size)
          .rotateX(slope).translate(0,.088*size,(ring?.071:.112)*size).rotateY(a);
        finish(petal,top.x,top.y,top.z,ring?'#fce5c3':'#db8d84',.21);
      }
      bead(top.x,h+.19*size,top.z,.063*size,.87,bright);
    }
  }
  // The seven lamps have a stepped bronze foot, a red enamel knop and
  // a chased rim. The light, wick and reflected body keep distinct shapes.
  for(const {x,z} of WORLD_BUTTER_LAMPS){
    turn(x,.858,z,[[0,0],[.149,0],[.152,.019],[.135,.035],[.115,.039],[.094,.054],[.055,.092],
      [.056,.173],[.096,.195],[.15,.225],[.18,.249],[.209,.303],[.211,.342],[.19,.347],
      [.181,.297],[.156,.255],[.01,.248]],gold,.91,46);
    turn(x,.858,z,[[.056,.079],[.067,.097],[.08,.116],[.073,.141],[.051,.165]],red,.72);
    for(const [h,r] of [[.017,.154],[.052,.112],[.087,.069],[.156,.073],[.194,.089],[.274,.199],[.318,.215],[.345,.216]]){
      band(x,.858+h,z,r,r,.008,bright);
    }
    for(let j=0;j<24;j++) {
      const a=twoPi*j/24;
      bead(x+.204*sin(a),1.152,z+.204*cos(a),.009,.91,bright);
    }
    turn(x,1.16,z,[[0,0],[.184,0],[.186,.01],[0,.01]],'#efb85c',.43);
    turn(x,1.164,z,[[.015,0],[.012,.066],[0,.071]],'#271205',.15,12);
  }
  for(let i=-9;i<=9;i++){
    const x=i*.555;
    if(Math.abs(Math.abs(x)-1.78)<.39)continue;
    turn(x,1.07,-42.33,[[0,0],[.09,0],[.06,.04],[.06,.082],[.133,.144],[.138,.18],[0,.18]],gold,.71,16);
    blazes.push(new THREE.Vector3(x,1.316,-42.33));
  }
}

export function makeFlames(track:Track, positions:THREE.Vector3[]) {
  const flames=new THREE.Group();
  const wick=track(new THREE.SphereGeometry(.032,9,9));
  const p=wick.attributes.position;
  for(let i=0;i<p.count;i++){
    const yy=p.getY(i)/.032;
    p.setXYZ(i,p.getX(i)*(1-.51*yy)+.008*yy*yy,yy*.068,p.getZ(i)*(1-.51*yy));
  }
  const flamesMat=track(new THREE.MeshBasicMaterial({color:new THREE.Color(2.3,1.02,.237)}));
  const fire=new THREE.InstancedMesh(wick,flamesMat,positions.length);
  const glow=track(new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec2 coord;
      varying float pulse;
      uniform float time;
      void main(){
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        pulse=.87+.09*sin(time*5.+instanceMatrix[3].x*21.1)+.045*sin(time*9.+instanceMatrix[3].z*83.);
        center.xy+=position.xy*pulse;
        gl_Position=projectionMatrix*center;
        coord=uv-.5;
      }
    `,
    fragmentShader:`
      varying vec2 coord;
      varying float pulse;
      void main(){
        float r=length(coord)*2.;
        float weight=.41*exp(-8.6*r)+.042*exp(-4.4*r*r);
        gl_FragColor=vec4(1.,.34,.055,weight*pulse);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const glowPlane=track(new THREE.PlaneGeometry(.93,.93));
  const glints=new THREE.InstancedMesh(glowPlane,glow,positions.length);
  const m=new THREE.Matrix4();
  positions.forEach((pos,i)=>{
    fire.setMatrixAt(i,m.makeTranslation(pos.x,pos.y,pos.z));
    glints.setMatrixAt(i,m.makeTranslation(pos.x,pos.y,pos.z+.034));
  });
  flames.add(track(fire),track(glints));
  return {flames,glow};
}

function motes(track:Track) {
  const count=310, anchors=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    anchors[3*i]=Math.sin(i*57.92)*5.65;
    anchors[3*i+1]=(i*2.356)%4.76+.94;
    anchors[3*i+2]=-42.55+2.9*Math.cos(i*13.127);
  }
  const cloud=track(new THREE.BufferGeometry());
  cloud.setAttribute("position",new THREE.BufferAttribute(anchors,3));
  const dust=track(new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{time:{value:0}},
    vertexShader:`
      uniform float time; varying float light;
      void main() {
        vec3 p=position;
        p.x+=.105*sin(time*.56+p.y*3.11);
        p.y+=.148*sin(time*.49+p.x*4.31);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(11./-v.z,1.,5.);
        light=(.22+.21*sin(time*.83+p.z*49.2))*smoothstep(.8,2.9,-v.z);
      }
    `,
    fragmentShader:`
      varying float light;
      void main() {
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.73,.27,(1.-smoothstep(.05,.5,d))*light);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  return {points:new THREE.Points(cloud,dust),dust};
}

// Each halo lies between the body of the casting and its chased back.
// Normal depth testing keeps the light off the face and raised hands.
// The spokes remain still. Their brightness follows the slow breath of
// the room, without strobing on the beats.
function aureoles(root:THREE.Group,track:Track){
  const ink=track(new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{strength:{value:0},breath:{value:0}},
    vertexShader:`
      varying vec2 pt;
      void main(){
        pt=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 pt;
      uniform float strength,breath;
      float line(float offset,float weight){
        float pixel=fwidth(offset)+.001;
        return (1.-smoothstep(weight,weight+pixel,abs(offset)))*min(1.,2.*weight/pixel);
      }
      void main(){
        float d=length(pt);
        float a=atan(pt.y,pt.x);
        float h=sin(a*24.)*.5+.5;
        float core=exp(-pow(abs((d-.921)*3.5),2.));
        float warm=exp(-pow(abs((d-.63)*6.8),2.));
        float rays=pow(abs(cos(a*36.)),12.)*(1.-smoothstep(.921,1.569+h*.31,d));
        float silk=.37+.42*pow(abs(cos(a*12.)),3.)+.27*pow(abs(sin(a*21.)),9.);
        float lace=line(d-(.973+.065*h),.0043);
        float bands=line(d-.633,.0058)+line(d-.678,.0034)+line(d-1.087,.0041);
        float fall=smoothstep(.319,.557,d)*(1.-smoothstep(1.56,1.934,d));
        float weight=(.84+.16*breath)*strength*fall;
        vec3 tint=vec3(1.,.493,.093)*(.526*core+.327*warm+.186*rays+.16*silk*core);
        tint+=vec3(1.,.724,.271)*(.77*lace+bands*.74);
        gl_FragColor=vec4(tint,weight);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const crowns=track(new THREE.InstancedMesh(track(new THREE.PlaneGeometry(3.9,3.9)),ink,3));
  crowns.name="Light behind the three castings";
  crowns.renderOrder=2;
  crowns.visible=false;
  const m=new THREE.Matrix4();
  for(const age of AGES){
    const r=age===0?1.17:1.07;
    const head=ALTAR_FLOOR+castingHeight(age)*.836;
    crowns.setMatrixAt(age+1,m.makeScale(r,r,1).setPosition(NICHE*age,head,ALTAR_Z-.358));
  }
  root.add(crowns);
  return (strength:number,time:number)=>{
    crowns.visible=strength>.003;
    ink.uniforms.strength.value=strength;
    ink.uniforms.breath.value=Math.sin(time*1.12);
  };
}

export function buildThreeAges(root:THREE.Group,track:Track,gallery:Gallery,assets=sanctumTextures(),castings?:CastingBench) {
  const w=furniture(gallery),{bar,bead,turn,band,rim,finish}=w;
  const {relief,torana}=assets;
  track(relief); track(torana);
  const silk=track(embeddedArt(silkUrl,true));
  silk.colorSpace=THREE.SRGBColorSpace;
  silk.wrapT=silk.wrapS=THREE.MirroredRepeatWrapping;
  silk.anisotropy=4;
  const embroideries:THREE.BufferGeometry[]=[];
  // Through-darkness legibility comes from low light reflected off the gilt
  // threads. The backdrop is deliberately dimmer than the figures.
  const woven=(x:number,y:number,z:number,width:number,height:number,repeat:number,gather:number,tint:number)=>{
    const cloth=new THREE.PlaneGeometry(width,height,54,10);
    const {position:p,uv}=cloth.attributes;
    const rgb=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      const wave=sin(u*PI*19+v*.56)+.26*sin(u*PI*32-v*2.31);
      const shadow=tint*(.59+.27*wave+.15*cos(PI*(v-.46)));
      p.setZ(i,gather*wave);
      uv.setXY(i,u*width/repeat,v*height/repeat);
      rgb[i*3]=shadow;rgb[i*3+1]=shadow*.87;rgb[i*3+2]=shadow*.86;
    }
    cloth.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    cloth.translate(x,y,z);
    embroideries.push(cloth);
  };
  const figures:THREE.ShaderMaterial[]=[];
  const halo=nimbus(torana,track);
  bar(0,3.12,-45.75,13.1,6.24,.41,black,.08);
  // The shrine, its three seats and the independent lower offering table.
  bar(0,.494,-43.75,12.45,.98,3.19,dark,.23);
  bar(0,1.014,-43.75,12.53,.107,3.24,'#512017',.49);
  for(const y of [.125,.774,.923,1.027])bar(0,y,-42.125,12.59,.037,.11,gold,.83);
  bar(0,.43,-41.32,11.7,.84,1.29,'#4b1913',.33);
  bar(0,.808,-41.32,11.85,.093,1.43,'#6e2013',.52);
  for(const y of [.062,.147,.699,.781,.843])bar(0,y,-40.59,11.86,.029,.083,gold,.88);
  for(let j=-4;j<=4;j++){
    const x=j*1.29;
    bar(x,.422,-40.65,1.21,.505,.101,black,.36);
    woven(x,.422,-40.589,1.12,.397,.71,.006,.71);
    for(const s of [-1,1]){
      bar(x+s*.568,.423,-40.56,.021,.447,.022,bright);
      bar(x,.422+s*.211,-40.565,1.152,.024,.024,bright);
    }
    if(j!==4)turn(x+.645,.181,-40.61,[[.059,0],[.049,.039],[.036,.066],[.038,.414],[.058,.476],[.062,.49]],bright);
  }
  for(const epoch of AGES){
    const x=NICHE*epoch, h=castingHeight(epoch), cz=ALTAR_Z;
    const center=epoch===0;
    const head=ALTAR_FLOOR+h*.836;
    const haloRadius=center?1.17:1.07;
    const casting=new THREE.LOD();
    casting.position.set(x,ALTAR_FLOOR,cz);
    casting.rotation.y=-epoch*.074;
    const material=track(gilt(relief,epoch));
    figures.push(material);
    for(const full of [true,false]){
      const mesh=new THREE.Mesh(track(castFigure(epoch,full,castings)),material);
      mesh.name=(['Dipankara','Shakyamuni','Maitreya'])[epoch+1]+(full?'':' · distant');
      mesh.scale.setScalar(h/BRONZE_HEIGHT);
      casting.addLevel(mesh,full?0:26,.08);
      if(full){
        const base=MAIN_HALL_TERRACE.elevation+ALTAR_FLOOR;
        gallery.add(mesh,track(galleryFigure(mesh.geometry)),x,cz,base,base+h,h);
      }
    }
    root.add(casting);
    const disk=halo.clone();
    const z=cz-.47;
    disk.position.set(x,head,z);
    disk.scale.setScalar(haloRadius);
    root.add(disk);
    rim(x,head,z+.041,haloRadius*.473,.017);
    rim(x,head,z+.061,haloRadius*.633,.012,gold);
    for(let j=0;j<8;j++){
      const a=twoPi*j/8, r=haloRadius*.697;
      bead(x+sin(a)*r,head+cos(a)*r,z+.054,.034,1,green);
    }
    // The upper rim of the bowl, shoulder and lotus read against silk and
    // lacquer. Two shallow lateral cutouts let in the glow of the lamps.
    woven(x,3.51,-45.43,3.51,4.96,1.79,.065,.148);
    const step=center?1.69:1.535;
    for(const [dy,r] of [[-.103,1.02],[-.031,1],[.002,.997]]){
      band(x,ALTAR_FLOOR+dy,cz,step*r,step*r*.69,.023,dy===-.031?russet:gold);
    }
    // A baldaquin with graduated gilt cornices, a valance and three pearl
    // swags. The centre retains clear space above the finial when seen low.
    const top=center?6.04:5.67;
    bar(x,top-.05,-44.62,3.54,.31,1.48,dark,.19);
    for(const d of [-1,1]) {
      bar(x+d*1.739,top-.11,-44.691,.076,.224,1.759,dark,.28);
      bar(x+d*1.739,top-.206,-44.691,.091,.029,1.793,gold,.64);
      // Gilt suspension brackets meet the silk cords at the drip rail.
      bar(x+d*1.773,top-.031,-43.566,.082,.079,.521,russet,.33);
      bead(x+d*1.773,top-.031,-43.317,.054,1,bright);
    }
    woven(x,top-.069,-43.848,3.43,.254,.75,.018,.53);
    for(const [dy,a,b] of [[.162,.1,.094],[.063,.061,.097],[-.192,.044,.06],[-.231,.024,.035]]){
      bar(x,top+dy,-43.803,3.53,a,b,dy>.1?russet:bright,.83);
    }
    for(let k=-1;k<=1;k++){
      for(let j=0;j<21;j++){
        const t=j/21;
        const dip=(k===0?.067:.17)*4*t*(1-t);
        const px=x+k*1.156+(t-.5)*1.156;
        bead(px,top-.231-dip,-43.747,.022,1,j%3?ivory:gold);
        if(j%3===0){
          bead(px,top-.294-dip,-43.748,.018,1.55,j%2?green:red);
        }
      }
    }
  }
  // Side standards and vermilion niches.
  for(const d of [-1,1]){
    for(const a of [1.775,5.325,6.48]){
      const x=d*a,z=-45.19;
      // Turned lacquer posts. Receding collars catch a strip of light,
      // with a chased frieze and a turquoise centre in each projection.
      turn(x,1.02,z,[[0,0],[.179,0],[.163,.16],[.127,.23],[.122,1.3],[.129,3.92],
        [.132,4.14],[.143,4.22],[.146,4.30],[.139,4.43],[.157,4.61],[.162,4.78],[0,4.83]],"#63170c",.26,24);
      for(const h of [1.49,1.62,5.095,5.17,5.394,5.583,5.716]){
        const rad=h>5.5?.177:h<2?.141:.158;
        turn(x,h,z,[[rad-.036,-.038],[rad-.009,-.034],[rad,-.018],[rad,.018],
          [rad-.007,.034],[rad-.041,.039]],gold,.64,24);
        band(x,h,z,rad,rad,.006,bright);
      }
      for(const y of [1.87,2.55,3.23,3.91,4.59,5.277]) {
        const cz=z+(y>5?.152:.13);
        const scale=y>5?.69:1;
        const gloss=y>5?.92:.66;
        for(let j=0;j<8;j++){
          const a=twoPi*j/8;
          const shape=new THREE.SphereGeometry(1,7,5).scale(.012,.055*scale,.009).rotateZ(-a);
          finish(shape,x+.062*scale*sin(a),y+.062*scale*cos(a),cz-.012*Math.abs(sin(a)),j%2?russet:gold,gloss);
        }
        rim(x,y,cz+.006,.032,.006,gold);
        bead(x,y,cz+.008,.024,1,y>5?green:red,.72);
        if(y<5)for(const s of [-1,1]){
          const path=new THREE.CatmullRomCurve3([
            new THREE.Vector3(x,y+s*.116,cz),
            new THREE.Vector3(x-.058*s,y+s*.18,cz-.011),
            new THREE.Vector3(x+.032*s,y+s*.295,cz-.003),
            new THREE.Vector3(x,y+s*.349,cz)
          ]);
          finish(new THREE.TubeGeometry(path,11,.0042,5),0,0,0,"#b37532",.57);
          bead(x-.041*s,y+s*.238,cz-.006,.01,1.97,gold,.51);
        }
      }
      for(const h of [5.22,5.29,5.34]){
        band(x,h,z,.149,.149,.004,russet);
      }
      // Hanging tassel and gilded protective ring.
      if(a<6){
        const zz=-43.34;
        turn(x,3.45,zz,[[.01,0],[.014,a<2 ? 2.56 : 2.19]],gold,.77,8);
        for(const [y,r,sh,col] of [[4.08,.06,1.5,red],[4.23,.073,1.07,bright],[4.39,.091,1.1,green],[4.53,.053,1,gold],[4.61,.037,1,gold]] as const){
          bead(x,y,zz,r,sh,col);
        }
        turn(x,3.39,zz,[[0,0],[.072,0],[.053,.41],[.041,.57],[.012,.65]],red,.29,16);
        band(x,3.968,zz,.052,.052,.013);
        for(let j=0;j<9;j++){
          const r=j*.014-.056;
          bar(x+r,3.676,zz+Math.sqrt(.0057-r*r),.004,.53,.004,j%2?russet:bright,.25);
        }
      }
    }
    woven(d*5.903,3.497,-45.13,.842,4.26,.86,.032,.67);
    for(const x of [5.45,6.352]){
      bar(x*d,3.42,-45,.036,4.47,.082,bright);
    }
    for(let j=0;j<13;j++)bead(d*5.90+.062*(j-6),1.317,-45,.021,4,bright);
    // A small offering of fruit, each with stem and dimple.
    for(const x of [d*2.38,d*.81,d*4.02]){
      const z=-41.48;
      turn(x,.86,z,[[0,0],[.15,0],[.115,.04],[.089,.12],[.259,.169],[.273,.209],[0,.204]],gold,.8);
      for(let j=0;j<5;j++){
        const a=j*PI/2,px=x+(j===4?0:.126*sin(a)),pz=z+(j===4?0:.126*cos(a)),y=j===4?1.278:1.126;
        bead(px,y,pz,.089,.99,j===4?'#fd9b24':'#bd3110',.21);
        finish(new THREE.CylinderGeometry(.007,.010,.032,6),px,y+.086,pz,black);
      }
    }
  }
  const textiles=track(mergeGeometries(embroideries)!);
  embroideries.forEach(e=>e.dispose());
  root.add(new THREE.Mesh(textiles,track(new THREE.MeshBasicMaterial({map:silk,vertexColors:true,side:THREE.DoubleSide}))));
  const positions:THREE.Vector3[]=[];
  lampsAndFlowers(w,positions);
  w.flush(track,root);
  const {flames,glow}=makeFlames(track,positions);
  const {points,dust}=motes(track);
  const wisps=track(incenseTrails());
  track(wisps.geometry);track(wisps.material);
  root.add(flames,points,wisps);
  const crowns=aureoles(root,track);
  return (time:number,lit:readonly boolean[],warm:boolean,quiet:boolean,radiance=0)=>{
    crowns(radiance,quiet?0:time);
    const light=lit.reduce((a,b)=>a+Number(b),0)/7;
    figures.forEach(mat=>{
      mat.uniforms.lamps.value=light+.336*radiance;
      mat.uniforms.evening.value=warm?1:0;
    });
    points.visible=!quiet;
    wisps.visible=!quiet;
    wisps.material.uniforms.time.value=time;
    glow.uniforms.time.value=dust.uniforms.time.value=quiet?0:time;
  };
}
