import type {CastingBench} from "./castingBench";
import {embeddedArt} from "./embeddedArt";
import * as THREE from 'three';
import figureUrl from '../assets/sanctum/sakyamuni.webp?inline';
import haloUrl from '../assets/sanctum/torana.webp?inline';
import { carveBronze, type Epoch } from './bronzeSculpture';
import castUrl from '../assets/sanctum/visibility.bin?url&inline';

let lightField: string | undefined;
export function castFigure(epoch:Epoch,full=true,castings?:CastingBench) {
  const detail=full?1:.34;
  const figure=castings?.take(epoch,detail)??carveBronze(epoch,detail);
  if(full) {
    const bits=lightField??=atob(castUrl.slice(castUrl.indexOf(",")+1));
    const read=(off:number)=>bits.charCodeAt(off)+256*bits.charCodeAt(off+1)+65536*bits.charCodeAt(off+2);
    const start=read(4*(epoch+1)),end=epoch===1 ? bits.length : read(4*(epoch+2));
    const patina=figure.getAttribute("patina");
    if(patina.count!==end-start)throw Error('Rebake the visibility for this casting.');
    for(let i=0;i<patina.count;i++){
      const v=bits.charCodeAt(start+i)/255;
      patina.setZ(i,patina.getZ(i)*(.18+.84*v*v));
    }
  }
  return figure;
}

export function sanctumTextures() {
  const load=(url:string)=>{
    const t=embeddedArt(url,true);
    t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=4;
    return t;
  };
  return {relief:load(figureUrl),torana:load(haloUrl)};
}

