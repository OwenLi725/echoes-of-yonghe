import * as T from "three";
import {Model,Studio,pair} from "./studio";
import {type P,tau,mix,smooth} from "./carver";
import {bright,honey,old,red,verdigris,ochre,deep,pearl,
  LOW,HIGH,LEAF,CARVED,FIRE,STONE,SCALE} from "./carvedLight";
import {ribbon} from "./woodFlame";
import {movingBatch} from "../groveVisibility";
import {dragons,forms,shapes,miniature,type Form,type Mount} from "../../rituals/cloudScroll";

const {cos,sin,PI,abs,min,max,pow}=Math;
const ink="#210e09",lip="#9f3c17",ivory="#ffe6b1",black="#1a1915";
const thin="#c56622",highlight="#f1be68";
const line=(m:Model,points:P[],r:number[],tint=honey,n=8,count=3)=>
  m.line(tint,points,r,LEAF,n,m.simple?1:count);

function antler(m:Model){
  line(m,[[.062,.083,-.062],[.099,.174,-.111],[.156,.207,-.197],
    [.211,.282,-.35],[.281,.306,-.417],[.327,.394,-.459]],
    [.037,.028,.027,.021,.014,.001],highlight,9,4);
  line(m,[[.128,.183,-.162],[.151,.237,-.145],[.149,.299,-.132],[.186,.366,-.173]],
    [.024,.021,.014,.001],bright);
  if(m.simple)return;
  line(m,[[.205,.28,-.347],[.258,.252,-.379],[.34,.239,-.374],[.373,.263,-.389]],
    [.021,.017,.01,.001],bright,8);
  line(m,[[.22,.283,-.332],[.184,.331,-.298],[.191,.369,-.301]],
    [.018,.012,.001],bright,7);
  m.line(old,[[.072,.13,-.112],[.111,.175,-.157],[.154,.206,-.228],[.228,.274,-.39]],.008,CARVED,5,3);
}

function lionLocks(g:Model){
  for(let i=0;i<5;i++){
    const q=i/4,y=.179-.359*q,fall=.297-.627*q;
    const length=.33+.04*sin(i*2.734);
    const trace:P[]=[
      [.084,y*.68,-.03],[.168,y,-.081],
      [.241,.74*fall+.031,-.107],[length-.079,fall-.027,-.179],
      [length+.024,fall+.014,-.269],[length+.03,fall-.051,-.342]
    ];
    ribbon(g,trace,.056,i%2?thin:honey,LEAF,!g.simple,13);
    if(!g.simple)line(g,trace.map(([x,y,z])=>[x,y,z+.029]),[.003,.016,.014,.01,.006,.001],bright,6,2);
  }
  // Long split ear, set further back than the cheekbone.
  ribbon(g,[[.071,.067,-.121],[.131,.127,-.145],[.243,.121,-.249],[.289,.158,-.322]],.061,honey,LEAF,true,9);
  ribbon(g,[[.083,.083,-.09],[.142,.131,-.092],[.237,.124,-.204],[.261,.137,-.27]],.029,lip,LOW,false,8);
}

function eye(g:Model){
  g.dome(old,[.084,.038,.066],[.079,.072,.076],LOW,16,10);
  g.dome("#f7c864",[.103,.051,.102],[.053,.047,.053],LEAF,15,8,.229);
  g.dome(ink,[.104,.062,.12],[.049,.047,.049],LOW,15,9,.182);
  g.dome(ivory,[.108,.064,.129],[.041,.038,.046],STONE,15,9);
  g.dome(verdigris,[.118,.063,.163],[.028,.023,.026],STONE,14,9);
  g.dome(black,[.124,.061,.178],[.018,.016,.016],LOW,12,8);
  g.dome(pearl,[.131,.07,.19],[.0051,.0063,.0058],HIGH,7,4);
  line(g,[[.055,.059,.131],[.086,.081,.146],[.133,.097,.136],
    [.163,.129,.103],[.214,.129,.087],[.263,.158,.046]],
    [.021,.027,.026,.021,.015,.001],honey,9,3);
  if(g.simple)return;
  for(let j=0;j<3;j++){
    const h=.021*j;
    line(g,[[.038,.081,.124],[.081,.092+h*.7,.139-h*.6],[.148,.121+h,.109],
      [.168+h,.146+h,.082],[.218+h,.146+h,.077],[.274+h,.194+h,.022]],
      [.009,.016,.013,.009,.006,.001],j===1?ochre:bright,7);
  }
  line(g,[[.082,.009,.136],[.118,.002,.132],[.154,.019,.08],[.157,.061,.038]],
    [.012,.009,.011,.001],bright,6);
}

