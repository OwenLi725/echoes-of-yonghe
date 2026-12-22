import * as T from "three";
import { Model, Studio, pair, white } from "./studio";
import { finish as F } from "./patina";
import { smooth, type P } from "./carver";
import { WISHPOND_COVE as c } from "../../world/worldLayout";
import type { Season, WeatherType } from "../../types/sanctuary";

// A dragonfly hovers, darts, banks into the arc, then brakes just short
// of the next leaf. Use a smooth phase change instead of reversing a mesh.
type Flight={x:number;y:number;z:number;yaw:number;pitch:number;bank:number};
export function fly(t:number,k:number,startled:number,out:Flight){
  const atBridge=k===2,blue=k===1;
  const phase=t*(atBridge?.594:blue?.451:.526)+k*2.813;
  const turn=phase+.656*Math.sin(2*phase)+.079*Math.sin(4*phase);
  const a=Math.sin(turn),b=Math.cos(turn);
  const pause=smooth(.56,.991,Math.abs(a));
  const cross=Math.sin(.853*t+1.731*k);
  const pulse=.026*Math.sin(5.833*t+k);
  const lift=.156+.249*b*b+.105*cross+pulse;
  const burst=startled;
  if(atBridge){
    out.x=7.906+.666*b+.197*cross+1.157*burst;
    out.z=17.028+2.059*a+.186*Math.sin(.715*t);
    out.y=.628+lift+.428*burst;
    out.yaw=Math.atan2(-.663*a,2.1*b)+.246*cross;
  }else if(blue){
    out.x=c.centerX+2.764+.55*b+.289*cross;
    out.z=c.centerZ+.19+1.874*a;
    // Gain height over the two closed buds, then skim the clear water.
    const nearest=Math.min(Math.hypot(out.x-c.centerX-2.437,out.z-c.centerZ-.742),
      Math.hypot(out.x-c.centerX-2.994,out.z-c.centerZ+1.987));
    out.y=.783+lift+.13*pause+.554*(1.-smooth(.34,1.53,nearest));
    out.yaw=Math.atan2(-.551*a,1.874*b)-.238*cross;
  }else{
    out.x=c.centerX-.754+2.37*a+.137*Math.sin(t*1.16);
    out.z=c.centerZ-2.283-.302*b-.129*cross;
    out.y=.624+lift+.136*pause;
    out.yaw=Math.atan2(2.37*b,.302*a)+.163*cross;
  }
  out.pitch=.133*Math.sin(1.862*t+k)-.064+.073*b;
  out.bank=.073*cross+.271*a*(1-pause*.76)+.276*burst;
  return out;
}

export function dragon(g:Model,azure:boolean){
  const paint=azure?"#419eb2":"#d34d20",back=azure?"#85c9dc":"#ff8541";
  const dark=azure?"#163340":"#622b1f",eye=azure?"#1b4755":"#75342b";
  // Eight tapered abdominal segments, the tip curved slightly upwards.
  const at=(u:number):P=>[0,.011*u**3-.008*Math.sin(u*Math.PI),-.031-u*.231];
  g.line(dark,Array.from({length:9},(_,j)=>at(j/8)),[.014,.012,.011,.01,.009,.009,.008,.007,.006],F.glaze,8,2);
  for(let i=0;i<8;i++){
    const r=.014-.000854*i;
    g.dome(i===7?dark:paint,at((i+.5)/8),[r,r*.861,.0133],F.glaze,8,5);
    const top=at((i+.281)/8);top[1]+=.786*r;
    g.dome(back,top,[r*.483,r*.189,.007],F.glaze,6,4);
  }
  g.dome(paint,[0,0,.002],[.027,.023,.049],F.glaze,11,8);
  g.dome(dark,[0,.018,.009],[.017,.009,.035],F.glaze,9,6);
  g.dome(back,[0,.006,.062],[.031,.021,.024],F.glaze,12,8);
  for(const s of pair){
    g.dome(eye,[s*.017,.014,.068],[.021,.021,.019],F.glaze,13,9);
    g.dome("#cbdfde",[s*.023,.027,.077],[.0047,.0042,.004],F.glaze,8,5);
    g.line(back,[[.019*s,-.006,-.022],[s*.026,.002,.006],[s*.022,.006,.024]],.005,F.leaf,5);
    for(let i=0;i<3;i++){
      const z=.037-i*.023;
      g.line(dark,[[s*.012,-.014,z],[s*(.026+i*.009),-.028,z-.017],
        [s*.021,-.044,z+.013],[s*.009,-.038,z+.022]],[.003,.0023,.0017,.0011],F.plain,4);
    }
  }
}

function veins(g:Model){
  for(const s of pair)for(const fore of pair){
    g.patch(26,4,white,fore,(u,v)=>{
      const arc=Math.sin(Math.PI*u)**.579,tip=u**3;
      const span=(fore<0?.045:.032)*arc*(.916+.14*u);
      const width=(2*v-1)*span;
      const z=fore>0?.022+.092*u-.049*tip+width:-.017-.086*u-.007*tip+width;
      return [(u*(fore>0?.286:.269)+.011)*s,.007+arc*.007*Math.sin(v*Math.PI)+.009*tip,z];
    },false,s<0);
  }
}


