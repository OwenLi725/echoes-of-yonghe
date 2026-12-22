import * as T from "three";
import {Carver,tau,type P,type Section} from "./carver";

export const rise=1.132;
export const nearRow=1.256,farRow=-1.181;
const alabaster="#e1e3e1",stone="#abb4bd",grey="#8d9ba4",shade="#727980";
const top="#f4f4ef";

function pillar(g:Carver,x:number,y:number,z:number){
  function turn(colour:string,points:[number,number][],fold=0){
    g.loft(colour,points.map(([h,r])=>[y+h,r,r,x,z] as Section),0,36,fold);
  }
  g.block(grey,[x,y+.035,z],[.34,.07,.34]);
  g.block(alabaster,[x,y+.087,z],[.315,.042,.315]);
  g.block(stone,[x,y+.33,z],[.243,.47,.243]);
  g.block(shade,[x,y+.556,z],[.251,.039,.251]);
  g.block(alabaster,[x,y+.592,z],[.286,.051,.286]);
  turn(stone,[[.589,.137],[.618,.17],[.646,.167],[.69,.105],[.736,.116],[.745,.165],[.777,.158]]);
  turn(top,[[.745,.009],[.763,.093],[.791,.159],[.834,.163],[.909,.103],[.948,.031],[.962,.001]],.006);
  const relief=(a:number,r:number,h:number):P=>[x+Math.sin(a)*r,y+h,z+Math.cos(a)*r];
  for(let i=0;i<10;i++){
    const a=tau*i/10;
    g.patch(7,8,alabaster,0,(u,v)=>{
      const s=Math.sin(v*Math.PI);
      const r=.123+.049*s+.017*Math.sin(u*Math.PI)*s-.048*v*v;
      return relief(a+.669*(u-.5)*Math.sqrt(s+.004),r,.753+.166*v);
    });
    g.line(stone,[relief(a,.132,.767),relief(a,.187,.812),relief(a,.159,.867),relief(a,.107,.899)],
      [.002,.006,.004,.001],0,5,3);
  }
  for(const a of [0,Math.PI*.5,-Math.PI*.5]){
    const face=(u:number,v:number,h=.127):P=>[x+Math.cos(a)*u+Math.sin(a)*h,y+.331+v,z-Math.sin(a)*u+Math.cos(a)*h];
    g.line(grey,[face(0,-.165),face(-.064,-.09),face(0,-.016),face(.064,.061),face(0,.154)],.009,0,6,3);
    for(const s of [-1,1]){
      g.line(alabaster,[face(.006*s,-.144*s),face(.058*s,-.097*s),face(.047*s,-.04*s),face(.022*s,-.047*s)],
        [.003,.012,.014,.004],0,7,3);
      g.dome(top,face(0,.163*s),[.014,.016,.014],0,8,5);
    }
  }
}

