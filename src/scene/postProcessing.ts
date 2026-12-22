import * as THREE from "three";
import {GroundContact,GroundCompany,shadeBySole} from "./atelier/groundContact";
import type {HumanAvatarRig} from "./atelier/walker";
import {travelDensity} from "./frameDensity";
import {plateSize,upright} from "./plateSize";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {
  SWATCHES,
  type QualityTier,
  type TimeOfDay,
  type WeatherType,
} from "../types/sanctuary";

export interface SanctuaryPostProcessing {
  readonly lastSceneDrawCalls: number;
  follow(walker:HumanAvatarRig):void;
  company(actors:readonly HumanAvatarRig[]):void;
  setSize(w: number, h: number, dpr: number): void;
  rebuild(w: number, h: number, dpr: number, contextRestored?: boolean): void;
  readonly contextRestored: (w: number, h: number, dpr: number) => void;
  syncAtmosphere(timeOfDay: TimeOfDay, weather: WeatherType, tier: QualityTier): void;
  render(dtSec: number,interior?:number,focusDistance?:number,travelling?:boolean,reading?:boolean,conversation?:string): void;
  photograph(compact:boolean,interior:number,focus:number,aspect?:number):HTMLCanvasElement|undefined;
  dispose(): void;
}

interface GradePreset {
  tint: string;
  shadowTint: string;
  nightShadowLift: string;
  saturation: number;
  contrast: number;
  vignette: number;
  outlineStrength: number;
  bloomStrength: number;
}

function resolveGradePreset(timeOfDay: TimeOfDay, weather: WeatherType): GradePreset {
  const isRain = weather === "rain";
  const isMist = weather === "mist";
  const isSnow = weather === "snow";

  if (timeOfDay === "dawn") {
    return {
      tint: "#fff1e0",
      shadowTint: "#d4c3de",
      nightShadowLift: "#14101a",
      saturation: isRain ? 0.96 : 1.06,
      contrast: 1.02,
      vignette: 0.16,
      outlineStrength: 0.30,
      bloomStrength: 0.24,
    };
  }
  if (timeOfDay === "dusk") {
    return {
      tint: "#ffe2c2",
      shadowTint: "#c8bedf",
      nightShadowLift: "#241b2c",
      saturation: isRain ? 1.0 : 1.08,
      contrast: 1.02,
      vignette: 0.17,
      outlineStrength: 0.30,
      bloomStrength: 0.40,
    };
  }
  if (timeOfDay === "night") {
    return {
      tint: "#f7ead6",
      shadowTint: "#b8c9ea",
      nightShadowLift: "#21263c",
      saturation: isRain ? 0.96 : 1.05,
      contrast: 1.01,
      vignette: 0.19,
      outlineStrength: 0.28,
      bloomStrength: 0.40,
    };
  }
  // Noon
  return {
    tint: isSnow ? "#f6f9ff" : "#fffaf0",
    shadowTint: isMist ? "#dce8ec" : "#d8e6ec",
    nightShadowLift: "#000000",
    saturation: isRain ? 0.94 : 1.07,
    contrast: isMist ? 1.01 : 1.03,
    vignette: 0.13,
    outlineStrength: 0.30,
    bloomStrength: 0.24,
  };
}

