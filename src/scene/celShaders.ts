import {apronVertex,apronDepth} from "./atelier/foldAtDoor";
import * as THREE from "three";
import {localLight} from "./localLight";
import {skyAir,skyVars,weatherLight} from "./atelier/nightDome";
import {gardenLetter} from "../rituals/gardenCarving";
import {plants} from "../rituals/gardenPress";
import {
  SWATCHES,
  type TimeOfDay,
  type WeatherType,
} from "../types/sanctuary";

export interface PainterlyAtmosphereUniforms {
  uTime: { value: number };
  uWindStrength: { value: number };
  uWalker: { value: THREE.Vector4 };
  uClimate: { value: THREE.Vector3 };
  uFrost: { value:number };
  // Spring, summer, winter. A zero vector keeps the original autumn colours.
  uSeason: { value: THREE.Vector3 };
  uShadowTint: { value: THREE.Color };
  uRimColor: { value: THREE.Color };
  uRimStrength: { value: number };
  uMistColor: { value: THREE.Color };
  uMistDensity: { value: number };
  uCelStrength: { value: number };
}

export function createSharedAtmosphereUniforms(): PainterlyAtmosphereUniforms {
  return {
    uTime: { value: 0 },
    uWindStrength: { value: 1.0 },
    uClimate: { value: new THREE.Vector3() },
    uFrost: { value:0 },
    uSeason: { value: new THREE.Vector3() },
    uWalker: { value: new THREE.Vector4(0,0,0,0) },
    uShadowTint: { value: new THREE.Color("#565e7e") },
    uRimColor: { value: new THREE.Color("#ffdca4") },
    uRimStrength: { value: 0.28 },
    uMistColor: { value: new THREE.Color("#dcd6c8") },
    uMistDensity: { value: 0.008 },
    uCelStrength: { value: 0.48 },
  };
}

export interface AtmosphereMoodPreset {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunDir: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  ambientSky: string;
  ambientGround: string;
  ambientIntensity: number;
  shadowTint: string;
  rimColor: string;
  rimStrength: number;
  mistColor: string;
  mistDensity: number;
  mountainNear: string;
  mountainFar: string;
  waterShallow: string;
  waterDeep: string;
  waterSkyTint: string;
  waterHighlight: string;
  starVisibility: number;
  nightGlow: number;
  exposure: number;
}

export function resolveAtmospherePreset(
  timeOfDay: TimeOfDay,
  weather: WeatherType,
): AtmosphereMoodPreset {
  const isSnow = weather === "snow";
  const isRain = weather === "rain";
  const isMist = weather === "mist";

  if (timeOfDay === "dawn") {
    return {
      skyTop: "#4f6b8f",
      skyMid: "#b89ca8",
      skyHorizon: "#f2cbb6",
      sunDir: [0.55, 0.28, -0.78],
      sunColor: "#ffd4a8",
      sunIntensity: isRain ? 0.95 : 1.55,
      ambientSky: "#e6cfc8",
      ambientGround: "#7e6b64",
      ambientIntensity: 0.92,
      shadowTint: "#6c6282",
      rimColor: "#ffcca0",
      rimStrength: 0.34,
      mistColor: isSnow ? "#dbe2eb" : "#e9d4c8",
      mistDensity: isMist ? 0.017 : 0.010,
      mountainNear: "#45686b",
      mountainFar: "#7f94a1",
      waterShallow: "#6ea89c",
      waterDeep: "#396d67",
      waterSkyTint: "#ecc2b4",
      waterHighlight: "#ffe6c4",
      starVisibility: 0.12,
      nightGlow: 0.42,
      exposure: 1.05,
    };
  }
  if (timeOfDay === "dusk") {
    return {
      skyTop: "#2c2f56",
      skyMid: "#875773",
      skyHorizon: "#eb9665",
      sunDir: [-0.62, 0.24, -0.75],
      sunColor: "#ffaa6b",
      sunIntensity: isRain ? 0.95 : 1.55,
      ambientSky: "#b8889e",
      ambientGround: "#664c59",
      ambientIntensity: 1.05,
      shadowTint: "#63517a",
      rimColor: "#ffb875",
      rimStrength: 0.46,
      mistColor: isSnow ? "#9499b0" : "#b38484",
      mistDensity: isMist ? 0.015 : 0.0085,
      mountainNear: "#454c66",
      mountainFar: "#786982",
      waterShallow: "#568587",
      waterDeep: "#2c4f5c",
      waterSkyTint: "#de9173",
      waterHighlight: "#ffd794",
      starVisibility: 0.35,
      nightGlow: 0.85,
      exposure: 1.06,
    };
  }
  if (timeOfDay === "night") {
    return {
      skyTop: "#111b36",
      skyMid: "#243763",
      skyHorizon: "#3c5482",
      sunDir: [0.38, 0.54, -0.75],
      sunColor: "#bcd4ff",
      sunIntensity: 1.12,
      ambientSky: "#748fd4",
      ambientGround: "#483a54",
      ambientIntensity: 1.18,
      shadowTint: "#4a5c8a",
      rimColor: "#a2c3ff",
      rimStrength: 0.42,
      mistColor: "#33476b",
      mistDensity: isMist ? 0.013 : 0.0065,
      mountainNear: "#263c59",
      mountainFar: "#3d577a",
      waterShallow: "#3c7280",
      waterDeep: "#1c384d",
      waterSkyTint: "#6482b5",
      waterHighlight: "#e3eeff",
      starVisibility: isRain ? 0.3 : 0.95,
      nightGlow: 1.0,
      exposure: 1.1,
    };
  }
  // Noon (default: 午晴丹青)
  return {
    skyTop: isSnow ? "#6e8198" : isRain ? "#758999" : "#286ca1",
    skyMid: isSnow ? "#b4c4d3" : isRain ? "#a4b3bd" : "#7ec2dc",
    skyHorizon: isSnow ? "#e8eef2" : isRain ? "#c3ccd0" : "#fff1ce",
    sunDir: [0.81, 0.68, 0.26],
    sunColor: isSnow?"#f2f6ff":isRain ? "#dfe7eb" : "#fff5de",
    sunIntensity: isRain ? 1.05 : isSnow ? .979 : 2.36,
    ambientSky: isSnow?"#d5e2ef":isRain ? "#b5c4cc" : "#dcefff",
    ambientGround: "#b1b4bf",
    ambientIntensity: isRain ? 1.08 : 1.61,
    shadowTint: isRain ? "#5a6b7a" : "#56687f",
    rimColor: isSnow ? "#f2f8ff" : "#ffe6b3",
    rimStrength: isRain ? 0.12 : 0.17,
    mistColor: isSnow ? "#e3ecf2" : isRain ? "#bac6cc" : "#f5dfc1",
    mistDensity: isMist ? 0.016 : isSnow?.0143:isRain ? 0.012 : 0.0059,
    mountainNear: isSnow ? "#5b7685" : "#3a6b65",
    mountainFar: isSnow ? "#96adb8" : "#7ca89d",
    waterShallow: isRain ? "#628d88" : "#72b8a8",
    waterDeep: isRain ? "#365f5b" : "#387b70",
    waterSkyTint: isSnow?"#c1d3de":isRain ? "#aebec7" : "#a9d6d8",
    waterHighlight: "#faf0cc",
    starVisibility: 0.0,
    nightGlow: 0.05,
    exposure: 1.05,
  };
}

