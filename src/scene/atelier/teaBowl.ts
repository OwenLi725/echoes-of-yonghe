import * as T from "three";
import glazes from "../../assets/palace/teaGlazes.webp?inline";
import {blends,type TeaService} from "../../rituals/teaService";
import {Carver,mix,tau,smooth} from "./carver";
import {type Studio} from "./studio";
import {bowlHeight,cupPosition,pavilionX,pavilionZ,cupX,cupZ,trayHeight} from "./teaLens";

const bone="#fffaf1";
const OUTER=1,INLAY=2,GILT=3,BORDER=4;
const paint=(studio:Studio)=>{
  const atlas=studio.painting(glazes);
  atlas.flipY=false;atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
  return studio.track(new T.ShaderMaterial({
    uniforms:{folio:{value:atlas},flavour:{value:0},rise:{value:0}},
    side:T.DoubleSide,
    vertexShader:`
      attribute vec3 surface;
      varying vec3 eye,face,art;
      varying vec2 local;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        local=position.xz;
        eye=-p.xyz;face=normalMatrix*normal;art=surface;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 eye,face,art;
      varying vec2 local;
      uniform sampler2D folio;
      uniform float flavour,rise;
      void main(){
        vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
        vec3 v=normalize(eye);
        vec3 r=reflect(-v,n);
        float rim=1.-clamp(dot(v,n),0.,1.);
        vec3 lapis=flavour<.5?vec3(.029,.161,.284):flavour<1.5?vec3(.008,.031,.192):vec3(.347,.015,.011);
        vec3 ink=vec3(.908,.863,.765);
        float row=flavour/3.;
        float code=mod(floor(art.z+.5),10.);
        if(code==1.){
          vec2 p=vec2(art.x*.777,row+.009+(1.-art.y)*.316);
          // One run across each half of the cup, with a narrow gold seam.
          ink=textureGrad(folio,vec2(fract(art.x)*.777+.003,p.y),dFdx(p),dFdy(p)).rgb;
          float fillet=1.-smoothstep(.001,.005,min(fract(art.x),1.-fract(art.x)));
          ink=mix(ink,vec3(.83,.494,.136),fillet);
        }else if(code==2.){
          vec2 p=vec2(.8925,row+.16666)+vec2(.105,.158)*art.xy;
          ink=texture2D(folio,p).rgb;
        }else if(code==3.){
          ink=vec3(1.169,.671,.146)*(.57+.43*smoothstep(-1.,1.,sin(7.*r.y+1.53*r.x)));
        }else if(code==4.)ink=lapis;
        float pool=dot(n,normalize(vec3(-.45,.75,.66)));
        float soft=smoothstep(-.86,.938,pool);
        vec3 lit=ink*(.628+.483*soft);
        lit*=mix(vec3(1.,.824,.707),vec3(1.03,1.,.975),soft);
        float spec=max(0.,dot(r,normalize(vec3(-.64,.586,.93))));
        lit+=vec3(1.,.933,.782)*(.338*pow(spec,87.)+.126*pow(spec,14.));
        // A soft reflection of daylight through the two window mullions.
        float window=smoothstep(.861,.925,dot(r,normalize(vec3(.728,.74,-.19))));
        float screens=smoothstep(.006,.071,abs(cos(21.*r.x)));
        lit+=vec3(.785,.904,1.)*(.139*window*screens+.091*pow(rim,3.));
        lit+=vec3(.978,.65,.202)*(.387*pow(rim,1.32)+.623*pow(spec,17.))*step(2.8,code)*(1.-step(3.1,code));
        // A separate value marks the saucer. Keep a soft pool of
        // shadow under the foot ring only while the cup is on the tray.
        float foot=length(local-vec2(.008,.003));
        if(art.z>5.)lit*=1.-.511*(1.-rise)*(1.-smoothstep(.049,.117,foot));
        // Reserve the highest lights for the narrow gold rim. A wide
        // white glaze in the bloom pass would wash out the pale design.
        float luminance=dot(lit,vec3(.2126,.7152,.0722));
        float excess=max(luminance-.371,0.);
        lit*=(min(luminance,.371)+excess/(1.+excess*3.91))/max(luminance,.0001);
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
};

function profile(g:Carver,lines:number[][],paint=0,steps=76){
  g.patch(steps,lines.length-1,bone,paint,(u,v,_i,j)=>{
    const [h,r]=lines[j],a=tau*(u-.5);
    return [r*Math.sin(a),h,r*Math.cos(a),1,2*u+.5,v];
  },true);
}

export function teaBowl(){
  const g=new Carver();
  profile(g,[[0,.001],[0,.042],[.002,.045],[.009,.047]],BORDER);
  profile(g,[[.009,.047],[.011,.048],[.013,.047]],GILT);
  profile(g,[[.013,.047],[.014,.056],[.017,.062],[.02,.066]]);
  profile(g,[[.02,.066],[.022,.068]],BORDER);
  profile(g,[[.022,.068],[.033,.075],[.047,.082],[.063,.088],[.079,.093],[.092,.096],[.099,.098]],OUTER);
  profile(g,[[.099,.098],[.101,.099],[.103,.098],[.104,.096],[.103,.0935]],GILT);
  profile(g,[[.103,.0935],[.101,.093],[.098,.092]],BORDER);
  profile(g,[[.098,.092],[.084,.0864],[.057,.0756],[.026,.0632],[.023,.061]]);
  profile(g,[[.023,.061],[.022,.059],[.021,.058]],GILT);
  // The painted floor is part of the surface revealed when the level
  // falls. The UVs form a cartesian disc even though the bowl is turned.
  g.patch(76,9,bone,INLAY,(u,v)=>{
    const x=Math.sin(u*tau)*v,z=Math.cos(u*tau)*v;
    return [x*.058,.019+.002*v*v,z*.058,1,x,z];
  },true,true);
  return g.geometry();
}

export function saucer(){
  const g=new Carver();
  profile(g,[[0,.002],[0,.088],[.005,.106],[.014,.123],[.02,.13]],BORDER);
  profile(g,[[.02,.13],[.023,.13],[.024,.129],[.025,.124]],GILT);
  profile(g,[[.025,.124],[.022,.118],[.018,.103],[.014,.077]],OUTER);
  profile(g,[[.014,.077],[.013,.072],[.013,.053]],GILT);
  profile(g,[[.013,.053],[.012,.049],[.012,.002]]);
  for(let i=2;i<g.surface.length;i+=3)g.surface[i]+=10;
  return g.geometry();
}

// Height of the tea and radius on the fixed inner profile. The cup tilts
// towards the guest but the liquid plane remains level under gravity.
export function waterline(amount:number,tip:number,z:number){
  const h=.025+.06*amount;
  const slope=Math.min(.134,tip*.48)*Math.min(1,amount*4,(1-amount)*5+.25);
  const r=(.0528+.4*h)/(1-.4*z*slope);
  return {r,y:h+r*z*slope,slope};
}

const teas=blends.map(row=>[new T.Color(row.tea),new T.Color(row.light)]);
function pool(studio:Studio,root:T.Object3D){
  const g=new Carver();
  g.patch(64,14,bone,1,(u,v)=>[Math.sin(tau*u)*v,0,Math.cos(tau*u)*v,1,u,v],true,true);
  const geometry=studio.track(g.geometry());
  const uniforms={
    syrup:{value:new T.Color()},honey:{value:new T.Color()},
    amount:{value:0},move:{value:0},clock:{value:0},slope:{value:0},
  };
  const mat=studio.track(new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`
      uniform float amount,clock,move,slope;
      varying vec2 point;varying float wave;
      void main(){
        point=position.xz;
        float h=.025+.06*amount;
        float r=(.0528+.4*h)/(1.-.4*position.z*slope);
        float d=length(point);
        wave=(1.-d*d)*move*sin(34.*length(point-vec2(.024,.067))-18.*clock);
        vec3 p=position*r;
        p.y=h+p.z*slope+.00117*wave+.0015*smoothstep(.924,1.,d);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform vec3 syrup,honey;
      uniform float amount,clock,move;
      varying vec2 point;varying float wave;
      void main(){
        float r=length(point);
        vec2 p=point+vec2(.043,.04)*wave;
        float light=smoothstep(-.194,1.041,.402+dot(p,vec2(.61,.67))+.097*wave);
        vec3 c=mix(syrup*.411,honey,.79*light);
        float glaze=smoothstep(.961,1.,r)+(1.-smoothstep(0.,.039,abs(length(p+vec2(.101,.073))-.783)))*.37;
        c+=vec3(1.,.922,.738)*glaze*(.32+.28*smoothstep(.08,.94,-p.x));
        vec2 spot=p-vec2(-.53,-.394);
        float circle=dot(spot*vec2(1.,1.6),spot*vec2(1.,1.6));
        c+=vec3(1.,.97,.886)*(.55*exp(-47.*circle)+.13*exp(-12.*circle));
        c+=vec3(.231,.174,.095)*pow(max(wave,0.),4.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  const liquid=new T.Mesh(geometry,mat);
  liquid.name="A level surface in the inclined bowl";
  root.add(liquid);
  return (blend:number,t:number,amount:number,activity:number,slope:number)=>{
    liquid.visible=amount>.004;
    const [dark,light]=teas[blend];
    uniforms.syrup.value.copy(dark);uniforms.honey.value.copy(light);
    uniforms.amount.value=amount;uniforms.clock.value=t;
    uniforms.move.value=activity;uniforms.slope.value=slope;
    const retract=smooth(.002,.093,amount);
    liquid.scale.set(retract,1,retract);
  };
}

export function porcelainBowl(studio:Studio,steam:T.InstancedMesh<T.PlaneGeometry,T.ShaderMaterial>){
  const enamel=paint(studio);
  const tray=new T.Mesh(studio.track(saucer()),enamel);
  tray.name="Enamel saucer";tray.position.set(pavilionX+cupX,trayHeight,pavilionZ+cupZ);
  studio.limit(tray,pavilionX,pavilionZ,33);studio.root.add(tray);
  const mount=new T.Group();
  const bowl=new T.Mesh(studio.track(teaBowl()),enamel);
  bowl.name="Seasonal tea bowl";
  mount.add(bowl);studio.root.add(mount);
  studio.limit(mount,pavilionX,pavilionZ,33);
  const pour=pool(studio,mount);
  return (visit:TeaService|null,aspect:number,t:number,fill:number,stream:number)=>{
    const blend=visit?.blend??0;
    const level=visit?.liquid??fill,tip=visit?.tip??0;
    const {slope}=waterline(level,tip,0);
    const [x,y,z]=visit?cupPosition(visit,aspect):[pavilionX+cupX,bowlHeight,pavilionZ+cupZ];
    mount.position.set(x,y,z);
    mount.rotation.x=Math.atan(slope);
    // Start at the liquid and keep the plume upright as it rises.
    steam.visible=level>.006;
    const heat=smooth(.006,.361,level);
    const close=visit?.moveIn??0;
    steam.position.set(x,y+.026+.06*level,z-.007);
    steam.material.uniforms.scale.value=(.63+.37*heat)*(1-.453*close);
    steam.material.uniforms.density.value=(1-.551*close)*heat;
    bowl.rotation.y=visit?.turn??0;
    enamel.uniforms.flavour.value=blend;
    enamel.uniforms.rise.value=visit?.flight??0;
    pour(blend,t,level,visit?.quiet?0:mix(.084,1,Math.max(tip,stream)),slope);
  };
}
