import * as T from "three";
import {makeFlames} from "../threeAges";
import {Model,Studio,pair} from "./studio";
import {tau,type P} from "./carver";
import {bright,honey,red,verdigris,deep,
  LOW,HIGH,LEAF,CARVED,FIRE,STONE,PETAL,JADE_LEAF} from "./carvedLight";

const {sin,cos,pow,PI}=Math;
const celadon="#5c9980",green="#175542",rose="#ee6170",milk="#ffdbc7",halo="#ffd788";

function cup(g:Model){
  g.turned(LEAF,[0,0,0],[[.002,.048],[.004,.072],[.013,.074],[.017,.066],[.025,.063],
    [.029,.043],[.046,.031],[.062,.028],[.076,.042],[.083,.069],[.111,.093],
    [.153,.117],[.169,.116],[.175,.121],[.177,.116],[.159,.104],[.141,.096]],honey,26);
  for(const [y,r,w,col,kind] of [[.017,.068,.004,bright,HIGH],[.053,.036,.014,red,STONE],
    [.079,.064,.007,bright,LEAF],[.164,.116,.006,bright,HIGH],[.174,.119,.004,bright,HIGH]] as const)
    g.torus(kind,[0,y,0],r,w,col,false,26,5);
  for(let j=0;j<12;j++){
    g.place([0,0,0],tau*j/12,()=>{
      g.patch(g.simple?3:6,g.simple?3:8,j%2?bright:halo,LEAF,(a,t)=>{
        const k=a*2-1,span=.028*pow(sin(PI*t),.731);
        return [k*span,.082+.076*t,.071+.044*t+.012*(1-k*k)*sin(t*PI),.76+.239*t];
      });
    });
  }
  g.drum(FIRE,[0,.155,0],.106,.006,"#ffbf45",19);
  g.drum(LOW,[0,.185,0],.009,.051,deep,8);
}

function lotus(g:Model,open:number){
  // Each petal is slightly concave, with its thin lip curled outwards.
  const rings=open>.4?[9,8,6]:[5,4];
  for(const [i,n] of rings.entries())for(let k=0;k<n;k++){
    const a=tau*(k+i*.474)/n;
    const length=.208-.024*i+.016*cos(7*a+4*i);
    const span=open*(1.519-i*.464)+.079*sin(a*7.733);
    const w=(open>.4?.079:.042)-.009*i;
    g.place([0,0,0],a,()=>{
      g.patch(g.simple?4:9,g.simple?5:10,i===2?milk:i===1?"#ffaba9":rose,PETAL,(u,t)=>{
        const q=u*2-1,r=sin(t*PI);
        const curve=.024*r-.011*t+.027*t*t*t;
        const rise=t*length,spread=.021+rise*sin(span);
        const thickness=(.024-.026*q*q)*r;
        return [w*q*pow(r,.757),rise*cos(span)+.044*t-.027*i*t*t+.033*q*q*r,
          spread+curve+thickness,.537+.467*t+.101*cos(q*13.77)*r];
      });
    });
  }
  if(open>.4){
    g.turned(LEAF,[0,0,0],[[.02,.021],[.074,.024],[.124,.049],[.138,.046],[.141,.002]],halo,16);
    g.dome("#ffbb44",[0,.14,0],[.046,.009,.046],LEAF,14,6);
    for(let i=0;i<7;i++){
      const a=tau*i/6,r=i===6?0:.028;
      g.dome("#724421",[sin(a)*r,.148,cos(a)*r],[.005,.003,.005],LOW,7,4);
    }
    if(!g.simple)for(let j=0;j<17;j++){
      const a=tau*j/17,x=sin(a)*.051,z=cos(a)*.051;
      g.line(honey,[[.676*x,.04,.676*z],[x,.148,z]],.0038,LEAF,5);
      g.dome(bright,[x,.153,z],[.006,.012,.006],HIGH,6,4);
    }
  }
}