// ============================================================================
// Procedural Canvas2D Architectural & Botanical Textures (Zero External Assets)
// ============================================================================

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function makeSeededRand(initialSeed: number): () => number {
  let seed = initialSeed % 2147483647;
  if (seed <= 0) seed += 2147483646;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isSrgb: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// A tileable field shared by the fired bricks and carved column feet.
// Independent grains keep the sheen from copying the mineral pattern.
export function createJinzhuanFloorTexture(): THREE.CanvasTexture {
  const size=512;
  const [canvas,ctx]=makeCanvas(size,size);
  const bytes=ctx.createImageData(size,size);
  const seed=makeSeededRand(72357);
  const fog=new Float32Array(size*size);
  const dust=new Float32Array(size*size);
  const polish=new Float32Array(size*size);
  function drift(f:Float32Array,w:number,h:number,amount:number){
    const values=Float32Array.from({length:w*h},()=>amount*(seed()-.5));
    const u=new Float32Array(size),x0=new Uint16Array(size),x1=new Uint16Array(size);
    for(let i=0;i<size;i++){
      const x=w*i/size,frac=x%1;
      x0[i]=Math.floor(x); x1[i]=(x0[i]+1)%w;
      u[i]=frac*frac*(3-2*frac);
    }
    for(let j=0;j<size;j++){
      const y=h*j/size,frac=y%1,t=frac*frac*(3-2*frac);
      const a=w*Math.floor(y),b=w*((Math.floor(y)+1)%h);
      for(let i=0;i<size;i++){
        const s=u[i];
        f[j*size+i]+=(1-t)*((1-s)*values[a+x0[i]]+s*values[a+x1[i]])
          +t*((1-s)*values[b+x0[i]]+s*values[b+x1[i]]);
      }
    }
  }
  drift(fog,5,4,126);drift(fog,9,13,91);drift(fog,28,21,67);drift(fog,40,52,48);
  drift(dust,47,83,128);drift(dust,135,187,78);
  drift(polish,6,6,102);drift(polish,48,13,93);drift(polish,119,15,51);drift(polish,220,122,57);
  const a=bytes.data;
  for(let i=0;i<fog.length;i++){
    const grain=seed()-.5;
    a[i*4]=128+fog[i]+grain*23;
    a[i*4+1]=128+polish[i]+grain*48;
    a[i*4+2]=128+dust[i]+grain*104+(seed()<.0028?133:0);
    a[i*4+3]=255;
  }
  ctx.putImageData(bytes,0,0);
  return finalizeTexture(canvas,false);
}

export function createImperialCarpetTexture(): THREE.CanvasTexture {
  const [cMap, ctx] = makeCanvas(512, 1536);
  const ochre="#c58b47", cream="#f1c67e", pine="#28504b", dark="#47111a";
  ctx.fillStyle=dark;
  ctx.fillRect(0,0,512,1536);
  ctx.lineJoin="round";
  ctx.lineCap="round";
  const frame=(margin:number,color:string) => {
    ctx.fillStyle=color;
    ctx.fillRect(margin,margin,512-margin*2,1536-margin*2);
  };
  frame(4,ochre);frame(8,"#521212");frame(13,cream);frame(14,pine);
  frame(52,ochre);frame(56,dark);frame(64,ochre);frame(66,"#891b23");
  const line=(d:string,pen:string,width:number,fill?:string)=>{
    const path=new Path2D(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(path);}
    ctx.lineWidth=width;ctx.strokeStyle=pen;ctx.stroke(path);
  };
  function rosette(x:number,y:number,r:number,col:string,decorated:boolean) {
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    for(let i=0;i<8;i++) {
      line("M0 -.08 Q-.33 -.43 0 -.95 Q.33 -.43 0 -.08Z",col,.031,decorated?dark:undefined);
      if(decorated){
        line("M0 -.24 Q-.16 -.49 0 -.78 Q.16 -.49 0 -.24Z",ochre,.023,pine);
        line("M0 -.26 Q.09 -.38 0 -.63 Q-.09 -.38 0 -.26Z",cream,.015,ochre);
        line("M.1 -.39 Q.33 -.85 .42 -.72 Q.55 -.56 .32 -.58",ochre,.018);
      }
      ctx.rotate(Math.PI/4);
    }
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,.139,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  // Silk braid along both sides. Small repeating blossoms should remain
  // legible in the foreshortened portion between the pilgrim and the altar.
  for(const x of [33,479])for(let i=0;i<34;i++) {
    const y=42+i*44;
    rosette(x,y,18,i%2?ochre:cream,false);
    if(i<33)rosette(x,y+22,6,"#d7743e",false);
  }
  for(let i=0;i<9;i++)for(const y of [33,1503])rosette(79+i*44,y,17,ochre,false);
  for(let j=0;j<17;j++)for(let i=0;i<4;i++){
    const x=130+i*84, y=96+j*84;
    rosette(x,y,30,"#b04a34",false);
    if(i<3)rosette(x+42,y+42,13,"#b85c39",false);
  }
  for(const y of [268,768,1268]) {
    ctx.save();
    ctx.translate(256,y);
    for(let j=0;j<12;j++){
      line("M-38 -130 Q-38 -152 -17 -155 Q-6 -156 0 -173 Q6 -156 17 -155 Q38 -152 38 -130",ochre,2.3,dark);
      rosette(0,-148,13,cream,false);
      ctx.rotate(Math.PI/6);
    }
    for(const [size,color] of [[139,cream],[137,dark],[132,ochre],[127,pine],[111,ochre],[108,"#79212a"]] as const) {
      ctx.fillStyle=color;
      ctx.beginPath();ctx.arc(0,0,size,0,Math.PI*2);ctx.fill();
    }
    for(let j=0;j<32;j++) {
      ctx.rotate(Math.PI/16);
      line("M-12 -118 Q-1 -130 12 -118 Q0 -106 -12 -118Z",ochre,1.7);
    }
    rosette(0,0,108,cream,true);
    ctx.restore();
  }
  // Lay down dye and highlights in the direction of the pile. Two
  // translucent masks can darken and brighten the existing embroidery
  // without reading any full-size texture back from the graphics device.
  const [layer,pen]=makeCanvas(512,1536);
  const darks=pen.createImageData(512,1536),lights=pen.createImageData(512,1536);
  const random=makeSeededRand(5643);
  for(let j=0;j<1536;j++)for(let i=0;i<512;i++){
    const t=(j*512+i)*4+3;
    const gain=-.21+random()*.21+.047*((i+j)%2)+.047*Math.sin(Math.sin(i*.33)+j*.23);
    if(gain>0)lights.data[t]=255*gain;
    else darks.data[t]=-255*gain;
  }
  pen.putImageData(darks,0,0);
  ctx.drawImage(layer,0,0);
  pen.putImageData(lights,0,0);
  pen.globalCompositeOperation="source-in";
  pen.drawImage(cMap,0,0);
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  ctx.drawImage(layer,0,0);
  ctx.restore();
  return finalizeTexture(cMap,true);
}

export function createWoodfishTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);
  const rand = makeSeededRand(947);

  // Satin camphor/rosewood base gradient (#7e3520 -> #a85534)
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, "#7e3520");
  bg.addColorStop(0.28, "#9c4b2c");
  bg.addColorStop(0.54, "#a85534");
  bg.addColorStop(0.8, "#8c3d24");
  bg.addColorStop(1, "#6b2917");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#8a8a8a";
  bCtx.fillRect(0, 0, size, size);
  // Roughness calibrated around 0.52 (133/255) for carved satin wood, NOT glossy plastic
  rCtx.fillStyle = "#858585";
  rCtx.fillRect(0, 0, size, size);

  // Organic woodgrain streaks
  for (let y = 0; y < size; y += 3) {
    const wv = Math.sin(y * 0.045) * 10;
    ctx.strokeStyle =
      rand() > 0.45 ? "rgba(74, 24, 12, 0.22)" : "rgba(196, 118, 76, 0.16)";
    ctx.lineWidth = 1.2 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.35, y + wv, size * 0.7, y - wv, size, y);
    ctx.stroke();

    bCtx.strokeStyle = rand() > 0.5 ? "rgba(116, 116, 116, 0.32)" : "rgba(156, 156, 156, 0.28)";
    bCtx.lineWidth = 1.4;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.bezierCurveTo(size * 0.35, y + wv, size * 0.7, y - wv, size, y);
    bCtx.stroke();
  }

  // Carved cloud-scroll collar bands (top & bottom regions)
  for (const bandY of [76, size - 76]) {
    ctx.strokeStyle = "#d49b56";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, bandY);
    ctx.lineTo(size, bandY);
    ctx.stroke();

    bCtx.strokeStyle = "#dedede";
    bCtx.lineWidth = 4;
    bCtx.beginPath();
    bCtx.moveTo(0, bandY);
    bCtx.lineTo(size, bandY);
    bCtx.stroke();

    for (let x = 24; x < size; x += 48) {
      ctx.strokeStyle = "rgba(224, 168, 96, 0.65)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, bandY + (bandY < 256 ? 18 : -18), 14, 0, Math.PI * 1.35);
      ctx.stroke();

      bCtx.strokeStyle = "#c8c8c8";
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      bCtx.arc(x, bandY + (bandY < 256 ? 18 : -18), 14, 0, Math.PI * 1.35);
      bCtx.stroke();
    }
  }

  // Incised fish-scale arcs (魚鱗紋) across body center
  const cols = 10;
  const rows = 8;
  const dx = size / cols;
  const dy = (size - 210) / rows;
  for (let r = 0; r < rows; r += 1) {
    const ox = (r % 2) * (dx * 0.5);
    const sy = 112 + r * dy;
    for (let c = -1; c <= cols; c += 1) {
      const sx = c * dx + ox;
      // Dark carved recess groove + warm bevel highlight
      ctx.strokeStyle = "rgba(62, 20, 10, 0.55)";
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(sx, sy, dx * 0.52, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();

      ctx.strokeStyle = "rgba(208, 128, 80, 0.38)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy - 2, dx * 0.50, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();

      bCtx.strokeStyle = "#4c4c4c";
      bCtx.lineWidth = 3.6;
      bCtx.beginPath();
      bCtx.arc(sx, sy, dx * 0.52, 0.14 * Math.PI, 0.86 * Math.PI);
      bCtx.stroke();

      rCtx.strokeStyle = "#aeaeae";
      rCtx.lineWidth = 3.2;
      rCtx.beginPath();
      rCtx.arc(sx, sy, dx * 0.52, 0.14 * Math.PI, 0.86 * Math.PI);
      rCtx.stroke();
    }
  }

  return {
    map: finalizeTexture(cMap, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
    roughnessMap: finalizeTexture(cRough, false, 1, 1),
  };
}

export function createSteleInscriptionTexture(): THREE.CanvasTexture {
  // Each face is one of the gardener's original drawings. The world
  // guide tells the story of the real four-script monument separately.
  const w=512,h=940;
  const [canvas,c]=makeCanvas(2*w,2*h);
  c.fillStyle="#272c31";c.fillRect(0,0,canvas.width,canvas.height);
  const tex=finalizeTexture(canvas,true);
  tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const rand=makeSeededRand(911);
  for(const [i,k] of plants.entries()){
    c.save();c.translate((i%2)*w,Math.floor(i/2)*h);
    const light=c.createLinearGradient(0,0,400,940);
    light.addColorStop(0,"#191a1e");light.addColorStop(.29,"#46525a");
    light.addColorStop(.61,"#31393e");light.addColorStop(1,"#1b1b21");
    c.fillStyle=light;c.fillRect(0,0,w,h);
    c.beginPath();c.rect(0,0,w,h);c.clip();
    for(let j=0;j<530;j++){
      c.fillStyle=rand()>.5?"#ddc7a008":"#141f270e";
      c.beginPath();c.arc(rand()*w,rand()*h,2+rand()*13,0,Math.PI*2);c.fill();
    }
    gardenLetter(c,k,10,7,492,920,"#0d0d15");
    gardenLetter(c,k,8,10,492,920,"#ffe5a4");
    // Polished flecks cross the incised strokes as well as the stone.
    for(let j=0;j<5800;j++){
      c.fillStyle=rand()>.39?"#ebd0a638":"#16171f73";
      c.fillRect(rand()*w,rand()*h,1+rand()*1.8,1.01);
    }
    c.restore();
  }
  tex.needsUpdate=true;
  return tex;
}

export function createSoftRadialTexture(
  innerColor = "rgba(255, 224, 148, 1)",
  midColor = "rgba(245, 185, 82, 0.35)",
  outerColor = "rgba(245, 185, 82, 0)",
  size = 128,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.45, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// Custom GLSL Materials & Shaders (r187 Tonemapping + Colorspace Safe!)
// ============================================================================

export function createSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color("#286ca1") },
      uMidColor: { value: new THREE.Color("#7ec2dc") },
      uHorizonColor: { value: new THREE.Color("#fff1ce") },
      uSunDir: { value: new THREE.Vector3(0.42, 0.78, 0.46).normalize() },
      uSunColor: { value: new THREE.Color("#fff5de") },
      uStarVis: { value: 0 },
      uOvercast: { value: 0 },
      ...skyAir(),
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = wp.xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uStarVis;
      uniform float uOvercast;
      ${skyVars}
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float cloudNoise(vec2 uv) {
        vec2 i = floor(uv), f = fract(uv);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      float cloudField(vec2 uv) {
        float f = 0.;
        float a = .54;
        for(int i=0;i<5;i++){
          f+=cloudNoise(uv)*a;
          uv = mat2(1.63,-1.24,1.24,1.63)*uv + vec2(6.,7.);
          a*=.5;
        }
        return f;
      }
      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(.0, .23, h));
        col = mix(col, uTopColor, smoothstep(.15, .65, h));
        // Two wind layers projected onto the sky, wispy edges and gilded rims.
        float coverage=0.;
        if(h>.012){
          vec2 p = dir.xz * vec2(1.26,2.1) / (h+.14);
          p.x += uTime*.009;
          float n = cloudField(p*1.63+vec2(4.3,.3));
          coverage = smoothstep(.53-.258*uOvercast,.76,n)*smoothstep(.012,.155,h);
          vec3 silk = mix(uMidColor, uHorizonColor, .52) + uSunColor*.17;
          silk = mix(silk, uSunColor, .57*smoothstep(.54,.63,n));
          vec3 clouds=mix(uMidColor,uHorizonColor,.563)*(.578+.671*n);
          col = mix(col,mix(silk,clouds,uOvercast),coverage*(.83-.71*uStarVis));
          float strand = smoothstep(.53,.8,cloudField(p*vec2(.7,3.)+vec2(uTime*.014,1.)));
          col = mix(col,uSunColor,strand*.11*smoothstep(.02,.26,h)*(1.-uStarVis)*(1.-uOvercast));
        }

        ${weatherLight}

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createDistantMountainsMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uNearColor: { value: new THREE.Color("#3a6b65") },
      uFarColor: { value: new THREE.Color("#7ca89d") },
      uMistColor: { value: new THREE.Color("#f5dfc1") },
      uGoldTint: { value: new THREE.Color("#ffe5ad") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uNearColor;
      uniform vec3 uFarColor;
      uniform vec3 uMistColor;
      uniform vec3 uGoldTint;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float ridge(float x, float layers, float phase) {
        return sin(x*layers+phase)*.334 + sin(x*layers*3.+phase*1.757)*.271
             + sin(x*layers*7.-phase*3.41)*.153 + sin(x*layers*17.+phase)*.081
             + sin(x*layers*39.-phase)*.04 + sin(x*layers*85.+phase)*.02;
      }
      float feather(float ridge,float y,float e){
        float width=max(e,min(.013,fwidth(ridge-y)*.659));
        return 1.-smoothstep(ridge-width,ridge+width,y);
      }
      vec3 slope(vec3 tint,float x,float y,float summit,float drape,float fog){
        float face=x-.023*y+.009*sin(x*62.+7.36*y);
        float tinting=.92+.068*sin(face*192.)+.047*sin(face*434.+2.43)+.024*sin(face*1149.);
        float ribs=.18+abs(sin(face*84.3-.334*y));
        float high=clamp(1.-(summit-y)*1.973,.0,1.);
        vec3 colour=tint*(tinting+.077*ribs+.11*high);
        float thread=.5+.5*sin(x*33.-uTime*.014+3.*drape);
        float white=exp(-3.05*max(0.,y-(drape+.041*thread)));
        float crest=exp(-263.*abs(summit-y-.003));
        float golden=clamp(dot(uMistColor,vec3(.72,.15,.13)),.024,1.);
        colour+=uGoldTint*crest*golden*.187;
        return mix(colour,uMistColor,clamp(fog*(.73*white+.233*(1.-high)),.0,.86));
      }
      void main() {
        float x = vUv.x*6.28318531;
        float y = vUv.y;
        // At the north end of the precinct the valley opens towards the
        // skyline. The profile closes at an integer number of turns.
        float valley=smoothstep(.37,.96,-cos(x));
        float farLine=.318+.177*ridge(x,7.,.321);
        float midLine=.244+.151*ridge(x,11.,1.924);
        float nearLine=.152+.094*ridge(x,13.,2.08);
        float brush=smoothstep(-.61,.531,ridge(x,17.,3.18));
        float peak=sin(21.*x+.128);
        farLine+=valley*(.294+.091*peak+.073*brush);
        midLine+=valley*(.259+.089*cos(12.*x-.813)+.049*brush);
        nearLine+=valley*(.156+.079*sin(19.*x-.88));
        float aFar=feather(farLine,y,.0023);
        float aMid=feather(midLine,y,.0023);
        float aNear=feather(nearLine,y,.0014);
        float alpha = max(aFar, max(aMid, aNear));
        if(alpha<.007)discard;
        vec3 col=slope(uFarColor,x,y,farLine,.187+.201*valley,.956);
        col=mix(col,slope(mix(uFarColor,uNearColor,.641),x,y,midLine,.082+.165*valley,.836),aMid);
        col=mix(col,slope(uNearColor,x,y,nearLine,.054+.072*valley,.684),aNear);
        float vapour=.5+.5*sin(26.*x+7.16*sin(x*8.)-uTime*.091);
        float height=abs(y-.147-.08*valley-.045*sin(11.*x+uTime*.039));
        col=mix(col,uMistColor,exp(-41.*height)*(.04+.4*vapour));
        gl_FragColor = vec4(col, alpha * smoothstep(0.0, 0.08, y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export const MAX_WATER_RIPPLES = 36;

// One water surface from the willow cove to the eastern steps. Stones, fish
// and shadows are beneath this translucent film. Only the short viewing
// distance at the west terrace warrants a second, mirrored scene pass.
export function createJadeRiverMaterial(
  sharedRipples?: THREE.Vector4[],
  garden?: Pick<PainterlyAtmosphereUniforms,"uSeason"|"uFrost">,
): THREE.ShaderMaterial {
  const rippleVecs =
    sharedRipples ??
    Array.from({ length: MAX_WATER_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));

  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMirror: {value:null}, uMirrorMatrix:{value:new THREE.Matrix4()}, uReflect:{value:0},
      uShallowColor: { value: new THREE.Color("#6bb1a1") },
      uDeepColor: { value: new THREE.Color("#295c54") },
      uSkyTint: { value: new THREE.Color("#a9d6d8") },
      uHighlightColor: { value: new THREE.Color("#ffe7a3") },
      uRipples: { value: rippleVecs },
      season: garden?.uSeason ?? {value:new THREE.Vector3()},
      iceCover: garden?.uFrost ?? {value:0},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float apronDepth;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
        ${apronVertex}
      }
    `,
    fragmentShader: /* glsl */ `
      varying float apronDepth;
      uniform float uTime;
      uniform sampler2D uMirror;
      uniform float uReflect;
      uniform mat4 uMirrorMatrix;
      uniform vec3 uShallowColor;
      uniform vec3 season;
      uniform float iceCover;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyTint;
      uniform vec3 uHighlightColor;
      uniform vec4 uRipples[${MAX_WATER_RIPPLES}];
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float grain(vec2 p) {
        return fract(sin(dot(p,vec2(29.91,78.32)))*43883.241);
      }
      float surface(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),mix(grain(i+vec2(0.,1.)),grain(i+vec2(1.)),f.x),f.y);
      }
      // Unlike reflections, the opaque skin at the margins stays anchored
      // to the masonry. Pairs of nearest cell distances trace hairline cracks.
      float fracture(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        float first=9.,second=9.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
          vec2 cell=vec2(float(x),float(y));
          vec2 k=i+cell;
          vec2 seed=fract(sin(vec2(dot(k,vec2(71.92,16.573)),dot(k,vec2(39.19,92.34))))*2231.77);
          vec2 d=cell+.19+.62*seed-f;
          float d2=dot(d,d);
          second=min(second,max(first,d2));
          first=min(first,d2);
        }
        return max(0.,sqrt(second)-sqrt(first));
      }
      void winterBank(vec2 p, float bank, float basin, float grazing, float sun, inout vec3 col, inout float alpha){
        col=mix(col,col.bgr*vec3(.877,1.088,1.637)+vec3(.008,.028,.064)*sun,.238);
        // Amber trails from the three tuned lamps, distorted by the current.
        vec2 d=p-vec2(6.75,17.);
        if(abs(d.x)<1.33&&abs(d.y)<2.06){
          float row=clamp(floor(d.y/1.088+.5),-1.,1.);
          d-=vec2(row==0.?.19:-.07,row*1.088);
          d.x+=.174*sin(d.y*39.+.571*sin(d.y*8.)+uTime*2.41)*sin(d.y*8.-uTime*.68);
          float lamp=exp(-dot(d*d,vec2(7.5,12.31)));
          col+=vec3(.971,.48,.077)*lamp*(.261+.334*grazing);
          alpha+=.129*lamp;
        }
        if(bank>2.46)return;
        float pack=surface(.856*p);
        float flake=surface(p*3.47);
        float grainy=surface(p*15.391);
        float lip=.429+1.052*pack+.472*flake+.218*grainy+.141*sin(p.x*3.17);
        float stop=smoothstep(1.746,2.673,basin);
        lip*=mix(.287,1.088,iceCover)*(.24+.76*stop);
        float edge=bank-lip;
        if(edge>.137)return;
        float solid=1.-smoothstep(-.032,.028,edge);
        float rim=1.-smoothstep(.0,.091,abs(edge));
        float distanceToEye=length(cameraPosition.xz-p);
        float AA=clamp(.004+.0031*distanceToEye,.006,.107);
        float line=fracture(p*vec2(1.292,1.636)+vec2(.073*flake,.083*grainy));
        float crack=(1.-smoothstep(.003,.012+AA,line))*min(1.,.026/AA)*smoothstep(.13,.637,flake);
        float rime=smoothstep(.441,.899,pack*.48+.597*grainy-.174*edge);
        vec3 blue=mix(vec3(.092,.293,.407),vec3(.484,.753,.862),.249+.632*flake);
        blue=mix(blue,vec3(.894,.949,.963),rime*iceCover);
        blue+=vec3(.279,.353,.36)*(crack+.543*rim);
        blue*=mix(vec3(.131,.192,.343),vec3(.821,.93,1.),sun);
        blue*=.841+.202*grainy;
        col=mix(col,blue,.829*solid+.166*rim);
        alpha=mix(alpha,.746+.221*rime,.883*solid);
      }
      void main() {
        vec2 p=vWorldPos.xz;
        vec2 within=p-vec2(-20.5,15.8);
        float distanceToBowl=length(within);
        float bank=min(vUv.y,1.-vUv.y)*11.;
        float sunlight=smoothstep(.058,.307,uShallowColor.g);
        vec2 wind=vec2(.135,-.108)*uTime;
        float broad=surface(p*vec2(.942,1.23)+wind);
        float dimple=surface(p*vec2(3.12,8.75)-wind*1.664+1.817*broad);
        vec2 chop=vec2(1.707*p.x+1.219*p.y,p.y*27.-.712*p.x);
        float fold=sin(chop.y+chop.x*.349+4.31*broad+2.18*dimple+uTime*1.674);
        float micro=surface(p*vec2(19.,41.)+wind*2.757+fold);
        vec2 slope=vec2(dimple-.5+.128*fold,broad-.5+.176*fold+.241*(micro-.5));
        float contact=0.,shine=0.;
        // The same displacement bends a lamp reflection and makes a wave
        // bright on the up-slope and dark on the back.
        for(int i=0;i<${MAX_WATER_RIPPLES};i++){
          vec4 rp=uRipples[i];
          if(rp.z>0.&&rp.z<1.){
            vec2 offset=p-rp.xy;
            float sep=length(offset);
            float age=sqrt(rp.z);
            float travel=age*(.861+rp.w*1.076);
            float gap=sep-travel;
            if(gap>-.69&&gap<.182){
              float envelope=smoothstep(-.692,-.073,gap)*(1.-smoothstep(-.05,.17,gap));
              float amount=(1.-rp.z)*envelope*rp.w;
              float pulse=sin(gap*36.+.891*dimple);
              slope+=amount*(offset/(sep+.008))*pulse;
              contact+=amount*max(-pulse,0.);
              shine+=amount*smoothstep(.0,1.,pulse);
            }
          }
        }
        vec3 eye=normalize(cameraPosition-vWorldPos);
        vec3 N=normalize(vec3(slope.x*.24,1.,slope.y*.185));
        float angle=clamp(dot(eye,N),0.,1.);
        float grazing=pow(1.-angle,3.);
        float ripple=.29*dimple+.25*broad+.079*fold;
        float shoal=1.-smoothstep(.13,3.87,bank+.39*broad-.167);
        vec3 jade=mix(uDeepColor*vec3(.439,.648,.906),uShallowColor*vec3(.521,.742,.778),.113+shoal*.589+.28*ripple);
        vec3 reflected=mix(uSkyTint*(.83+.13*micro),uDeepColor,clamp(.491-.423*grazing+.32*dimple,0.,1.));
        if(uReflect>.5){
          vec4 pr=uMirrorMatrix*vec4(vWorldPos,1.);
          vec2 st=.5+.5*pr.xy/pr.w+slope*vec2(.032,.044);
          vec3 painted=min(texture2D(uMirror,clamp(st,.002,.998)).rgb,vec3(1.447));
          reflected=mix(reflected,painted*vec3(.92,1.014,1.109),.941);
        }
        float base=1.-smoothstep(1.05,1.762,distanceToBowl+.079*fold);
        float glint=smoothstep(.65,.979,dimple)*smoothstep(.64,.985,micro)*smoothstep(.17,.941,fold);
        float satin=smoothstep(.25,.87,fold)*smoothstep(.37,.945,broad)*smoothstep(.23,.943,dimple);
        float shiver=sin(43.*distanceToBowl-uTime*1.71+2.72*dimple);
        float wavelet=smoothstep(.893,.996,shiver)*(1.-smoothstep(1.23,2.13,distanceToBowl));
        float lustre=.213+.19*sunlight+.547*grazing+.12*ripple;
        vec3 col=mix(jade,reflected,min(.922,lustre));
        col*=.834+.241*ripple+.046*fold;
        col*=1.-.486*base-.419*(1.-smoothstep(.0,.628,bank));
        col*=1.-min(.49,.571*contact);
        col+=uHighlightColor*(.127*satin+1.8*glint+.196*wavelet+.745*min(1.,shine))*(.28+.72*sunlight);
        // Preserve scale markings viewed from above. Glancing rays hide
        // the bed, as do thin white ridges on an expanding wake.
        float alpha=clamp(.302+.065*ripple+.632*grazing+.166*base+.32*shine+.27*glint,.26,.958);
        if(season.z>.5)winterBank(p,bank,distanceToBowl,grazing,sunlight,col,alpha);
        ${apronDepth}
        gl_FragColor=vec4(col,min(1.,alpha));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export interface PainterlyMaterialOptions {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture;
  bumpMap?: THREE.Texture;
  bumpScale?: number;
  roughnessMap?: THREE.Texture;
  emissive?: THREE.ColorRepresentation;
  emissiveMap?: THREE.Texture;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  alphaTest?: number;
  side?: THREE.Side;
  depthWrite?: boolean;
  vertexColors?: boolean;
  atmosphere?: PainterlyAtmosphereUniforms;
  celStrength?: number;
  rimScale?: number;
  worldNoiseStrength?: number;
  worldNoiseScale?: number;
  softShadowFloor?: boolean;
}

function buildPainterlyStandardMaterial(
  opts: PainterlyMaterialOptions,
  windSwayAmp: number,
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0xffffff,
    map: opts.map ?? null,
    bumpMap: opts.bumpMap ?? null,
    bumpScale: opts.bumpScale ?? 0.03,
    roughnessMap: opts.roughnessMap ?? null,
    emissive: opts.emissive ?? 0x000000,
    emissiveMap: opts.emissiveMap ?? null,
    emissiveIntensity: opts.emissiveIntensity ?? 1.0,
    roughness: opts.roughness ?? 0.74,
    metalness: opts.metalness ?? 0.04,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
    alphaTest: opts.alphaTest ?? 0,
    side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? true,
    vertexColors: opts.vertexColors ?? false,
    flatShading: false,
  });

  const atm = opts.atmosphere;
  const hasWind = windSwayAmp > 0.0001;
  if (!atm && !hasWind) return mat;

  const celStrength = opts.celStrength ?? 1.0;
  const rimScale = opts.rimScale ?? 1.0;
  const worldNoiseStrength = opts.worldNoiseStrength ?? (opts.map ? 0.06 : 0.03);
  const worldNoiseScale = opts.worldNoiseScale ?? 0.16;
  const softShadowFloor = Boolean(opts.softShadowFloor);

  // Reuse shaders across wood, stone, robes and different trees. Only
  // changes to the shader source need a new linked program. Keep each
  // material's paint and sway values with its own uniforms.
  const grain = worldNoiseStrength > .001;
  const paint = new THREE.Vector4(
    Number(celStrength.toFixed(2)), Number(rimScale.toFixed(2)),
    Number(worldNoiseStrength.toFixed(4)), Number(worldNoiseScale.toFixed(4)),
  );
  mat.customProgramCacheKey = () =>
    `yonghe-painterly-${!!atm}-wind${hasWind}-grain${grain}-ssf${softShadowFloor}`;

  mat.onBeforeCompile = (shader) => {
    localLight(shader);
    shader.uniforms.uTime = atm ? atm.uTime : { value: 0 };
    shader.uniforms.uWindStrength = atm ? atm.uWindStrength : { value: 1.0 };

    if (atm) {
      shader.uniforms.uShadowTint = atm.uShadowTint;
      shader.uniforms.uRimColor = atm.uRimColor;
      shader.uniforms.uRimStrength = atm.uRimStrength;
      shader.uniforms.uMistColor = atm.uMistColor;
      shader.uniforms.uMistDensity = atm.uMistDensity;
      shader.uniforms.uCelStrength = atm.uCelStrength;
      shader.uniforms.uPaint = { value: paint };
    }

    if (hasWind) {
      shader.uniforms.uBend = { value: Number(windSwayAmp.toFixed(4)) };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
uniform float uTime;
uniform float uBend;
uniform float uWindStrength;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
{
  vec4 swWp = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    swWp = instanceMatrix * swWp;
  #endif
  swWp = modelMatrix * swWp;
  float swayWeight = clamp(transformed.y * 0.45 + 0.35, 0.0, 1.25);
  float windWave = sin(uTime * 1.45 + swWp.x * 0.35 + swWp.z * 0.30)
                 + 0.40 * cos(uTime * 2.25 + swWp.x * 0.72 - swWp.z * 0.58);
  float swayOffset = windWave * swayWeight * uBend * uWindStrength;
  transformed.x += swayOffset;
  transformed.z += swayOffset * 0.55;
}`,
        );
    }

    if (!atm) return;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vPainterlyWorldPos;
varying float vPainterlyViewDist;`,
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
vec4 pWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  pWp = instanceMatrix * pWp;
#endif
pWp = modelMatrix * pWp;
vPainterlyWorldPos = pWp.xyz;
vPainterlyViewDist = length( mvPosition.xyz );`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform vec3 uShadowTint;
uniform vec3 uRimColor;
uniform float uRimStrength;
uniform vec3 uMistColor;
uniform float uMistDensity;
uniform float uCelStrength;
uniform vec4 uPaint;
varying vec3 vPainterlyWorldPos;
varying float vPainterlyViewDist;

float pHash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float pNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(pHash2(i), pHash2(i + vec2(1.0, 0.0)), u.x),
    mix(pHash2(i + vec2(0.0, 1.0)), pHash2(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
${
  grain
    ? `{
  vec2 wnCoord = vPainterlyWorldPos.xz * uPaint.w + vec2(vPainterlyWorldPos.y * 0.07);
  float wn1 = pNoise2(wnCoord);
  float wn2 = pNoise2(wnCoord * 2.35 + vec2(4.7, 9.2));
  float wn = wn1 * 0.65 + wn2 * 0.35;
  diffuseColor.rgb *= mix(1.0 - uPaint.z, 1.0 + uPaint.z, wn);
}`
    : ""
}`,
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
{
  float dLuma = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
  ${
    softShadowFloor
      ? `float ramp = mix(0.46, 0.74, smoothstep(0.04, 0.34, dLuma))
             + 0.30 * smoothstep(0.38, 0.78, dLuma);
  float targetScale = mix(1.0, min(ramp / max(dLuma, 0.001), 1.75), smoothstep(.012,.13,dLuma));
  vec3 rampedDirect = reflectedLight.directDiffuse * mix(1.0, targetScale, uCelStrength * uPaint.x);
  float shadowMask = 1.0 - smoothstep(0.04, 0.38, dLuma);
  reflectedLight.directDiffuse = rampedDirect;
  vec3 balancedShadowTint = max(uShadowTint * 2.35, vec3(0.50, 0.48, 0.54));
  reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, reflectedLight.indirectDiffuse * balancedShadowTint, shadowMask * 0.16);`
      : `float ramp = mix(0.26, 0.62, smoothstep(0.05, 0.34, dLuma))
             + 0.42 * smoothstep(0.38, 0.78, dLuma);
  float targetScale = mix(1.0, min(ramp / max(dLuma, 0.001), 1.75), smoothstep(.012,.13,dLuma));
  vec3 rampedDirect = reflectedLight.directDiffuse * mix(1.0, targetScale, uCelStrength * uPaint.x);
  float shadowMask = 1.0 - smoothstep(0.04, 0.38, dLuma);
  reflectedLight.directDiffuse = rampedDirect;
  vec3 balancedShadowTint = max(uShadowTint * 2.25, vec3(0.42, 0.42, 0.50));
  reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, reflectedLight.indirectDiffuse * balancedShadowTint, shadowMask * 0.30);`
  }
  float fresnelRim = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0);
  reflectedLight.indirectDiffuse += uRimColor * fresnelRim * uRimStrength * uPaint.y;
}`,
      )
      .replace(
        "#include <opaque_fragment>",
        `{
  float heightFactor = exp(-max(0.0, vPainterlyWorldPos.y) * 0.14);
  float distMist = 1.0 - exp(-max(0.0,vPainterlyViewDist-13.) * uMistDensity);
  float mistAmt = clamp(distMist * (0.52 + 0.48 * heightFactor), 0.0, 0.58);
  outgoingLight = mix(outgoingLight, uMistColor, mistAmt);
}
#include <opaque_fragment>`,
      );
  };

  return mat;
}