function moustache(g:Model){
  const path:P[]=[[.072,-.018,.253],[.121,-.048,.283],[.148,-.014,.29],
    [.191,.007,.263],[.289,-.021,.25],[.334,-.009,.224],
    [.376,.058,.201],[.446,.062,.175],[.463,.022,.178],
    [.441,-.017,.203],[.406,-.013,.211],[.416,.008,.213]];
  line(g,path,[.015,.015,.0119,.0106,.01,.009,.008,.009,.008,.007,.006,.001],bright,9,4);
  if(!g.simple)line(g,path.slice(0,6).map(([x,y,z])=>[x,y-.026,z-.006]),[.0099,.009,.008,.006,.005,.001],honey,7);
}

// A short brow over the eye, a flared muzzle in front and two rows
// of pierced teeth. The tongue curves up inside the lower jaw.
function head(g:Model){
  g.dome(ochre,[0,.015,-.005],[.146,.152,.153],LEAF,22,14);
  g.dome(old,[0,-.041,.104],[.132,.089,.162],LEAF,19,11);
  g.dome(ink,[0,-.112,.153],[.112,.068,.106],LOW,15,9);
  g.dome(red,[0,-.148,.184],[.094,.027,.101],LOW,15,9);
  g.dome(honey,[0,-.176,.169],[.113,.038,.126],LEAF,17,10);
  g.dome(ochre,[0,-.006,.154],[.089,.081,.108],LEAF,17,12);
  g.dome(honey,[0,-.014,.234],[.126,.054,.064],LEAF,21,13);
  g.dome(bright,[0,.045,.116],[.041,.071,.104],LEAF,15,8);
  line(g,[[0,-.145,.145],[0,-.133,.201],[0,-.147,.239],[0,-.142,.269]],
    [.029,.034,.032,.019],red);
  for(const s of pair)g.place([0,0,0],0,()=>{
    antler(g);
    lionLocks(g);
    eye(g);
    g.dome(honey,[.079,.003,.248],[.056,.047,.059],LEAF,15,9);
    g.dome("#793714",[.096,.013,.284],[.026,.013,.019],LOW,12,7,.646);
    g.dome("#401609",[.102,.016,.297],[.015,.006,.008],LOW,10,6,.646);
    line(g,[[.044,.001,.28],[.06,.038,.283],[.096,.054,.268],
      [.123,.033,.249],[.139,.044,.211]],[.012,.014,.017,.014,.002],highlight);
    moustache(g);
    line(g,[[.128,-.039,.14],[.12,-.065,.187],[.108,-.065,.247],
      [.081,-.059,.274],[.019,-.059,.272],[0,-.064,.263]],
      [.012,.018,.016,.014,.014,.013],lip);
    line(g,[[.087,-.069,.233],[.092,-.096,.242],[.085,-.116,.256],[.067,-.128,.267]],
      [.021,.015,.0085,.001],ivory,8,3);
    line(g,[[.087,-.161,.187],[.097,-.12,.194],[.097,-.092,.217]],
      [.016,.013,.001],ivory,7);
    if(!g.simple){
      for(let j=0;j<2;j++){
        const x=.022+j*.033;
        line(g,[[x,-.06,.243],[x,-.073,.251],[x*.761,-.089+.008*j,.247]],[.017,.014,.001],ivory,9,2);
      }
      line(g,[[.114,-.033,.086],[.128,-.074,.094],[.174,-.109,.046],
        [.215,-.1,.045],[.249,-.067,.021]],[.025,.019,.018,.01,.001],honey,8);
    }
    for(let j=0;j<3;j++){
      const x=.044*j;
      line(g,[[x,-.169,.217-x],[x*1.276,-.228,.231-x*.411],
        [x*1.879+.018,-.277+.5*x,.204-x],[x*1.66+.024,-.326+x,.156-x],
        [x*2.07,-.384+x,.131-x]],[.021,.025,.018,.011,.001],j===1?ochre:highlight,7);
    }
  },1,0,0,s<0);
}

