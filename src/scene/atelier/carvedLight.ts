import * as T from "three";
import {LIGHT_HALL as hall} from "../../world/lightHall";

// Per-surface values. The scale channels carry the winding angle and
// arc length of the actual dragon, including the parts behind a post.
export const WOOD=0,LEAF=1,HIGH=2,LOW=3,STONE=4,SCALE=5,MIRROR=6,FIRE=7,SILK=8,CARVED=9,PETAL=10,JADE_LEAF=11;
export const ochre="#ab6026",honey="#d58935",bright="#ffcd68",old="#7d4115";
export const under="#58321d",verdigris="#297971",red="#ad3721",deep="#380f0b",pearl="#eaf1db";

const vertex=`
attribute vec3 surface;
uniform vec3 site;
varying vec3 normalW,positionW,locus,shade,work;
void main(){
  vec4 p=vec4(position,1.);
  vec3 n=normal;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    n=mat3(instanceMatrix)*n;
  #endif
  vec4 q=modelMatrix*p;
  normalW=mat3(modelMatrix)*n;
  positionW=q.xyz;
  vec3 r=positionW-site;
  locus=vec3(r.z,r.y,-r.x);
  work=surface;
  shade=color;
  gl_Position=projectionMatrix*viewMatrix*q;
}`;