/**
 * Smooth cel-painterly MeshStandardMaterial (NEVER flatShading: true!).
 * Adds world-space multi-octave color modulation, 3-tone soft painterly diffuse ramp,
 * warm Fresnel rim glow, and exponential height-based atmospheric mist via Three.js r187 onBeforeCompile.
 */
export function createPainterlyMaterial(
  opts: PainterlyMaterialOptions,
): THREE.MeshStandardMaterial {
  return buildPainterlyStandardMaterial(opts, 0);
}

/**
 * GPU vertex-wind-swayed cel-painterly material for foliage clusters & grass tufts.
 * Driven by atmosphere.uTime and atmosphere.uWindStrength (zeroed on reduceMotion).
 */
export function createWindSwayPainterlyMaterial(
  opts: PainterlyMaterialOptions & { swayAmp?: number },
): THREE.MeshStandardMaterial {
  return buildPainterlyStandardMaterial(opts, opts.swayAmp ?? 0.08);
}

export function createLightShaftMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color("#ffe7b0") },
      uOpacity: { value: 0.42 },
      uSunFade: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uSunFade;
      varying vec2 vUv;

      void main() {
        // Soft lateral envelope & vertical atmospheric attenuation
        // At the last texel sin(float(pi)) can be negative, poisoning every bloom mip.
        float edge = max(0.0, 0.5 - abs(vUv.x - 0.5));
        float sideFade = pow(max(0.0, sin(edge * 3.14159265)), 1.75);
        float topFade = smoothstep(0.0, 0.24, 1.0 - vUv.y);
        float bottomFade = smoothstep(0.0, 0.42, vUv.y);
        float shimmer = 0.78 + 0.22 * sin(vUv.x * 18.0 + uTime * 0.48 + vUv.y * 4.5);
        float streak = 0.72 + 0.28 * cos(vUv.x * 9.0 - uTime * 0.28);

        float alpha = sideFade * topFade * bottomFade * shimmer * streak * uOpacity * clamp(uSunFade, 0.0, 1.0);
        if (!(alpha >= 0.005)) discard;

        // Strictly cap peak additive RGB below 0.72 so shafts never cross the 0.84 bloom threshold
        vec3 col = clamp(uColor * alpha, vec3(0.0), vec3(0.68));
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createIncenseSmokeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color("#ebe4d8") },
      uOpacity: { value: 0.22 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uv.y * 5.0 - uTime * 1.8) * 0.16 * uv.y;
        pos.x += sway;
        pos.z += cos(uv.y * 4.2 - uTime * 1.4) * 0.10 * uv.y;
        vec4 wp = vec4(pos, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float edge = clamp(1.0 - abs(vUv.x - 0.5) * 2.0, 0.0, 1.0);
        float wisp = pow(smoothstep(0.0, 0.88, edge), 1.85);
        float verticalFade = smoothstep(0.0, 0.24, vUv.y) * (1.0 - smoothstep(0.42, 1.0, vUv.y));
        float curlWave = 0.5 + 0.5 * sin(vUv.y * 10.5 - uTime * 2.4 + vUv.x * 4.8);
        float curl = 0.42 + 0.58 * smoothstep(0.18, 0.88, curlWave);
        float alpha = clamp(wisp * verticalFade * curl * uOpacity, 0.0, 0.28);
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createLanternHaloMaterial(color = "#ffd068"): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float d = length((vUv - 0.5) * 2.0);
        if (d > 1.0) discard;
        float pulse = 0.92 + 0.08 * sin(uTime * 3.4);
        float glow = pow(1.0 - d, 2.2) * uIntensity * pulse;
        gl_FragColor = vec4(uColor * glow, glow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