// The tubelike body has a real belly, dorsal fins and scale courses.
// Evenly spaced rings give a constant scale size through the tight turns.
function body(m:Model,style:Form){
  const {body,feet,r,neck,face,tilt,roll,size}=shapes[style];
  const coil=style==="column",broad=style==="front";
  const curve=new T.CatmullRomCurve3(body.map(p=>new T.Vector3(...p)));
  curve.arcLengthDivisions=body.length*31;
  const length=curve.getLength();
  const sections=max(37,Math.round(length/(r*(m.simple?.943:.328))));
  const path=curve.getSpacedPoints(sections);
  const basis=curve.computeFrenetFrames(sections,false);
  const measure=(t:number)=>r*(.227+.742*smooth(-.012,.395,t)+.073*sin(8.26*t)**2-.11*smooth(.919,.989,t));
  const ring=(i:number,u:number,scale:number):P=>{
    const point=path[i],a=u*tau;
    const x=cos(a)*scale,y=sin(a)*scale;
    const A=basis.normals[i],B=basis.binormals[i];
    return [point.x+A.x*x+B.x*y,point.y+A.y*x+B.y*y,point.z+A.z*x+B.z*y];
  };
  const rows=length/(r*.594);
  m.patch(m.simple?7:20,sections,honey,SCALE,(u,v,_,j)=>{
    const phase=tau*(v*rows);
    const raised=.026*cos(phase+1.76*cos(u*10*tau))+.026*sin(9*tau*u);
    const point=ring(j,u,measure(v)*(1+(m.simple?0:raised)));
    return [...point,.874+.084*cos(tau*u)+.069*cos(phase),u*11,v*rows];
  },true);
  const offset=(p:T.Vector3,a:T.Vector3,b:T.Vector3,u:number,v:number):P=>
    [p.x+a.x*u+b.x*v,p.y+a.y*u+b.y*v,p.z+a.z*u+b.z*v];
  const up=(i:number)=>{
    const p=path[i];
    const n=coil?new T.Vector3(p.x,.27,p.z):new T.Vector3(0,.181,1);
    const tangent=basis.tangents[i];
    n.addScaledVector(tangent,-n.dot(tangent));
    if(n.lengthSq()<.011)return basis.binormals[i].clone();
    return n.normalize();
  };
  if(!m.simple){
    for(let k=.071;k<.942;k+=r*.764/length){
      const j=Math.round(k*sections),d=basis.tangents[j],p=path[j];
      const n=up(j),b=new T.Vector3().crossVectors(d,n);
      const s=measure(k);
      const point=(u:number,v:number,w:number):P=>{
        const q=offset(p,d,n,u*s,v*s);
        return [q[0]+b.x*s*w,q[1]+b.y*s*w,q[2]+b.z*s*w];
      };
      line(m,[point(.329,.71,-.32),point(.047,1.017,-.433),point(-.284,1.257,-.426),point(-.824,1.39,-.542)],
        [.243*s,.211*s,.155*s,.011*s],k<.264?thin:highlight,5,1);
      for(const w of [-.071,.512]){
        line(m,[point(-.25,.647,w-.292),point(.031,.898,w-.151),point(.142,1.074-.51*w,w),
          point(0,.863-.412*w,w+.246),point(-.226,.531,w+.397)],
          [.018*s,.09*s,.153*s,.068*s,.01*s],bright,5,1);
      }
    }
  }
  // One fan at the taper, all four limbs rooted into different coils.
  const p=path[0],d=basis.tangents[0],n=up(0),tail=new T.Vector3().crossVectors(d,n);
  for(let k=-2;k<3;k++){
    const base=p.clone().addScaledVector(n,.23*r);
    line(m,[offset(p,d,tail,.927*r,0),offset(p,d,tail,.146*r,.243*r*k),offset(base,d,tail,-.562*r,.737*r*k),
      offset(base,d,tail,-1.687*r,.923*r*k),offset(p,d,tail,-2.981*r,.701*r*k),offset(p,d,tail,-3.449*r,1.167*r*k)],
      [.263*r,.427*r,.381*r,.468*r,.234*r,.013*r],k%2?thin:bright,6,2);
  }
  for(const [k,t] of feet.entries()){
    const i=Math.floor(t*sections);
    // Keep the talons visible on the outside of the winding relief.
    const q=path[i],axis=basis.tangents[i],w=up(i);
    const side=new T.Vector3().crossVectors(axis,w).normalize().multiplyScalar(k%2===0?1:-1);
    const l=r*(coil?.95:broad?1.04:.831),sign=k<2?1:-1;
    const pt=(a:number,b:number,f:number):P=>{
      const v=offset(q,axis,side,l*a*sign,l*b);
      return [v[0]+w.x*l*f,v[1]+w.y*l*f,v[2]+w.z*l*f];
    };
    const palm=pt(1.561,2.091,1.317);
    line(m,[pt(0,.307,0),pt(-.578,1.191,.111),pt(-.481,2.027,.578),
      pt(.044,2.211,.841),pt(.964,1.981,1.054),palm],
      [.477*r,.385*r,.309*r,.276*r,.216*r,.285*r],honey,10,3);
    m.dome(ochre,palm,[.483*l,.373*l,.416*l],LEAF,12,8);
    for(let j=-2;j<=2;j++){
      const a=.714*j-.092,sa=sin(a),ca=cos(a);
      const nail=(b:number,f:number)=>pt(1.561+b*ca,2.091+b*sa,1.317+f);
      line(m,[palm,nail(.593,.193),nail(.838,.536),nail(1.003,.611)],
        [.166*l,.151*l,.139*l,.081*l],highlight,6,2);
      line(m,[nail(.793,.488),nail(1.071,.589),nail(1.293,.281),nail(1.333,-.134)],
        [.113*l,.14*l,.077*l,.004*l],ivory,6,2);
    }
  }
  m.place(neck,face,()=>head(m),size,tilt,roll);
}

