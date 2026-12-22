import * as T from "three";

// A narrow beam originating at the eye locates the carving. Its source
// moves across the rim of that cone, revealing the edges in the relief.
export function rakingLight(){
  return {
    pencil:{value:new T.Vector4(0,0,0,0)},
    reflector:{value:new T.Vector4(0,0,0,0)}
  };
}
export type RakingLight=ReturnType<typeof rakingLight>;
export const glancingLight=`
uniform vec4 pencil,reflector;
vec3 sideLight(vec3 rgb,vec3 site,vec3 n,vec3 towardEye,float metal){
  if(reflector.w<=0.)return rgb;
  float r=length(towardEye+pencil.xyz)/max(.001,pencil.w);
  vec3 ray=normalize(reflector.xyz-site);
  float near=exp(-2.62*r*r);
  float penumbra=exp(-.626*r*r);
  vec3 halfAngle=normalize(ray+towardEye);
  float high=pow(max(0.,dot(n,halfAngle)),16.+31.*metal);
  float rim=1.-clamp(dot(towardEye,n),0.,1.);
  float sheen=(.09+.351*metal)*high+.077*rim*rim;
  vec3 warm=vec3(1.,.693,.353);
  vec3 diffuse=(rgb*1.35+vec3(.048,.027,.02))*(.272+1.195*max(0.,dot(n,ray)));
  vec3 entry=warm*reflector.w*((.319*penumbra+.939*near)*diffuse+sheen*(.312*near+.562*penumbra));
  return rgb+entry/(1.+entry*2.15+.81*rgb);
}`;
