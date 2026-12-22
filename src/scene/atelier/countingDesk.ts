import * as T from "three";
import {type P,tau} from "./carver";
import {Model,pair,Studio,white} from "./studio";
import {finish as F} from "./patina";
import {jewels,stone,type Specimen} from "./gem";
import {rosewoodStand} from "./lotTables";
import {COUNTING_DESK as table} from "../../world/worldLayout";
import {BEAD_RADIUS as r,MASTER_RADIUS as R,master,strand,liftBead} from "../../rituals/thread";
import type {BeadMaterialId} from "../../types/sanctuary";
import silk from "../../assets/palace/lotusSilk.webp?inline";

const red="#cc261c",honey="#ffda8c",coral="#c83e20",gold=F.gilded;
const n=strand.length;
export interface ThreadState {
  active:number;
  material:BeadMaterialId;
  breath:number;
  touched:number;
  quarter:number;
  partial:number;
  engaged:boolean;
}

export function choose(m:BeadMaterialId,i:number):Specimen {
  const seed=(i*13.729+.567)%1;
  const rare=i<n-1&&i%27===26;
  const rim=rare?1.0:i%9===0?.754:0;
  if(i===n)return {tint:m==="jade"?"#b62b0b":"#16968b",cut:m==="jade"?stone.jasper:stone.turquoise,seed,rim:1};
  if(rare&&m!=="obsidianGold")return {
    tint:m==="sandalwood"?"#10aa9a":coral,cut:m==="sandalwood"?stone.turquoise:stone.jasper,seed,rim};
  const pick=(set:string[])=>set[Math.floor(seed*set.length)];
  switch(m){
    case "sandalwood":return {cut:stone.sandal,tint:pick(["#aa602c","#b46631","#ae5322","#9c4e24","#964421"]),seed,rim};
    case "incenseAsh":return {cut:stone.china,tint:pick(["#f9efd8","#fcf3e0","#f6e3c6"]),seed,rim};
    case "obsidianGold":return rare?{cut:stone.vermeil,tint:"#f5bf4a",seed,rim}:
      {cut:stone.obsidian,tint:pick(["#1c1924","#191921","#121216"]),seed,rim};
    case "jade":return {cut:stone.jade,tint:pick(["#15775d","#227566","#368565","#28805b","#2b986e"]),seed,rim};
  }
}

// The cabinet and brass lip stay in the hall when the tray is at rest.
function inlay(g:Model){
  rosewoodStand(g);
  g.bevel(F.rosewood,[0,.931,0],1.321,.006,.861,.002,"#9b8180");
  g.bevel(F.glaze,[0,.935,.009],.875,.005,.837,.002,"#451d16");
  g.bevel(F.lacquerFlower,[0,.939,.009],.819,.005,.82,.0015,"#e9c5a6");
  g.bevel(F.rosewood,[0,.95,0],.639,.032,.639,.006);
  g.bevel(F.brass,[0,.961,0],.641,.005,.641,.0018,honey);
  g.bevel(F.rosewood,[0,.971,0],.634,.026,.634,.007,"#ba9678");
  g.bevel(gold,[0,.9837,0],.562,.003,.562,.001);
  for(let i=0;i<4;i++){
    g.place([0,0,0],i*tau/4,()=>{
      const front=.296;
      g.bevel(F.rosewood,[0,.990,front],.631,.027,.037,.007,"#a88071");
      g.bevel(F.brass,[0,1.004,front-.0116],.589,.0018,.0021,.0004,honey);
      g.bevel(F.brass,[0,1.004,front+.0116],.589,.0018,.0021,.0004,honey);
      if(g.simple)return;
      for(const s of pair){
        g.bevel(F.brass,[s*.305,1.003,.308],.020,.004,.016,.001,honey);
        g.torus(gold,[s*.305,1.005,.308],.0068,.0016,honey,false,16);
        g.dome("#119688",[s*.305,1.0055,.308],[.0056,.0033,.0056],F.glaze,10,5);
        g.shaft(F.brass,[s*.31,.963,.316],[s*.31,1.003,.316],.0027,honey,5);
      }
      for(let j=-7;j<=7;j++){
        const center=j*.035;
        for(const s of pair){
          const p:P[]=[];
          for(let k=0;k<=8;k++){
            const a=tau*k/8;
            p.push([center+s*(.008+.0076*Math.cos(a)),1.0041,
              front+s*.0045*Math.sin(a)+.003*Math.cos(a)]);
          }
          g.line(honey,p,.00091,F.brass,4);
        }
        g.dome(honey,[center,1.004,front],[.0021,.001,.0021],gold,6,4);
      }
    });
  }
  // Lidded porcelain jar and the cabinet for the coiled strand.
  g.place([-.488,.928,-.053],.188,()=>{
    g.bevel(F.rosewood,[0,.048,0],.274,.096,.321,.012);
    g.bevel(F.brass,[0,.094,0],.276,.009,.324,.003);
    g.bevel(F.rosewood,[0,.118,0],.284,.039,.334,.011,"#a28171");
    g.bevel(gold,[0,.137,0],.257,.003,.304,.001,honey);
    g.bevel(F.glaze,[0,.140,0],.25,.005,.297,.001,"#32140e");
    g.bevel(F.brass,[0,.143,0],.229,.003,.276,.001,honey);
    g.bevel(F.chasing,[0,.144,0],.222,.005,.269,.002);
    g.bevel(F.brass,[0,.073,.167],.073,.083,.016,.005);
    g.torus(gold,[0,.059,.188],.025,.005,honey,true,18);
    g.dome(honey,[0,.087,.181],[.011,.011,.019],gold,12,6);
  });
  g.place([.517,.934,-.128],0,()=>{
    g.drum(F.rosewood,[0,.015,0],.132,.027,"#a18076",44);
    g.torus(F.brass,[0,.029,0],.121,.0037,honey,false,48);
    g.drum(F.glaze,[0,.029,0],.104,.003,"#3c1916",42);
    g.turned(F.china,[0,.03,0],[
      [0,.061],[.01,.061],[.018,.057],[.031,.075],[.048,.087],[.077,.098],[.098,.101],
      [.115,.1],[.133,.092],[.148,.079],[.155,.072],[.164,.051],[.171,.046],[.181,.052]
    ],white,47);
    g.torus(gold,[0,.044,0],.059,.0032,honey,false,36);
    g.torus(F.painted,[0,.197,0],.052,.0031,"#12336c",false,38);
    g.torus(gold,[0,.211,0],.061,.005,honey,false,32);
    g.turned(F.china,[0,.215,0],[[0,.061],[.007,.068],[.014,.066],[.028,.057],[.039,.045],[.046,.023],[.046,.001]],white,41);
    g.torus(gold,[0,.224,0],.067,.0025,honey,false,41);
    g.torus(F.painted,[0,.257,0],.034,.0023,"#143572",false,27);
    g.dome(honey,[0,.272,0],[.016,.018,.016],gold);
  });
}