function little(g:Model,mini=false){
  const tail:P[]=[[-.432,.115,0],[-.348,-.055,.031],[-.249,-.073,.022],
    [-.186,.056,0],[-.127,.106,.034],[-.036,.038,.053],[.085,-.093,.032],
    [.135,-.031,.009],[.074,.045,.078],[.104,.098,.114],[.217,.064,.111]];
  const path=new T.CatmullRomCurve3(tail.map(p=>new T.Vector3(...p)));
  const count=mini?23:g.simple?34:83,points=path.getSpacedPoints(count),frame=path.computeFrenetFrames(count,false);
  g.patch(mini?5:g.simple?6:14,count,honey,SCALE,(u,t,_,j)=>{
    const a=u*tau,rad=.011+.031*smooth(0,.589,t)+.0017*sin(t*tau*41);
    const point=points[j].clone().addScaledVector(frame.normals[j],rad*cos(a)).addScaledVector(frame.binormals[j],rad*sin(a));
    return [point.x,point.y,point.z,.888+.097*cos(a),u*7,t*42];
  },true);
  if(!mini){
    const part=miniature;
    g.place(part.neck,part.face,()=>head(g),part.size,part.tilt,part.roll);
    for(let j=4;j<count-2;j+=g.simple?3:4){
      const {x,y,z}=points[j],t=frame.tangents[j],w=.02+.018*j/count;
      const spur=(along:number,up:number,d:number):P=>[x+w*(along*t.x-t.y*up),y+w*(along*t.y+t.x*up),z+d*w];
      line(g,[spur(.38,.301,.47),spur(-.1,.87,.93),spur(-.5,1.184,.89),spur(-1.211,1.198,.78)],
        [w*.27,w*.298,w*.193,.001],bright,5,2);
    }
    for(const s of [-1,0,1]){
      ribbon(g,[[-.366,-.03,.039],[-.388,.046+.026*s,.046],[-.455-.027*s,.073+.043*s,.031],
        [-.481,.058+.037*s,.017],[-.504,.081+.03*s,.043]],.021,s?highlight:thin,LEAF,!g.simple,9);
    }
    for(const [j,s] of [[2,1],[3,-1],[5,1],[6,-1]]){
      const [x,y,z]=tail[j],dx=j<4?-.056:.056;
      const mark:P=[x+dx*1.231,.104*s,z+.091];
      line(g,[[x,y,z],[x+dx*.422,.057*s,z+.062],[x+dx*.956,.062*s,z+.078],mark],
        [.021,.019,.012,.014],honey,7,3);
      for(let k=-1;k<=1;k++){
        const [u,v,w]=mark;
        line(g,[mark,[u+.433*dx,v+.019*k,w+.012],[u+.67*dx,v+.026*k,w+.009],[u+.794*dx,v+.019*k,w-.007]],
          [.0086,.008,.006,.0006],bright,5,2);
      }
    }
    return;
  }
  // Keep the long continuous S, the sweep of the brow and a thin
  // crescent of open mouth when the whole head is only a few pixels.
  ribbon(g,[[-.36,-.021,.036],[-.398,.061,.032],[-.461,.075,.024],[-.503,.092,.049]],.033,highlight,LEAF,false,8);
  g.dome(ink,[.27,.008,.113],[.061,.016,.041],LOW,7,5);
  g.dome(honey,[.271,-.009,.103],[.062,.014,.041],LEAF,7,5);
  g.dome(honey,[.224,.053,.112],[.086,.068,.057],LEAF,10,7);
  g.dome(highlight,[.286,.041,.114],[.068,.029,.044],HIGH,8,5);
  g.dome(ink,[.243,.062,.163],[.017,.016,.011],LOW,8,4);
  g.dome(bright,[.239,.068,.171],[.006,.005,.007],HIGH,6,4);
  line(g,[[.207,.051,.118],[.138,.091,.121],[.113,.143,.097],[.054,.151,.111]],
    [.016,.013,.009,.001],bright,6,2);
  line(g,[[.227,.075,.13],[.172,.128,.116],[.111,.156,.105]],[.017,.014,.001],highlight,6);
  line(g,[[.217,.047,.109],[.169,-.016,.128],[.153,-.067,.132],[.129,-.088,.119],[.112,-.068,.123]],
    [.017,.022,.022,.014,.001],thin,6,2);
  line(g,[[.297,.014,.159],[.376,.018,.164],[.4,-.046,.127],[.384,-.086,.099],[.433,-.11,.124]],
    [.008,.008,.007,.005,.001],bright,5,2);
  for(const j of [3,6]){
    const [x,y,z]=tail[j];
    for(const s of pair)line(g,[[x,y,z],[x+s*.073,.061*s,z+.027],[x+s*.106,.101*s,z+.033],[x+s*.148,.094*s,z+.061]],
      [.023,.019,.012,.002],highlight,5);
  }

}