function flowers(g:Model,side:number){
  g.place([3.113*side,1.16,.064],0,()=>{
    g.turned(STONE,[0,0,0],[[.001,.089],[.008,.104],[.021,.101],[.031,.082],
      [.056,.111],[.137,.146],[.183,.141],[.209,.114],[.251,.061],
      [.276,.039],[.334,.046],[.383,.074],[.392,.077],[.396,.066],[.349,.046]],celadon,34);
    for(const [y,r,w] of [[.01,.104,.007],[.092,.133,.006],[.216,.106,.005],[.233,.086,.004],[.388,.077,.008]])
      g.torus(HIGH,[0,y,0],r,w,bright,false,29,6);
    for(let j=0;j<8;j++){
      g.place([0,0,0],tau*j/8,()=>{
        g.dome(verdigris,[0,.149,.135],[.042,.052,.017],STONE,11,8);
        g.dome(bright,[0,.151,.149],[.023,.027,.007],LEAF,10,6);
        g.dome(green,[0,.151,.153],[.014,.017,.008],STONE,9,5);
      });
    }
    const stems=[[-.087,.749,.084,.931,.358],[.101,.92,-.021,.137,-.326],
      [.159,.623,.065,.782,-.621],[-.169,.559,-.042,.077,.732]];
    for(const [j,[x,y,z,spread,roll]] of stems.entries()){
      const top:P=[x*side,y,z];
      g.line(green,[[0,.328,0],[.187*top[0],.431,.102*z],[top[0]*.735,y*.839,.93*z],top],[.009,.011,.009,.012],LEAF,7,4);
      g.place(top,0,()=>lotus(g,spread),j===0?1:.739,spread>.4?j===0?1.064:.738:.169,side*roll);
      const azimuth=j*2.49;
      g.place([top[0]*.15,.476,z*.42],azimuth,()=>{
        g.patch(g.simple?5:12,g.simple?5:13,verdigris,JADE_LEAF,(a,t)=>{
          const u=a*2-1,k=sin(t*PI),vein=.006*sin(a*24);
          return [.106*u*k,.179*t-.146*t*t+.033*u*u*k+.061*k+vein,.286*t,.809+.121*u*u+.192*t];
        });
      });
    }
  });
}

// Soft contact marks, measured from each of the three steps on the shelf.
// The falloff and the brass bases stay together when the lens tilts.
function contacts(studio:Studio,group:T.Group,marks:[P,number][]){
  const geometry=studio.track(new T.PlaneGeometry(2,2));
  geometry.rotateX(-PI/2);
  const shade=studio.track(new T.ShaderMaterial({
    depthWrite:false,transparent:true,side:T.FrontSide,
    vertexShader:`
      varying vec2 local;
      void main(){
        local=2.*uv-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 local;
      void main(){
        float d=dot(local,local);
        float f=1.-smoothstep(.087,.966,d);
        gl_FragColor=vec4(.036,.008,.002,.674*f*f);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  const marksMesh=studio.track(new T.InstancedMesh(geometry,shade,marks.length));
  marksMesh.name="Shelf / contact light";
  const matrix=new T.Matrix4();
  marks.forEach(([v,r],i)=>marksMesh.setMatrixAt(i,matrix.makeScale(r,1,r).setPosition(...v)));
  group.add(marksMesh);
}

export function courtOfferings(studio:Studio,root:T.Group,sheen:T.ShaderMaterial){
  const fire:T.Vector3[]=[],marks:[P,number][]=[[[0,1.244,-1.173],1.192]];
  const places:P[]=[];
  for(let j=-3;j<=3;j++){
    const x=j*.327;
    const z=.161+.024*cos(j*1.143);
    places.push([x,1.134,z]);
    fire.push(new T.Vector3(x,1.379,z));
    marks.push([[x,1.137,z],.159]);
  }
  for(const s of pair){
    marks.push([[s*2.594,1.162,-.489],.723],[[3.113*s,1.162,.064],.224],[[s*1.473,1.137,-.204],.391]);
  }
  contacts(studio,root,marks);
  const {glow,flames}=makeFlames(studio.track,fire);
  root.add(flames);
  const relief=(g:Model)=>{
    for(const p of places)g.place(p,0,()=>cup(g));
    for(const s of pair)flowers(g,s);
  };
  const label="Cups and lotuses";
  const light=new T.Mesh(studio.shape(label,relief),sheen);
  light.name=label;
  root.add(light);
  studio.outline(light,root.position.x,root.position.z,3.876,relief,[root.position.y+1.13,root.position.y+2.21]);
  studio.onMove((time,air)=>{glow.uniforms.time.value=time*air});
}
