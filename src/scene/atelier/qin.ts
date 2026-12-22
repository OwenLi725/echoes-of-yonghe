import * as T from "three";
import {mix,smooth,tau,type P} from "./carver";
import {Model,Studio,pair} from "./studio";
import {stops} from "../../rituals/qinTune";
import {inkAndShell,riverCloth} from "./qinLacquer";
import {finish as F} from "./patina";

// X increases towards the player's right. The first, heavy string is
// furthest away. The active length ends at the two hardwood bridges.
export const tail=-.578,bridge=.547;

export const mensur=bridge-tail;
const black="#1c1320",gold="#e1ae61",pearl="#eee6be",shell="#9bcec2";
const length=.622;
export function edge(x:number){
  const basic=.096+.036*smooth(-.59,.48,x);
  const waist=smooth(-.521,-.486,x)*(1-smooth(-.432,-.299,x));
  const neck=smooth(.276,.382,x)*(1-smooth(.424,.513,x));
  const tip=smooth(.598,.628,Math.abs(x));
  return basic-.0134*waist-.0273*neck-.0117*tip;
}
export function topOfQin(x:number,z:number){
  return .0684+.0027*Math.cos(x*7.6)-.0162*(z/.132)**2;
}
export function endOfString(i:number,right:boolean):P{
  const side=i-3;
  const x=right?bridge:tail,z=(right?.0259:.01713)*side;
  return [x,topOfQin(x,z)+(right?.0148:.0082),z];
}
export const radius=(i:number)=>.001423-.00007*i;

export function inlay(i:number){
  const x=bridge-stops[i]*mensur,z=-.0703-.02365*(x+.48),r=i===6?.00985:.0069;
  return {x,z,r};
}

function cover(parent:T.Group,studio:Studio){
  const silk=studio.track(new T.MeshStandardMaterial({map:studio.track(riverCloth()),roughness:.84}));
  const width=1.258,depth=.421;
  const surface=studio.track(new T.PlaneGeometry(width,depth,164,50).rotateX(-Math.PI/2));
  const points=surface.attributes.position;
  const colour=new T.Float32BufferAttribute(new Float32Array(points.count*3),3);
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=points.getZ(i);
    const d=Math.max(Math.abs(x)-length,Math.abs(z)-edge(x));
    const a=1-.88*(1-smooth(-.021,.067,d));
    colour.setXYZ(i,a,a,a);
  }
  silk.vertexColors=true;
  const cloth=new T.Mesh(surface.setAttribute("color",colour),silk);
  cloth.name="Jade brocade with gilt vines";
  cloth.position.y=-.00017;
  parent.add(cloth);
}

