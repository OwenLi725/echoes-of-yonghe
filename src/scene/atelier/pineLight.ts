import * as T from "three";
import {pineScales} from "./pineTree";
import {pineFilaments} from "./pineSprays";
import {pineSkin} from "./pineSkin";
import {pineSockets,unpackTree,type EvergreenOrder} from "./groveOrder";
import {crownLight} from "./yulanLight";
import {gradedGrove,movingBatch} from "../groveVisibility";
import type {PainterlyAtmosphereUniforms} from "../celShaders";

type Track=<A extends {dispose:()=>void}>(a:A)=>A;
const relief=.0096;

export function plantPines(root:T.Group,air:PainterlyAtmosphereUniforms,tint:T.Color,
  sun:{value:T.Vector3},track:Track,visibility:string,poses:T.Matrix4[],set:EvergreenOrder){
  const frames=pineSockets(set);
  const field=track(crownLight(set.pineLight));
  const fibres=track(new T.CanvasTexture(pineFilaments()));
  fibres.premultiplyAlpha=true;
  fibres.flipY=false;
  fibres.anisotropy=4;
  const paint=track(new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{
      sockets:{value:frames.map(p=>p.frame)},daylight:sun,hour:{value:tint},breeze:air.uWindStrength,tick:air.uTime,
      uWalker:air.uWalker,frost:air.uFrost,haze:air.uMistColor,density:air.uMistDensity,
      season:air.uSeason,lightMap:{value:field},plates:{value:track(pineSkin(set.plates))},fibres:{value:fibres}
    },
    vertexShader:`
      attribute vec3 surface;
      attribute float groveCut;
      #ifdef USE_INSTANCING_COLOR
        uniform mat4 sockets[${frames.length}];
      #endif
      uniform highp sampler3D lightMap;
      uniform vec3 daylight,hour,haze,season;
      uniform float breeze,tick,frost,density;
      varying vec3 vPaint,vRelief;
      varying float vShow;
      flat varying float vCut;
      ${visibility}
      void main(){
        vec3 anchor=position,axisNormal=normal;
        #ifdef USE_INSTANCING_COLOR
          mat4 socket=sockets[int(instanceColor.r)];
          anchor=(socket*vec4(position,1.)).xyz;
          axisNormal=mat3(socket)*normal;
        #endif
        vec3 p=(instanceMatrix*vec4(anchor,1.)).xyz;
        vec3 n=normalize(mat3(instanceMatrix)*axisNormal);
        float id=surface.z;
        float h=anchor.y;
        vec3 local=normalize(transpose(mat3(instanceMatrix))*daylight);
        vec4 weights=max(vec4(0.),vec4(local.x,-local.x,local.z,-local.z))+vec4(.051+.092*abs(local.y));
        vec3 coord=(anchor-vec3(0.,5.,0.))/12.6+.5;
        float gap=dot(texture(lightMap,coord),weights)/dot(weights,vec4(1.));
        float sun=max(.0,dot(n,daylight));
        float high=smoothstep(.72,8.483,h);
        float sky=.289+.319*high+.392*gap;
        float phase=dot(p.xz,vec2(.593,.428));
        float gust=sin(.851*tick+phase)+.228*sin(1.623*tick+phase*.546);
        float flex=breeze*smoothstep(1.39,10.,h);
        p+=flex*gust*vec3(.067,-.007,.054);
        vec3 eye=normalize(cameraPosition-p);
        float d=distance(cameraPosition,p);
        float glint=max(0.,dot(n,normalize(daylight+eye)));
        float spot=pow(gap,1.53);
        vec3 colour;
        if(id>=4.){
          float v=surface.y;
          float ripple=sin(4.41*tick+phase*6.4+id*13.39);
          float free=breeze*v*v;
          p+=free*vec3(.012*ripple,.01*ripple,-.005*ripple);
          float needle=step(4.999,id);
          float facing=mix(sun,abs(dot(n,daylight)),needle);
          vec3 warm=color*vec3(1.41,1.117,.681);
          vec3 blue=color*vec3(.541,.714,.798);
          vec3 leaf=mix(blue,warm,.096+.844*spot);
          leaf=mix(leaf,color*vec3(.731,.914,.932),season.y*.327);
          colour=leaf*(.418+.274*sky+(.528+1.23*facing)*spot);
          colour+=vec3(.011,.026,.023)*(.474+.72*high);
          colour+=vec3(.17,.181,.104)*spot*pow(glint,18.);
          colour*=.916+.162*needle;
          float billow=sin(9.843*position.y+4.257*position.x)+.617*cos(-6.481*position.z+11.427*position.y);
          float drift=.422*gap+.537*v+.135*billow+.203*(fract(id)-.5);
          float ice=smoothstep(.213,.602,drift);
          colour=mix(colour,vec3(.78,.887,.981)*(.587+.492*gap),frost*ice);
        }else if(id>=1.5){
          colour=color*(.482+.527*gap+.337*sky+1.284*sun*spot);
          colour+=vec3(.231,.138,.047)*pow(glint,11.)*gap;
          colour=mix(colour,vec3(.789,.874,.91),frost*smoothstep(.521,.988,n.y));
        }else{
          float foot=smoothstep(.0,1.414,h);
          float grey=dot(color,vec3(.263,.587,.151));
          vec3 cambium=mix(grey*vec3(1.,.992,.853),color,.513+.317*high);
          float volume=.446+.483*gap+.243*sky+.234*max(-.614,dot(n,daylight));
          colour=cambium*(.528+.472*foot)*(volume+1.003*sun*spot);
          colour+=vec3(.013,.009,.006)*sky;
          colour=mix(colour,vec3(.791,.883,.967),frost*smoothstep(.31,.959,n.y));
        }
        vPaint=mix(hour*colour,haze,1.-exp(-d*density*.736));
        vShow=smoothstep(.216,.634,d)*branchVisibility();
        #ifdef USE_INSTANCING_COLOR
          float height=length(mat3(instanceMatrix)*socket[1].xyz);
          float extent=.5*abs(projectionMatrix[1][1])*height/max(d,.01);
          vShow*=smoothstep(${relief},.0203,extent);
        #endif
        vec3 axis=uWalker.xyz-cameraPosition,dp=p-cameraPosition;
        if(uWalker.w>.5){
          float t=clamp(dot(axis,dp)/max(.001,dot(axis,axis)),.0,1.);
          vShow*=smoothstep(.519,1.173,length(dp-t*axis));
        }
        vCut=groveCut;
        vRelief=surface;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 vPaint,vRelief;
      varying float vShow;
      flat varying float vCut;
      uniform sampler2D plates,fibres;
      uniform vec3 daylight;
      void main(){
        vec2 s=vRelief.xy;
        float id=vRelief.z;
        vec2 dx=dFdx(s),dy=dFdy(s);
        vec2 edge=abs(dx)+abs(dy);
        if(vShow<.999&&vShow<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
        if(vCut!=0.&&vCut!= -1.){
          float mask=fract(52.982*fract(dot(gl_FragCoord.xy+vec2(17.,41.),vec2(.06711,.00584))));
          if(vCut>0.?mask<vCut:mask>= -vCut)discard;
        }
        vec3 tone=vPaint;
        if(id<1.5){
          vec4 coat=textureGrad(plates,s,dx,dy);
          vec2 light=.0043*normalize(vec2(.292,.517)+.717*daylight.xz);
          float high=textureGrad(plates,s-light,dx,dy).r-textureGrad(plates,s+light,dx,dy).r;
          float thin=smoothstep(.12,.786,coat.r);
          vec3 b=mix(vec3(.731,.391,.226),vec3(1.054,1.197,1.211),thin);
          float grain=.391+1.021*coat.g+.384*(coat.a-.48);
          b*=grain+high*.883;
          b=mix(b,vec3(1.241,1.828,1.673)*(.88+.346*coat.g),coat.b*.823);
          tone*=mix(b,vec3(.919,.858,.819),smoothstep(.018,.158,max(edge.x,edge.y)));
        }else if(id>=2.999&&id<3.99){
          // The fibres converge in the raised umbo. Use the same sampled
          // pigment as the bark, but a much smaller striated grain.
          vec2 uv=vec2(s.x+.17*(s.x-.5)*s.y,.28*s.y);
          vec4 coat=textureGrad(plates,uv,dx,dy);
          float detail=1.-smoothstep(.085,.271,max(edge.x,edge.y));
          vec2 p=s-vec2(.5,.714);
          float d=length(p*vec2(1.09,1.517));
          float stripe=sin(93.*uv.x+3.26*coat.g+.17*sin(37.*s.y));
          float rim=abs(p.y+.06*abs(p.x));
          float keel=1.-smoothstep(.012,.051,rim);
          float halo=1.-smoothstep(.012,.039,abs(d-.137));
          float split=1.-smoothstep(.006,.021,abs(stripe)*.112+.007*coat.g);
          float grain=.537+.37*coat.r+.628*coat.a+.181*stripe-.262*split;
          vec3 b=vec3(grain+.167*keel,grain,grain-.115*keel);
          b*=1.+.842*keel-.414*halo;
          b=mix(b,vec3(.26,.177,.14),.847*(1.-smoothstep(.02,.104,d)));
          b+=.283*vec3(1.,.827,.615)*smoothstep(.615,.74,coat.g);
          tone*=mix(vec3(.863),b,detail);
        }else if(id>=1.5&&id<2.35){
          vec2 uv=s*vec2(.56,2.4);
          vec4 coat=textureGrad(plates,uv,dx*vec2(.56,2.4),dy*vec2(.56,2.4));
          tone*=mix(.537+.877*coat.g+.419*coat.a,.87,smoothstep(.058,.367,max(edge.x,edge.y)));
        }else if(id>=4.&&id<5.){
          vec4 bristle=textureGrad(fibres,s,dx,dy);
          if(bristle.a<.391)discard;
          vec3 a=bristle.rgb/max(bristle.a,.052);
          vec3 fresh=mix(vec3(.827,1.,1.072),vec3(1.481,1.271,.926),a.r);
          vec3 base=mix(vec3(.907,.344,.076),fresh,smoothstep(.193,.67,a.b));
          tone*=base*(.303+.942*a.g);
        }
        gl_FragColor=vec4(tone,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  function layer(form:EvergreenOrder["timber"],name:string,distance:number){
    const {g,far}=unpackTree(form);
    const main=track(g);track(far);
    const group=track(new T.InstancedMesh(main,paint,poses.length));
    group.name="ancient_pine • "+name;
    poses.forEach((m,i)=>group.setMatrixAt(i,m));
    const {further,shade}=gradedGrove(group,far,distance,3.268);
    root.add(group,track(further),track(shade));
  }
  layer(set.timber,"boughs",12.734);
  layer(set.needles,"wind in the leaves",8.814);
  // Submit only cones inside this lens and large enough for individual
  // shields. A narrow photo lens can keep a distant cone in relief. The
  // solid core, hook and all the branches stay in the regular timber pass.
  for(const green of [false,true]){
    const shape=track(pineScales(green).geometry(true));
    shape.computeBoundingSphere();
    const sites=frames.map((p,i)=>({...p,i})).filter(p=>p.green===green);
    const count=sites.length*poses.length;
    const batch=track(new T.InstancedMesh(shape,paint,count));
    const spheres:T.Sphere[]=[],sizes:number[]=[];
    const m=new T.Matrix4(),dye=new T.Color();
    const bounds=new T.Sphere();
    batch.name="ancient_pine • "+(green?"green":"ripe")+" cones";
    for(const pose of poses)for(const {frame,i}of sites){
      m.multiplyMatrices(pose,frame);
      const sphere=shape.boundingSphere!.clone().applyMatrix4(m);
      sphere.radius+=.232;
      const j=spheres.length;
      sizes.push(m.getMaxScaleOnAxis());
      spheres.push(sphere);
      bounds.union(sphere);
      batch.setMatrixAt(j,pose);
      batch.setColorAt(j,dye.setRGB(i,0,0));
    }
    shape.setAttribute("groveCut",new T.InstancedBufferAttribute(new Float32Array(count),1));
    batch.boundingSphere=bounds;
    movingBatch(batch,spheres,(i,f)=>{
      if(!("planes" in f))return true;
      const s=spheres[i],z=f.planes[5].distanceToPoint(s.center)-s.radius;
      if(z<=0)return true;
      const sineSq=Math.max(0,.5+.5*f.planes[2].normal.dot(f.planes[3].normal));
      return z*z*sineSq<=sizes[i]*sizes[i]/(4*relief*relief);
    });
    root.add(batch);
  }

}