// The two pairs have separate hinge lines and slightly offset strokes. All
// four membranes use one draw per insect, with a pigmented cell at each tip.
export function wings(studio:Studio){
  const film=studio.track(new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{phase:{value:0},blue:{value:0},fold:{value:0}},
    vertexShader:`
      uniform float phase,fold;
      attribute vec3 surface;
      varying vec3 cell;
      varying float flash;
      void main(){
        cell=surface;
        vec3 p=position;
        float reach=abs(p.x)-.011;
        float a=mix(.132,.651,fold)+mix(.469,.073,fold)*sin(phase+.758*cell.z-cell.x*.269);
        p.y+=reach*sin(a);
        p.x=sign(p.x)*(.011+reach*cos(a));
        p.z+=reach*.072*cos(phase+.789*cell.z);
        flash=.68+.32*sin(phase+2.9*cell.y+.84*cell.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 cell;
      varying float flash;
      uniform float blue,fold;
      void main(){
        float u=cell.x,v=cell.y;
        float edge=min(v,1.-v);
        float fw=min(.29,fwidth(v));
        float costa=1.-smoothstep(.017,.041+fw,edge);
        float mainRib=1.-smoothstep(.0,.032+fw,abs(v-.599+.142*sin(3.14*u)));
        float fork=abs(v-(.615-.341*smoothstep(.193,.863,u)));
        float branch=(1.-smoothstep(.003,.018+fw,fork))*smoothstep(.124,.294,u);
        float panels=abs(sin(v*15.692+.942*sin(5.93*u)-1.21*u));
        float sides=abs(sin(71.*u+1.69*v+1.33*sin(8.7*u)+.661*cos(v*21.231)));
        float net=(1.-smoothstep(.063,.261+fw,min(panels,sides)))*(1.-smoothstep(.042,.195,fw));
        float mark=smoothstep(.71,.74,u)*(1.-smoothstep(.823,.843,u))*smoothstep(.716,.814,v);
        float root=1.-smoothstep(.021,.116,u);
        float pigment=max(mark,max(root,max(mainRib*.89,max(.767*branch,max(costa,.753*net)))));
        vec3 silk=mix(vec3(.919,.907,.596),vec3(.372,.842,.953),blue);
        vec3 vein=mix(vec3(.189,.094,.038),vec3(.039,.145,.154),blue);
        vec3 color=mix(silk*(.88+.264*flash),vein,pigment);
        gl_FragColor=vec4(color*(1.+.186*fold),.139+.13*flash+.702*pigment+.167*fold);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  film.forceSinglePass=true;
  const filmMesh=new T.Mesh(studio.shape("Darter / four membranes",veins),film);
  filmMesh.name="Hinged wing pairs";
  filmMesh.renderOrder=5;
  return filmMesh;
}

// Superpose short flights instead of restarting the arc. A second note
// gives the animal another impulse while its current position is continuous.
export class Flutter {
  private at=-12;
  private lift=0;
  private speed=0;
  value(time:number){
    const t=time-this.at;
    if(t<0||t>5)return 0;
    return (this.lift+this.speed*t)*Math.exp(-4.46*t);
  }
  add(time:number){
    const t=time-this.at;
    this.lift=this.value(time);
    const v=t<0||t>5?0:this.speed*Math.exp(-4.46*t);
    this.speed=Math.min(12.2,v+10.66*(1-.63*Math.min(1,this.lift)));
    this.at=time;
  }
}

export function darters(studio:Studio){
  let count=0,time=0;
  const flutter=new Flutter();
  for(let k=0;k<3;k++){
    const atBridge=k===2,blue=k===1;
    const body=studio.shape(blue?"Azurite":"Vermilion back",g=>dragon(g,blue));
    const scale=blue?.87:atBridge?.824:1;
    const insect=studio.copy(blue?"Blue darter":"Scarlet darter",body,[0,0,0],0,scale,false);
    insect.visible=insect.receiveShadow=false;
    const silk=wings(studio);
    insect.add(silk);
    silk.material.uniforms.blue.value=Number(blue);
    const pose:Flight={x:0,y:0,z:0,pitch:0,yaw:0,bank:0};
    studio.onMove((t,air,x,z)=>{
      time=t;
      const dx=x-(atBridge?7.9:c.centerX),dz=z-(atBridge?17:c.centerZ);
      insect.visible=k<count&&dx*dx+dz*dz<181&&studio.workshop.afterglow<.764;
      if(!insect.visible)return;
      const s=t*air;
      fly(s,k,air*flutter.value(t),pose);
      insect.position.set(pose.x,pose.y,pose.z);
      insect.rotation.set(pose.pitch,pose.yaw,pose.bank,"YXZ");
      silk.material.uniforms.phase.value=s*(blue?85.27:93.33)+k*13.4;
    });
  }
  return {
    disturb(){flutter.add(time)},
    show(season:Season,sky:WeatherType){
      count=sky==="rain"||sky==="snow"?0:season==="summer"?3:season==="autumn"?1:0;
    }
  };
}