const fragment=`
uniform sampler2D silk;
uniform vec4 ray;
uniform vec2 daylight,lit;
uniform float clock;
varying vec3 normalW,positionW,locus,shade,work;

float spec(vec3 n,vec3 v,vec3 light,float power){
  return pow(max(0.,dot(n,normalize(light+v))),power);
}
float ridge(float phase){
  return sin(phase)*(1.-smoothstep(.87,3.14,fwidth(phase)));
}
void main(){
  vec3 n=normalize(normalW)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(cameraPosition-positionW);
  n=vec3(n.z,n.y,-n.x);
  v=vec3(v.z,v.y,-v.x);
  vec3 p=locus;
  float kind=floor(work.z+.5);
  float depth=smoothstep(-2.73,.39,p.z);
  float eve=daylight.y;
  vec3 l=normalize(vec3(-.53,.293,.77));
  vec3 other=normalize(vec3(.439,.31,.73));
  vec3 altar=normalize(vec3(-.06,-.98,.43));
  float sheen=.436;
  float polish=22.;
  vec3 colour=shade;
  vec2 grain=vec2(p.x+p.z*.28,p.y+p.z*.37);
  // Gentle reversal of the figure, with a tighter grain under leaf.
  float vein=grain.y+.079*sin(grain.x*12.+.474*sin(grain.y*6.87));
  float grainline=.04*ridge(vein*343.+17.*sin(grain.x*6.09+grain.y*31.17))
              +.028*ridge(vein*99.-grain.y*8.);
  float variation=sin(grain.x*41.+grain.y*13.)*sin(grain.y*32.-grain.x*7.)*.057;
  if(kind==0.){
    colour*=.871+grainline*2.+variation;
    sheen=.175;polish=11.;
  }else if(kind==3.){
    sheen=.154;
  }else if(kind==4.){
    polish=91.;
    vec3 edge=reflect(-v,n);
    colour*=.63+.39*max(0.,n.y)+.19*smoothstep(.37,.67,abs(edge.x));
    sheen=1.;
  }else if(kind==8.){
    vec2 uv=abs(fract(work.xy*.5)*2.-1.);
    vec3 floral=texture2D(silk,vec2(.505,.005)+uv*.484).rgb;
    colour*=.72+1.1*floral.g+.281*floral.r;
    sheen=.182;polish=7.;
  }else{
    polish=kind==2.?61.:31.;
    sheen=kind==2.?.794:.516;
    colour*=.948+grainline+variation;
  }
  if(kind==5.){
    // Each intervening row is offset by half a scale. Retire the
    // smallest engraved lines first as the player steps away.
    vec2 g=work.xy;
    float detail=1.-smoothstep(.16,.672,max(fwidth(g.x),fwidth(g.y)));
    float x=fract(g.x+.5*mod(floor(g.y),2.))-.5;
    float b=fract(g.y)-.876+1.241*x*x;
    float low=1.-smoothstep(.031,.132,abs(b));
    float edge=1.-smoothstep(.06,.236,abs(b+.226));
    colour*=1.+detail*(.247*edge-.362*low);
    sheen*=1.+detail*(.315*edge-.64*low);
  }
  // Light from the small mirror follows the carving. Use cabinet-local
  // distance so a broad rake and a close inspection have the same falloff.
  vec3 delta=ray.xyz-p;
  float d2=dot(delta*vec3(1.,1.,.641),delta*vec3(1.,1.,.641));
  float beam=ray.w/(1.+6.831*d2);
  float shimmer=.82+.18*cos(clock*2.861+p.y*3.141-p.x*4.71);
  float memory=lit.x*(.74+.26*shimmer);
  float flare=exp(-abs(p.y-lit.y)*3.24)*daylight.x;
  float view=clamp(dot(n,v),0.,1.);
  vec3 refl=reflect(-v,n);
  float glow=.344*pow(1.-view,3.)+.71*spec(n,v,l,polish)+
    .453*spec(n,v,other,polish*.844)+.325*spec(n,v,altar,polish*1.216);
  float window=smoothstep(.897,.928,abs(refl.x))*smoothstep(-.31,.35,refl.y);
  float level=.886-.199*eve;
  float side=.64*max(dot(n,l),0.)+.22*max(dot(n,other),0.)+.096*max(0.,n.y);
  float fill=.052+.079*depth+.138*max(0.,n.z);
  float down=max(0.,dot(n,altar));
  vec3 sunlight=vec3(1.,.865,.702)*(side*level+fill);
  sunlight+=vec3(1.,.79,.437)*(.18+eve*.182)*down;
  vec3 gold=vec3(1.,.749,.361);
  float sparkle=glow+.166*window;
  float gilded=smoothstep(.026,.45,colour.r);
  vec3 result=(colour*sunlight+gold*sheen*sparkle*(.269+.573*gilded))*(.554+.346*depth);
  if(kind==6.){
    // Convex mirror recessed into the carved, flame-shaped back.
    float r=work.x;
    vec2 glintPoint=refl.xy-vec2(.286,.241);
    float glint=exp(-dot(glintPoint*glintPoint,vec2(41.,74.)));
    float band=.25+.73*pow(max(0.,1.-r),1.3)+.1*sin(r*62.)+.37*glint;
    result+=vec3(1.,.533,.083)*band*(.765-.49*eve+.553*memory);
  }
  if(kind==7.)result+=colour*(.139+.057*shimmer+.584*memory);
  if(kind==9.)result*=.75+.31*max(0.,n.y);
  if(kind==10.||kind==11.){
    float u=work.x*2.-1.,t=work.y;
    float tip=smoothstep(.24,.991,t);
    float veins=ridge(34.*u+u*4.67*sin(t*3.47))+.36*ridge(117.*u);
    float backlit=.318+.429*max(0.,dot(n,l))+.173*abs(n.y)+.216*abs(n.z);
    vec3 petal=mix(vec3(.961,.652,.282),shade,smoothstep(.031,.531,t));
    petal=mix(petal,vec3(1.,.796,.681),.486*tip+.29*pow(abs(u),5.));
    petal*=.814+.173*t+.053*veins+.086*pow(max(0.,1.-abs(u)),5.);
    vec3 blade=shade*(.895+.069*veins+.285*(1.-smoothstep(.014,.077,abs(u))));
    result=(kind==10.?petal:blade)*backlit*(1.-.331*eve)+.111*pow(1.-view,3.)*shade;
  }
  if(kind<10.&&kind!=4.&&kind!=6.&&kind!=7.){
    float fibre=sin(grain.x*52.54+sin(grain.y*23.748)*2.);
    result*=.95+.106*variation+.043*fibre;
    result+=vec3(.194,.083,.021)*pow(clamp(n.y*.2+n.z*.8,0.,1.),4.)*gilded;
  }
  result+=vec3(1.,.66,.19)*(beam*(.156+.537*gilded+.48*sparkle)+
     (memory*.167+flare*.886)*(.086+.786*gilded)*(.862+.92*sheen*sparkle));
  gl_FragColor=vec4(result,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function carvedLight(silk:T.Texture){
  return new T.ShaderMaterial({
    name:"Raking light on nanmu",side:T.DoubleSide,vertexColors:true,vertexShader:vertex,fragmentShader:fragment,
    uniforms:{
      site:{value:new T.Vector3(hall.face,hall.floor,hall.z)},
      clock:{value:0},silk:{value:silk},
      daylight:{value:new T.Vector2(0,0)},lit:{value:new T.Vector2(0,-2)},
      ray:{value:new T.Vector4(0,0,0,0)}
    }
  });
}