function buildBody(parent:T.Group,studio:Studio){
  cover(parent,studio);
  const body=new Model(),soundboard=new Model(),fittings=new Model();
  const lacquer="#45191b",ink="#1b0c11";
  const n=352,high=topOfQin;
  const corners=[[-length,-1],[length,1]] as const;
  soundboard.patch(n,50,"#ffffff",0,(u,v)=>{
    const x=(u*2-1)*length,z=(1-2*v)*edge(x);
    return [x,high(x,z),z,.813+.188*Math.sin(v*Math.PI),u,v];
  });
  const frame=(at:(u:number)=>[number,number],m:number,back:boolean)=>{
    for(const [color,y0,y1,under] of [[lacquer,0,.054,false],["#bd723f",.054,.077,false],
      [ink,.077,.156,false],[lacquer,.156,.883,false],[ink,.883,1,true]] as const){
      body.patch(m,2,color,F.painted,(u,v)=>{
        const [x,z]=at(u);
        const t=mix(y0,y1,v),y=mix(high(x,z),.014,t);
        const round=.0031*Math.sin(t*Math.PI)-.0019*(under?v:0);
        return [x+round*(m===n?0:Math.sign(x)),y,z+round*(m===n?Math.sign(z):0),.67+.26*(1-t)];
      },false,back);
    }
  };
  for(const s of pair){
    frame(u=>{const x=(2*u-1)*length;return [x,s*edge(x)]},n,s===1);
  }
  for(const [x,s] of corners)frame(u=>[x,(2*u-1)*edge(x)],38,s===-1);
  body.patch(n,2,lacquer,F.painted,(u,v)=>{
    const x=(2*u-1)*length;
    return [x,.014,(2*v-1)*(edge(x)-.001)];
  });
  const surface=studio.track(new T.MeshStandardMaterial({
    vertexColors:true,map:studio.track(inkAndShell()),roughness:.492,metalness:.125,
    emissive:0x471711,emissiveIntensity:.181
  }));
  const geom=studio.track(soundboard.geometry());
  const coords=geom.attributes.surface,st=new T.Float32BufferAttribute(new Float32Array(coords.count*2),2);
  for(let i=0;i<coords.count;i++)st.setXY(i,coords.getX(i),coords.getY(i));
  geom.setAttribute("uv",st);
  const board=new T.Mesh(geom,surface);
  board.name="Lacquer with cranes, reeds and a moon";board.receiveShadow=true;
  parent.add(board);

  // The head and tail follow the camber under all seven threads.
  for(const right of [false,true]){
    const x=right?bridge:tail,lip=right?.0148:.0082;
    const range=right?.099:.073;
    const courses=right?[[0,.013],[.003,.014],[.007,.011],[.011,.009],[.0148,.004]]:
      [[0,.013],[.005,.011],[.0082,.005]];
    for(const s of pair){
      fittings.patch(52,courses.length-1,black,F.painted,(u,v,_i,j)=>{
        const [dy,w]=courses[j],z=(u*2-1)*range;
        return [x+w*s,high(x,z)+dy,z,.66+.24*v];
      },false,s===1);
      const z=range*s;
      fittings.dome(gold,[x,high(x,z)+lip*.43,z],[.012,lip*.55,.008],F.gilded,14,10);
    }
    const half=courses[courses.length-1][1];
    fittings.patch(4,52,"#814b2e",F.painted,(u,v)=>{
      const z=(v*2-1)*range;
      return [x+(1-2*u)*half,high(x,z)+lip,z,.82+.18*Math.sin(tau*u*.5)];
    });
  }
  // The thirteen nacre studs mark the nodes. Let the centre catch
  // a slightly wider reflection.
  for(let i=0;i<stops.length;i++){
    const {x,z,r}=inlay(i);
    const dx=(high(x+.0005,z)-high(x-.0005,z))/.001;
    const dz=(high(x,z+.0005)-high(x,z-.0005))/.001;
    fittings.place([x,high(x,z),z],0,()=>{
      fittings.dome("#ad743c",[0,-.00038,0],[r+.002,.00191,r+.002],F.gilded,18,8);
      fittings.dome(i%2?shell:pearl,[0,.00061,0],[r,.00225,r],F.painted,20,10);
      fittings.dome("#fffce1",[-r*.27,.00268,-r*.134],[r*.43,.00051,r*.281],F.painted,12,5);
    },1,-Math.atan(dz),Math.atan(dx));
  }
  for(const s of pair){
    // Brocade supports keep the soundboard clear of the table.
    const x=s*.357;
    fittings.bevel(F.brocade,[x,.007,0],.083,.014,edge(x)*1.985,.005);
    for(const j of pair)fittings.bevel(F.brass,[x+j*.035,.008,0],.004,.012,edge(x)*1.988,.001,gold);
    for(const k of pair)fittings.shaft(F.gilded,[x-.028,.009,k*edge(x)],[x+.028,.009,k*edge(x)],.00158,gold,9);
  }
  // Each silken loop folds back over the tail and crosses the head before
  // entering its own eye. Twisted red ties lead to seven pale jade pegs.
  for(let i=0;i<7;i++){
    const r=radius(i),left=endOfString(i,false),right=endOfString(i,true);
    const [a,b,z]=right;
    fittings.line(pearl,[[a,b+r,z],[a+.006,b+.0003,z],[.588,high(.588,z)+.004,z],[.591,high(.591,z),z]],r,F.painted,9,3);
    const [,h,l]=left;
    fittings.line(pearl,[[tail,h+r,l],[tail-.007,h+.0004,l],[-.62,high(-.62,l)+r,l],[-.626,high(-.62,l)-.004,l],[-.625,.029,l],[-.614,.014,l]],r,F.painted,9,3);
    fittings.dome(gold,[.591,high(.591,z),z],[.0059,.0026,.0059],F.gilded,14,6);
    fittings.dome(ink,[.591,high(.591,z)+.00128,z],[.00283,.0017,.00283],F.painted,10,6);
    fittings.line("#991e1b",[[.567,b-.006,z],[.586,high(.591,z)+.005,z],[.591,high(.591,z),z]],.00224,F.painted,7,3);
    fittings.turned(F.jade,[.591,.001,z],[[0,.003],[.002,.007],[.006,.009],[.01,.0085],[.014,.006]],pearl,14);
  }
  studio.mesh("Arched face and lacquer waist",body,false,parent);
  studio.mesh("Jade pegs, two bridges and thirteen inlays",fittings,false,parent);
}

