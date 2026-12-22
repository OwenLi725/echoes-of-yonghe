import {eaveFigures} from "./atelier/eaveLens";
import {mainRoof} from "./roofProfile";
import {carveEaves} from "./atelier/gables";
import {cellW,cellH,columns,rows,inscribe,tablet,moulding} from "./atelier/signboard";
import type {CastingBench} from "./castingBench";
import * as THREE from "three";
import {avenues} from "../world/avenue";
import {footprints} from "./atelier/footprints";
import {tileRain} from "./atelier/tileRain";
import {stoneRain} from "./atelier/stoneRain";
import {courtWeather} from "./atelier/courtWeather";
import {nanmu} from "./atelier/nanmu";
import {lightHall} from "./atelier/lightHall";
import {northernPrecinct} from "./atelier/northern";
import {stellarSky} from "./atelier/nightDome";
import {cloudTerrace} from "./atelier/cloudTerrace";
import {westCourt} from "./atelier/west";
import {stele} from "../world/pressPlan";
import {eastCourt} from "./atelier/east";
import {teaHouse} from "./atelier/tea";
import {entrance} from "./atelier/threshold";
import {gateGuardians} from "./atelier/guardians";
import {waterside} from "./atelier/waterside";
import {southWind} from "./atelier/southWind";
import {waterGarden} from "./atelier/nelumbo";
import {loosePetals} from "./atelier/flotsam";
import {RIM} from "../rituals/water";
import {paperLights} from "./atelier/paperLights";
import {poolMotion} from "./atelier/poolMotion";
import {lotusBasin} from "./atelier/basin";
import {Model,Studio} from "./atelier/studio";
import {finishEnclosure} from "./atelier/wallCap";
import {hallApproach} from "./atelier/terrace";
import {bridgeStone} from "./atelier/lotusStone";
import {hangPendants,hanging} from "./atelier/hanging";
import {PaintBatch} from "./atelier/paintBatch";
import {countingDesk} from "./atelier/countingDesk";
import {lotTables} from "./atelier/lotTables";
import {wheelGallery} from "./atelier/mani";
import {offeringTable} from "./atelier/incenseAltar";
import {imperialCenser} from "./atelier/imperialCenser";
import {seatedBudai} from "./atelier/welcome";
import {pearLute} from "./atelier/lute";
import {zhaotai} from "./atelier/zhaotai";
import {gateShrine} from "./atelier/gateShrine";
import {welcomeGate} from "./atelier/gatehouse";
import {towerPair} from "./atelier/towers";
import {PalaceWorkshop,finish} from "./atelier/patina";
import { altarSilk } from "./altarSilk";
import { crown,skyWell } from "./atelier/skyWell";
import { hallTimbers } from "./atelier/hallTimbers";
import { hallPosts } from "./atelier/hallPosts";
import { sanctumFloor } from "./sanctumFloor";
import {eaveChimes} from "./atelier/listening";
import {flowerOffering} from "./atelier/flower";
import {RosewoodMountain} from "./atelier/redHill";
import {CARVED_HILL} from "../world/northPlan";
import {treasures} from "./atelier/treasury";
import {northernIcons} from "./northIcons";
import {sanctumTextures} from "./gilt";
import { buildThreeAges } from "./threeAges";
import { bridgeReliefGeometry } from "./bridgeRelief";
import {setRoof,type RidgeMark} from "./atelier/ridgeMarks";
import {fireRidges} from "./atelier/ridgeFiring";
import { createCurvedRoofGeometry, placePalaceRoof } from "./palaceRoof";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  ARCHITECTURAL_PLAQUES,
} from "../types/sanctuary";
import {
  BRIDGE_BOUNDS,
  COURTYARD_WALLS,COMPOUND_PANELS,COMPOUND_CORNERS,CORNER_HALF,
  MAIN_HALL_TERRACE,
  HALL_SLAB,
  RIVER_MAX_Z,
  RIVER_MIN_Z,
  WISHPOND_COVE,
  WORLD_BUTTER_LAMPS,
  WORLD_MIN_Z,WORLD_MAX_Z,
  WORLD_W,
} from "../world/worldLayout";
import {woodenFish} from "./atelier/woodenFish";
import {chantingHall} from "./atelier/choir";
import {
  createDistantMountainsMaterial,
  createImperialCarpetTexture,
  createJadeRiverMaterial,
  createJinzhuanFloorTexture,
  createLanternHaloMaterial,
  createPainterlyMaterial,
  createSkyDomeMaterial,
  createSteleInscriptionTexture,
  type PainterlyAtmosphereUniforms,
} from "./celShaders";

export interface ArchitectureBuildResult {
  root: THREE.Group;
  skyDome: THREE.Mesh;
  stars: ReturnType<typeof stellarSky>;
  skyMat: THREE.ShaderMaterial;
  mountainRing: THREE.Mesh;
  mountainMat: THREE.ShaderMaterial;
  riverMat: THREE.ShaderMaterial;
  cauldronBowlMesh: THREE.Mesh;
  cauldronHitGlow: THREE.Mesh;
  pool: ReturnType<typeof poolMotion>;
  lights: ReturnType<typeof paperLights>;
  censer:THREE.Mesh;
  offering:ReturnType<typeof offeringTable>;
  towers:ReturnType<typeof towerPair>;
  pluck:ReturnType<typeof pearLute>;
  wheels:ReturnType<typeof wheelGallery>;
  lots:ReturnType<typeof lotTables>;
  beads:ReturnType<typeof countingDesk>;
  press:ReturnType<typeof westCourt>;
  percussion: ReturnType<typeof woodenFish>;
  mainHallExteriorGroup: THREE.Group;
  guardians: ReturnType<typeof eaveFigures>;
  mainHallExteriorMats: THREE.MeshStandardMaterial[];
  mainHallInteriorGroup: THREE.Group;
  carvings: import("./atelier/plateRelief").HallCarvings;
  latticeEmissiveMat: THREE.MeshStandardMaterial;
  extLatticeEmissiveMat: THREE.MeshStandardMaterial;
  studio: Studio;
  painting: PaintBatch;
  shelter:ReturnType<typeof courtWeather>;
  tracks:ReturnType<typeof footprints>;
  rosewood: RosewoodMountain;
  cabinet:Awaited<ReturnType<typeof nanmu>>;
  serveTea:ReturnType<typeof teaHouse>;
  arrange:ReturnType<typeof flowerOffering>;
  eaves:ReturnType<typeof eaveChimes>;
  wind:ReturnType<typeof southWind>;
  drops:ReturnType<typeof waterGarden>;
  telescope:ReturnType<typeof cloudTerrace>;
  dial:ReturnType<typeof eastCourt>;
  setMainHallCutaway: (roofOpacity: number) => void;
  setLitLamps: (lit: readonly boolean[], elapsed: number, evening:boolean, quiet:boolean, radiance:number) => void;
  choir: ReturnType<typeof chantingHall>;
  dispose: () => void;
}

function safeMerge(
  geos: THREE.BufferGeometry[],
  preserveColor = false,
): THREE.BufferGeometry {
  if (geos.length === 0) return new THREE.BufferGeometry();
  // Preserve index buffers when joining primitives. Expanding all cylinders and
  // tiled slopes to triangle soup duplicates most of their vertices on the GPU.
  const indexed = geos.some(g => g.index !== null);
  for (const geo of geos) {
    const count = geo.getAttribute("position").count;
    if (!geo.getAttribute("normal")) geo.computeVertexNormals();
    if (!geo.getAttribute("uv")) {
      geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (preserveColor && !geo.getAttribute("color")) {
      geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
    }
    for (const key of Object.keys(geo.attributes)) {
      if (key !== "position" && key !== "normal" && key !== "uv" && !(preserveColor && key === "color")) {
        geo.deleteAttribute(key);
      }
    }
    if (indexed && !geo.index) {
      const ids = count >= 65535 ? new Uint32Array(count) : new Uint16Array(count);
      for (let i = 0; i < count; i++) ids[i] = i;
      geo.setIndex(new THREE.BufferAttribute(ids, 1));
    }
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged ?? new THREE.BufferGeometry();
}

function colorizedPart(
  geo: THREE.BufferGeometry,
  hex: string,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.BufferGeometry {
  transformed(geo, x, y, z, rx, ry, rz);
  const col = new THREE.Color(hex);
  const cnt = geo.getAttribute("position").count;
  const colors = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i += 1) {
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

function applyWorldPlanarUVs(
  geo: THREE.BufferGeometry,
  scaleX = 1,
  scaleZ = 1,
): THREE.BufferGeometry {
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    const ny = norm ? Math.abs(norm.getY(i)) : 1;
    if (ny > 0.6) {
      uvs[i * 2] = pos.getX(i) * scaleX;
      uvs[i * 2 + 1] = pos.getZ(i) * scaleZ;
    } else {
      uvs[i * 2] = (pos.getX(i) + pos.getZ(i)) * scaleX;
      uvs[i * 2 + 1] = pos.getY(i) * scaleZ;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Builds an authentic Qing Imperial Dougong (`斗拱`) bracket cluster with tiered
 * bearing blocks (`坐斗` / `散斗`), curved arms (`華拱` / `令拱`), and cantilevered `昂` beak tips.
 * Origin sits at bottom-center of `坐斗`, projecting outward toward +Z.
 */
function createDougongClusterGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const gold = "#e8bc4b";
  const malachite = "#22786a";
  const azurite = "#1d4e8c";
  const cinnabar = "#b42b22";

  // 1. Base 坐斗 bearing block
  parts.push(colorizedPart(new THREE.BoxGeometry(0.32, 0.14, 0.30), gold, 0, 0.07, 0));
  // 2. Lower transverse 泥道拱 & projecting 華拱 arm
  parts.push(colorizedPart(new THREE.BoxGeometry(0.68, 0.12, 0.14), malachite, 0, 0.18, 0.0));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.14, 0.12, 0.52), cinnabar, 0, 0.18, 0.14));
  // Curved upturned ends on lower transverse arm
  parts.push(colorizedPart(new THREE.BoxGeometry(0.14, 0.11, 0.14), gold, -0.32, 0.27, 0.0));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.14, 0.11, 0.14), gold, 0.32, 0.27, 0.0));

  // 3. Second tier 瓜子拱 & 交互斗 blocks
  parts.push(colorizedPart(new THREE.BoxGeometry(0.13, 0.10, 0.13), gold, 0, 0.29, 0.34));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.84, 0.11, 0.13), azurite, 0, 0.34, 0.16));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.13, 0.10, 0.13), gold, -0.38, 0.42, 0.16));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.13, 0.10, 0.13), gold, 0.38, 0.42, 0.16));

  // 4. Cantilevered 昂 beak arm sloping forward (+Z)
  parts.push(colorizedPart(new THREE.BoxGeometry(0.13, 0.11, 0.66), cinnabar, 0, 0.42, 0.26, 0.14, 0, 0));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.14, 0.10, 0.12), gold, 0, 0.39, 0.56, 0.14, 0, 0));

  // 5. Upper 令拱 eave support arm + 撩簷枋 cushion block
  parts.push(colorizedPart(new THREE.BoxGeometry(0.96, 0.11, 0.14), malachite, 0, 0.50, 0.32));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.14, 0.09, 0.14), gold, -0.44, 0.57, 0.32));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.14, 0.09, 0.14), gold, 0, 0.57, 0.32));
  parts.push(colorizedPart(new THREE.BoxGeometry(0.14, 0.09, 0.14), gold, 0.44, 0.57, 0.32));
  parts.push(colorizedPart(new THREE.BoxGeometry(1.02, 0.08, 0.18), azurite, 0, 0.64, 0.32));

  return safeMerge(parts, true);
}

