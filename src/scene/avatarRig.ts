import {detachGraphics} from "./graphics";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type {
  AvatarPublicLook,PortraitPose,
  NpcRigKind, WorldCatPlacement, WorldNpcPlacement,
} from "../types/sanctuary";
import {
  createSharedAtmosphereUniforms,
} from "./celShaders";
import {
  getScholarGlbTemplate,
} from "./glbModelLoader";

import {Cabinet} from "./atelier/cabinet";
import {catStool,seatHeight} from "./atelier/catStool";
import {offersPaper} from "./atelier/rainWalk";
import {frameHair} from "./atelier/portraitFrame";
import {portraitHeight} from "./atelier/portraitLens";
import {PortraitPlate} from "./atelier/portraitPlate";
import {strideArc} from "../world/walk";
import painting from "../assets/palace/painting.webp?inline";
import { HumanAvatarRig } from "./atelier/walker";
export { HumanAvatarRig };

function createSafeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return [canvas, ctx];
}

function makeHeadlessFallbackTexture(hex = "#ffffff"): THREE.CanvasTexture {
  const c = new THREE.Color(hex);
  const data = new Uint8Array([
    Math.round(c.r * 255),
    Math.round(c.g * 255),
    Math.round(c.b * 255),
    255,
  ]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex as unknown as THREE.CanvasTexture;
}

function paintPaletteCell(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  hex: string,
): void {
  ctx.fillStyle = hex;
  ctx.fillRect(col * 32, row * 64, 32, 64);
}

function createKayKitFaceOverlayGeometry(zOffset = 0): THREE.BufferGeometry {
  const segX = 20;
  const segY = 14;
  const geo = new THREE.PlaneGeometry(0.62, 0.49, segX, segY);
  const pos = geo.getAttribute("position");
  // Keep the decal close to the actual GLB cheek contour as the face turns.
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const yLocal = pos.getY(i) + 0.31;
    const nx = x / 0.26;
    const ty = (yLocal - 0.10) / 0.42;
    const centerZ = 0.434 + 0.020 * Math.sin(ty * Math.PI * 0.85);
    const z = centerZ - nx * nx * 0.069 + 0.012 + zOffset;
    pos.setXYZ(i, x, yLocal, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createKasayaSashGeometry(): THREE.BufferGeometry {
  // Diagonal `袈裟` kasaya band wrapping over left shoulder across chest to right waist
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.23, 0.25, 0.06),
      new THREE.Vector3(0.06, 0.14, 0.34),
      new THREE.Vector3(-0.18, -0.06, 0.33),
      new THREE.Vector3(-0.34, -0.18, 0.10),
      new THREE.Vector3(-0.22, -0.22, -0.32),
      new THREE.Vector3(0.08, 0.04, -0.37),
      new THREE.Vector3(0.23, 0.24, -0.12),
    ],
    true,
  );
  const geo = new THREE.TubeGeometry(curve, 36, 0.048, 10, true);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// Chibi Seated Monk Parts Export (Baked from GLB Sit_Floor_Idle for Main Hall)
// ============================================================================

function bakeSkinnedMeshToWorldStatic(sm: THREE.SkinnedMesh): THREE.BufferGeometry {
  sm.skeleton.update();
  sm.updateMatrixWorld(true);

  const src = sm.geometry;
  const posAttr = src.getAttribute("position");
  const normAttr = src.getAttribute("normal");
  const uvAttr = src.getAttribute("uv");
  const idxAttr = src.index;

  const vCount = posAttr.count;
  const outPos = new Float32Array(vCount * 3);
  const outNorm = new Float32Array(vCount * 3);

  const v = new THREE.Vector3();
  const n4 = new THREE.Vector4();
  const n3 = new THREE.Vector3();
  const worldNormalMat = new THREE.Matrix3().getNormalMatrix(sm.matrixWorld);

  for (let i = 0; i < vCount; i += 1) {
    v.fromBufferAttribute(posAttr, i);
    sm.applyBoneTransform(i, v);
    v.applyMatrix4(sm.matrixWorld);
    outPos[i * 3] = v.x;
    outPos[i * 3 + 1] = v.y;
    outPos[i * 3 + 2] = v.z;

    if (normAttr) {
      n4.set(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i), 0);
      sm.applyBoneTransform(i, n4);
      n3.set(n4.x, n4.y, n4.z).applyMatrix3(worldNormalMat);
      if (n3.lengthSq() > 1e-8) {
        n3.normalize();
      } else {
        n3.set(0, 1, 0);
      }
      outNorm[i * 3] = n3.x;
      outNorm[i * 3 + 1] = n3.y;
      outNorm[i * 3 + 2] = n3.z;
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(outPos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(outNorm, 3));
  if (uvAttr) out.setAttribute("uv", uvAttr.clone());
  if (idxAttr) out.setIndex(idxAttr.clone());
  if (!normAttr) out.computeVertexNormals();
  return out;
}

function createSeatedMonkPaletteTexture(): THREE.CanvasTexture {
  const size = 256;
  const created = createSafeCanvas(size, size);
  if (!created) return makeHeadlessFallbackTexture("#c86b28");
  const [canvas, ctx] = created;

  const skinHex = "#efcba8";
  const robeHex = "#ce741d";
  const accentHex = "#e8be53";
  const innerCollarHex = "#f3ead8";

  ctx.fillStyle = robeHex;
  ctx.fillRect(0, 0, size, size);

  // Head cells
  paintPaletteCell(ctx, 0, 0, skinHex);
  paintPaletteCell(ctx, 1, 0, "#2c201b");
  paintPaletteCell(ctx, 2, 0, skinHex);

  // Paint serene closed-eye chibi face decal into cell (7,3) (x=224..256, y=192..256)
  paintPaletteCell(ctx, 7, 3, skinHex);
  ctx.save();
  ctx.translate(224, 192);
  // Subtle peach blush
  ctx.fillStyle = "rgba(238, 124, 114, 0.42)";
  ctx.beginPath();
  ctx.ellipse(8, 38, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(24, 38, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Serene brows
  ctx.strokeStyle = "#36241d";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(6, 18);
  ctx.quadraticCurveTo(9, 15, 12, 18);
  ctx.moveTo(20, 18);
  ctx.quadraticCurveTo(23, 15, 26, 18);
  ctx.stroke();
  // Closed meditative eyelids
  ctx.strokeStyle = "#261916";
  ctx.lineWidth = 2.75;
  ctx.beginPath();
  ctx.arc(9, 25, 3.6, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(23, 25, 3.6, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.stroke();
  // Gentle serene smile
  ctx.strokeStyle = "#9c4842";
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(16, 46, 2.6, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();

  // Body cells (Scholar_Body saffron kasaya palette)
  paintPaletteCell(ctx, 0, 1, robeHex);
  paintPaletteCell(ctx, 4, 0, innerCollarHex);
  paintPaletteCell(ctx, 3, 0, "#a84b1c");
  paintPaletteCell(ctx, 5, 0, accentHex);
  paintPaletteCell(ctx, 7, 1, "#6d3c1c");
  paintPaletteCell(ctx, 0, 2, accentHex);
  paintPaletteCell(ctx, 2, 2, accentHex);
  paintPaletteCell(ctx, 7, 2, skinHex);
  paintPaletteCell(ctx, 3, 2, "#2c231f");
  paintPaletteCell(ctx, 6, 2, "#9c2617");

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function createChibiSeatedMonkParts(): {
  bodyGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  cushionGeo: THREE.BufferGeometry;
  paletteTex: THREE.CanvasTexture;
  headOffsetY: number;
} {
  // Plump brocade meditation cushion (top sits at y = +0.07 relative to cushion center)
  const cushionProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.50, 0.06),
    new THREE.Vector2(0.47, 0.13),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.0, 0.15),
  ];
  const cushionGeo = new THREE.LatheGeometry(cushionProfile, 26);
  cushionGeo.translate(0, -0.08, 0);
  cushionGeo.computeVertexNormals();

  const paletteTex = createSeatedMonkPaletteTexture();
  const scholarTpl = getScholarGlbTemplate();

  if (scholarTpl) {
    const cloned = SkeletonUtils.clone(scholarTpl.scene);
    const mixer = new THREE.AnimationMixer(cloned);
    const sitClip =
      scholarTpl.animations.find((a) => a.name === "Sit_Floor_Idle") ??
      scholarTpl.animations[0];
    if (sitClip) {
      mixer.clipAction(sitClip).play();
      mixer.update(0);
    }
    cloned.updateMatrixWorld(true);

    const bodySkinned = cloned.getObjectByName("Scholar_Body") as THREE.SkinnedMesh;
    const headSkinned = cloned.getObjectByName("Monk_Head") as THREE.SkinnedMesh;
    const headBone = cloned.getObjectByName("head");

    let bodyGeo = bakeSkinnedMeshToWorldStatic(bodySkinned);
    // Bake the saffron fold and rosary into the existing seated batch.
    const chest = cloned.getObjectByName("chest");
    if (chest) {
      const batch = [bodyGeo.index ? bodyGeo.toNonIndexed() : bodyGeo.clone()];
      const addTrim = (shape: THREE.BufferGeometry, u:number, v:number) => {
        const piece = shape.index ? shape.toNonIndexed() : shape.clone();
        shape.dispose();
        piece.applyMatrix4(chest.matrixWorld);
        const uv=piece.getAttribute("uv");
        for(let i=0;i<uv.count;i++) uv.setXY(i,u,v);
        batch.push(piece);
      };
      addTrim(createKasayaSashGeometry().scale(1.07,1,1.1),0.8125,0.625);
      for(let i=0;i<=12;i++) {
        const a=i*Math.PI/12;
        addTrim(new THREE.SphereGeometry(i===6?0.042:0.029,8,6)
          .translate(0.238*Math.cos(a),0.227-Math.sin(a)*0.293,0.256+Math.sin(a)*0.095),
          i%4===2?0.6875:0.4375,i%4===2?0.125:0.625);
      }
      const merged = mergeGeometries(batch,false);
      for(const piece of batch) piece.dispose();
      if(merged) {bodyGeo.dispose(); bodyGeo=merged;}
    }
    const baseHeadGeo = bakeSkinnedMeshToWorldStatic(headSkinned);

    // Bake serene closed-eye face decal mapped to cell (7,3) directly into headGeo (0 extra draw calls!)
    let headGeo = baseHeadGeo;
    if (headBone) {
      const decalGeo = createKayKitFaceOverlayGeometry(0.002);
      const uv = decalGeo.getAttribute("uv");
      for (let i = 0; i < uv.count; i += 1) {
        const u = uv.getX(i);
        const v = uv.getY(i);
        // Map into cell (7,3) with flipY=false (v=1 top of face -> y=196/256, v=0 bottom -> y=252/256)
        uv.setXY(i, 0.885 + u * 0.105, 0.985 - v * 0.220);
      }
      uv.needsUpdate = true;
      decalGeo.applyMatrix4(headBone.matrixWorld);
      const bNon = baseHeadGeo.index ? baseHeadGeo.toNonIndexed() : baseHeadGeo.clone();
      const dNon = decalGeo.index ? decalGeo.toNonIndexed() : decalGeo.clone();
      for (const part of [bNon, dNon]) {
        for (const k of Object.keys(part.attributes)) {
          if (k !== "position" && k !== "normal" && k !== "uv") part.deleteAttribute(k);
        }
      }
      const mergedHead = mergeGeometries([bNon, dNon], false);
      bNon.dispose();
      dNon.dispose();
      decalGeo.dispose();
      if (mergedHead) {
        baseHeadGeo.dispose();
        headGeo = mergedHead;
      }
    }

    const monkScale = 0.64;
    bodyGeo.scale(monkScale, monkScale, monkScale);
    headGeo.scale(monkScale, monkScale, monkScale);

    bodyGeo.computeBoundingBox();
    const yShift = -(bodyGeo.boundingBox?.min.y ?? 0);
    bodyGeo.translate(0, yShift, 0);

    const headWorldPos = headBone
      ? headBone.getWorldPosition(new THREE.Vector3())
      : new THREE.Vector3(0, 0.88, -0.12);
    const headOffsetY = headWorldPos.y * monkScale + yShift;
    headGeo.translate(0, -headOffsetY, 0);

    mixer.stopAllAction();
    mixer.uncacheRoot(cloned);

    return { bodyGeo, headGeo, cushionGeo, paletteTex, headOffsetY };
  }

  // Headless Node fallback when GLB preload hasn't run
  const fallbackBody = new THREE.CylinderGeometry(0.16, 0.24, 0.56, 18);
  fallbackBody.translate(0, 0.28, 0);
  const fallbackHead = new THREE.SphereGeometry(0.24, 20, 14);
  fallbackHead.translate(0, 0.22, 0);
  return {
    bodyGeo: fallbackBody,
    headGeo: fallbackHead,
    cushionGeo,
    paletteTex,
    headOffsetY: 0.54,
  };
}

export function lookForNpcKind(kind: NpcRigKind, tint?: number): AvatarPublicLook {
  if (kind === "sweeping_monk") {
    return {
      body: "balanced",
      hairStyle: "shortModern",
      hairColor: "ink",
      outfit: "zenRobe",
      outfitColor: "moonIvory",
      expression: "serene",
      skinTone: "ivory",
      braceletColor: "#8a5a36",
      pouchColor: "",
      talismanColor: "",
      aura: "",
    };
  }
  if (kind === "abbot_master") {
    return {
      body: "tall",
      hairStyle: "zenCrown",
      hairColor: "silver",
      outfit: "imperialBroca",
      outfitColor: "giltAmber",
      expression: "serene",
      skinTone: "ivory",
      braceletColor: "#e8be52",
      pouchColor: "",
      talismanColor: "#d94534",
      aura: "",
    };
  }
  if (kind === "pilgrim_lady") {
    return {
      body: "slim",
      hairStyle: "twinBuns",
      hairColor: "ink",
      outfit: "hanfuCape",
      outfitColor: tint && tint < 0xfef0f0 ? "celadon" : "cinnabar",
      expression: "warmSmile",
      skinTone: "porcelain",
      braceletColor: "",
      pouchColor: "#d95b6c",
      talismanColor: "",
      aura: "",
    };
  }
  if (kind === "player_scholar") {
    return {
      body: "slim",
      hairStyle: "zenCrown",
      hairColor: "indigo",
      outfit: "newChinese",
      outfitColor: "lapis",
      expression: "aloof",
      skinTone: "ivory",
      braceletColor: "",
      pouchColor: "",
      talismanColor: "#e8be52",
      aura: "",
    };
  }
  return {
    body: "balanced",
    hairStyle: "ponytail",
    hairColor: "chestnut",
    outfit: "trenchCoat",
    outfitColor: "celadon",
    expression: "warmSmile",
    skinTone: "warmPeach",
    braceletColor: "",
    pouchColor: "",
    talismanColor: "",
    aura: "",
  };
}

// ============================================================================
// Temple Cats (酥油 / 銀杏 / 玄墨), Multi-Fin 3D Koi & Soaring White Crane
// ============================================================================

import {TempleCatRig} from './atelier/cat';
export {TempleCatRig};

// Both the courtyard and the conversation use the same dyes, garment and role.
export const outfitOf=(who:WorldNpcPlacement) => ({
  look:{...lookForNpcKind(who.rigKind, who.tint),...who.look}, role:who.role??who.rigKind
});

export {KoiFishRig} from "./atelier/koi";
export {WhiteCraneRig} from './atelier/wings';

// ============================================================================
// Auxiliary Avatar Studio Live 3D Preview Renderer (Zero Extra WebGL Context!)
// ============================================================================

import {SweptStone} from "./atelier/sweptStone";
type Subject=WorldCatPlacement|WorldNpcPlacement;
export class AvatarStudioPreview {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(36,1,.04,20);
  private readonly rig:HumanAvatarRig;
  private visitor?:HumanAvatarRig|TempleCatRig;
  private targetCanvas:HTMLCanvasElement|null=null;
  private yawOffset=0;
  private readonly plate=new PortraitPlate();
  private shelf?:Cabinet;
  private perch?:ReturnType<typeof catStool>;
  private sweep?:SweptStone;
  private readonly key=new THREE.DirectionalLight("#fff2d9",2.44);
  private readonly backdrop=new THREE.Color("#f3e2ba");
  private readonly sky=new THREE.HemisphereLight("#fff5e5","#ffd3bb",1.13);
  private readonly rim=new THREE.DirectionalLight("#ffd698",2.18);
  private readonly warm=new THREE.Color("#ffd493");
  private readonly sun=new THREE.Color("#fff2d9");
  private readonly daySky=new THREE.Color("#fff5e5");
  private readonly moonSky=new THREE.Color("#94b7ff");
  private readonly dayEdge=new THREE.Color("#ffd698");
  private readonly moonEdge=new THREE.Color("#a0c4ff");
  private garden?:THREE.Texture;
  private stance:PortraitPose={action:"still",close:false};
  private phase=0;
  private portraitZoom=0;
  private turning=0;
  private lastTime=-1;
  private purr=0;
  private readonly hand=new THREE.Vector2();
  private readonly gaze=new THREE.Vector2();
  private published=false;


  constructor(initialLook:AvatarPublicLook) {
    const sky=this.sky;
    const key=this.key;
    key.position.set(3.52,5.67,3.14);
    key.target.position.y=1.;
    key.castShadow=true;
    key.shadow.mapSize.set(768,768);
    Object.assign(key.shadow.camera,{near:.54,far:10.1,left:-1.47,right:1.47,top:1.47,bottom:-1.47});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias=-.00027;key.shadow.normalBias=.006;
    key.shadow.radius=2;
    const rim=this.rim;
    rim.position.set(-2.94,2.61,-3.2);
    this.scene.add(sky,key,key.target,rim);
    this.scene.background=this.backdrop;
    this.rig=new HumanAvatarRig(initialLook,undefined,false);
    this.scene.add(this.rig.group);
  }

  private readonly cats=new Map<WorldCatPlacement["id"],TempleCatRig>();
  private guestCat(who:WorldCatPlacement){
    let cat=this.cats.get(who.id);
    if(!cat){
      cat=new TempleCatRig(who.id,who.coatKind,createSharedAtmosphereUniforms());
      this.cats.set(who.id,cat);
    }
    cat.group.position.set(0,seatHeight,0);
    cat.group.rotation.y=.48;
    cat.settleForPortrait();
    return cat;
  }

  // The courtyard sun and the portrait lights use different programs.
  // Paint a small proof under the arrival illustration and retain a real
  // owner for each material. Future guests reuse these light variants.
  async prepareGuests(renderer:THREE.WebGLRenderer,cats:readonly WorldCatPlacement[],
    step:()=>Promise<void>){
    this.mount(null);
    const paper=document.createElement("canvas");
    paper.width=paper.height=32;
    try{
      this.scene.background=null;
      this.rig.group.visible=true;
      this.camera.aspect=1;
      this.camera.position.set(0,1.31,4.163);
      this.camera.lookAt(0,.92,0);
      this.camera.updateProjectionMatrix();
      if(!this.sweep){this.sweep=new SweptStone();this.scene.add(this.sweep.root)}
      this.sweep.root.visible=true;
      await step();
      if(!this.perch)this.scene.add(this.perch=catStool());
      this.perch.visible=true;
      for(const def of cats){
        this.scene.add(this.guestCat(def).group);
        await step();
      }
      // The first depth pass still sees the preceding scene's light
      // counts. Draw again with the two portrait lights already active
      // so the shadow programs stay owned across successive visits.
      this.plate.draw(renderer,this.scene,this.camera,paper);
      // Unlit depth materials normally ignore lighting changes. Ask for
      // the portrait variant once, while a persistent rig can retain it.
      const depth=this.rig.body.customDepthMaterial;
      if(depth)depth.needsUpdate=true;
      this.plate.draw(renderer,this.scene,this.camera,paper);
    }finally{
      for(const cat of this.cats.values())this.scene.remove(cat.group);
      this.mount(null);
      this.scene.background=this.backdrop;
    }
  }

  private releaseVisitor(){
    if(!this.visitor)return;
    this.scene.remove(this.visitor.group);
    if(this.visitor instanceof HumanAvatarRig)this.visitor.dispose();
    this.visitor=undefined;
  }

  private mount(canvas:HTMLCanvasElement|null) {
    this.releaseVisitor();
    if(this.perch)this.perch.visible=false;
    if(this.sweep)this.sweep.root.visible=false;
    this.shelf?.clear();
    this.targetCanvas=canvas;
    this.rig.group.visible=false;
    this.lastTime=-1;
    this.purr=0;
    this.hand.set(0,0);this.gaze.set(0,0);
    this.published=false;

    if(!canvas){this.plate.release();return}
    this.scene.background=this.backdrop;
  }

  setTarget(canvas:HTMLCanvasElement|null,yawOffset=0,previewLook?:AvatarPublicLook,pose?:PortraitPose) {
    if(!canvas&&this.visitor)return;
    const fresh=this.targetCanvas!==canvas||Boolean(pose?.jewel)!==Boolean(this.stance.jewel);
    if(fresh||!canvas)this.mount(canvas);
    if(!canvas)return;
    this.published=false;
    this.rig.group.visible=!pose?.jewel;
    if(pose?.jewel){
      this.shelf??=new Cabinet();
      this.stance=pose;
      this.yawOffset=yawOffset;
      return;
    }
    if(!this.garden){
      this.garden=new THREE.TextureLoader().load(painting);
      this.garden.colorSpace=THREE.SRGBColorSpace;
    }
    this.scene.background=this.garden;
    this.yawOffset=yawOffset;
    this.stance=pose??{action:"still",close:false};
    if(fresh){
      this.turning=yawOffset;this.phase=0;this.portraitZoom=+this.stance.close;
    }
    if(previewLook)this.rig.applyLook(previewLook);
  }

  portrait(canvas:HTMLCanvasElement|null,who?:Subject) {
    if(!canvas&&!this.visitor)return;
    this.mount(canvas);
    if(!who||!canvas)return;
    this.scene.background=null;
    if("coatKind" in who){
      this.visitor=this.guestCat(who);
      if(!this.perch)this.scene.add(this.perch=catStool());
      this.perch.visible=true;
      this.camera.position.set(-.003,seatHeight+.66,2.231);
      this.camera.lookAt(-.003,seatHeight+.241,.319);
    }else{
      const {role,look}=outfitOf(who);
      this.visitor=new HumanAvatarRig(look,undefined,false,role,offersPaper(who.id));
      this.visitor.group.rotation.y=.195;
      this.visitor.glance(-.112);
      this.visitor.inConversation=true;
      this.visitor.address(true,who.greeting);
      const h=({petite:.907,tall:1.07,slim:1.02,balanced:1})[look.body];
      // Hold a stable two-shot of the face and a hanging tool across a
      // whole reply. A shorter guest needs a little more space overhead.
      const held=role==="guide"||role==="joiner"||role==="beadMaker"||role==="neighbour";
      const broom=role==="sweeping_monk"||role==="gardener";
      if(broom){
        if(!this.sweep){
          this.sweep=new SweptStone();
          this.scene.add(this.sweep.root);
        }
        this.sweep.reset();this.sweep.root.visible=true;
      }
      const x=role==="guide"?.092:role==="joiner"?.072:role==="flute"?-.119:broom?-.051:.026;
      const y=(broom?.939:held?1.187:1.254)*h;
      const distance=broom?3.911:held?3.136:role==="flute"?3.079:2.951;
      this.camera.position.set(x,y+.221,distance*Math.sqrt(h));
      this.camera.lookAt(x,y,.046);
    }
    this.scene.add(this.visitor.group);
  }

  answer(text:string,beat?:import("../data/courtVoices").Beat){
    if(this.visitor instanceof HumanAvatarRig)this.visitor.reply(text,beat);
  }
  playPhrase(lift:number,note=0){
    if(this.visitor instanceof HumanAvatarRig){
      this.visitor.address(true);
      this.visitor.flute(lift,note);
    }
  }
  stroke(){
    this.purr=1.46;
    if(this.visitor instanceof TempleCatRig)this.visitor.press(this.hand.x,this.hand.y);
  }
  attend(x:number,y:number,near:boolean){
    this.hand.set(near?x:0,near?y:0);
    if(near&&this.purr>.52&&this.visitor instanceof TempleCatRig)this.visitor.press(x,y);
  }

  renderIfActive(renderer:THREE.WebGLRenderer,t:number,reduced:boolean,night=0,rain=0) {
    const canvas=this.targetCanvas;
    if(!canvas||!canvas.isConnected||!canvas.width||!canvas.height)return;
    const first=this.lastTime<0;
    const dt=first?1/60:Math.max(0,t-this.lastTime);
    if(!first&&dt<(this.visitor?(reduced?.3:.029):.012))return;
    this.lastTime=t;

    const blue=this.visitor?night:0,soft=this.visitor?rain:0;
    this.sky.color.copy(this.daySky).lerp(this.moonSky,blue);
    this.key.color.copy(this.sun).lerp(this.warm,blue);
    this.key.intensity=2.44-.72*blue-.327*soft;
    this.rim.color.copy(this.dayEdge).lerp(this.moonEdge,blue);
    this.rim.intensity=2.18+.53*blue-.37*soft;
    this.sky.intensity=1.13-.25*blue+.131*soft;
    this.camera.aspect=canvas.width/canvas.height;
    if(!this.visitor&&this.stance.jewel&&this.shelf){
      const ready=this.shelf.arrange(this.stance.jewel,this.yawOffset,this.stance.tilt??0,
        this.stance.close,t,reduced,this.camera.aspect);
      this.plate.draw(renderer,this.shelf.scene,this.shelf.camera,canvas);
      if(ready&&!this.published){
        canvas.dispatchEvent(new Event("portrait-ready"));
        this.published=true;
      }
      return;
    }
    if(!this.visitor){
      const ease=reduced||first?1:-Math.expm1(-16*dt);
      this.portraitZoom+=(+this.stance.close-this.portraitZoom)*ease;
      const toward=this.yawOffset-this.turning;
      this.turning+=Math.atan2(Math.sin(toward),Math.cos(toward))*(reduced?1:-Math.expm1(-21.5*dt));
      const look=this.rig.getLook(),height=portraitHeight[look.body];
      const near=this.portraitZoom;
      const show=this.stance.wearing;
      const [y,dist,x,z]=!show?[1.515,2.174,0,.045]:
        show==="bracelet"?[.721,1.229,.193,.168]:
        show==="pouch"?[.714,1.386,-.111,.176]:
        show==="aura"?[.158,3.037,0,0]:[.936,1.371,0,.18];
      const centre=height*THREE.MathUtils.lerp(1.037,y,near);
      const distance=THREE.MathUtils.lerp(3.972*(.65*height+.35),dist*Math.sqrt(height),near);
      const lift=show==="aura"?.723+1.592*near:.239-near*.115;
      const nudge=(x*Math.cos(this.turning)+z*Math.sin(this.turning))*near;
      this.camera.position.set(nudge,centre+lift,distance);
      this.camera.lookAt(nudge,centre,z*near);
      if(!show&&near>.0001)frameHair(this.camera,look,this.turning,near);
    }
    this.camera.updateProjectionMatrix();
    if(reduced)this.gaze.set(0,0);
    else if(this.visitor)this.gaze.lerp(this.hand,-Math.expm1(-8.53*dt));
    if(this.visitor instanceof TempleCatRig){
      this.visitor.portrait=true;
      this.visitor.animate(t,this.purr,false,dt,reduced,-.56+.442*this.gaze.x,.43-.5*this.gaze.y);
      this.purr=Math.max(0,this.purr-dt);
    }else{
      if(this.visitor){
        this.visitor.glance(-.112+.168*this.gaze.x);
        this.visitor.lookAtLevel(.127*this.gaze.y);
        this.visitor.animate("still",0,t,reduced,dt,0);
        if(this.sweep?.root.visible)this.sweep.frame(this.visitor,dt,reduced);
      }else {
        this.rig.group.rotation.y=this.turning;
        const speed=this.stance.action==="walking"?2.424:0;
        if(speed)this.phase+=(reduced?0:strideArc(speed*dt,dt));
        this.rig.animate(this.stance.action,reduced?.794:this.phase,t,reduced,dt,speed);
      }
    }
    this.plate.draw(renderer,this.scene,this.camera,canvas);
    if(!this.visitor&&!this.published&&this.garden?.image){
      this.published=true;
      canvas.dispatchEvent(new Event("portrait-ready"));
    }
  }

  print(renderer:THREE.WebGLRenderer,canvas:HTMLCanvasElement){
    if(this.targetCanvas===canvas&&!this.visitor)this.plate.print(renderer,canvas);
  }

  detachGraphics(){
    detachGraphics(this.scene);
    this.plate.detachGraphics();
    if(this.shelf)detachGraphics(this.shelf.scene);
    for(const cat of this.cats.values())detachGraphics(cat.group);
    detachGraphics(this.rig.group);this.lastTime=-1;
  }
  dispose(): void {
    this.releaseVisitor();
    for(const cat of this.cats.values())cat.dispose();
    this.cats.clear();
    this.key.shadow.dispose();
    this.shelf?.dispose();
    this.perch?.geometry.dispose();
    this.perch?.material.dispose();
    this.sweep?.dispose();
    this.plate.dispose();
    this.garden?.dispose();
    this.rig.dispose();
  }
}
