import * as T from "three";
import {glancingLight} from "./rakingLight";
import type {Model,Studio} from "./studio";
import skyShade from "../../assets/palace/caisson.json";
import {finish as F} from "./patina";

// A fractional part in the finish number stores the baked cavity depth.
// Retain enough precision even in the materials with a high atlas number.
export function patinated(clay:Model,name:keyof typeof skyShade){
  const dark=atob(skyShade[name]);
  if(dark.length!==clay.count)throw Error("Stale ceiling cast");
  const metal=clay.geometry(true);
  const surface=Float32Array.from(clay.surface);
  for(let i=0;i<clay.count;i++)surface[i*3+2]+=.25*(1-dark.charCodeAt(i)/255);
  metal.setAttribute("surface",new T.BufferAttribute(surface,3));
  return metal;
}

// These beams are always under the roof, including in the cutaway.
// Amber glances across gold leaf while chalk and azurite remain matte.
export function innerPaint(studio:Studio){
  return studio.track(new T.ShaderMaterial({
    uniforms:studio.workshop.inlay,
    side:T.DoubleSide,
    vertexColors:true,
    vertexShader:`
      attribute vec3 surface;
      varying vec3 site,face,craft,pigment;
      void main(){
        mat4 item=modelMatrix;
        #ifdef USE_INSTANCING
          item*=instanceMatrix;
        #endif
        vec4 pt=item*vec4(position,1.);
        gl_Position=projectionMatrix*viewMatrix*pt;
        site=pt.xyz;
        face=mat3(item)*normal;
        pigment=color;
        craft=surface;
      }`,
    fragmentShader:`
      uniform sampler2D painter,mineral;
      uniform vec3 conditions;
      ${glancingLight}
      varying vec3 site,face,craft,pigment;
      float gleam(vec3 n,vec3 v,vec3 l,float k){
        return pow(max(.0,dot(n,normalize(v+l))),k);
      }
      vec3 finishBeam(float key,vec2 uv){
        uv.y=1.-uv.y;
        if(key==${F.beam}.)uv=vec2(.011+.978*uv.x,.006+uv.y*.232);
        else if(key==${F.lotusBand}.)uv=vec2(.009+.982*uv.x,.254+uv.y*.232);
        else if(key==${F.phoenixBand}.)uv=vec2(.012+.976*uv.x,.501+uv.y*.205);
        else uv=vec2(.011+.228*uv.x,.726+.26*uv.y);
        return texture2D(painter,uv).rgb;
      }
      void main(){
        float key=floor(craft.z+.5),dusk=conditions.z;
        vec3 n=normalize(face);
        if(!gl_FrontFacing)n=-n;
        vec3 v=normalize(cameraPosition-site);
        vec2 uv=site.xz*.78+site.y*vec2(.9,-.47);
        vec3 wash=texture2D(mineral,.015+.469*abs(fract(uv*.5)*2.-1.)).rgb;
        float old=clamp(.809+wash.g*1.1,.814,1.306);
        vec3 color=pigment*old;
        float foil=.0;
        if(key==${F.beam}.||key==${F.lotusBand}.||key==${F.phoenixBand}.||key==${F.coffer}.){
          vec3 enamel=finishBeam(key,craft.xy);
          color*=enamel;
          foil=.54*smoothstep(.22,.68,enamel.r);
        }else if(key==${F.brass}.||key==${F.gilded}.){
          color*=vec3(.87,.487,.117);
          foil=key==${F.brass}.?.74:1.;
        }
        if(key==${F.chasing}.){
          // The gold and pale green fillets follow the curved underside.
          vec2 shape=vec2(craft.x*4.,abs(craft.y-.5));
          float leaf=sin(3.141593*fract(shape.x));
          float grain=abs(shape.y-.307*leaf);
          float w=clamp(fwidth(grain),.001,.098);
          float branch=1.-smoothstep(.012,.017+w,min(grain,abs(shape.y-.434)));
          branch*=1.-smoothstep(.048,.108,w);
          color*=.689+.53*leaf;
          color=mix(color,vec3(.547,.313,.068)*(.72+.51*wash.r),branch);
          foil=branch*.582;
        }
        if(key==${F.raisedBronze}.||key==${F.casting}.){
          // Rows of fish scales follow both the spine and the four limbs.
          bool thigh=key==${F.casting}.;
          vec2 lattice=craft.xy*(thigh?vec2(7.,11.):vec2(12.,73.));
          float row=floor(lattice.y);
          float xx=2.*(fract(lattice.x+.5*mod(row,2.))-.5);
          float notch=fract(lattice.y)-.233-.406*(1.-xx*xx);
          float crisp=1.-smoothstep(.24,1.08,max(fwidth(lattice.x),fwidth(lattice.y)));
          float ring=exp(-notch*notch/.008);
          float rim=exp(-(notch+.114)*(notch+.114)/.012);
          color*=vec3(.86,.619,.402)*(.78+(.584*rim-.667*ring)*crisp);
          foil=.589+.312*rim*crisp;
          if(thigh){
            float cuff=1.-smoothstep(.012,.036,abs(craft.y-.816));
            color=mix(color,vec3(.91,.357,.041),cuff*.64);
            foil+=.23*cuff;
          }
        }
        if(key==${F.jade}.){
          color*=vec3(.89,1.,1.);
          foil=1.;
        }
        vec3 altar=normalize(vec3(-site.x,-3.4,-41.41-site.z));
        vec3 light=normalize(vec3(-site.x*.74,-4.36,-28.-site.z));
        vec3 fire=normalize(vec3(1.34,-.88,-1.7));
        vec3 candle=vec3(1.,.701,.394);
        vec3 pale=mix(vec3(.81,.854,.97),vec3(.421,.476,.743),dusk);
        float down=max(.0,-n.y);
        vec3 incident=vec3(.243,.187,.178)*mix(1.,.62,dusk)
          +pale*(.682*max(.0,dot(light,n))+.13*down)
          +candle*(.424*max(.0,dot(altar,n))+.183*max(.0,dot(fire,n))+.108*down);
        float fresnel=pow(1.-clamp(dot(n,v),.0,1.),3.);
        vec3 bounce=(gleam(n,v,light,29.)*.262+.074*fresnel)*pale+
          candle*(.294*gleam(n,v,altar,24.)+.172*gleam(n,v,fire,16.)+.106);
        vec3 result=color*incident+bounce*foil*(.93+.26*wash.r);
        if(foil>.0){
          vec3 tool=texture2D(mineral,.506+.482*abs(fract(uv*5.13)*2.-1.)).rgb;
          float scar=clamp(.65+.74*tool.g+.57*wash.g,.68,1.22);
          result*=scar;
        }
        if(key==${F.jade}.){
          vec3 jewel=normalize(vec3(-.351,-.622,-.451));
          result+=vec3(.73,.97,.966)*(.149+.32*fresnel+1.361*gleam(n,v,jewel,54.));
        }
        float cavity=clamp(4.*(craft.z-key),0.,1.);
        float mirrored=(1.-smoothstep(1.76,1.83,length(site.xz-vec2(0.,-41.))))*smoothstep(7.23,7.36,site.y);
        if(mirrored>.01&&key!=${F.jade}.){
          vec3 edge=normalize(vec3(.686,-.741,-.47));
          vec3 rim=normalize(vec3(-.732,-.616,.12));
          float sparkle=gleam(n,v,edge,91.)*.92+gleam(n,v,rim,43.)*.726;
          float gold=foil*max(.0,dot(n,edge));
          float bounceLight=clamp(.39+.46*gold+.49*dot(n,rim),.216,.91);
          result*=vec3(1.,.945,.768)*bounceLight;
          result+=vec3(.99,.835,.489)*foil*(sparkle+.24*fresnel);
        }
        result*=.71-.654*cavity;
        result*=mix(vec3(1.),vec3(.97,.884,.676),mirrored);
        if(key==${F.coffer}.)result*=.685;
        if(key==${F.jade}.)result*=1.33;
        gl_FragColor=vec4(sideLight(result,site,n,v,foil),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
}