const ToonOutlineAndGradeShader = {
  name: "ToonOutlineAndGradeShader",
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1440, 900) },
    uCameraNear: { value: 0.35 },
    uCameraFar: { value: 360.0 },
    uOutlineColor: { value: new THREE.Color(SWATCHES.inkContour) },
    uOutlineStrength: { value: 0.30 },
    uHall: { value: 0 },
    uFocus: { value: 0 },
    uTravel: { value: 0 },
    uGradeTint: { value: new THREE.Color("#fffaf0") },
    uGradeShadow: { value: new THREE.Color("#d8e6ec") },
    uNightShadowLift: { value: new THREE.Color("#000000") },
    uSaturation: { value: 1.07 },
    uContrast: { value: 1.03 },
    uVignetteStrength: { value: 0.13 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
    }
  `,
  fragmentShader: /* glsl */ `
    #include <packing>

    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform vec2 uResolution;
    uniform float uCameraNear;
    uniform float uCameraFar;
    uniform vec3 uOutlineColor;
    uniform float uOutlineStrength;
    uniform float uHall;
    uniform float uFocus;
    uniform float uTravel;
    ${shadeBySole}
    uniform vec3 uGradeTint;
    uniform vec3 uGradeShadow;
    uniform vec3 uNightShadowLift;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignetteStrength;

    varying vec2 vUv;

    // Before downsampling for bloom, keep a single invalid fragment from
    // reaching every mip. Test the bits so fast-math cannot fold NaN checks.
    bool fitsHalf(vec4 rgba) {
      // The largest finite binary16 number, 65504, as a positive binary32.
      uvec4 magnitude = floatBitsToUint(rgba) & uvec4(0x7fffffffu);
      return all(lessThanEqual(magnitude, uvec4(0x477fe000u)));
    }

    void main() {
      vec4 baseTex = texture2D(tDepth, vUv);
      float rawC = baseTex.x;
      vec4 colorTex = texture2D(tDiffuse, vUv);
      vec3 col = colorTex.rgb;

      // Distance-attenuated warm-ink depth silhouette outline with grazing-surface & roof-rib damping
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      float rawL = texture2D(tDepth, vUv - vec2(texel.x, 0.0)).x;
      float rawR = texture2D(tDepth, vUv + vec2(texel.x, 0.0)).x;
      float rawT = texture2D(tDepth, vUv + vec2(0.0, texel.y)).x;
      float rawB = texture2D(tDepth, vUv - vec2(0.0, texel.y)).x;

      float dC = -perspectiveDepthToViewZ(rawC, uCameraNear, uCameraFar);
      float dL = -perspectiveDepthToViewZ(rawL, uCameraNear, uCameraFar);
      float dR = -perspectiveDepthToViewZ(rawR, uCameraNear, uCameraFar);
      float dT = -perspectiveDepthToViewZ(rawT, uCameraNear, uCameraFar);
      float dB = -perspectiveDepthToViewZ(rawB, uCameraNear, uCameraFar);

      // Foreground-only jump ratio prevents double-edges and dampens interior tile/eave ribs
      float maxNeighbor = max(max(dL, dR), max(dT, dB));
      float jumpRatio = max(0.0, maxNeighbor - dC) / max(dC, 1.0);

      // 2nd-order linear & NDC Laplacians reject smooth slanted surfaces & grazing eaves
      float lapX = abs(dL + dR - 2.0 * dC);
      float lapY = abs(dT + dB - 2.0 * dC);
      float linLap = max(lapX, lapY) / max(dC, 1.0);
      float rawLap = abs(rawL + rawR - 2.0 * rawC) + abs(rawT + rawB - 2.0 * rawC);

      // Damp high-frequency self-edges where opposing neighbors straddle dC
      float straddleX = step(0.0, -(dL - dC) * (dR - dC));
      float straddleY = step(0.0, -(dT - dC) * (dB - dC));
      float flatSurfaceDamp = 1.0 - 0.65 * max(straddleX, straddleY);

      float silhouette = smoothstep(0.14, 0.36, jumpRatio)
                       * smoothstep(0.09, 0.25, linLap)
                       * smoothstep(0.0007, 0.0036, rawLap * dC)
                       * flatSurfaceDamp;
      float distAtten = 1.0 - smoothstep(14.0, 44.0, dC);
      float skyMask = 1.0 - smoothstep(0.992, 0.9988, rawC);
      float edge = silhouette * distAtten * skyMask * uOutlineStrength;

      // Preserve bright bloom emissives from darkening under ink outline
      float lumaPre = dot(col, vec3(0.2126, 0.7152, 0.0722));
      edge *= 1.0 - smoothstep(0.65, 1.05, lumaPre);
      col = mix(col, uOutlineColor, clamp(edge, 0.0, 0.42));

      // Use the colour of the continuous edge through a pixel when the
      // two sides differ sharply. Keep accents and small moving details
      // out of the background blur, especially around the eyes.
      vec3 north=texture2D(tDiffuse,vUv+vec2(0,texel.y)).rgb;
      vec3 south=texture2D(tDiffuse,vUv-vec2(0,texel.y)).rgb;
      vec3 east=texture2D(tDiffuse,vUv+vec2(texel.x,0)).rgb;
      vec3 west=texture2D(tDiffuse,vUv-vec2(texel.x,0)).rgb;
      vec3 gray=vec3(.255,.627,.118);
      vec4 side=sqrt(max(vec4(dot(north,gray),dot(east,gray),dot(south,gray),dot(west,gray)),vec4(0)));
      float key=sqrt(max(dot(colorTex.rgb,gray),0.));
      float range=max(max(abs(key-side.x),abs(key-side.y)),max(abs(key-side.z),abs(key-side.w)));
      if(range>.068){
        vec2 line=vec2(side.z-side.x,side.y-side.w);
        vec2 gradient=abs(line);
        float span=max(gradient.x,gradient.y);
        vec2 stepUV=texel*line/(span+.0001);
        vec3 average=(north+south+east+west)*.25;
        vec3 contour=(texture2D(tDiffuse,vUv+.821*stepUV).rgb+texture2D(tDiffuse,vUv-.821*stepUV).rgb)*.5;
        float diagonal=min(gradient.x,gradient.y)/(.001+span);
        float slope=smoothstep(.18,.76,diagonal);
        float tip=1.-smoothstep(.045,.193,span/range);
        float k=smoothstep(.067,.263,range)*(.138+.368*slope+.065*tip);
        vec3 blended=mix(average,contour,.428*slope);
        col=mix(col,clamp(blended,vec3(.21)*col,col*2.7+.113),k);
      }
      // The slightly smaller moving view is enlarged in the output
      // pass. Recover local colour contrast from samples already in use.
      // Limit the correction at glints and bright silhouettes.
      if(uTravel>0.){
        vec3 local=(north+south+east+west)*.25;
        vec3 bound=.026+max(col,vec3(0.))*.14;
        col=max(vec3(0.),col+clamp((colorTex.rgb-local)*.28,-bound,bound)*smoothstep(.019,.15,range));
      }
      // Depth-aware defocus on object close-ups. The bright, thin edges of
      // a branch or a bell never leak into the more distant field of light.
      if(uFocus>0. && dC>uFocus*1.059){
        float circle=smoothstep(1.059,1.72,dC/uFocus);
        float size=clamp(uResolution.y*.0088,2.6,10.7)*circle;
        vec2 ray=vec2(.966,.259);
        vec3 blur=col;
        float ambient=skyMask;
        float sum=1.;
        for(int sampleIndex=0;sampleIndex<17;sampleIndex++){
          vec2 q=vUv+texel*size*ray*sqrt((float(sampleIndex)+.52)/17.);
          float d=texture2D(tDepth,q).x;
          float z=-perspectiveDepthToViewZ(d,uCameraNear,uCameraFar);
          float w=smoothstep(1.04,1.18,z/uFocus);
          blur+=texture2D(tDiffuse,q).rgb*w;
          ambient+=w*(1.-smoothstep(.992,.9988,d));
          sum+=w;
          ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
        }
        // Night grading must follow the blurred silhouette too. Otherwise
        // the sky visible through a small gap cuts a sharp hole in the mist.
        skyMask=mix(skyMask,ambient/sum,circle);
        col=mix(col,(blur/sum)*vec3(.58,.54,.49),circle);
      }
      col*=1.-footShade(vUv,rawC);
      // Per-time-of-day color grading + dusk/night shadow lift (preserving HDR bloom headroom)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadowMix = 1.0 - smoothstep(0.03, 0.38, luma);
      vec3 graded = col * mix(uGradeTint, uGradeShadow, shadowMix * 0.38);
      float gLuma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
      graded = mix(vec3(gLuma), graded, uSaturation);
      graded = (graded - 0.12) * uContrast + 0.12;
      graded = max(graded, vec3(0.0));

      // Warm indigo-amber deep shadow lift so night temple architecture stays rich & readable
      float deepShadowMask = (1.0 - smoothstep(0.0, 0.22, luma)) * skyMask;
      // The altar is sheltered from the blue courtyard skylight.
      graded += mix(uNightShadowLift,vec3(.30,.12,.044)*uNightShadowLift.g,uHall)*deepShadowMask;
      graded=mix(graded,mix(graded,col,.46),uHall);

      // Gentle atmospheric filmic vignette
      vec2 centered = (vUv - 0.5) * 2.0;
      float vig = 1.0 - dot(centered, centered) * uVignetteStrength * 0.38;
      graded *= clamp(vig, 0.78, 1.0);

      vec4 plate = vec4(graded, colorTex.a);
      if (!fitsHalf(plate)) {
        plate = fitsHalf(colorTex) ? colorTex : vec4(north, 1.);
        if (!fitsHalf(plate)) plate = vec4(.1,.1,.1,1.);
      }
      gl_FragColor = plate;
    }
  `,
};

class SceneMetricsRenderPass extends RenderPass {
  private readonly onAfterScene: (calls: number) => void;

  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    onAfterScene: (calls: number) => void,
  ) {
    super(scene, camera);
    this.onAfterScene = onAfterScene;
  }

  override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget,
    deltaTime: number,
    maskActive: boolean,
  ): void {
    super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    this.onAfterScene(renderer.info.render.calls);
  }
}

class DepthAwareToonShaderPass extends ShaderPass {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly fallbackDepth: THREE.DepthTexture;
  private readonly contact=new GroundContact();
  private readonly guests=new GroundCompany();
  company:readonly HumanAvatarRig[]=[];
  walker?:HumanAvatarRig;

  constructor(
    camera: THREE.PerspectiveCamera,
    fallbackDepth: THREE.DepthTexture,
  ) {
    super(ToonOutlineAndGradeShader);
    this.camera = camera;
    this.fallbackDepth = fallbackDepth;
    Object.assign(this.uniforms,{
      uVisitorView:{value:this.guests.views},uVisitorSize:{value:this.guests.sizes},
      uVisitorEnds:{value:this.guests.ends},
      uVisitorLeft:{value:this.guests.left},uVisitorRight:{value:this.guests.right},
      uVisitorBottom:{value:this.guests.bottom},uVisitorTop:{value:this.guests.top},
      uStepRegion:{value:this.contact.region},uStepView:{value:this.contact.view},
      uStepSize:{value:this.contact.size},uStepEnds:{value:this.contact.ends},
    });
  }

  override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget,
    deltaTime: number,
    maskActive: boolean,
  ): void {
    this.contact.read(this.walker,this.camera);
    this.guests.read(this.company,this.camera);
    this.uniforms.tDepth.value = readBuffer.depthTexture ?? this.fallbackDepth;
    this.uniforms.uCameraNear.value = this.camera.near;
    this.uniforms.uCameraFar.value = this.camera.far;
    super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
  }
}

export function createSanctuaryPostProcessing(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
): SanctuaryPostProcessing {
  let width = 1440;
  let height = 900;
  let pixelRatio = Math.min(renderer.getPixelRatio() || 1, 2);
  let currentTime: TimeOfDay = "noon";
  let currentWeather: WeatherType = "sunny";
  let currentTier: QualityTier = "high";
  let sceneDrawCalls = 0;
  let disposed = false;
  let contextLostSinceLastBuild = false;

  let composer: EffectComposer | null = null;
  let renderPass: SceneMetricsRenderPass | null = null;
  let toonGradePass: DepthAwareToonShaderPass | null = null;
  let followed:HumanAvatarRig|undefined;
  let company:readonly HumanAvatarRig[]=[];
  let bloomPass: UnrealBloomPass | null = null;
  // Only the broad halo is sampled here. Retain the full depth plate,
  // foregrounds and line work at the chosen display density.
  const spread=(pass:UnrealBloomPass,w:number,h:number)=>{
    const density=Math.min(1,Math.sqrt(826000/(w*h)));
    pass.setSize(Math.max(1,Math.ceil(w*density)),Math.max(1,Math.ceil(h*density)));
  };
  let outputPass: OutputPass | null = null;
  // The last full graded plate is already on the GPU. Keep it while the
  // traveller reads a book. Portraits and koi use the same drawing buffer,
  // so repaint that plate after the preview, even when the scene stands still.
  let page:THREE.WebGLRenderTarget|null=null;
  let plateFor="",age=0;

  const onCanvasContextLost = () => {
    contextLostSinceLastBuild = true;
  };
  renderer.domElement.addEventListener("webglcontextlost", onCanvasContextLost);

  const createComposerPipeline = (w: number, h: number, dpr: number) => {
    const effW = Math.max(1, Math.floor(w * dpr));
    const effH = Math.max(1, Math.floor(h * dpr));

    page=null;
    const depthTex = new THREE.DepthTexture(effW, effH, THREE.UnsignedIntType);
    depthTex.minFilter = THREE.NearestFilter;
    depthTex.magFilter = THREE.NearestFilter;

    const rt = new THREE.WebGLRenderTarget(effW, effH, {
      samples: 0,
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      depthTexture: depthTex,
    });
    rt.texture.name = "SanctuaryPost.rt1";

    const nextComposer = new EffectComposer(renderer, rt);
    // Keep depth, colour and edge detection on the same texel grid.
    // Only the last output pass samples this at the screen density.
    nextComposer.setPixelRatio(1);
    nextComposer.setSize(effW,effH);

    if (nextComposer.renderTarget2.depthTexture) {
      nextComposer.renderTarget2.depthTexture.image.width = effW;
      nextComposer.renderTarget2.depthTexture.image.height = effH;
      nextComposer.renderTarget2.depthTexture.needsUpdate = true;
    }

    const nextRenderPass = new SceneMetricsRenderPass(scene, camera, (calls) => {
      sceneDrawCalls = calls;
    });
    const nextToonPass = new DepthAwareToonShaderPass(camera, depthTex);
    nextToonPass.walker=followed;
    nextToonPass.company=company;
    nextToonPass.uniforms.uResolution.value.set(effW, effH);
    nextToonPass.uniforms.uCameraNear.value = camera.near;
    nextToonPass.uniforms.uCameraFar.value = camera.far;

    const nextBloomPass = new UnrealBloomPass(
      new THREE.Vector2(effW, effH),
      0.24,
      0.55,
      0.84,
    );
    const nextOutputPass = new OutputPass();

    nextComposer.addPass(nextRenderPass);
    nextComposer.addPass(nextToonPass);
    nextComposer.addPass(nextBloomPass);
    nextComposer.addPass(nextOutputPass);
    spread(nextBloomPass,effW,effH);

    composer = nextComposer;
    renderPass = nextRenderPass;
    toonGradePass = nextToonPass;
    bloomPass = nextBloomPass;
    outputPass = nextOutputPass;
    contextLostSinceLastBuild = false;
  };

  // One reusable depth and colour pair. Keep the full picture allocated
  // for the end of the walk and for inspecting a carving. No live canvas
  // resize or shader compilation at a footstep or a camera turn.
  let travel:{scene:THREE.WebGLRenderTarget,grade:THREE.WebGLRenderTarget}|undefined;
  const dropTravel=()=>{
    travel?.scene.depthTexture?.dispose();
    travel?.scene.dispose();
    travel?.grade.dispose();
    travel=undefined;
  };
  const walk=(dt:number)=>{
    if(!renderPass||!toonGradePass||!outputPass||currentTier!=="mobile")return false;
    const dpr=travelDensity(width,height,pixelRatio);
    if(dpr>=pixelRatio*.97)return false;
    const w=Math.floor(width*dpr),h=Math.floor(height*dpr);
    if(!travel||travel.scene.width!==w||travel.scene.height!==h){
      dropTravel();
      const depth=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
      depth.minFilter=depth.magFilter=THREE.NearestFilter;
      travel={
        scene:new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthTexture:depth}),
        grade:new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false})
      };
    }
    const {scene:picture,grade}=travel;
    const u=toonGradePass.uniforms;
    const before=outputPass.renderToScreen;
    try{
      u.uResolution.value.set(w,h);
      u.uTravel.value=1;
      renderPass.render(renderer,grade,picture,dt,false);
      toonGradePass.render(renderer,grade,picture,dt,false);
      outputPass.renderToScreen=true;
      outputPass.render(renderer,picture,grade,dt,false);
    }finally{
      u.uTravel.value=0;
      u.uResolution.value.set(Math.floor(width*pixelRatio),Math.floor(height*pixelRatio));
      outputPass.renderToScreen=before;
    }
    return true;
  };

  const dropPipelineRefs = () => {
    travel=undefined;
    composer = null;
    renderPass = null;
    toonGradePass = null;
    bloomPass = null;
    outputPass = null;
  };

  const disposePipeline = () => {
    dropTravel();
    renderPass?.dispose();
    toonGradePass?.dispose();
    bloomPass?.dispose();
    outputPass?.dispose();
    if (composer) {
      composer.renderTarget1.depthTexture?.dispose();
      composer.renderTarget2.depthTexture?.dispose();
      composer.dispose();
    }
    dropPipelineRefs();
  };

  const applyAtmosphereToPasses = () => {
    if (!toonGradePass || !bloomPass) return;
    const preset = resolveGradePreset(currentTime, currentWeather);
    toonGradePass.uniforms.uGradeTint.value.set(preset.tint);
    toonGradePass.uniforms.uGradeShadow.value.set(preset.shadowTint);
    toonGradePass.uniforms.uNightShadowLift.value.set(preset.nightShadowLift);
    toonGradePass.uniforms.uSaturation.value = preset.saturation;
    toonGradePass.uniforms.uContrast.value = preset.contrast;
    toonGradePass.uniforms.uVignetteStrength.value = preset.vignette;
    toonGradePass.uniforms.uOutlineStrength.value = preset.outlineStrength;

    bloomPass.enabled=currentTier!=="mobile";
    bloomPass.threshold = 0.84;
    bloomPass.radius = 0.55;
    bloomPass.strength = preset.bloomStrength;
  };

  const initSize = renderer.getSize(new THREE.Vector2());
  if (initSize.x > 0 && initSize.y > 0) {
    width = initSize.x;
    height = initSize.y;
  }
  createComposerPipeline(width, height, pixelRatio);
  applyAtmosphereToPasses();

  const syncDepthSizes = (effW: number, effH: number) => {
    if (!composer) return;
    for (const rt of [composer.renderTarget1, composer.renderTarget2]) {
      if (rt.depthTexture) {
        rt.depthTexture.image.width = effW;
        rt.depthTexture.image.height = effH;
        rt.depthTexture.needsUpdate = true;
      }
    }
  };

  return {
    company(actors){
      company=actors;
      if(toonGradePass)toonGradePass.company=actors;
    },
    follow(walker){
      followed=walker;
      if(toonGradePass)toonGradePass.walker=walker;
    },
    get lastSceneDrawCalls(): number {
      return sceneDrawCalls;
    },

    setSize(w: number, h: number, dpr: number): void {
      if (disposed || (w===width&&h===height&&dpr===pixelRatio)) return;
      width = Math.max(1, Math.round(w));
      height = Math.max(1, Math.round(h));
      pixelRatio = Math.max(0.5, dpr);
      const effW = Math.max(1, Math.floor(width * pixelRatio));
      const effH = Math.max(1, Math.floor(height * pixelRatio));

      if (composer) {
        page=null;
        composer.setSize(effW,effH);
        if(bloomPass)spread(bloomPass,effW,effH);
        syncDepthSizes(effW, effH);
      }
      if (toonGradePass) {
        toonGradePass.uniforms.uResolution.value.set(effW, effH);
        toonGradePass.uniforms.uCameraNear.value = camera.near;
        toonGradePass.uniforms.uCameraFar.value = camera.far;
      }
    },

    rebuild(w: number, h: number, dpr: number, contextRestored?: boolean): void {
      if (disposed) return;
      width = Math.max(1, Math.round(w));
      height = Math.max(1, Math.round(h));
      pixelRatio = Math.max(0.5, dpr);
      const skipDispose =
        contextRestored === true ||
        (contextRestored === undefined && contextLostSinceLastBuild);
      if (skipDispose) {
        dropPipelineRefs();
      } else {
        disposePipeline();
      }
      createComposerPipeline(width, height, pixelRatio);
      applyAtmosphereToPasses();
    },

    contextRestored(w: number, h: number, dpr: number): void {
      if (disposed) return;
      width = Math.max(1, Math.round(w));
      height = Math.max(1, Math.round(h));
      pixelRatio = Math.max(0.5, dpr);
      dropPipelineRefs();
      createComposerPipeline(width, height, pixelRatio);
      applyAtmosphereToPasses();
    },

    syncAtmosphere(timeOfDay: TimeOfDay, weather: WeatherType, tier: QualityTier): void {
      if(currentTime!==timeOfDay||currentWeather!==weather||currentTier!==tier)page=null;
      currentTime = timeOfDay;
      currentWeather = weather;
      currentTier = tier;
      applyAtmosphereToPasses();
    },

    // Expose once at print resolution. Reuse the exact colour and lens
    // passes from the live view, with an independent pair of HDR targets
    // and one 8-bit sRGB plate. Do not resize or clear the visitor's view.
    photograph(compact,interior,focus,aspect) {
      if(disposed||!composer||!renderPass||!toonGradePass||!bloomPass||!outputPass||
          renderer.getContext().isContextLost())return;
      const {width:w,height:h}=plateSize(aspect?height*aspect:width,height,compact,renderer.capabilities.maxTextureSize);
      const depth=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
      depth.minFilter=depth.magFilter=THREE.NearestFilter;
      const frame=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthTexture:depth});
      const grade=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false});
      const plate=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false});
      const u=toonGradePass.uniforms;
      const before=renderer.getRenderTarget(),last=sceneDrawCalls;
      const size=u.uResolution.value.clone(),hall=u.uHall.value,prior=u.uFocus.value;
      const output=outputPass.renderToScreen;
      const bright=(bloomPass.highPassUniforms as Record<string,THREE.IUniform>).tDiffuse;
      const liveLight=bright.value;
      const diffuse=u.tDiffuse.value,liveDepth=u.tDepth.value,texture=outputPass.uniforms.tDiffuse.value;
      try{
        u.uResolution.value.set(w,h);
        u.uHall.value=interior;
        u.uFocus.value=focus;
        renderPass.render(renderer,grade,frame,0,false);
        toonGradePass.render(renderer,grade,frame,0,false);
        if(bloomPass.enabled)bloomPass.render(renderer,frame,grade,0,false);
        outputPass.renderToScreen=false;
        outputPass.render(renderer,plate,grade,0,false);
        const pixels=new Uint8Array(w*h*4);
        renderer.readRenderTargetPixels(plate,0,0,w,h,pixels);
        // On a device short of transient storage a failed read can leave
        // the array untouched. Reuse the regular live view in that case.
        let painted=false;
        for(let i=0;i<pixels.length;i+=4*331){
          if(pixels[i]+pixels[i+1]+pixels[i+2]>15){painted=true;break}
        }
        if(!painted)return;
        const sheet=document.createElement("canvas");
        sheet.width=w;sheet.height=h;
        const ctx=sheet.getContext("2d");
        if(!ctx)return;
        upright(pixels,w,h);
        ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),w,h),0,0);
        return sheet;
      } finally {
        renderer.setRenderTarget(before);
        sceneDrawCalls=last;
        outputPass.renderToScreen=output;
        outputPass.uniforms.tDiffuse.value=texture;
        u.tDiffuse.value=diffuse;u.tDepth.value=liveDepth;
        u.uResolution.value.copy(size);
        u.uHall.value=hall;u.uFocus.value=prior;
        bright.value=liveLight;
        frame.dispose();grade.dispose();plate.dispose();depth.dispose();
      }
    },

    render(dtSec: number,interior=0,focusDistance=0,travelling=false,reading=false,conversation=""): void {
      if (disposed) return;
      if(toonGradePass){
        toonGradePass.uniforms.uHall.value=interior;
        toonGradePass.uniforms.uFocus.value=focusDistance;
      }

      const prevAutoReset = renderer.info.autoReset;
      renderer.info.autoReset = false;
      renderer.info.reset();

      try {
        // A talking portrait is painted before this pass, at its own
        // cadence. On a busy device only the defocused background may
        // reuse an earlier view. Always repaint on entry, change or exit.
        const key=reading?"book":conversation;
        const interval=currentTier==="mobile"?.102:.057;
        if(key!==plateFor||!key||!page){page=null;age=0}
        else if(!reading&&(age+=dtSec)>=interval){page=null;age%=interval}
        plateFor=key;
        if (composer&&page&&outputPass){
          outputPass.renderToScreen=true;
          outputPass.render(renderer,composer.readBuffer,page,dtSec,false);
        } else if (!composer) {
          renderer.setRenderTarget(null);
          renderer.render(scene, camera);
          sceneDrawCalls = renderer.info.render.calls;
        } else if(!travelling||!walk(dtSec)){
          composer.render(dtSec);
          // OutputPass writes directly to screen. EffectComposer swaps
          // once more after that pass in three releases that set needsSwap.
          if(key&&outputPass)page=outputPass.needsSwap?composer.writeBuffer:composer.readBuffer;
        }
      } finally {
        renderer.info.autoReset = prevAutoReset;
      }
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      renderer.domElement.removeEventListener("webglcontextlost", onCanvasContextLost);
      if (contextLostSinceLastBuild) {
        dropPipelineRefs();
      } else {
        disposePipeline();
      }
    },
  };
}