export function threadKnot(g:Model){
  const [x,y,z]=master;
  g.place([x,y,z],.784,()=>{
    // Two separate tails through the mouth of the three-hole bead.
    for(const s of pair)g.line(red,[[.003*s,0,0],[.002*s,-.001,.02],[.0016*s,-.004,.041]],.00167,F.painted,7);
    g.place([0,-.002,.024],0,()=>{
      g.turned(gold,[0,0,0],[
        [-.012,.004],[-.011,.009],[-.009,.01],[-.006,.009],[-.002,.006],
        [.001,.007],[.006,.006],[.008,.008],[.01,.008],[.012,.004]
      ],honey,22);
      g.torus(F.glaze,[0,-.004,0],.007,.002,red,false,18);
      g.drum(F.glaze,[0,.017,0],.006,.009,"#b22519",19);
      g.torus(gold,[0,.021,0],.006,.0018,honey,false,18);
    },1,1.712);
    for(let i=0;i<2;i++){
      const p:P[]=[];
      for(let k=0;k<=72;k++){
        const a=k*tau/72;
        p.push([.014*Math.sin(2*a+i*Math.PI),-.008+.00181*Math.cos(6*a+i*Math.PI),.063+.017*Math.sin(3*a)]);
      }
      g.line(i?"#cf2416":"#f1451b",p,.00172,F.painted,7);
    }
    g.place([0,-.007,.084],0,()=>{
      g.turned(gold,[0,0,0],[[-.005,.005],[-.004,.009],[.002,.009],[.006,.006],[.012,.011]],honey,20);
      g.torus(F.glaze,[0,.001,0],.0079,.00261,"#167f75");
    },1,Math.PI/2);
    const shades=["#c32112","#f5361d","#a61f0c","#d92d0d","#ea491c","#9b1907","#ec2814","#e5320c","#e58b3b"];
    for(let i=0;i<69;i++){
      const l=Math.sin(i*13.73)*.64+Math.cos(i*2.21)*.342;
      const h=Math.sin(i*13.35);
      const t=Math.cos(i*7.618);
      const a=i/69*tau;
      g.line(shades[i%shades.length],[
        [.007*Math.sin(a),-.007+.0044*Math.cos(a),.089],
        [.011*l+.0012,-.009+.0028*h,.107],
        [.0137*l+.011,-.009+.0027*h,.1245],
        [.0164*l+.023,-.009+.0021*h,.142-.0021*l],
        [.0227*l+.034,-.0102+.0016*h,.147+.0038*t-.0061*l],
      ],[.00091,.00106,.0011,.00094,.00042],F.painted,5,3);
    }
  });
}

