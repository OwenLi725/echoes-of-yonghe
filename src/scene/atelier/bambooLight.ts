import * as T from "three";
import {unpackTree,type EvergreenOrder} from "./groveOrder";
import {bambooBeds,bedFrame} from "../../world/bamboo";
import {crownLight} from "./yulanLight";
import {gradedGrove} from "../groveVisibility";
import type {PainterlyAtmosphereUniforms} from "../celShaders";

type Track=<A extends {dispose:()=>void}>(a:A)=>A;

export function bambooFrame(o:T.Object3D,index:number){
  const {x,z,across,yaw,up}=bedFrame(index);
  o.scale.set(across,up,across);
  o.rotation.y=yaw;
  o.position.set(x,0,z);
  o.updateMatrix();
  return o.matrix;
}

export function plantBamboo(root:T.Group,air:PainterlyAtmosphereUniforms,tint:T.Color,light:{value:T.Vector3},track:Track,set:EvergreenOrder){
  const field=track(crownLight(set.caneLight));
  const paint=track(new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{
      daylight:light,hour:{value:tint},breeze:air.uWindStrength,tick:air.uTime,
      walker:air.uWalker,frost:air.uFrost,haze:air.uMistColor,density:air.uMistDensity,
      season:air.uSeason,lightMap:{value:field}
    },
    vertexShader:`
      attribute vec3 surface;
      attribute float groveCut;
      uniform highp sampler3D lightMap;
      uniform vec3 daylight,hour,haze,season;
      uniform vec4 walker;
      uniform float breeze,tick,frost,density;
      varying vec3 vPaint,vRelief;
      varying float vShow;
      flat varying float vCut;
      void main(){
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        float id=surface.z;
        float h=position.y;
        vec3 local=normalize(transpose(mat3(instanceMatrix))*daylight);
        vec4 weights=max(vec4(0.),vec4(local.x,-local.x,local.z,-local.z))+vec4(.068+.118*abs(local.y));
        vec3 coord=(position-vec3(0.,4.35,0.))/11.2+.5;
        float gap=dot(texture(lightMap,coord),weights)/dot(weights,vec4(1.));
        float sky=smoothstep(.22,8.48,h);
        float ray=dot(n,daylight);
        float sun=max(.0,ray);
        float phase=dot(p.xz,vec2(.714,.426));
        float gust=sin(1.261*tick+phase)+.188*sin(3.238*tick+phase*.361);
        float flex=breeze*smoothstep(-.09,9.33,h);
        p+=flex*gust*vec3(.143,-.016,.098);
        vec3 eye=normalize(cameraPosition-p);
        float d=distance(cameraPosition,p);
        float fresnel=pow(1.-abs(dot(eye,n)),2.);
        float shine=max(0.,dot(n,normalize(daylight+eye)));
        float transmitted=pow(gap,1.71);
        vec3 colour;
        if(id>=3.){
          float v=surface.y;
          float roll=surface.x-.5;
          float ripple=sin(3.79*tick+phase*6.99+id*8.);
          float curl=sin(5.117*tick+phase*11.41+id*17.53);
          float free=breeze*v*v;
          p+=free*vec3(.012*ripple,.022*ripple+.016*roll*curl,.006*curl);
          vec3 foliage=mix(color,color*vec3(1.31,1.04,.873),.336*(1.-season.y));
          float back=abs(ray);
          vec3 floorLight=vec3(.078,.132,.093)+.154*sky;
          colour=foliage*(floorLight+(.439+.928*back)*transmitted);
          colour+=vec3(.013,.029,.008)*sky;
          colour+=vec3(.311,.296,.127)*transmitted*pow(shine,20.);
          if(dot(n,eye)<.0){
            colour*=vec3(1.16,1.11,1.186);
            colour+=vec3(.088,.082,.038)*back*transmitted;
          }
          colour=mix(colour,vec3(.768,.874,.942)*(.52+.56*gap),
            frost*smoothstep(.524,.989,n.y)*(.446+.462*fract(id)));
        }else if(id>=1.){
          colour=color*(.412+.457*gap+.316*sky+.753*sun*transmitted);
          colour=mix(colour,vec3(.73,.841,.926),frost*smoothstep(.416,.983,n.y));
        }else{
          float foot=smoothstep(.0,1.47,h);
          vec3 jade=mix(vec3(.073,.053,.027),color,.478+.522*foot);
          jade=mix(jade,vec3(.31,.398,.196),.077*season.z);
          float volume=.344+.367*gap+.228*sky+.259*max(-.743,ray);
          vec3 wax=vec3(.11,.191,.163)*pow(shine,16.)*(.418+.916*gap);
          colour=jade*(volume+1.191*sun*transmitted);
          colour+=wax+vec3(.041,.114,.093)*fresnel*(.45+.7*gap);
          colour=mix(colour,vec3(.818,.896,.951),frost*smoothstep(.31,.96,n.y));
        }
        vPaint=mix(hour*colour,haze,1.-exp(-d*density*.736));
        vShow=smoothstep(.141,.437,d);
        vec3 axis=walker.xyz-cameraPosition,dp=p-cameraPosition;
        if(walker.w>.5){
          float t=clamp(dot(axis,dp)/max(.001,dot(axis,axis)),.0,1.);
          vShow*=smoothstep(.718,1.197,length(dp-t*axis));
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
      void main(){
        vec2 s=vRelief.xy;
        float id=vRelief.z;
        float fx=fwidth(s.x),fy=fwidth(s.y);
        if(vShow<.999&&vShow<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
        if(vCut!=0.&&vCut!= -1.){
          float mask=fract(52.982*fract(dot(gl_FragCoord.xy+vec2(17.,41.),vec2(.06711,.00584))));
          if(vCut>0.?mask<vCut:mask>= -vCut)discard;
        }
        vec3 tone=vPaint;
        if(id<1.){
          float a=s.x*6.2831853;
          float t=s.y+.0047*cos(a*3.+id*6.)+.0016*sin(a*7.+s.y*3.);
          float v=fract(t);
          float close=1.-smoothstep(.065,.252,fy);
          float fibre=1.-smoothstep(.003,.051,fx);
          float ridge=sin(27.*a+sin(a*14.1)+v*.71);
          float grain=sin(73.*a+sin(21.*a+s.y)+s.y*4.);
          float stained=.5+.5*cos(8.*a+cos(s.y+a)*2.+s.y*.51);
          float wax=exp(-6.919*v);
          float lip=1.-smoothstep(.003,.015+fy*.357,abs(v-.018));
          float scar=1.-smoothstep(.003,.009+.377*fy,abs(v-.047));
          float skirt=1.-smoothstep(.007,.017+.416*fy,abs(v-.084));
          float waxy=1.04-.232*stained+.112*cos(a*4.+.731*s.y);
          tone*=waxy*(1.+fibre*(.069*ridge+.057*grain));
          tone=mix(tone,vec3(.314,.406,.281)*(.517+tone.g*1.471),.424*wax*close);
          float mid=cos(a+floor(s.y)*3.141593);
          float cleft=smoothstep(.909,.997,mid)*sin(v*3.141593);
          float low=clamp(1.12-.086*s.y,0.,1.);
          float peel=pow(.5+.5*sin(a*12.+sin(5.*a)+id*2.+t*22.),3.);
          float damp=smoothstep(.38,.93,.289*cos(a*4.+id*32.)+.49*peel+.177*grain+.236*sin(t*34.7))*low;
          tone=mix(tone,vec3(.061,.039,.018),.418*damp*fibre);
          tone*=1.-.632*scar*close-.263*cleft*close;
          tone+=vec3(.095,.071,.032)*(lip+.3*skirt)*close;
          tone+=vec3(.048,.043,.039)*stained*low*exp(-4.*v)*close;
        }else if(id<1.6){
          float rib=sin(93.*s.x+sin(11.*s.x+5.*s.y));
          float dry=.718+.182*s.y+.178*cos(15.*s.x);
          float seam=smoothstep(.329,.494,abs(s.x-.5));
          tone*=dry+.137*seam+.156*(1.-smoothstep(.0,.072,fx))*rib;
          tone+=vec3(.129,.084,.013)*pow(s.y,6.)*(1.-seam);
        }else if(id>2.5){
          float x=s.x-.5;
          float width=fx+.231*fy;
          float close=1.-smoothstep(.037,.278,width);
          float mid=1.-smoothstep(.008,.053+width,abs(x));
          float fine=.5+.5*sin(71.*x+sin(14.*x+6.*s.y));
          float edge=smoothstep(.331,.5,abs(x));
          tone+=close*(vec3(.04,.047,.016)*mid+tone*(.116*edge+.223*mid+.118*(fine-.5)));
        }
        gl_FragColor=vec4(tone,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const {g,far}=unpackTree(set.bamboo);
  const main=track(g);track(far);
  const group=track(new T.InstancedMesh(main,paint,bambooBeds.length));
  group.name="Bamboo stems";
  const placement=new T.Object3D();
  for(let i=0;i<bambooBeds.length;i++)group.setMatrixAt(i,bambooFrame(placement,i));
  const {further,shade}=gradedGrove(group,far,14.7,2.966);
  root.add(group,track(further),track(shade));
}