export class SevenSilks{
  readonly root=new T.Group();
  readonly waves=Array.from({length:7},()=>new T.Vector4(9,.5,0,0));
  private readonly tails=Array.from({length:7},()=>new T.Vector4(9,.5,0,0));
  constructor(studio:Studio,parent:T.Group){
    this.root.name="Seven strings on lacquer";
    parent.add(this.root);
    buildBody(this.root,studio);
    const threads=new Model();
    for(let i=0;i<7;i++){
      const a=endOfString(i,false),b=endOfString(i,true),r=radius(i);
      threads.patch(108,10,i%2?"#efe4c2":"#fff8cd",i,(u,v)=>{
        const theta=v*tau;
        return [mix(a[0],b[0],u),mix(a[1],b[1],u)+r*(1+Math.cos(theta)),mix(a[2],b[2],u)+r*Math.sin(theta),
          .89+.084*Math.cos(theta),u,v];
      },false,true);
    }
    const geometry=studio.track(threads.geometry());
    const material=studio.track(new T.ShaderMaterial({
      vertexColors:true,side:T.DoubleSide,
      uniforms:{strikes:{value:this.waves},tails:{value:this.tails}},
      vertexShader:`
        uniform vec4 strikes[7];
        uniform vec4 tails[7];
        attribute vec3 surface;
        varying vec3 vLine;
        float glint(float t,vec4 s){
          float age=s.x;
          float d=abs(t-s.y)-age*1.13;
          float impulse=exp(-418.*d*d)*(1.-smoothstep(.19,.769,age));
          return impulse*s.z*(1.-.547*exp(-age*31.));
        }
        void main(){
          float t=surface.x;
          vec4 n=strikes[int(surface.z+.5)];
          float a=min(8.,n.x);
          float angle=(41.+2.67*surface.z)*a;
          float env=exp(-a*3.47)*n.z;
          float pluck=sin(3.14159265*mix(.08,.92,n.y));
          float displacement=(sin(angle)*sin(t*3.14159265)*(.60+.40*pluck)
             +.41*sin(2.04*angle)*sin(t*6.2831853)*cos(n.y*3.14159265))*env;
          vec3 point=position;
          point.z+=.0041*displacement;
          point.y+=.00117*displacement;
          float crest=smoothstep(.35,1.,cos(6.2831853*surface.y-.69));
          vec4 old=tails[int(surface.z+.5)];
          float running=glint(t,n)+glint(t,old)*old.w;
          float light=.306*n.w+.302*min(running,1.);
          vec3 line=color*(.365+.317*crest);
          if(n.z==0.)line=mix(line,vec3(1.16,.325,.043),min(1.,n.w*3.664));
          vLine=line+vec3(2.5,1.085,.132)*light;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
        }`,
      fragmentShader:`
        varying vec3 vLine;
        void main(){
          gl_FragColor=vec4(vLine,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    const silk=new T.Mesh(geometry,material);
    silk.name="Vibrating silk";silk.frustumCulled=false;
    this.root.add(silk);
  }
  strike(i:number,u:number,strength:number){
    const wave=this.waves[i],tail=this.tails[i];
    tail.copy(wave);tail.w=strength>0?1:0;
    wave.set(0,u,strength,wave.w);
  }
  clear(){
    for(const v of this.waves)v.set(8,.5,0,0);
    for(const v of this.tails)v.set(8,.5,0,0);
  }
  update(dt:number){
    const rise=17.82,fall=2.997;
    const fade=Math.exp(-dt*rise),after=Math.exp(-dt*fall);
    for(let i=0;i<7;i++){
      const w=this.waves[i],tail=this.tails[i];
      tail.x+=dt;tail.w*=fade;
      // Light reaches the peg after the first glint at the contact point.
      // Keep the previous sheen if the player plucks this string again.
      const target=(.422+.559*w.z)*Math.exp(-fall*w.x);
      w.w=w.w*fade+target*(after-fade)*rise/(rise-fall);
      w.x+=dt;
    }
  }
}