// A broad clerestory, two side windows and lamp light below. The reflection
// moves with the viewpoint. The enamel responds differently from the cast
// bronze. Textured and plain parts share one light field and one draw call.
export function gilt(relief:THREE.Texture, epoch:Epoch, silks?:THREE.Texture,westFacing=false) {
  return new THREE.ShaderMaterial({
    uniforms:{
      engraving:{value:relief},
      ...(silks?{brocade:{value:silks}}:{}),
      period:{value:epoch},
      lamps:{value:0},
      evening:{value:0}
    },
    side:THREE.DoubleSide,
    vertexShader:`
      attribute vec3 patina;
      varying vec2 uvRelief;
      varying vec3 normalW,positionW,paint,local;
      void main() {
        uvRelief=uv; paint=patina; local=position;
        normalW=mat3(modelMatrix)*normal;
        positionW=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(positionW,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D engraving;
      ${silks?'uniform sampler2D brocade;':''}
      uniform float period, lamps, evening;
      varying vec2 uvRelief;
      varying vec3 normalW,positionW,paint,local;
      float spec(vec3 n,vec3 v,vec3 light,float shine) {
        float h=max(dot(n,normalize(v+normalize(light))),0.);
        return pow(h,shine);
      }
      float grain(vec3 p) {
        vec3 h=fract(p*.1031);
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      void main() {
        vec3 N=normalize(normalW)*(gl_FrontFacing?1.:-1.);
        vec3 V=normalize(cameraPosition-positionW);
        ${westFacing?`// Turn the pair of side windows with the room.
        N=vec3(N.z,N.y,-N.x);
        V=vec3(V.z,V.y,-V.x);`:""}
        float face=clamp(dot(N,V),0.,1.);
        vec3 R=reflect(-V,N);
        vec3 albedo=texture2D(engraving,uvRelief).rgb;
        float amt=paint.x;
        float mode=floor(paint.y+.5);
        vec2 p=vec2(local.x+.48*local.z,local.y+local.z*.31)*.014;
        vec2 mottled=abs(fract(p*.5)-.5)*2.;
        vec3 brass=texture2D(engraving, vec2(490.+82.*mottled.x,1.*1254.-(389.+60.*mottled.y))/1254.).rgb;
        vec3 base=mix(vec3(.53,.235,.057),brass*.85,.49);
        float sheen=1.;
        if(mode==1.) {base=vec3(.013,.021,.059);sheen=.34;}
        if(mode==2.) {base=vec3(.027,.28,.249);sheen=.64;}
        if(mode==3.) {base=vec3(.42,.037,.009);sheen=.44;}
        if(mode==4.) {base=vec3(.029,.041,.092);sheen=.56;}
        if(mode==6. && amt<.01) {base=vec3(.34,.125,.024);sheen=.85;}
        ${silks?`
        // Chased gilt wood is slightly paler than the bronze. A recess
        // glows through the repeated floral pattern in the long damask.
        vec2 textile=abs(fract((uvRelief+vec2(0.,.51))*.5)*2.-1.);
        if(mode==5. && amt<.01) {
          vec2 panel=abs(fract(vec2(local.x*.0097,local.y*.0071))*2.-1.);
          vec3 pattern=texture2D(brocade,vec2(.006,.507)+panel*.483).rgb;
          base*=.87+.53*pattern.g;
        }
        if(mode>=8.&&mode<11.){
          vec3 fabric=texture2D(brocade,vec2(.505,mode==10.?.505:.005)+textile*.487).rgb;
          base=mode==8.?mix(vec3(.208,.009,.008),fabric,.56):
            (mode==9.?mix(vec3(.335,.086,.017),fabric,1.19):fabric)*1.36;
          sheen=.51;
        }
        if(mode==11.){base=vec3(.814,.654,.358);sheen=.65;}
        if(mode==12.){base=vec3(.835,.357,.013);sheen=.527;}
        if(mode==13.){base=vec3(.043,.148,.109);sheen=.71;}
        if(mode==14.){base=vec3(.837,.466,.126);sheen=1.14;}
        if(mode==15.){
          vec2 damaskCoord=abs(fract(p*.34)*2.-1.);
          vec3 fabric=texture2D(brocade,vec2(.006,.507)+damaskCoord*.485).rgb;
          base=vec3(.865,.305,.008)*(.61+.83*fabric.g)+.061*fabric;
          sheen=.51;
        }
        if(mode==16.){base=vec3(.484,.055,.016);sheen=.423;}
        `:""}
        vec3 metal=mix(base,albedo,amt);
        vec3 tint=vec3(1.);
        if(mode>=6. && amt>.01) {
          tint=period<-.5 ? vec3(.91,.75,.67) : (period>.5?vec3(1.0,1.06,1.36):vec3(1.));
        }
        vec3 l=normalize(vec3(-.49,.68,.54));
        float key=max(dot(N,l),0.);
        float scatter=.159+.068*N.y+.171*max(0.,N.z);
        float fill=max(dot(N,normalize(vec3(.83,.38,.35))),0.);
        float upLight=max(dot(N,normalize(vec3(-.14,-.86,.51))),0.);
        float highlight=spec(N,V,l,30.)*.89+spec(N,V,vec3(.76,.35,.22),53.)*.79;
        float under=spec(N,V,vec3(.1,-.8,.4),47.)*.69;
        float edge=pow(1.-face,3.);
        float window=pow(max(0.,1.-abs(abs(R.x)-.82)*6.9),1.7)*smoothstep(-.37,.38,R.y)*.44;
        float top=pow(max(dot(R,l),0.),60.)*.71;
        float glint=(highlight+top+window+edge*.26+under)*sheen;
        float variation=grain(floor(local*1.55));
        float occl=paint.z*(.978+.047*variation);
        float shadow=mode==1.? .64:clamp(metal.r*3.,.11,1.);
        vec3 light=(scatter+key*.75+fill*.21)*mix(vec3(1.),vec3(.83,.76,.73),evening)
         +upLight*vec3(1.,.72,.28)*(.09+.17*lamps+.1*evening);
        vec3 specTint=mix(vec3(1.,.64,.25),vec3(.70,.81,1.),float(mode==1.||mode==4.));
        vec3 color=(metal*light*tint+specTint*glint*shadow*.47)*occl;
        color+=vec3(1.0,.37,.084)*.08*lamps*upLight*occl;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}