function assign(object:T.Object3D,part:Mount,reflect=true){
  object.position.set(...part.at);
  object.rotation.set(0,part.turn,part.angle,"YXZ");
  object.scale.setScalar(part.size);
  if(reflect&&part.mirror)object.scale.x*=-1;
  object.updateMatrix();
}

export function yunlong(studio:Studio,root:T.Object3D,finish:T.ShaderMaterial){
  // Shape pairs share their control curves and their fine and distant
  // geometry. Only the principal sculptures need independent LOD switches.
  const marker=new T.Object3D();
  const specimens=new Map<Form,T.Mesh<T.BufferGeometry,T.ShaderMaterial>>();
  for(const style of forms){
    const label="Cloud dragon / "+style;
    const draw=(g:Model)=>body(g,style);
    const full=studio.shape(label,draw);
    for(const part of dragons){
      if(part.style!==style)continue;
      const dragon=new T.Mesh(full,finish);
      dragon.name=label;
      assign(dragon,part);
      root.add(dragon);
      if(!specimens.has(style))specimens.set(style,dragon.clone(false));
      const [x,y,z]=shapes[style].neck;
      const center=part.at;
      const h=root.position.y+center[1]+y;
      const size=shapes[style].size;
      studio.outline(dragon,root.position.x-center[2]-z,root.position.z+center[0]+(part.mirror?-x:x),
        2.981*size,draw,[h-.631*size,h+.636*size]);
    }
  }
  for(const mirrored of [false,true]){
    const littleOnes=dragons.filter(p=>p.style==="small"&&p.mirror===mirrored);
    const label="Frieze / dragons looking "+(mirrored?"north":"south");
    const name=[" / near"," / middle"," / high up"];
    root.updateWorldMatrix(true,false);
    const matrices=littleOnes.map(part=>{
      assign(marker,part,false);
      return marker.matrix.clone();
    });
    const profile=(g:Model,small:boolean)=>g.place([0,0,0],0,()=>little(g,small),1,0,0,mirrored);
    const full=studio.shape(label+name[0],g=>profile(g,false));
    // One enclosing sphere per mounting, in world space. A single
    // distance class supplies the complete relief in every eye.
    const bounds=matrices.map(m=>new T.Sphere(new T.Vector3(0,.018,.103),.594).applyMatrix4(m).applyMatrix4(root.matrixWorld));
    const grade=new Uint8Array(littleOnes.length).fill(2);
    studio.onMove(()=>{
      if(!root.visible)return;
      for(let i=0;i<bounds.length;i++){
        const {x,y,z}=bounds[i].center;
        const d=studio.distanceSquared(x,z,y)/(littleOnes[i].size**2);
        if(d<2.08**2)grade[i]=0;
        else if(d>6.614**2)grade[i]=2;
        else if(grade[i]===0?d>2.45**2:d<5.563**2)grade[i]=1;
      }
    });
    for(const [j,suffix] of name.entries()){
      const geo=j===0?full:studio.shape(label+suffix,g=>profile(g,j===2),true);
      const mesh=studio.track(new T.InstancedMesh(geo,finish,littleOnes.length));
      mesh.name=label+suffix;
      for(const [i,placement] of matrices.entries())mesh.setMatrixAt(i,placement);
      mesh.computeBoundingSphere();
      root.add(mesh);
      movingBatch(mesh,bounds,i=>grade[i]===j);
    }
  }
  return specimens;
}
