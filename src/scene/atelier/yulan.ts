import * as T from "three";
import {magnoliaBark} from "./yulanTimber";
import {crownLight,fieldScale} from "./yulanLight";
import {growMagnolias,unpackTree,type GroveOrder} from "./groveOrder";
import {magnolias} from "../../world/magnolias";
import {gradedGrove} from "../groveVisibility";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import type {Season} from "../../types/sanctuary";

type Track=<A extends {dispose:()=>void}>(x:A)=>A;

export {magnoliaTree} from "./yulanTree";
export {magnoliaBlossoms,winterMagnolias} from "./yulanFlowers";
export {magnoliaLeaves} from "./yulanCrown";

function blossomInk(air:PainterlyAtmosphereUniforms,tint:T.Color,light:{value:T.Vector3},visibility:string,garden:T.Texture,lightMap:{value:T.Data3DTexture},silk:T.Texture){
  return new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{uSilk:{value:silk},uCrowns:lightMap,uTimber:{value:garden},uTime:air.uTime,uWind:air.uWindStrength,uWalker:air.uWalker,uTint:{value:tint},uLight:light,
      uSeason:air.uSeason,uFrost:air.uFrost,uHaze:air.uMistColor,uDensity:air.uMistDensity},
    vertexShader:`
      attribute vec3 surface;
      attribute float groveCut;
      uniform highp sampler3D uCrowns;
      uniform float uTime,uWind,uDensity,uFrost;
      uniform vec3 uLight,uTint,uSeason,uHaze;
      varying vec3 vInk,vDetail;
      varying float vShow;
      flat varying float vCut;
      ${visibility}
      void main(){
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        float d=distance(p,cameraPosition);
        float ray=dot(n,uLight);
        float id=surface.z;
        float back=abs(ray);
        float sky=clamp(.19+.421*dot(position.xz,uLight.xz)+.143*position.y,0.,1.);
        vec3 local=normalize(transpose(mat3(instanceMatrix))*uLight);
        vec4 weights=max(vec4(.0),vec4(local.x,-local.x,local.z,-local.z))+vec4(.047+.096*abs(local.y));
        vec3 coord=(position-vec3(.0,3.,.0))/${fieldScale}+.5;
        float gap=dot(texture(uCrowns,coord),weights)/dot(weights,vec4(1.));
        vec3 ink;
        if(id<1.5){
          float grey=dot(color,vec3(.318,.498,.184));
          vec3 stem=mix(vec3(.961,.892,.873)*grey,color,clamp(.19+id*.43,.21,.94));
          ink=stem*(.433+.763*max(.0,ray)+.251*sky)*(.564+.556*gap);
          ink=mix(ink,vec3(.84,.923,1.),uFrost*smoothstep(.313,.93,n.y));
        }else if(id>=6.){
          float seed=step(6.5,id);
          vec3 ripe=mix(color,vec3(.23,.291,.051)*(.716+.227*seed),uSeason.y);
          ink=ripe*(.337+.265*sky+.814*max(.0,ray))*(.537+.727*gap);
          vec3 eye=normalize(cameraPosition-p);
          ink+=vec3(.324,.194,.073)*gap*(.33+.67*seed)*pow(max(.0,dot(n,normalize(eye+uLight))),27.);
        }else if(id>4.5){
          float sun=smoothstep(-.25,1.22,.47*sky+.671*back);
          float warmth=fract(id);
          float scale=dot(color,vec3(.39,.585,.098));
          vec3 caramel=mix(vec3(.783,.108,.015),vec3(1.11,.677,.127),smoothstep(.0,.97,warmth));
          vec3 copper=caramel*(.079+3.46*scale);
          vec3 moss=color*vec3(.643,.711,.638);
          float sunspot=pow(gap,1.71);
          vec3 base=mix(copper,moss,uSeason.y);
          ink=base*(vec3(.204,.21,.286)+(.347+.849*sun)*sunspot+.129*sky);
          ink+=vec3(.005,.007,.006);
          vec3 eye=normalize(cameraPosition-p);
          float glint=max(0.,dot(n,normalize(eye+uLight)));
          ink+=vec3(.214,.246,.174)*sunspot*pow(glint,30.);
          if(dot(eye,n)<0.){
            ink+=vec3(.008,.013,.008)+sky*max(.0,ray)*sunspot*vec3(.19,.132,.029);
            ink*=mix(vec3(1.,.877,.847),vec3(1.12,1.,.911),sun);
          }
        }else{
          vec3 eye=normalize(cameraPosition-p);
          float angle=abs(dot(eye,n));
          float edge=pow(1.-angle,2.);
          float rim=abs(surface.x*2.-1.);
          if(id<2.5){
            ink=color*(.41+.289*sky+.43*max(.0,ray)+.473*edge)*(.488+.59*gap);
            ink=mix(ink,vec3(.764,.842,.91),.621*uFrost*smoothstep(.363,.877,n.y));
          }else if(id<3.5){
            float v=surface.y;
            float sunspot=pow(gap,1.674);
            float light=smoothstep(.033,1.,back);
            float silk=pow(max(.0,dot(n,normalize(eye+uLight))),24.);
            ink=color*(vec3(.369,.317,.348)+.29*sky+(.307+.513*light)*sunspot);
            float blush=smoothstep(.024,.68,v+.096*rim);
            ink*=mix(vec3(1.13,.205,.317),vec3(1.08,1.021,.992),blush);
            ink=ink/(.774+.712*ink);
            ink+=vec3(.053,.042,.032)*edge*(.57+.711*sunspot);
            ink+=vec3(.085,.061,.053)*silk*sunspot;
          }else{
            ink=color*(.346+.143*sky+.422*back)*(.61+.493*gap);
          }
        }
        // The same analytic wind displaces a joint and the roots of its
        // flowers equally. Only the free ends acquire a high-frequency ripple.
        float phase=dot(p.xz,vec2(.736,.599));
        float bend=uWind*smoothstep(1.45,5.92,position.y);
        float lift=sin(phase+uTime*1.53)+.337*sin(phase*1.63+uTime*2.731);
        p.xz+=bend*lift*vec2(.032,.024);
        p.y+=bend*lift*.013;
        if(abs(id-3.)<.1||(id>4.5&&id<6.)){
          float v=max(0.,surface.y);
          float f=uWind*v*v;
          if(id>4.5){
            float ripple=sin(uTime*3.47+id*15.1+phase*3.21);
            float curl=sin(uTime*5.26+id*33.2+phase*3.78);
            p.y+=f*(.013*ripple+(surface.x-.5)*.021*curl);
            p.xz+=f*vec2(.007*ripple,-.006*curl);
          }else p.y+=f*.008*sin(phase*9.34+uTime*3.67);
        }
        vec3 line=uWalker.xyz-cameraPosition;
        vec3 r=p-cameraPosition;
        float k=clamp(dot(line,r)/max(.001,dot(line,line)),.0,1.);
        vShow=branchVisibility()*smoothstep(.147,.526,d);
        if(uWalker.w>.5)vShow*=smoothstep(.723,1.204,length(r-k*line));
        vInk=mix(uTint*ink,uHaze,1.-exp(-d*uDensity*.64));
        vDetail=surface;
        vCut=groveCut;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D uTimber,uSilk;
      uniform vec3 uLight;
      varying vec3 vInk,vDetail;
      varying float vShow;
      flat varying float vCut;
      void main(){
        if(vShow<.999&&vShow<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
        if(vCut!=0.&&vCut!= -1.){
          float mask=fract(52.982*fract(dot(gl_FragCoord.xy+vec2(17.,41.),vec2(.06711,.00584))));
          if(vCut>0.?mask<vCut:mask>= -vCut)discard;
        }
        vec3 tone=vInk;
        vec2 st=vDetail.xy;
        if(vDetail.z<1.5){
          vec4 bark=texture2D(uSilk,st);
          float broad=1.-smoothstep(.72,1.08,vDetail.z);
          float grey=clamp(bark.b*1.216+.186*bark.r+.106*bark.g,.083,1.69);
          vec3 grain=texture2D(uTimber,vec2(.011+.478*fract(st.x),.49-.478*fract(st.y))).rgb;
          float stain=.861+dot(grain,vec3(.69,.47,.33));
          vec2 light=vec2(.083,.218)+.762*normalize(uLight.xz+vec2(.001));
          float bevel=clamp(1.+1.073*dot(bark.rg-.5,light),.448,1.451);
          float growth=smoothstep(.601,.812,bark.a);
          float fleck=smoothstep(.704,.78,bark.a);
          vec3 live=vec3(.584,.849,.391)+vec3(.456,.418,.464)*fleck;
          vec3 skin=mix(vec3(.836,.849,.884),live,.394*growth);
          vec3 hue=mix(vec3(.964,.876,.744),skin,.871*broad);
          float value=.497*grey+grey*grey*.926;
          tone*=max(.136,value)*hue*stain*bevel;
        }else if(abs(vDetail.z-3.)<.1){
          float v=st.y;
          float width=clamp(fwidth(st.x)+fwidth(v)*.361,.0001,.82);
          float lean=st.x-.5-.053*sin(v*4.43)+.008*sin(v*19.);
          float crease=.5+.5*cos(62.*lean+sin(st.x*14.+v*6.));
          float detail=1.-smoothstep(.017,.113,width);
          float vein=pow(crease,7.)*(1.-smoothstep(.269,.976,v));
          float blush=.5+.5*sin(st.x*36.+v*3.11);
          float pearl=.5+.5*sin(242.*lean+1.6*cos(9.*st.x+v*21.));
          float rim=smoothstep(.389,.5,abs(st.x-.5));
          float silk=(1.-smoothstep(.0,.022,width))*(pearl-.5);
          tone.gb*=1.-detail*(vein*.373+.144*blush*(1.-v));
          tone*=1.+.037*detail*crease+.088*silk+.127*rim;
        }else if(vDetail.z<2.){
          float width=fwidth(st.x);
          float grain=sin(191.*st.x+5.*st.y+1.941*sin(st.x*41.+st.y*6.));
          float fur=(1.-smoothstep(.001,.036,width))*grain;
          tone*=.944+.238*fur+.076*sin(st.x*25.+st.y);
        }else if(vDetail.z>=6.){
          float husk=1.-step(6.5,vDetail.z);
          float seam=abs(fract(st.x+.5)-.5);
          tone*=1.-.44*husk*(1.-smoothstep(.0,.046+fwidth(st.x),seam));
          vec2 uv=st*vec2(4.,6.);
          vec2 cell=floor(uv);
          vec2 drift=.314*sin(vec2(417.,137.)*dot(cell,vec2(364.,917.)));
          float spots=1.-smoothstep(.042,.091,length(fract(uv)-.5+drift));
          tone+=vec3(.34,.26,.18)*husk*spots*(1.-smoothstep(.0,.082,fwidth(st.x)));
        }else if(vDetail.z>4.5){
          float x=abs(st.x-.5)*2.;
          float y=st.y;
          float width=clamp(fwidth(y)+fwidth(x)*.25,.0001,.82);
          float close=1.-smoothstep(.043,.229,width);
          if(close>.004){
            float band=.034*(1.17-.97*y);
            float spine=1.-smoothstep(band*.6,band+width,x);
            float count=8.+floor(fract(vDetail.z)*3.);
            float v=clamp(y,.0,1.);
            float s=(y-.147*x*(1.-.55*v)-.064*x*x)*count;
            float b=abs(fract(s+.058*step(.5,st.x)+.071)-.5);
            float w=width*count;
            float branches=(1.-smoothstep(.011,.026+.613*w,b))*(1.-.522*x)*(1.-smoothstep(.087,.348,w));
            float ribs=max(spine,min(branches,smoothstep(.029,.143,v)));
            float cells=sin(187.*st.x+141.*v+3.2*sin(23.*s))*sin(116.*v+61.*st.x);
            vec3 vein=vec3(.12,.092,.032)*ribs;
            tone+=close*(vein*.573+tone*(.183*ribs+.053*cos(s*6.283)+.12*x*x+.041*cells));
            tone*=1.-.172*close*(1.-smoothstep(.001,.131,y));
          }
        }
        gl_FragColor=vec4(tone,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

// Train only the south wall tree towards the water, with its foot
// in the original bed. All seasons and the shadow share this frame.
export function magnoliaFrame(placement:T.Object3D,[x,z,r,a]:typeof magnolias[number]){
  const river=x===13.48&&z===9.509;
  const width=river?.884*r:r;
  placement.position.set(x,river?-.063:0,z);
  placement.rotation.set(river?.286:0,river?-.294:a,0,"XYZ");
  placement.scale.set(width,.49+.51*r,width);
  placement.updateMatrix();
  return placement.matrix;
}

export function plantMagnolias(root:T.Group,air:PainterlyAtmosphereUniforms,tint:T.Color,
  light:{value:T.Vector3},track:Track,visibility:string,garden:T.Texture){
  const bare=track(crownLight()),map={value:bare};
  const paint=track(blossomInk(air,tint,light,visibility,garden,map,track(magnoliaBark())));
  const placement=new T.Object3D();
  function install(title:string,part:GroveOrder["trunk"],reach:number){
    const {g,far}=unpackTree(part);
    const geometry=track(g),distant=track(far);
    const mesh=track(new T.InstancedMesh(geometry,paint,magnolias.length));
    mesh.name=title;mesh.castShadow=true;
    magnolias.forEach((row,i)=>mesh.setMatrixAt(i,magnoliaFrame(placement,row)));
    const {further,shade}=gradedGrove(mesh,distant,reach,2.284);
    const group=new T.Group();
    group.name=title+" • near, horizon and sunlight";
    group.add(mesh,track(further),track(shade));root.add(group);
    return group;
  }
  let ready=false;
  let blossom:T.Group,leaf:T.Group,bud:T.Group;
  let spring:T.Data3DTexture,summer:T.Data3DTexture;
  const grow=(prepared?:GroveOrder)=>{
    if(ready)return;
    const set=prepared??growMagnolias();
    install("Yulan branches",set.trunk,16);
    blossom=install("Yulan • nine tepals",set.flower,9.3);
    leaf=install("Yulan • leaf rosettes",set.leaf,12);
    bud=install("Yulan • velvet buds",set.bud,8.5);
    spring=track(crownLight(set.spring));
    summer=track(crownLight(set.summer));
    blossom.visible=leaf.visible=bud.visible=false;
    ready=true;
  };
  const display=(season:Season)=>{
    if(!ready)grow();
    map.value=season==="winter"?bare:season==="spring"?spring:summer;
    bud.visible=season==="winter";
    blossom.visible=season==="spring";
    leaf.visible=season==="summer"||season==="autumn";
  };
  return {grow,display};
}
