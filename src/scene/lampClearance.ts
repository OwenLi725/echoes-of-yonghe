import type * as T from "three";
import type {PainterlyAtmosphereUniforms as Air} from "./celShaders";

// A moving eye can pass right through lamps when following the narrow
// river walk. Thin the intervening fitting as a whole, leaving the camera,
// shadows and other lights fixed. A lamp on the far side stays solid.
const visibility=(suspended:boolean)=>`
  uniform vec4 uSight;
  varying float vLantern;
  float clearLantern(){
    vec3 hook=(modelMatrix*instanceMatrix[3]).xyz;
    vec3 ray=cameraPosition-uSight.xyz;
    vec2 offset=hook.xz-uSight.xz;
    float a=dot(offset,ray.xz)/max(.003,dot(ray.xz,ray.xz));
    float t=clamp(a,0.,1.);
    float side=length(offset-t*ray.xz);
    float h=uSight.y+ray.y*t;
    float span=length(instanceMatrix[1].xyz);
    float lift=${suspended?'max(0.,abs(h-hook.y+.86*span)-.73*span)':'max(0.,h-2.49)'};
    float r=${suspended?'mix(.45,.93,t)':'mix(.66,1.17,t)'};
    float separation=length(vec2(side,lift));
    float behind=1.-smoothstep(-.11,.122,a);
    float focus=max(behind,smoothstep(r,r+.44,separation));
    return uSight.w>.5?focus:1.;
  }
`;

// Supports the palace enamel shader, the ordinary wood and gilt materials,
// and the additive halo of standing lanterns.
export function shelterLamp<M extends T.MeshStandardMaterial|T.ShaderMaterial>(m:M,sight:Air["uWalker"],suspended=false){
  const base=m.onBeforeCompile.bind(m);
  const key=m.customProgramCacheKey();
  const halo="isShaderMaterial" in m;
  m.customProgramCacheKey=()=>key+"-lamp-"+(suspended?1:0);
  m.onBeforeCompile=(shader,renderer)=>{
    base(shader,renderer);
    shader.uniforms.uSight=sight;
    shader.vertexShader=shader.vertexShader.replace(/void main\s*\(\s*\)\s*\{/,visibility(suspended)+"\nvoid main(){ vLantern=clearLantern();");
    shader.fragmentShader="varying float vLantern;\n"+shader.fragmentShader;
    if(halo){
      shader.fragmentShader=shader.fragmentShader.replace("gl_FragColor = vec4(uColor * glow, glow);","gl_FragColor = vec4(uColor * glow, glow*vLantern);");
    }else{
      shader.fragmentShader=shader.fragmentShader.replace("#include <clipping_planes_fragment>",`
        #include <clipping_planes_fragment>
        if(vLantern<.999&&vLantern<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
      `);
    }
  };
  return m;
}

// Ray clearance for individual fragments of long stone rails and racks.
// A whole rail cannot dissolve together like a single suspended pendant.
// Leave paving and shadows intact. When looking through the instrument the
// figure is out of view and there is no cut at all.
export function shelterExhibit(m:T.MeshStandardMaterial,sight:Air["uWalker"]){
  const base=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+"-overlook";
  m.onBeforeCompile=(shader,renderer)=>{
    base(shader,renderer);
    shader.uniforms.uOverlook=sight;
    shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
      if(site.x< -27.&&conditions.z>.01){
        // Two crane lights at the stair and a pair of lanterns set into
        // the rear stone posts. Preserve the lacquer under blue skylight.
        vec3 front=vec3(-33.+3.06*sign(site.x+33.),2.11,-49.53)-site;
        vec3 rear=vec3(-33.+4.33*sign(site.x+33.),1.81,-54.44)-site;
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float a=(.32+.68*max(0.,dot(N,normalize(front))))/(1.+.13*dot(front,front));
        float b=(.32+.68*max(0.,dot(N,normalize(rear))))/(1.+.18*dot(rear,rear));
        outgoingLight+=diffuseColor.rgb*conditions.z*(a*vec3(.36,.154,.081)+b*vec3(.41,.289,.151));
        outgoingLight+=tint*alloy*(a+b)*vec3(.084,.062,.024)*conditions.z;
      }
      #include <opaque_fragment>
    `);
    shader.fragmentShader="uniform vec4 uOverlook;\n"+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace("#include <clipping_planes_fragment>",`
      #include <clipping_planes_fragment>
      if(uOverlook.w>.5&&site.y>.76){
        vec3 back=cameraPosition-uOverlook.xyz;
        vec3 delta=site-uOverlook.xyz;
        float k=dot(delta.xz,back.xz)/max(.01,dot(back.xz,back.xz));
        float t=clamp(k,0.,1.);
        float side=length(delta.xz-back.xz*t);
        float lift=abs(delta.y-.147-(back.y-.147)*t);
        float w=mix(.65,1.144,smoothstep(.49,.98,t));
        float h=mix(1.012,.512,t);
        float farEdge=length(vec2(max(0.,side-w),max(0.,lift-h)));
        float cut=smoothstep(.0,.341,farEdge);
        float front=smoothstep(.013,.398,k*length(back.xz));
        float survive=1.-front*(1.-cut);
        if(survive<.999&&survive<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
      }
    `);
  };
  return m;
}