function transformed(
  geo: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.BufferGeometry {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  geo.applyMatrix4(m);
  return geo;
}

/** Smooth octagonal / conical pagoda roof (`攢尖頂`) for Bell/Drum/Tea/Stele pavilions. */
function createOctagonalRoofGeometry(
  radius: number,
  height: number,
  eaveFlare = 0.45,
  radialSegs = 24,
  rings = 14,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.15, radius, height, radialSegs, rings, false);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const t = Math.min(1, r / Math.max(0.001, radius));
    const ang = Math.atan2(z, x);
    // 8-ribbed Chinese pavilion hip ridges + concave swoop
    const rib = Math.pow(Math.abs(Math.cos(ang * 4)), 4) * 0.14 * t;
    const concaveY = height * 0.5 * (1 - Math.pow(t, 0.72) * 2 + 1) - height * 0.5;
    const flare = Math.pow(t, 2.6) * eaveFlare * (0.55 + 0.45 * Math.pow(Math.abs(Math.cos(ang * 4)), 2));
    pos.setY(i, y * 0.65 + concaveY * 0.35 + flare + rib);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export async function buildSanctuaryArchitecture(
  atmosphere: PainterlyAtmosphereUniforms,
  sharedWaterRipples: THREE.Vector4[],
  step:import("../ui/arrival").ConstructionStep,
  castings?:CastingBench,
): Promise<ArchitectureBuildResult> {
  const root = new THREE.Group();
  root.name = "SanctuaryArchitecture";

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural Texture Sets
  const jinzhuanTex = createJinzhuanFloorTexture();
  const carpetTex = createImperialCarpetTexture();
  const steleTex = createSteleInscriptionTexture();

  for (const t of [
    jinzhuanTex,
    carpetTex,
    steleTex,
  ]) {
    if (t) track(t);
  }

  await step();
  const atelier=new PalaceWorkshop(atmosphere,track);
  const studio=new Studio(root,atelier,track);
  const painting=new PaintBatch(studio);
  const shelter=courtWeather(studio,atmosphere);
  const stoneGroundMat=atelier.material(finish.courtyard);
  const marbleMat=atelier.material(finish.marble);
  const imperialPathMat=atelier.material(finish.avenue);
  const vermilionMat=atelier.material(finish.wall);
  const pillarMat=atelier.material(finish.lacquer);
  const timberDarkMat=atelier.material(finish.walnut);
  const caihuaMat=atelier.material(finish.beam);
  const dougongMat=atelier.material(finish.painted);
  const glazedRoofMat=atelier.material(finish.clay);
  const goldMat=atelier.material(finish.gilded);
  const bronzeMat=atelier.material(finish.bronze);

  const latticeEmissiveMat=atelier.material(finish.lattice);
  const whitePlasterMat=atelier.material(finish.plaster);

  // ============================================================================
  // 1. Sky Dome & Distant Qinglü Shanshui Mountain Ring
  // ============================================================================
  const skyMat = track(createSkyDomeMaterial());
  const stars=stellarSky(studio,skyMat);
  const skyDome = new THREE.Mesh(track(new THREE.SphereGeometry(195, 32, 24)), skyMat);
  // The sky has no depth write. Draw it after the opaque roofs and
  // trees so depth testing can skip the wind and light behind them.
  // Stars and mountains still follow as transparent layers.
  skyDome.name="Cloud layers";
  skyDome.renderOrder=128;
  root.add(skyDome);

  const mountainMat = track(createDistantMountainsMaterial());
  const mountainGeo = track(new THREE.CylinderGeometry(162, 162, 86, 128, 1, true));
  const mountainRing = new THREE.Mesh(mountainGeo, mountainMat);
  mountainRing.position.set(0, 34, -10);
  mountainRing.renderOrder = -5;
  root.add(mountainRing);
  studio.onMove((time,air,px,pz)=>{
    skyDome.position.set(px,0,pz);
    mountainRing.position.set(px*.6,34,pz*.901);
  });

  // ============================================================================
  // 2. Continuous Ground, River Bed, Wishing Cove & Imperial Path
  // ============================================================================
  atelier.light.mark(0,37.5,14.7,1.04,3.71,.48,.95)
    .mark(0,7.46,14,4.6,2.56,.57,.94)
    .mark(0,-37.5,29.4,19.66,4.8,.61,1)
    .mark(30.5,35.5,4,4,3.1,.66,.99)
    .mark(-32,-35.8,4,5,3.34,.63,1);
  // The water occupies a physical space between the banks. The koi never
  // need to break the surface in order to be visible from the bridge.
  function horizontal(lo:number,hi:number,y:number){
    return new THREE.PlaneGeometry(WORLD_W+24,hi-lo).rotateX(-Math.PI/2).translate(0,y,(lo+hi)*.5);
  }
  const groundMesh=new THREE.Mesh(track(safeMerge([
    horizontal(WORLD_MIN_Z-12,RIVER_MIN_Z,0),horizontal(RIVER_MAX_Z,WORLD_MAX_Z+12,0),
  ])),atelier.paving(stoneGroundMat));
  groundMesh.receiveShadow=true;
  const bed=new THREE.Mesh(track(horizontal(RIVER_MIN_Z-.1,RIVER_MAX_Z+.1,-.728)),atelier.paving(atelier.material(finish.stream)));
  bed.receiveShadow=true;
  root.add(groundMesh,bed);
  const riverMat=track(createJadeRiverMaterial(sharedWaterRipples,atmosphere));
  const riverMesh=new THREE.Mesh(track(horizontal(RIVER_MIN_Z,RIVER_MAX_Z,.055)),riverMat);
  riverMesh.renderOrder=3;
  root.add(riverMesh);

  // Lay each flagstone and its raised white edge from the same
  // dimensions used for footsteps, shadows and weather.
  const pathParts=avenues.map(({x,z,width,depth,thickness,h})=>{
    studio.floor.paving(x,z,width,depth,h);
    return applyWorldPlanarUVs(transformed(new THREE.BoxGeometry(width,thickness,depth),x,h-thickness/2,z),1/120,1/152);
  });
  const pathMesh = new THREE.Mesh(track(safeMerge(pathParts)), atelier.paving(imperialPathMat));
  pathMesh.receiveShadow = true;
  root.add(pathMesh);

  // Marble river embankments, Imperial 御道 curbstones & 須彌座 plinths
  const banks: THREE.BufferGeometry[] = [
    // Vertical masonry is visible through the shallows.
    ...[RIVER_MIN_Z-.075,RIVER_MAX_Z+.075].map(z=>
      transformed(new THREE.BoxGeometry(WORLD_W+24,.81,.16),0,-.405,z)),
    // The coping projects over the river. Leave the last quarter metre
    // of dry stone for toes reaching past the centre of a walkable cell.
    transformed(new THREE.BoxGeometry(44.4, 0.209, 0.336), -25.8, 0.1045, RIVER_MIN_Z - 0.072),
    transformed(new THREE.BoxGeometry(23.4, 0.209, 0.336), 15.3, 0.1045, RIVER_MIN_Z - 0.072),
    transformed(new THREE.BoxGeometry(16, 0.209, 0.336), 40, 0.1045, RIVER_MIN_Z - 0.072),
    transformed(new THREE.BoxGeometry(44.4, 0.209, 0.336), -25.8, 0.1045, RIVER_MAX_Z + 0.072),
    transformed(new THREE.BoxGeometry(23.4, 0.209, 0.336), 15.3, 0.1045, RIVER_MAX_Z + 0.072),
    transformed(new THREE.BoxGeometry(16, 0.209, 0.336), 40, 0.1045, RIVER_MAX_Z + 0.072),
  ];
  for(const {x,z,curb} of avenues)if(curb)for(const side of [-1,1]){
    const cx=x+side*curb.x;
    studio.floor.paving(cx,z,curb.width,curb.depth,curb.h);
    banks.push(transformed(new THREE.BoxGeometry(curb.width,curb.h,curb.depth),cx,curb.h/2,z));
  }

  // ============================================================================
  // 3. Parabolic Jinshui Marble Bridge (`BRIDGE_BOUNDS`: peakY = 1.65)
  // ============================================================================
  const shore=new THREE.Mesh(track(safeMerge(banks)),atelier.paving(marbleMat));
  shore.castShadow=shore.receiveShadow=true;
  shore.name="Riverbank / white marble";
  root.add(shore);
  const marbleParts: THREE.BufferGeometry[] = [];
  const bridgeSegs = 24;
  const bridgeLen = BRIDGE_BOUNDS.maxZ - BRIDGE_BOUNDS.minZ;
  const bridgeW = BRIDGE_BOUNDS.maxX - BRIDGE_BOUNDS.minX;
  for (let i = 0; i < bridgeSegs; i += 1) {
    const t0 = i / bridgeSegs;
    const t1 = (i + 1) / bridgeSegs;
    const tm = (t0 + t1) * 0.5;
    const z0 = BRIDGE_BOUNDS.minZ + t0 * bridgeLen;
    const z1 = BRIDGE_BOUNDS.minZ + t1 * bridgeLen;
    const y0 = Math.sin(t0 * Math.PI) * BRIDGE_BOUNDS.peakY;
    const y1 = Math.sin(t1 * Math.PI) * BRIDGE_BOUNDS.peakY;
    const ym = (y0 + y1) * 0.5;
    const dz = z1 - z0;
    const dy = y1 - y0;
    const slope = Math.atan2(dy, dz);
    const segLen = Math.hypot(dz, dy) + 0.08;
    marbleParts.push(
      transformed(
        new THREE.BoxGeometry(bridgeW, 0.36, segLen),
        0,
        ym - 0.16,
        (z0 + z1) * 0.5,
        -slope,
        0,
        0,
      ),
    );
    // Side arch spandrel stone curbs
    marbleParts.push(
      transformed(new THREE.BoxGeometry(0.32, 0.45, segLen), -bridgeW * 0.48, ym + 0.12, (z0 + z1) * 0.5, -slope, 0, 0),
      transformed(new THREE.BoxGeometry(0.32, 0.45, segLen), bridgeW * 0.48, ym + 0.12, (z0 + z1) * 0.5, -slope, 0, 0),
    );
  }

  const bridgeFace = new THREE.Mesh(track(bridgeReliefGeometry(marbleParts)),atelier.material(finish.bridge));
  bridgeFace.receiveShadow = true;
  root.add(bridgeFace);

  await step();
  await waterside(studio,step);
  await step();

  // Main Hall Elevated Marble Terrace (`MAIN_HALL_TERRACE`, y = 1.15) & Steps
  const mt = MAIN_HALL_TERRACE;
  marbleParts.push(
    transformed(
      new THREE.BoxGeometry(mt.maxX - mt.minX, mt.elevation, mt.maxZ - mt.minZ),
      0,
      mt.elevation * 0.5,
      (mt.minZ + mt.maxZ) * 0.5,
    ),
  );
  hallApproach(studio);

  // Static marble parts merged after all building plinths are collected below!

  // One carved lotus casting for all twenty-two stone posts on the bridge.
  const balusterPositions: Array<[number, number, number]> = [];
  for (let i = 0; i <= 10; i += 1) {
    const t = i / 10;
    const bz = BRIDGE_BOUNDS.minZ + t * bridgeLen;
    const by = Math.sin(t * Math.PI) * BRIDGE_BOUNDS.peakY;
    balusterPositions.push([-bridgeW * 0.47, by, bz], [bridgeW * 0.47, by, bz]);
  }

  const balusterGeo = studio.shape("Fluted bridge post with lotus bud",bridgeStone);
  const balusterInst = new THREE.InstancedMesh(balusterGeo,atelier.material(),balusterPositions.length);
  balusterInst.name="Lotus buds along the two parapets";
  const tmpObj = new THREE.Object3D();
  balusterPositions.forEach(([x, y, z], idx) => {
    tmpObj.position.set(x, y, z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    balusterInst.setMatrixAt(idx, tmpObj.matrix);
  });
  balusterInst.instanceMatrix.needsUpdate = true;
  balusterInst.castShadow = balusterInst.receiveShadow = true;
  root.add(balusterInst);
  studio.outline(balusterInst,0,(BRIDGE_BOUNDS.minZ+BRIDGE_BOUNDS.maxZ)/2,21,bridgeStone,[0,3]);

  const cauldronBowlMesh=lotusBasin(studio);
  await step();
  const drops=waterGarden(studio);
  loosePetals(studio,atmosphere,sharedWaterRipples);
  const cauldronGlowMat = track(createLanternHaloMaterial("#ffcf68"));
  cauldronGlowMat.uniforms.uIntensity.value = 0;
  const cauldronHitGlow = new THREE.Mesh(track(new THREE.CircleGeometry(1.75, 24)), cauldronGlowMat);
  cauldronHitGlow.rotation.x = -Math.PI / 2;
  cauldronHitGlow.position.set(WISHPOND_COVE.centerX, RIM+.02, WISHPOND_COVE.centerZ);
  root.add(cauldronHitGlow);

  // ============================================================================
  // 4. Batched Static Architecture Helpers (Pillars, Walls, Roofs, Caihua, Dougong)
  await step("halls");
  // ============================================================================
  const pillarParts: THREE.BufferGeometry[] = [];
  const wallParts: THREE.BufferGeometry[] = [];
  const roofParts: THREE.BufferGeometry[] = [];
  const goldParts: THREE.BufferGeometry[] = [];
  const timberParts: THREE.BufferGeometry[] = [];
  const caihuaParts: THREE.BufferGeometry[] = [];
  const latticeParts: THREE.BufferGeometry[] = [];
  const paintedParts: THREE.BufferGeometry[] = [];
  const silkParts: THREE.BufferGeometry[] = [];
  const roofMarks:RidgeMark[]=[],hallMarks:RidgeMark[]=[];
  const palaceRoof = (x: number, y: number, z: number, w: number, d: number, h: number, flare: number,
    ridge: number, guards = true) => placePalaceRoof(roofParts, paintedParts, goldParts, x, y, z, w, d, h, flare, ridge, guards, 0, roofMarks);
  const dougongPlacements: Array<{ x: number; y: number; z: number; ry: number; s?: number }> = [];

  // All fixed plaques share one atlas. The hall pair use a separate draw call
  // because their opacity changes during the cutaway.
  const plaqueCanvas = document.createElement("canvas");
  plaqueCanvas.width = columns * cellW;
  plaqueCanvas.height = rows * cellH;
  const plaqueCtx = plaqueCanvas.getContext("2d")!;
  const plaqueSlots = new Map<string, number>();
  const fixedBoards: THREE.BufferGeometry[] = [], hallBoards: THREE.BufferGeometry[] = [];
  const addPlaque = (
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ry = 0,
    variant: "imperialBlue" | "vermilion" | "jade" = "imperialBlue",
    boards: THREE.BufferGeometry[] = fixedBoards,
    frameTarget: THREE.BufferGeometry[] = goldParts,
    backing: THREE.BufferGeometry[] = paintedParts,
  ) => {
    const key = text + variant;
    let slot = plaqueSlots.get(key);
    if (slot === undefined) {
      slot = plaqueSlots.size;
      if (slot >= columns*rows) throw new Error("Palace plaque atlas is full");
      inscribe(plaqueCtx,slot,text,variant,w/h);
      plaqueSlots.set(key, slot);
    }
    const firstPost=backing.length;
    const tiltX = 0.09;
    boards.push(tablet(w,h,slot).rotateX(tiltX).rotateY(ry).translate(x,y,z));
    frameTarget.push(moulding(w,h).rotateX(tiltX).rotateY(ry).translate(x,y,z));

    // Two mortised stiles behind the face and short joists into the
    // lintel. The tilt belongs to the whole assembly, including its back.
    const gallery=text==="照佛樓"||text==="永康閣"||text==="延綏閣";
    const inset=gallery ? .825 : text==="雍和宮"||text===ARCHITECTURAL_PLAQUES.mainHallBlessing ? .76 : w<h ? .503 : w<2.1 ? .371 : .594;
    const strip=Math.min(.162,w*.116,h*.187);
    for(const side of [-1,1]){
      const stile=side*w*.32;
      for(const [color,dx,dy,dz,v,length] of [
        ["#593026",strip,h*.861,.106,-.009,.095],
        ["#633127",strip*.93,h*.266,inset-.073,h*.246,.091+(inset-.073)/2],
        ["#bd862c",strip*1.065,h*.055,.13,h*.238,.106]
      ] as const){
        const wood=colorizedPart(new THREE.BoxGeometry(dx,dy,dz),color,stile,v,-length);
        backing.push(wood.rotateX(tiltX).rotateY(ry).translate(x,y,z));
      }
    }
    if(boards===fixedBoards&&text!==ARCHITECTURAL_PLAQUES.paifang&&text!=="群生仁壽"){
      studio.signs.bind(text,boards.at(-1)!,frameTarget.at(-1)!,...backing.slice(firstPost));
    }
  };

  const both = [-1, 1] as const;
  const ochre = "#eab954", pine = "#17766d", lapis = "#214d77";
  const bar = (parts: THREE.BufferGeometry[], color: string, x: number, y: number, z: number,
    w: number, h: number, d: number, angle = 0) =>
    parts.push(colorizedPart(new THREE.BoxGeometry(w, h, d), color, x, y, z, 0, 0, angle));

  // Recessed shadow line with gold leaf above and below each decorated architrave.
  const lintel = (x: number, y: number, z: number, width: number, height: number, depth: number) => {
    caihuaParts.push(transformed(new THREE.BoxGeometry(width, height, depth), x, y, z));
    for (const sy of both) {
      const edge = y + sy * (height * 0.5 + 0.033);
      bar(paintedParts, pine, x, edge, z, width + 0.10, 0.077, depth + 0.08);
      bar(paintedParts, ochre, x, edge + sy * 0.046, z, width + 0.15, 0.024, depth + 0.108);
    }
  };

  // A pair of swept, sculpted sparrow braces under the collar, viewed from either side.
  const bracket = (x: number, top: number, z: number, s: number) => {
    const profile = new THREE.Shape();
    profile.moveTo(0, 0);
    profile.lineTo(1.46, 0);
    profile.lineTo(1.37, -0.13);
    profile.quadraticCurveTo(1.2, -0.36, 0.97, -0.27);
    profile.quadraticCurveTo(0.83, -0.46, 0.65, -0.4);
    profile.quadraticCurveTo(0.64, -0.72, 0.4, -0.69);
    profile.lineTo(0.29, -0.88);
    profile.lineTo(0.0, -0.88);
    profile.closePath();
    for (const sx of both) {
      const wing = new THREE.ExtrudeGeometry(profile, { depth: 0.36, bevelEnabled: false, curveSegments: 5 });
      wing.translate(0, 0, -0.18).scale(s, s, s);
      paintedParts.push(colorizedPart(wing, pine, x, top, z, 0, sx > 0 ? 0 : Math.PI));
      for (const sz of both) {
        const spiral = new THREE.CubicBezierCurve3(
          new THREE.Vector3(0.29, -0.68, 0), new THREE.Vector3(0.46, -0.29, 0),
          new THREE.Vector3(0.86, -0.16, 0), new THREE.Vector3(1.31, -0.12, 0),
        );
        const edge = new THREE.TubeGeometry(spiral, 8, 0.032, 5, false);
        edge.scale(s, s, s).rotateY(sx > 0 ? 0 : Math.PI).translate(x, top, z + sz * 0.19 * s);
        goldParts.push(edge);
      }
    }
  };

  // Turned stone drums, gilt collars and a stepped plinth bury the posts in the stonework.
  const pillar = (x: number, z: number, top: number, collar: number, radius: number, foot: number) => {
    atelier.light.pier(x,z,radius*1.14);
    const s = radius / 0.34;
    pillarParts.push(transformed(new THREE.CylinderGeometry(0.86 * radius, radius, top, 20), x, top / 2, z));
    const base = new THREE.LatheGeometry([
      [0.48, 0.12], [0.50, 0.21], [0.46, 0.26], [0.41, 0.27], [0.39, 0.32],
      [0.45, 0.39], [0.46, 0.46], [0.43, 0.52], [0.36, 0.56], [0.36, 0.59], [0.30, 0.59],
    ].map(([r, h]) => new THREE.Vector2(r * s, h * s)), 16);
    marbleParts.push(
      transformed(new THREE.BoxGeometry(1.10 * s, 0.22 * s, 1.12 * s), x, foot + 0.11 * s, z),
      transformed(base, x, foot, z),
    );
    for (const [y, r] of [[foot + 0.61 * s, 0.36], [foot + 0.73 * s, 0.35],
      [collar - 0.76 * s, 0.32], [collar - 0.52 * s, 0.32], [collar - 0.43 * s, 0.34]]) {
      goldParts.push(transformed(new THREE.CylinderGeometry(r * s, r * s, 0.045 * s, 18), x, y, z));
    }
    paintedParts.push(colorizedPart(new THREE.CylinderGeometry(0.31*s, 0.32*s, 0.20*s), lapis, x, collar - 0.64*s, z));
    bar(paintedParts, lapis, x, collar - 0.10*s, z, 0.72*s, 0.22*s, 0.76*s);
    bar(paintedParts, ochre, x, collar - 0.23*s, z, 0.76*s, 0.052*s, 0.78*s);
  };

  // Suspended red silk palace lanterns. Twelve gores share a pleated surface with inset seams.
  // Courtyard Compound Walls (`COURTYARD_WALLS`)
  const cw = COURTYARD_WALLS;
  const plinth=new Model();
  const addCompoundWallSegment = (x0: number, z0: number, x1: number, z1: number, h = 3.5) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const ang = Math.atan2(x1 - x0, z1 - z0);
    atelier.light.mark(cx,cz,Math.abs(x1-x0)+.86,Math.abs(z1-z0)+.86,1.43,.57,.88,.74);
    // A dressed stone foot remains visible through a close orbit, even
    // while the painted panels above it yield to the line of sight.
    const courses=Math.max(1,Math.ceil(len/1.537)),step=len/courses;
    const coping=["#d7d1bc","#c0bfaf","#c9cabb","#c5c3b8"];
    plinth.place([cx,0,cz],ang,()=>{
      plinth.bevel(finish.slate,[0,.112,0],.936,.242,len,.014,"#b3afa6");
      for(let i=0;i<courses;i++){
        const z=(i+.5)*step-len*.5;
        plinth.bevel(finish.marble,[0,.262,z],.982,.083,step-.007,.009, coping[i%4]);
      }
    });
    wallParts.push(transformed(new THREE.BoxGeometry(0.85, h, len), cx, h * 0.5, cz, 0, ang, 0));
    roofParts.push(
      transformed(
        createCurvedRoofGeometry(len + 0.3, 1.55, 0.58, 0.12, 10, 6).rotateY(-Math.PI / 2),
        cx,
        h,
        cz,
        0,
        ang,
        0,
      ),
    );
  };
  for(const [x,z,u,v,height] of COMPOUND_PANELS)addCompoundWallSegment(x,z,u,v,height);

  // Corner & Gate Jamb Pillars
  for (const [px, pz] of [
    ...COMPOUND_CORNERS,
    [cw.eastX, cw.eastGateMinZ],
    [cw.eastX, cw.eastGateMaxZ],
    [cw.westX, cw.westMoonGateMinZ],
    [cw.westX, cw.westMoonGateMaxZ],
  ]) {
    plinth.bevel(finish.slate,[px,.145,pz],1.374,.327,1.374,.023);
    plinth.bevel(finish.marble,[px,.321,pz],1.401,.086,1.401,.011,"#bab9a8");
    wallParts.push(transformed(new THREE.BoxGeometry(2*CORNER_HALF, 4.1, 2*CORNER_HALF), px, 2.05, pz));
    roofParts.push(transformed(createOctagonalRoofGeometry(1.15, 0.9, 0.22, 24, 8), px, 4.35, pz));
    goldParts.push(transformed(new THREE.SphereGeometry(0.18, 24, 16), px, 4.95, pz));
  }

  studio.mesh("Precinct / slate foot and bevelled coping",plinth,false);
  finishEnclosure(studio);

  // Modular covered walks, aligned with the collision line along the inner walls.
  // Build in the bay's local frame, rotate once and append to existing material
  // batches. The columns never narrow the established route through a side gate.
  const arcade = (x: number, z: number, angle: number, width: number, bays: number,
    kind: "cloister" | "annex" | "gateway" | "watergate") => {
    const opening = kind === "gateway" || kind === "watergate";
    const existingWall = kind === "cloister";
    const tall = kind === "watergate";
    const eave = tall ? 7.42 : opening ? 5.32 : existingWall ? 4.15 : 4.83;
    const widthPerBay = width / bays;
    const arrays = [roofParts, paintedParts, goldParts, wallParts, timberParts, silkParts,
      latticeParts, caihuaParts, marbleParts, pillarParts];
    const starts = arrays.map(parts => parts.length);
    const firstMark = roofMarks.length;

    const smallLantern = (lx: number, lz: number) => {
      const h = eave - 1.39;
      silkParts.push(transformed(new THREE.SphereGeometry(0.235, 9, 6), lx, h, lz, 0, 0, 0, 1, 1.23, 1));
      for (const sy of both) {
        goldParts.push(transformed(new THREE.CylinderGeometry(0.128, 0.128, 0.07, 8), lx, h + sy * 0.273, lz));
      }
      timberParts.push(transformed(new THREE.BoxGeometry(0.045, 0.37, 0.045), lx, h + 0.46, lz));
      bar(paintedParts, "#be2f21", lx, h - 0.48, lz, 0.077, 0.38, 0.077);
    };
    if (!opening) {
      if (!existingWall) {
        wallParts.push(transformed(new THREE.BoxGeometry(width, eave + 0.44, 1.20), 0, eave/2-0.22, -0.19));
      }
      marbleParts.push(transformed(new THREE.BoxGeometry(width, 0.22, 1.24), 0, 0.11, 0.30));
      for (let i = 0; i < bays; i++) {
        const lx = (i + 0.5) * widthPerBay - width/2;
        if (i % 4 !== 0 || bays < 4) {
          const rise = (i % 3 === 1 ? 0.32 : 0.96);
          const h = eave - 1.12 - rise;
          for (const side of both) {
            latticeParts.push(transformed(new THREE.BoxGeometry(widthPerBay * 0.398, h, 0.145),
              lx + side * widthPerBay * 0.204, rise + h/2, 0.467));
          }
          timberParts.push(transformed(new THREE.BoxGeometry(widthPerBay * 0.86, 0.121, 0.22), lx, rise, 0.50));
        }
        if (i % 3 === 1) smallLantern(lx, 0.90);
      }
    }
    for (let i = 0; i <= bays; i++) {
      if (opening && i > 0 && i < bays) continue;
      const px = i * widthPerBay - width/2;
      const list = opening ? [-0.79, 0.79] : [0.64];
      for (const lz of list) {
        pillarParts.push(transformed(new THREE.CylinderGeometry(0.151, 0.183, eave - 0.40, 10),
          px, (eave - 0.40)/2, lz));
        marbleParts.push(transformed(new THREE.CylinderGeometry(0.21, 0.25, 0.37, 10), px, 0.185, lz));
        bar(paintedParts, ochre, px, eave - 1.0, lz, 0.38, 0.085, 0.39);
        bar(paintedParts, lapis, px, eave - 0.89, lz, 0.47, 0.16, 0.46);
        bar(paintedParts, pine, px, eave - 0.79, lz, 0.87, 0.11, 0.53);
      }
    }
    if (opening&&!tall) {
      for (const side of both) {
        smallLantern(side * (width/2 - 0.78), 0.86);
        smallLantern(side * (width/2 - 0.78), -0.86);
      }
    }
    for (let i = 0; i < bays; i++) {
      const lx = (i + 0.5) * widthPerBay - width/2;
      caihuaParts.push(transformed(new THREE.BoxGeometry(widthPerBay, 0.52, opening ? 2.18 : 1.77),
        lx, eave - 0.52, 0));
    }
    bar(paintedParts, pine, 0, eave - 0.22, 0, width + 0.62, 0.27, 2.68);
    bar(paintedParts, ochre, 0, eave - 0.82, 0, width + 0.22, 0.078, opening ? 2.23 : 1.89);
    palaceRoof(0, eave, 0, width + (opening ? 2.85 : 1.66), opening ? 5.68 : 4.26,
      tall ? 3.53 : opening ? 2.21 : 1.49, opening ? 0.51 : 0.30, width * 0.42, false);
    if (tall) {
      // The glazed roof is part of the roof batch. Its arched sluice,
      // galleries and lanterns share the water garden's stone materials.
      for(const side of both)wallParts.push(transformed(
        new THREE.BoxGeometry(3.36,6.85,3.25),side*(width/2-1.72),3.42,0));
    }
    setRoof(roofMarks,firstMark,new THREE.Matrix4().makeRotationY(angle),x,0,z);
    arrays.forEach((parts, k) => {
      for (let i = starts[k]; i < parts.length; i++) parts[i].rotateY(angle).translate(x, 0, z);
    });
  };

  for (const side of both) {
    const inward = -side * Math.PI / 2;
    const gateMin = side > 0 ? cw.eastGateMinZ : cw.westMoonGateMinZ;
    const gateMax = side > 0 ? cw.eastGateMaxZ : cw.westMoonGateMaxZ;
    const gateX = side * cw.eastX;
    const south = 4.68;
    const north = -49.14;
    arcade(gateX, (south + gateMax)/2, inward, south - gateMax - 1.31, side > 0 ? 6 : 7, "cloister");
    arcade(gateX, (north + gateMin)/2, inward, gateMin - north - 1.31, side > 0 ? 6 : 4, "cloister");
    if(side>0)arcade(gateX, (gateMin + gateMax)/2, inward, gateMax - gateMin, 2, "gateway");

    // Outer backdrop occupies the strip beyond the playable area. The bridge
    // remains open to two distinct framed river views, one at each end.
    arcade(side * 46.55, 40.92, inward, 35.58, 8, "annex");
    arcade(side * 46.55, 17.0, inward, 12.31, 3, "watergate");
    arcade(side * 46.55, -6.24, inward, 34.31, 8, "annex");
    arcade(side * 46.55, -41.28, inward, 35.92, 8, "annex");
    arcade(side * 27.17, 58.42, Math.PI, 38.64, 8, "annex");
  }
  await step();
  entrance(studio);

  // ===== 5. 寰海尊親 3-Arch Imperial Paifang (`(0, 37.5)`) =====
  gateGuardians(studio);
  const wind=southWind(studio);
  const pz = 37.5;
  // The axial paifang has three open bays and nine overlapping rooflets. Its rear
  // inscription differs from the south face. Keep the central route and both side bays open.
  for (const px of [-7.2, -3.1, 3.1, 7.2]) {
    const inner = Math.abs(px) < 4;
    pillar(px, pz, inner ? 7.34 : 5.72, inner ? 4.50 : 4.10, 0.34, 0);
    if (!inner) bracket(px, 4.08, pz, 0.87);
    if (inner) bracket(px, 4.54, pz, 1.02);
    for (const sz of both) {
      // Paired inscribed pier clamps and little scrolls at the base of each red post.
      const clamp = new THREE.Shape();
      clamp.moveTo(0.19, 0);
      clamp.lineTo(0.90, 0);
      clamp.lineTo(0.9, 0.29);
      clamp.bezierCurveTo(0.86, 0.73, 0.51, 0.67, 0.49, 1.22);
      clamp.lineTo(0.19, 1.22);
      clamp.closePath();
      const stone = new THREE.ExtrudeGeometry(clamp, { depth: 0.38, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.028, bevelSegments: 2, curveSegments: 8 });
      stone.translate(0, 0, -0.19).rotateY(-sz * Math.PI / 2).translate(px, 0.03, pz);
      marbleParts.push(stone);
    }
    const y = inner ? 6.42 : 4.99;
    lintel(px, y - 0.32, pz, 1.05, 0.38, 1.68);
    palaceRoof(px, y, pz, 1.76, 2.70, 0.81, 0.22, 0.42, false);
  }
  for (const sx of both) {
    const x = sx * 5.15;
    lintel(x, 4.45, pz, 4.28, 0.54, 0.74);
    lintel(x, 5.15, pz, 3.58, 0.40, 0.66);
    lintel(x, 5.60, pz, 3.66, 0.25, 0.94);
    palaceRoof(x, 4.93, pz, 3.44, 2.24, 0.62, 0.19, 1.20, false);
    palaceRoof(x, 5.99, pz, 4.51, 2.66, 1.06, 0.31, 1.40);
    for (const sign of both) {
      for (let i = -2; i <= 2; i++) {
        dougongPlacements.push({ x: x + i * 0.75, y: 5.44, z: pz + sign*0.48, ry: sign > 0 ? 0 : Math.PI, s: 0.68 });
      }
    }
  }
  lintel(0, 4.92, pz, 6.43, 0.63, 0.94);
  lintel(0, 5.46, pz, 6.50, 0.16, 1.03);
  lintel(0, 6.23, pz, 6.38, 1.02, 0.95);
  lintel(0, 6.99, pz, 6.95, 0.21, 1.14);
  for (const sign of both) {
    for (let i = -4; i <= 4; i++) {
      dougongPlacements.push({ x: 0.76 * i, y: 6.88, z: pz + sign * 0.56, ry: sign > 0 ? 0 : Math.PI, s: 0.81 });
    }
    for (const x of [-2.92, -2, 2, 2.92]) {
      bar(paintedParts, lapis, x, 6.22, pz + sign*0.49, 0.13, 1.13, 0.11);
      bar(paintedParts, ochre, x, 6.22, pz + sign*0.55, 0.034, 1.13, 0.017);
    }
  }
  palaceRoof(0, 7.42, pz, 7.96, 3.20, 1.54, 0.38, 2.74);
  addPlaque(ARCHITECTURAL_PLAQUES.paifang, 0, 6.19, pz + 0.65, 3.64, 1.14, 0, "imperialBlue");
  addPlaque("群生仁壽", 0, 6.19, pz - 0.65, 3.64, 1.14, Math.PI, "imperialBlue");

  // ===== 6. 松風茶亭 Tea Pavilion (`(31.5, 37.0)`) =====
  await step();
  const serveTea=teaHouse(studio,atmosphere);
  addPlaque(ARCHITECTURAL_PLAQUES.teaPavilion,31.5,3.758,39.509,2.313,.72,0,"jade");

  await step();
  zhaotai(studio,addPlaque,ARCHITECTURAL_PLAQUES.zhaotaiGate);
  await step();
  const towers=towerPair(studio,addPlaque);
  await step();
  welcomeGate(studio,addPlaque);
  await step();
  gateShrine(studio);
  const pluck=pearLute(studio);

  // Hexagonal, double-eaved bronze censer on the processional walk.
  await step();
  const censer=imperialCenser(studio);
  const offering=offeringTable(studio,atmosphere);

  const wheels=wheelGallery(studio);

  // ===== 11. East Tianji 2-Tier Pavilion (`(34.0, -19.5)`) & Curio Basin (`(38.6, -10.6)`) =====
  await step();
  const dial=eastCourt(studio);
  addPlaque(ARCHITECTURAL_PLAQUES.tianjiPavilion,34,7.228,-16.876,2.013,.741,0,"imperialBlue");

  // The west portal opens across the wall, aligned with the garden walk.
  await step();
  const press=westCourt(studio);
  const telescope=cloudTerrace(studio);
  addPlaque(ARCHITECTURAL_PLAQUES.stelePavilion,-34.5,4.692,-35.438,2.441,.812);
  const steleBodyMat = track(
    createPainterlyMaterial({
      map:steleTex,bumpMap:steleTex,bumpScale:-.017,
      emissiveMap:steleTex,emissive:0xffedcf,emissiveIntensity:.36,
      roughness:.572,metalness:.165,
      atmosphere,
    }),
  );
  // South, east, north, west. The atlas is read top to bottom.
  for(const [i,slot] of [1,0,3,2].entries()){
    const inscription=track(new THREE.PlaneGeometry(1.284,2.487));
    const uv=inscription.getAttribute("uv");
    for(let j=0;j<uv.count;j++)uv.setXY(j,(uv.getX(j)+slot%2)*.5,(uv.getY(j)+1-(slot>>1))*.5);
    const a=i*Math.PI/2;
    const slab=new THREE.Mesh(inscription,steleBodyMat);
    slab.rotation.y=a;
    slab.position.set(stele.x+.867*Math.sin(a),2.851,stele.z+.867*Math.cos(a));
    slab.receiveShadow=true;
    studio.limit(slab,stele.x,stele.z,42);
    root.add(slab);
  }

  await step();
  const lots=lotTables(studio);
  const beads=countingDesk(studio);

  // White marble plinth for the main hall terrace
  marbleParts.push(
    transformed(new THREE.BoxGeometry(mt.maxX - mt.minX + 0.5, 0.24, mt.maxZ - mt.minZ + 0.5), 0, 0.12, (mt.minZ + mt.maxZ) * 0.5),
  );

  await step();
  await northernPrecinct(studio,addPlaque,step);
  await step();
  // Hang the sign on the exposed side of the spanning beam. Join its
  // gilt edge and two brackets before the static fittings are merged.
  addPlaque("五百羅漢山",0,CARVED_HILL.y+5.014,CARVED_HILL.z-.729,2.497,.576,Math.PI,"jade");
  lightHall(studio,addPlaque);
  await step();
  // Merge all static batched architectural meshes!
  const staticMarbleMesh = new THREE.Mesh(track(safeMerge(marbleParts)), marbleMat);
  staticMarbleMesh.receiveShadow = true;
  staticMarbleMesh.castShadow = true;
  root.add(staticMarbleMesh);

  const staticTrimMesh = new THREE.Mesh(track(studio.signs.batch(safeMerge(paintedParts, true),paintedParts)), dougongMat);
  staticTrimMesh.receiveShadow = true;
  root.add(staticTrimMesh);
  const silkMat = track(createPainterlyMaterial({
    color: "#ed351d", roughness: 0.71, celStrength: 0.38, rimScale: 0.28,
    emissive: "#ff4a11", emissiveIntensity: 0.39, atmosphere,
  }));
  const staticSilkMesh = new THREE.Mesh(track(safeMerge(silkParts)), silkMat);
  root.add(staticSilkMesh);

  const staticPillarsMesh = new THREE.Mesh(track(safeMerge(pillarParts)), pillarMat);
  const staticWallsMesh = new THREE.Mesh(track(safeMerge(wallParts)), atelier.masonry(vermilionMat));
  staticWallsMesh.name="Vermilion precinct walls";
  const staticRoofsMesh = new THREE.Mesh(track(safeMerge(roofParts)), glazedRoofMat);
  const staticGoldMesh = new THREE.Mesh(track(studio.signs.batch(safeMerge(goldParts),goldParts)), goldMat);
  const staticTimberMesh = new THREE.Mesh(track(safeMerge(timberParts)), timberDarkMat);
  const staticCaihuaMesh = new THREE.Mesh(track(safeMerge(caihuaParts)), caihuaMat);
  const staticLatticeMesh = new THREE.Mesh(track(safeMerge(latticeParts)), latticeEmissiveMat);

  for (const m of [
    staticPillarsMesh,
    staticWallsMesh,
    staticTimberMesh,
    staticCaihuaMesh,
    staticLatticeMesh,
  ]) {
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
  }
  staticRoofsMesh.castShadow = true;
  staticRoofsMesh.receiveShadow = false;
  root.add(staticRoofsMesh);
  staticGoldMesh.castShadow = false;
  staticGoldMesh.receiveShadow = true;
  root.add(staticGoldMesh);

  // Single InstancedMesh for all exterior Dougong (`斗拱`) bracket clusters
  const dougongGeo = track(createDougongClusterGeometry());
  const staticDougongInst = new THREE.InstancedMesh(
    dougongGeo,
    dougongMat,
    dougongPlacements.length,
  );
  staticDougongInst.castShadow = true;
  staticDougongInst.receiveShadow = true;
  dougongPlacements.forEach((dp, idx) => {
    tmpObj.position.set(dp.x, dp.y, dp.z);
    tmpObj.rotation.set(0, dp.ry, 0);
    tmpObj.scale.setScalar(dp.s ?? 1);
    tmpObj.updateMatrix();
    staticDougongInst.setMatrixAt(idx, tmpObj.matrix);
  });
  staticDougongInst.instanceMatrix.needsUpdate = true;
  root.add(staticDougongInst);

  // ============================================================================
  // 13. 雍和正殿 Main Hall Interior + Animated Live-Cutaway Exterior Roof
  // ============================================================================
  const mainHallInteriorGroup = new THREE.Group();
  mainHallInteriorGroup.position.set(0, mt.elevation, 0);
  root.add(mainHallInteriorGroup);

  await step();
  // Polished fired brick laid inside the hall.
  const jzMat = track(sanctumFloor(jinzhuanTex,carpetTex));
  const hallFloorGeo = track(new THREE.PlaneGeometry(HALL_SLAB.width,HALL_SLAB.depth).rotateX(-Math.PI/2));
  const hallFloor = new THREE.Mesh(hallFloorGeo, jzMat);
  hallFloor.position.set(0,HALL_SLAB.rise,HALL_SLAB.z);
  mainHallInteriorGroup.add(hallFloor);

  const posts=hallPosts(studio,mainHallInteriorGroup,jinzhuanTex,jzMat.uniforms.dim);

  // The ceiling ends at 6.45. Leave 7 mm of overlap, below the lowest
  // course of tiles at the outside of the back wall.
  const ceilingJoint = 6.457;
  const intWallMesh = new THREE.Mesh(
    track(
      safeMerge([
        transformed(new THREE.BoxGeometry(24.8, ceilingJoint, 0.55), 0, ceilingJoint/2, -46.55),
        transformed(new THREE.BoxGeometry(0.55, ceilingJoint, 17.8), -12.05, ceilingJoint/2, -37.8),
        transformed(new THREE.BoxGeometry(0.55, ceilingJoint, 17.8), 12.05, ceilingJoint/2, -37.8),
        transformed(new THREE.BoxGeometry(24.6, ceilingJoint-5.95, 0.45), 0, (5.95+ceilingJoint)/2, -29.1),
      ]),
    ),
    vermilionMat,
  );
  intWallMesh.castShadow = true;
  intWallMesh.receiveShadow = true;
  mainHallInteriorGroup.add(intWallMesh);

  // A sealed backing catches daylight above the openwork coffers.
  const ceilingBacking=track(new THREE.MeshBasicMaterial({color:"#201518"}));
  ceilingBacking.shadowSide=THREE.DoubleSide;
  // Main flat coffered canopy with octagonal cutout centered over altar/Buddha (x = 0, z = -41.0)
  const ceilingShape = new THREE.Shape();
  ceilingShape.moveTo(-12.1, -8.8);
  ceilingShape.lineTo(12.1, -8.8);
  ceilingShape.lineTo(12.1, 8.8);
  ceilingShape.lineTo(-12.1, 8.8);
  ceilingShape.closePath();
  const caissonOpening = new THREE.Path();
  const caissonRadius = crown.radius;
  const caissonLocalZ = crown.z + 37.8;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const hx = Math.cos(a) * caissonRadius;
    const hy = caissonLocalZ + Math.sin(a) * caissonRadius;
    if (i === 0) caissonOpening.moveTo(hx, hy);
    else caissonOpening.lineTo(hx, hy);
  }
  caissonOpening.closePath();
  ceilingShape.holes.push(caissonOpening);

  const ceilingCanopyGeo = new THREE.ShapeGeometry(ceilingShape)
    .rotateX(Math.PI/2).translate(0,crown.ceiling,-37.8);
  const caissonCapGeo = new THREE.CircleGeometry(caissonRadius+.08,8)
    .rotateZ(Math.PI/8).rotateX(Math.PI/2).translate(crown.x,crown.top,crown.z);
  // Turn the collar inwards. It can share the backing's front faces,
  // with no further draw in either the shadow map or the main view.
  const reveal=new THREE.CylinderGeometry(caissonRadius,caissonRadius,
    crown.top-crown.ceiling+.014,8,1,true).rotateY(Math.PI/8)
    .translate(crown.x,(crown.top+crown.ceiling)*.5,crown.z);
  const ids=reveal.index!.array;
  for(let i=0;i<ids.length;i+=3)[ids[i],ids[i+1]]=[ids[i+1],ids[i]];
  reveal.computeVertexNormals();
  const seal=new THREE.Mesh(track(safeMerge([ceilingCanopyGeo,caissonCapGeo,reveal])),ceilingBacking);
  seal.castShadow=true;
  mainHallInteriorGroup.add(seal);

  // The decorated screen and altar remain visible through the open doors.
  // The room is already furnished when seen from the gate and stair.
  // Its walls, floor and lit ceiling remain in place through the threshold.
  studio.limit(mainHallInteriorGroup,0,-37,53);
  const shrine = new THREE.Group();
  shrine.position.z = 44;
  const shrineView = new THREE.LOD();
  shrineView.position.set(0, mt.elevation, -44);
  shrineView.addLevel(shrine, 0);
  shrineView.addLevel(new THREE.Group(), 83, 0.025);
  root.add(shrineView);
  const silk:[number,number,number,number][]=[];
  const screenPanels: THREE.BufferGeometry[] = [];
  const roomGold: THREE.BufferGeometry[] = [], roomTrim: THREE.BufferGeometry[] = [];
  const hangings: THREE.BufferGeometry[] = [];
  // Shallow thresholds distinguish the enclosed room from the sunlit stair.
  for(const [z,strip,d] of [[-28.91,"#582013",.22],[-29.037,"#c1873c",.028],
    [-29.126,"#8a532b",.036],[-29.231,"#a46136",.026]] as const) {
    bar(roomTrim,strip,0,.019,z,24.33,.028,d);
  }
  const banner=(x:number,z:number,angle:number) => {
    const cloth=new THREE.PlaneGeometry(.91,2.84,32,12);
    const p=cloth.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i);
      p.setZ(i,.023*Math.sin(u*24+v*.27)+.038*Math.cos(9*u+v*.23));
      p.setY(i,v-.043*Math.cos(3.46*u));
    }
    cloth.rotateY(angle).translate(x,3.34,z);
    hangings.push(cloth);
    for (const [y,w] of [[1.864,1],[4.805,1.12]]) {
      roomGold.push(new THREE.CylinderGeometry(.033,.033,w,10).rotateZ(Math.PI/2)
        .rotateY(angle).translate(x,y,z));
    }
    for(let j=-6;j<=6;j++){
      const len=.124+.018*Math.cos(j*2.35);
      roomGold.push(transformed(new THREE.CylinderGeometry(.013,.018,len,5),
        x+.07*j*Math.cos(angle),1.864-len/2,z-.07*j*Math.sin(angle)));
    }
  };
  const {shade:enamel,arm}=hallTimbers(studio,mainHallInteriorGroup);
  const relief=skyWell(studio,mainHallInteriorGroup,enamel);
  const carvings={...relief,...posts,arm};
  for(const hand of both){
    // Dark joinery under the lattice, a carved sill and narrow borders
    // carry the side walls down to the slate.
    bar(roomTrim,"#32161a",hand*11.57,.396,-37.899,.35,.792,17.0);
    bar(roomTrim,"#391816",hand*8.77,.234,-46.02,6.03,.468,.32);
    bar(roomTrim,"#3a170f",hand*11.57,4.871,-37.899,.36,.248,17.0);
    for(const y of [.086,.168,.694,.786]){
      bar(roomTrim,y<.79&&y>.77?"#562013":"#a06938",hand*11.377,y,-37.899,.068,y>.77?.089:.029,17.0);
    }
    for (let i=0; i<4; i++) {
      if(i%2===1)banner(hand*(6.68+1.47*i),-45.843,0);
      screenPanels.push(transformed(new THREE.BoxGeometry(1.38,4.36,0.25),
        hand * (6.68 + 1.47*i), 2.65,-46.19));
    }
    for (let i=0; i<11; i++) {
      if(i%3===1)banner(hand*11.26,-45.27+1.48*i,-hand*Math.PI/2);
      bar(roomTrim,"#552014",hand*11.58,2.76,-44.53+1.48*i,.138,4.05,.077);
      bar(roomTrim,"#633121",hand*11.387,.43,-45.27+1.48*i,.062,.411,1.352);
      screenPanels.push(transformed(new THREE.BoxGeometry(1.37,3.96,0.25),
        11.72*hand,2.77,-45.27+1.48*i,0, -hand*Math.PI/2));
    }
    for (const [x,z,size] of [[5.56,-38.22,.74],[8.18,-38.22,0.90],[7.15,-45.62,1.07],
      [3.65,-30.52,0.82],[7.36,-30.52,0.81]]) {
      silk.push([hand*x,z===-38.22?5.47:5.19,z,size]);
    }
  }
  hanging(studio,"red",silk,46,mainHallInteriorGroup);
  const standards=track(new THREE.MeshBasicMaterial({map:track(altarSilk()),color:"#bd9973",side:THREE.DoubleSide}));
  mainHallInteriorGroup.add(new THREE.Mesh(track(safeMerge(hangings)),standards));
  const windows=atelier.clone(latticeEmissiveMat);
  windows.color.set("#be9187");
  windows.emissive.set("#df9761");
  windows.emissiveIntensity=.086;
  mainHallInteriorGroup.add(
    new THREE.Mesh(track(safeMerge(roomGold)),goldMat),
    new THREE.Mesh(track(safeMerge(roomTrim,true)),dougongMat),
    new THREE.Mesh(track(safeMerge(screenPanels)),windows),
  );
  await step("images");
  const precious=sanctumTextures();
  const animateShrine=buildThreeAges(shrine,track,studio.gallery,precious,castings);
  await step();
  northernIcons(studio,precious,castings);
  await step();
  const cabinet=await nanmu(studio,precious,step,castings);
  seatedBudai(studio,precious,castings);
  treasures(studio,atmosphere);
  await step();
  const rosewood=new RosewoodMountain(studio);
  await step();
  const arrange=flowerOffering(studio),eaves=eaveChimes(studio);

  // The moving fire is independent of the altar's batched metalwork.
  const flameGeo = track(new THREE.SphereGeometry(1, 15, 11));
  const wick = flameGeo.getAttribute("position");
  for(let i=0;i<wick.count;i++){
    const h=wick.getY(i),r=.049*(1-.5*h);
    wick.setXYZ(i,wick.getX(i)*r+.018*h*h,.115*h,wick.getZ(i)*r);
  }
  const flameMat = track(new THREE.MeshBasicMaterial({color:new THREE.Color(3.86,1.79,.41)}));
  const lampHaloGeo = track(new THREE.PlaneGeometry(1.27,1.27));
  const lampHaloMat = track(createLanternHaloMaterial("#ffb144"));
  const ignitionTimes = new Float64Array(WORLD_BUTTER_LAMPS.length).fill(-10);
  let previousLights:readonly boolean[]|undefined;
  const lampFlameInst = new THREE.InstancedMesh(flameGeo, flameMat, WORLD_BUTTER_LAMPS.length);
  const lampHaloInst = new THREE.InstancedMesh(lampHaloGeo, lampHaloMat, WORLD_BUTTER_LAMPS.length);

  // prepareViews may compile before the first setLitLamps tick. Bounds must
  // include the entire row even when its first frame has no active lights.
  for(const row of [lampFlameInst,lampHaloInst]){
    row.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.3,-41.3),5.71);
    track(row);
  }
  mainHallInteriorGroup.add(lampFlameInst, lampHaloInst);

  await step();
  const percussion=woodenFish(studio,mainHallInteriorGroup);
  const choir=chantingHall(studio,mainHallInteriorGroup,atmosphere);

  await step();
  // ===== Live-Cutaway Main Hall Exterior Group (`mainHallExteriorGroup`) =====
  const mainHallExteriorGroup = new THREE.Group();
  mainHallExteriorGroup.position.set(0, mt.elevation, 0);
  root.add(mainHallExteriorGroup);

  // Material.clone copies data but not onBeforeCompile. Preserve the atmosphere,
  // so the far hall receives exactly the same haze and shadow floor as the gate.
  const cutawayMaterial = (source: THREE.MeshStandardMaterial) => {
    const copy = track(source.clone());
    copy.onBeforeCompile = source.onBeforeCompile;
    copy.customProgramCacheKey = source.customProgramCacheKey;
    return copy;
  };
  const extRoofMat = cutawayMaterial(glazedRoofMat);
  extRoofMat.forceSinglePass = true;
  const extWallMat = cutawayMaterial(vermilionMat);
  const extLatticeMat = cutawayMaterial(latticeEmissiveMat);
  const extGoldMat = cutawayMaterial(goldMat);
  const extCaihuaMat = cutawayMaterial(caihuaMat);
  const extDougongMat = cutawayMaterial(dougongMat);

  const extWallParts: THREE.BufferGeometry[] = [
    transformed(new THREE.BoxGeometry(25.2, 5.4, 0.65), 0, 2.7, -46.8), // Back wall
    transformed(new THREE.BoxGeometry(0.65, 5.4, 18.2), -12.3, 2.7, -37.8), // West wall
    transformed(new THREE.BoxGeometry(0.65, 5.4, 18.2), 12.3, 2.7, -37.8), // East wall
    transformed(new THREE.BoxGeometry(6.78, 5.4, 0.55), -8.96, 2.7, -28.8), // Front-left wall
    transformed(new THREE.BoxGeometry(6.78, 5.4, 0.55), 8.96, 2.7, -28.8), // Front-right wall
  ];
  const extLatticeParts: THREE.BufferGeometry[] = [];
  const extCaihuaParts: THREE.BufferGeometry[] = [
    transformed(new THREE.BoxGeometry(24.6, 0.62, 0.42), 0, 5.15, -28.7), // Lower front architrave
    transformed(new THREE.BoxGeometry(24.6, 0.62, 0.42), 0, 5.15, -46.8), // Lower back architrave
    transformed(new THREE.BoxGeometry(18.2, 0.62, 0.42), -12.3, 5.15, -37.8, 0, Math.PI / 2, 0),
    transformed(new THREE.BoxGeometry(18.2, 0.62, 0.42), 12.3, 5.15, -37.8, 0, Math.PI / 2, 0),
  ];
  // Divide long beam textures into individual bays so the gilt medallions
  // keep their circular proportions when viewed close to the entrance.
  for (const beam of extCaihuaParts) {
    const uv = beam.getAttribute("uv");
    for(let i=0;i<uv.count;i++) uv.setX(i, uv.getX(i)*4);
  }
  const extRoofParts: THREE.BufferGeometry[] = [];
  const extGoldParts: THREE.BufferGeometry[] = [];
  const extTrimParts: THREE.BufferGeometry[] = [];
  const plan=mainRoof;
  placePalaceRoof(extRoofParts,extTrimParts,extGoldParts,0,plan.eave,plan.z,
    2*plan.w,2*plan.d,plan.rise,plan.kick,plan.crown,true,plan.aperture,hallMarks,plan.shoulder);
  // The painted perimeter leaves the coffered ceiling and altar visible from below.
  for (const s of both) {
    bar(extTrimParts,lapis,0,5.72,-37.8+8.952*s,24.67,.65,.52);
    bar(extTrimParts,lapis,12.077*s,5.72,-37.8,.52,.65,18.42);
    bar(extTrimParts,pine,0,6.01,-37.8+9.362*s,25.8,.18,.733);
    bar(extTrimParts,pine,12.535*s,6.01,-37.8,.736,.18,19.45);
  }
  for (const sign of both) {
    // Side bays face the side paths and echo the painted gallery opposite.
    for (let i = 0; i < 5; i++) {
      const z = -30.55 - i * 3.6;
      for (const offset of [-0.69, 0.69]) {
        extLatticeParts.push(transformed(new THREE.BoxGeometry(1.32, 3.11, 0.17),
          sign * 12.65, 2.8, z + offset, 0, sign * Math.PI / 2));
      }
      extTrimParts.push(colorizedPart(new THREE.CylinderGeometry(0.18, 0.22, 5.26, 14),
        "#9f3221", sign * 12.77, 2.63, z + 1.69));
      extCaihuaParts.push(transformed(new THREE.BoxGeometry(3.56, 0.67, 0.24),
        sign * 12.75, 5.17, z, 0, sign * Math.PI / 2));
    }
  }

  addPlaque(
    ARCHITECTURAL_PLAQUES.mainHall,
    0,
    5.112,
    -27.863,
    3.8,
    1.18,
    0,
    "imperialBlue",
    hallBoards,
    extGoldParts,
    extTrimParts,
  );
  addPlaque(
    ARCHITECTURAL_PLAQUES.mainHallBlessing,
    0,
    5.112,
    -47.718,
    3.664,
    1.08,
    Math.PI,
    "vermilion",
    hallBoards,
    extGoldParts,
    extTrimParts,
  );
  const plaqueMap = track(new THREE.CanvasTexture(plaqueCanvas));
  plaqueMap.colorSpace = THREE.SRGBColorSpace;
  plaqueMap.anisotropy = 4;
  const fixedPlaqueMat = track(createPainterlyMaterial({
    map: plaqueMap, emissiveMap: plaqueMap, emissive: "#fff2d2",
    emissiveIntensity: 0.32, roughness: 0.56, metalness: 0.14, atmosphere, celStrength: 0.5,
  }));
  const extPlaqueMat = cutawayMaterial(fixedPlaqueMat);
  root.add(new THREE.Mesh(track(studio.signs.batch(safeMerge(fixedBoards),fixedBoards)), fixedPlaqueMat));
  mainHallExteriorGroup.add(new THREE.Mesh(track(safeMerge(hallBoards)), extPlaqueMat));
  const mainHallExteriorMats = [
    extRoofMat,
    extWallMat,
    extLatticeMat,
    extGoldMat,
    extCaihuaMat,
    extDougongMat,
    extPlaqueMat,
  ];

  const extTrimMesh = new THREE.Mesh(track(safeMerge(extTrimParts, true)), extDougongMat);
  extTrimMesh.receiveShadow = true;
  mainHallExteriorGroup.add(extTrimMesh);
  const extWallsMesh = new THREE.Mesh(track(safeMerge(extWallParts)), extWallMat);
  const extLatticeMesh = new THREE.Mesh(track(safeMerge(extLatticeParts)), extLatticeMat);
  const extRoofMesh = new THREE.Mesh(track(safeMerge(extRoofParts)), extRoofMat);
  const extGoldMesh = new THREE.Mesh(track(safeMerge(extGoldParts)), extGoldMat);
  const extCaihuaMesh = new THREE.Mesh(track(safeMerge(extCaihuaParts)), extCaihuaMat);
  extWallsMesh.castShadow = true;
  extRoofMesh.castShadow = true;
  extRoofMesh.receiveShadow = false;
  extCaihuaMesh.castShadow = true;

  mainHallExteriorGroup.add(
    extWallsMesh,
    extLatticeMesh,
    extRoofMesh,
    extGoldMesh,
    extCaihuaMesh,
  );

  const setMainHallCutaway = (roofOpacity: number) => {
    const clamped = Math.max(0, Math.min(1, roofOpacity));
    const visible = clamped > 0.015;
    mainHallExteriorGroup.visible = visible;
    if(clamped<.985)mainHallInteriorGroup.visible=true;
    // A solid facade belongs in the opaque pass. Blending even a fully
    // closed roof can fluctuate along fine relief on tile-based GPUs.
    // The damped return to one never quite reaches it in floating point.
    const fading = clamped < .99999;
    for (const m of mainHallExteriorMats) {
      if (m.transparent !== fading) {
        m.transparent = fading;
        m.needsUpdate = true;
      }
      m.opacity = fading ? clamped : 1;
      m.depthWrite = clamped > 0.55;
    }
  };

  const setLitLamps = (lit: readonly boolean[], elapsed: number, evening:boolean, quiet:boolean,radiance:number) => {
    animateShrine(elapsed,lit,evening,quiet,radiance);
    if(mainHallInteriorGroup.visible) {
      jzMat.uniforms.lamps.value=lit.filter(Boolean).length/7;
      jzMat.uniforms.dim.value=evening?1:0;
    }
    lampHaloMat.uniforms.uTime.value = quiet ? 0 : elapsed;
    for (let i = 0; i < WORLD_BUTTER_LAMPS.length; i += 1) {
      const lp = WORLD_BUTTER_LAMPS[i];
      jzMat.uniforms.oil.value[i]=0;
      const isLit = Boolean(lit[i]);
      if (!isLit) {
        tmpObj.position.set(lp.x, 1.24, lp.z);
        tmpObj.rotation.set(0, 0, 0);
        tmpObj.scale.set(0, 0, 0);
        tmpObj.updateMatrix();
        lampFlameInst.setMatrixAt(i, tmpObj.matrix);
        lampHaloInst.setMatrixAt(i, tmpObj.matrix);
      } else {
        if(previousLights && !previousLights[i])ignitionTimes[i]=elapsed;
        const age=elapsed-ignitionTimes[i];
        const flare=quiet ? 1 : Math.min(1,.02+age*5.4)*(1+.57*Math.exp(-Math.pow((age-.28)/.155,2)));
        const flicker = quiet ? 1 : .95 + Math.sin(elapsed * 7.1 + i * 1.9) * .088;
        const h=flare*flicker;
        jzMat.uniforms.oil.value[i]=h;
        const lean=quiet?0:.068*Math.sin(elapsed*3.71+i*.7);
        tmpObj.position.set(lp.x, 1.19+.103*h, lp.z);
        tmpObj.rotation.set(0, 0, lean);
        tmpObj.scale.set(flare,h,flare);
        tmpObj.updateMatrix();
        lampFlameInst.setMatrixAt(i, tmpObj.matrix);
        tmpObj.position.set(lp.x, 1.21+.107*h, lp.z + .06);
        tmpObj.scale.set(h,h,1);
        tmpObj.updateMatrix();
        lampHaloInst.setMatrixAt(i, tmpObj.matrix);
      }
    }
    previousLights=lit;
    lampFlameInst.instanceMatrix.needsUpdate = true;
    lampHaloInst.instanceMatrix.needsUpdate = true;
  };

  const tiled = cutawayMaterial(atelier.material());
  tiled.forceSinglePass = true;
  mainHallExteriorMats.push(tiled);
  carveEaves(studio,mainHallExteriorGroup,tiled);
  const fired=fireRidges(studio,roofMarks,hallMarks,mainHallExteriorGroup,tiled);
  mainHallExteriorMats.push(fired.glaze);
  hangPendants(studio);
  tileRain(studio,shelter,atmosphere);
  stoneRain(studio,atmosphere);
  studio.shadows.finish(root);
  painting.finish();
  await step();
  return {
    root,
    skyDome,
    stars,skyMat,
    mountainRing,
    mountainMat,
    riverMat,
    cauldronBowlMesh,
    cauldronHitGlow,
    pool:poolMotion(studio),
    lights:paperLights(studio),
    censer,offering,
    towers,pluck,
    wheels,lots,beads,press,
    percussion,
    mainHallExteriorGroup,
    guardians:eaveFigures(hallMarks,fired.guardians),
    mainHallExteriorMats,
    mainHallInteriorGroup,carvings,
    latticeEmissiveMat,
    extLatticeEmissiveMat: extLatticeMat,
    shelter,tracks:footprints(studio),
    studio,painting,cabinet,rosewood,serveTea,arrange,eaves,wind,drops,dial,telescope,
    setMainHallCutaway,
    setLitLamps,
    choir,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