// Light catches the gilt thread of the lotus as the visitor breathes.
// The textile remains in its frame. Only its sheen travels.
function embroidery(studio:Studio,parent:T.Group){
  const weave=studio.painting(silk,true);
  weave.colorSpace=T.SRGBColorSpace;weave.anisotropy=6;
  const level={value:new T.Vector3(-1,0,-1)};
  const material=studio.track(new T.ShaderMaterial({
    uniforms:{weave:{value:weave},level},
    vertexShader:`
      varying vec2 tap;
      void main(){ tap=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
    fragmentShader:`
      uniform vec3 level;
      uniform sampler2D weave;
      varying vec2 tap;
      void main(){
        vec3 silk=texture2D(weave,tap).rgb;
        vec2 p=(tap-.5);
        float d=length(p),b=level.x;
        float seam=max(abs(p.x),abs(p.y));
        float valley=1.-.55*smoothstep(.454,.51,seam);
        float satin=.72+.074*sin(19.*p.x-12.*p.y)+.025*cos(217.*p.x+7.*p.y);
        float glow=0.;
        if(b>=0.){
          float r=.033+.218*b;
          float circle=exp(-pow(abs(d-r)*16.,2.))*(1.-smoothstep(.22,.291,d));
          float thread=exp(-pow(abs(d-r)*94.,2.));
          glow=(.446*circle+.465*thread+.252*b)*(1.-smoothstep(.249,.285,d));
        }
        // A quarter turn, a short ripple of gold. It never completes a
        // turn on behalf of the visitor.
        float echo=level.y;
        glow+=echo*(1.-smoothstep(.219,.325,d))*(.26+.536*exp(-pow(abs(d-.301+.285*echo)*35.,2.)));
        vec2 v=vec2(p.x,-p.y);
        vec2 ax=vec2(.793,.609);
        vec2 line=(v-vec2(.232,.314));
        float t=clamp(dot(line,ax),0.,.29);
        float shadow=length(line-t*ax);
        valley*=1.-.68*(1.-smoothstep(.002,.033+.053*t,shadow));
        vec3 lit=valley*silk*max(.48,satin-.116*level.z);
        lit+=vec3(1.,.777,.349)*glow*(.098+.783*silk.r);
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const cloth=new T.Mesh(studio.track(new T.PlaneGeometry(.553,.553)),material);
  cloth.name="Kesi / lotus under the strand";
  cloth.rotation.x=-Math.PI*.5;
  parent.add(cloth);
  return level.value;
}

export function footprints(studio:Studio,n:number,parent:T.Group){
  const shadow=studio.track(new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 v;
      varying float ao;
      void main(){
        v=uv-.5;
        ao=instanceColor.r;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 v;
      varying float ao;
      void main(){
        float d=dot(v,v);
        gl_FragColor=vec4(.003,.001,.00015,exp(-d*17.)*ao);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const quad=studio.track(new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5));
  const mesh=studio.track(new T.InstancedMesh(quad,shadow,n));
  mesh.name="Silk / contact";
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);
  const m=new T.Matrix4(),dark=new T.Color();
  return {
    mesh,
    cast(i:number,p:T.Vector3,r:number){
      const h=Math.max(0,p.y/r-1);
      const width=(4.46+h*.82)*r;
      m.makeScale(width,1,width).setPosition(p.x+.21*r,.00021,p.z+.207*r);
      mesh.setMatrixAt(i,m);
      mesh.setColorAt(i,dark.setRGB(.979/(1+.856*h),0,0));
    },
    update(){mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true}
  };
}

export function countingDesk(studio:Studio){
  const {x,y,z,top}=table;
  const cabinet=studio.limit(new T.Group(),x,z,31);
  cabinet.name="By the east window / counting tray";
  studio.root.add(cabinet);
  cabinet.position.set(x,y,z);
  const plinth=studio.copy("Brocade-edged cabinet",studio.shape("East desk",inlay),
    [0,0,0],0,1,true,cabinet);
  studio.outline(plinth,x,z,6.527,inlay);
  const silk=new T.Group();
  silk.position.y=top;cabinet.add(silk);
  const light=embroidery(studio,silk);
  const item=studio.copy("The thread and tassel",studio.shape("Eternal knot",threadKnot),
    [0,0,0],0,1,false,silk);
  const pieces=jewels(studio,silk,n+1,"108 / counting beads",32);
  const shadow=footprints(studio,n+1,silk);
  const fibre=studio.track(new T.MeshBasicMaterial({color:0xb23919}));
  const string=studio.track(new T.InstancedMesh(studio.track(new T.CylinderGeometry(.00092,.00092,1,7)),fibre,n+1));
  string.name="Silk cord";silk.add(string);
  const marker=studio.track(new T.InstancedMesh(studio.track(new T.CylinderGeometry(.0088,.0088,.0034,24)),
    studio.track(new T.MeshStandardMaterial({color:0xfacf71,emissive:0xb35218,emissiveIntensity:.38,
      roughness:.31,metalness:.412})),3));
  marker.name="Three gilt divisions";silk.add(marker);
  const all=[item,shadow.mesh,string,marker];
  const full=pieces.mesh.geometry;
  const outline=studio.track(new T.SphereGeometry(1,7,5));
  outline.setAttribute("finish",pieces.finish);
  const poses=Array.from({length:n+1},(_,i)=>new T.Vector3(...(i===n?master:strand[i])));
  const aim=new T.Vector3(),axis=new T.Vector3(0,1,0),form=new T.Object3D();
  const get=(i:number)=>poses[(i+n+1)%(n+1)];
  const sign=studio.track(new T.MeshBasicMaterial({color:0xffe68b,transparent:true,depthWrite:false}));
  const point=new T.Mesh(studio.track(new T.TorusGeometry(r*1.44,.00097,8,48)),sign);
  point.name="Current bead";point.rotation.x=-Math.PI*.5;silk.add(point);
  const volume=new T.Sphere(new T.Vector3(),.39);
  pieces.mesh.boundingSphere=string.boundingSphere=shadow.mesh.boundingSphere=marker.boundingSphere=volume;
  const turn=(v:T.Vector3)=>form.quaternion.setFromUnitVectors(axis,v.normalize());
  let previous:BeadMaterialId|undefined;
  let present=false;
  const floats=new Float32Array(n+1);
  const set=(s:ThreadState)=>{
    const color=previous!==s.material;
    previous=s.material;
    const active=((s.active%n)+n)%n;
    const moving=s.engaged;
    light.set(s.breath,s.quarter,studio.workshop.afterglow);
    if(!color&&!moving&&!present)return;
    present=moving;
    for(let i=0;i<=n;i++){
      if(color)pieces.set(i,choose(s.material,i));
      const hot=moving&&i===active;
      const behind=i===(active+n-1)%n;
      const f=hot?.237+.563*s.touched+.249*s.partial:behind?.182*s.touched:0;
      floats[i]=f;
      if(i!==n)poses[i].set(...liftBead(i,f));
      pieces.finish.setW(i,hot?.681+.319*s.touched:behind&&moving?.344*s.touched:0);
    }
    for(let i=0;i<=n;i++){
      const a=get(i),b=get(i+1);
      const radius=i===n?R:r;
      form.position.copy(a);
      form.scale.setScalar(radius);
      turn(aim.subVectors(b,get(i-1)));
      form.rotateY((i*7.211)%tau+floats[i]*.844);
      form.updateMatrix();
      pieces.mesh.setMatrixAt(i,form.matrix);
      shadow.cast(i,a,radius);
      form.position.lerpVectors(a,b,.5);
      turn(aim.subVectors(b,a));
      form.scale.set(1,a.distanceTo(b),1);
      form.updateMatrix();
      string.setMatrixAt(i,form.matrix);
      if(i===26||i===53||i===80){
        form.scale.setScalar(1);
        form.updateMatrix();
        marker.setMatrixAt((i-26)/27,form.matrix);
      }
    }
    point.visible=moving;
    point.position.copy(poses[active]);
    point.position.y-=.002;
    point.scale.setScalar(1+.249*s.touched+.142*s.partial);
    sign.opacity=.942-.167*s.touched;
    pieces.update(color);
    shadow.update();
    string.instanceMatrix.needsUpdate=marker.instanceMatrix.needsUpdate=true;
  };
  set({active:0,material:"sandalwood",breath:-1,touched:0,partial:0,quarter:0,engaged:false});
  studio.onMove((_time,_air,px,pz)=>{
    const d=(px-x)**2+(pz-z)**2;
    pieces.mesh.geometry=present||d<6?full:outline;
    for(const object of all)object.visible=present||d<23;
  });
  const box=new T.Box3(new T.Vector3(x-.687,y+.361,z-.428),new T.Vector3(x+.687,y+1.113,z+.428));
  return {
    set,
    hit(ray:T.Ray){
      return cabinet.visible&&ray.intersectBox(box,aim)?aim.distanceTo(ray.origin):Infinity;
    },
  };
}