// The landing leaves clear ground between both rows. Narrow rounded
// nosings, small changes of stone colour and dark seams show its depth.
export function groupRiser(count:number){
  const g=new Carver();
  const half=count===8?3.47:count===7?3.09:count===6?2.798:2.331;
  const colors=[stone,"#bdc5cc","#a9b5b9","#b6beba","#bcc2c4"];
  const steps=5,depth=.28,h=rise/steps,front=.398;
  for(let i=0;i<steps;i++){
    const y=h*(i+1),z=front-i*depth;
    const d=i===steps-1?1.18:depth+.009;
    const n=count>6?5:4,cell=2*half/n;
    g.block(shade,[0,y*.5,z-d*.5-.021],[2*half,y-.027,d]);
    for(let j=0;j<n;j++){
      const x=cell*(j-(n-1)*.5);
      const c=colors[(j*3+i*2)%colors.length];
      g.block(c,[x,y-h*.51,z-d*.5-.013],[cell-.006,h*.957,d]);
      g.block(grey,[x,y-.061,z-.009],[cell-.006,.015,.021]);
      g.block(alabaster,[x,y-.028,z-.013],[cell-.005,.048,.042]);
      // Four axial samples make the top of the course darken against
      // the face of the next one.
      g.patch(5,6,c,0,(u,v,a,b)=>{
        const dim=.98-.32*Math.exp(-b*1.1);
        return [x+(u-.5)*(cell-.005),y-(a===0||a===5?.01:0)-(b===6?.004:0),z-d*(1-v)+.003,dim+.034*Math.cos(a*4+b*1.5)];
      },false,true);
      g.block(stone,[x,y-.034,z+.006],[cell-.005,.013,.008]);
    }
    for(const sign of [-1,1]){
      const x=sign*(half+.111);
      g.block(stone,[x,y*.5,z-d*.5],[.231,y+.028,d]);
      g.block(alabaster,[x,y-.023,z+.003],[.237,.082,.021]);
      if(i===0)g.block(shade,[x,.025,z-d*.5],[.311,.088,d+.142]);
      if(i===steps-1)g.block(top,[x,y+.107,z-d*.5],[.263,.187,d]);
    }
  }
  g.block(shade,[0,.008,front-.01],[2*half,.045,.069]);
  const pitch=Math.atan2(h,depth);
  const span=Math.hypot((steps-1)*depth,(steps-1)*h);
  for(const s of [-1,1]){
    const side=s*(half+.111),midZ=front-(steps-1)*depth*.5;
    const y=h*(steps+1)*.5;
    g.block(stone,[side,y+.073,midZ],[.239,.194,span+.066],0,0,pitch);
    g.block(alabaster,[side,y+.16,midZ],[.267,.077,span+.044],0,0,pitch);
    for(const dx of [-.091,.091]){
      g.block(top,[side+dx,y+.203,midZ],[.024,.018,span-.044],0,0,pitch);
    }
    g.block(alabaster,[side,y+.702,midZ],[.127,.093,span],0,0,pitch);
    g.block(stone,[side,y+.604,midZ],[.111,.088,span],0,0,pitch);
    g.block(grey,[side,y+.544,midZ],[.071,.027,span],0,0,pitch);
    for(let i=1;i<steps-1;i++){
      const z=front-depth*i;
      g.loft(stone,[[.163,.057],[.278,.067],[.314,.045],[.445,.042],[.508,.072],[.551,.062]]
        .map(([b,r])=>[h*(i+1)+b,r,r,side,z] as Section),0,12);
    }
    pillar(g,side,h-.097,front);
    pillar(g,side,rise-.097,front-(steps-1)*depth);
  }
  const chalk=new T.MeshStandardMaterial({vertexColors:true,roughness:.829,side:T.DoubleSide});
  // Mineral grains stay put in stone space and survive a change of lens.
  chalk.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 vStone;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n vStone=position;");
    shader.fragmentShader=`varying vec3 vStone;
      float grain(vec3 p){
        vec3 k=fract(p*vec3(.1031,.10253,.09168));
        k+=dot(k,k.yzx+23.17);
        return fract((k.x+k.y)*k.z);
      }
      float stipple(vec3 p){
        vec3 id=floor(p),a=fract(p);
        a=a*a*(3.-2.*a);
        vec3 b=vec3(1.,0.,0.);
        return mix(mix(mix(grain(id),grain(id+b.xyy),a.x),
                         mix(grain(id+b.yxy),grain(id+b.xxy),a.x),a.y),
                   mix(mix(grain(id+b.yyx),grain(id+b.xyx),a.x),
                         mix(grain(id+b.yxx),grain(id+1.),a.x),a.y),a.z);
      }
    `+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 p=vStone*vec3(1.,1.4,1.3);
      float rock=stipple(p*9.);
      float marble=stipple(p*vec3(4.,15.,7.)+rock);
      float salt=stipple(p*57.);
      float shade=1.-.52*exp(-abs(p.y)*23.);
      diffuseColor.rgb*=shade*(.673+.175*rock+.236*marble+.235*salt+.115*(grain(floor(p*223.))-.5));
    `);
  };
  const stand=new T.Mesh(g.geometry(),chalk);
  stand.name="Carved stone steps";stand.castShadow=true;stand.receiveShadow=true;
  return stand;
}
