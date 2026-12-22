import {createGinkgoLeafGeometry,windDrop,tintDrop} from "./atelier/petal";
import {lotusLight,lotusProfile} from "./atelier/lotusLight";
import {reedLights} from "./atelier/reedLights";
import {embeddedArt} from "./embeddedArt";
import * as THREE from "three";
import {scatter,sweep,walkLeaves,sweepLeaves,windfallHome,type Point,type Windfall} from "../world/windfall";
import {shelterLamp} from "./lampClearance";
import {GARDEN_ROCKS} from "../world/worldLayout";
import courtGarden from "../assets/palace/garden.webp?inline";
import {gradedBed,gradedGrove,screenGrove} from "./groveVisibility";
import { plantGrove } from "./imperialGrove";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SWATCHES, type TimeOfDay, type Season, type WeatherType } from "../types/sanctuary";
import { sampleGroundElevation } from "../world/navGrid";
import {
  WORLD_PROPS,
} from "../world/worldLayout";
import {
  createIncenseSmokeMaterial,
  createLanternHaloMaterial,
  createPainterlyMaterial,
  createSoftRadialTexture,
  MAX_WATER_RIPPLES,
  type PainterlyAtmosphereUniforms,
} from "./celShaders";

const airbornePool=120;
export const MAX_LEAVES = airbornePool+walkLeaves+sweepLeaves;
export const MAX_SMOKE_PUFFS = 12;
export const MAX_GROUND_RIPPLES = 24;
export const MAX_BLESSING_SPARKS = 16;
export const MAX_POND_RIPPLES = MAX_WATER_RIPPLES;

interface LeafParticle extends Windfall {
  rx:number;ry:number;rz:number;
  scale:number;
  homeX:number;homeZ:number;
  rest:number;
}

interface SmokePuff {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  baseScale: number;
}

interface GroundRipple {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  life: number;
  maxScale: number;
}

interface BlessingSpark {
  mesh: THREE.Mesh;
  active: boolean;
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  ty: number;
  tz: number;
  age: number;
  duration: number;
  targetLabel: string;
  onArrive?: (label: string) => void;
}

export interface FoliageAndPropsSystem {
  root: THREE.Group;
  sharedWaterRipples: THREE.Vector4[];
  grow:ReturnType<typeof plantGrove>["grow"];
  stir:ReturnType<typeof plantGrove>["stir"];
  brush:ReturnType<typeof plantGrove>["brush"];
  sweepLeavesAt:(from:Point,to:Point,dt:number)=>number;
  scatterLeavesAround: (x: number, z: number, radius: number, impulse: number) => number;
  spawnGroundRipple: (x: number, y: number, z: number, colorHex: string, maxScale: number, life?: number) => void;
  spawnWaterRipple: (x: number, z: number, strength?: number) => void;
  spawnBlessingSpark: (
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    targetLabel: string,
    onArrive?: (label: string) => void,
  ) => boolean;
  setAtmosphere: (timeOfDay: TimeOfDay, weather: WeatherType,season?:Season) => void;
  tick: (dtSec: number, elapsed: number, reduceMotion: boolean, eye:THREE.PerspectiveCamera) => void;
  getPoolCounts: () => {
    leaves: number;
    smokePuffs: number;
    groundRipples: number;
    blessingSparks: number;
    pondRipples: number;
  };
  dispose: () => void;
}

// ============================================================================
// Geometry Builders (Zero plain cylinders/spheres/torus placeholders)
// ============================================================================

function safeMerge(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geos.length === 0) return new THREE.BufferGeometry();
  const normalized: THREE.BufferGeometry[] = [];
  for (const g of geos) {
    const nonIdx = g.index ? g.toNonIndexed() : g.clone();
    if (!nonIdx.getAttribute("normal")) nonIdx.computeVertexNormals();
    if (!nonIdx.getAttribute("uv")) {
      const cnt = nonIdx.getAttribute("position").count;
      nonIdx.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    for (const key of Object.keys(nonIdx.attributes)) {
      if (key !== "position" && key !== "normal" && key !== "uv" && key !== "color") {
        nonIdx.deleteAttribute(key);
      }
    }
    normalized.push(nonIdx);
    g.dispose();
  }
  const merged = mergeGeometries(normalized, false);
  for (const n of normalized) n.dispose();
  return merged ?? new THREE.BufferGeometry();
}

function createRibbedPalaceLanternGeometry(distant=false): THREE.BufferGeometry {
  // Sample the crest and valley of every rib even at the far bank.
  const geo = new THREE.SphereGeometry(0.36,distant?24:72,distant?10:20);
  const pos = geo.getAttribute("position");
  const dye:number[]=[];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const rib = Math.cos(12 * Math.atan2(z,x));
    const r = 1-0.053*rib;
    pos.setXYZ(i,x*r,y*1.12,z*r);
    c.set(Math.abs(y)>0.275?"#b40e0a":"#ef3017").multiplyScalar(1-0.21*rib);
    dye.push(c.r,c.g,c.b);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(dye,3));
  geo.computeVertexNormals();
  return geo;
}

function turned(profile: number[][],sides=32) {
  return new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),sides);
}

function createPalaceLanternCapsGeometry(distant=false): THREE.BufferGeometry {
  const sides=distant?12:32;
  const parts: THREE.BufferGeometry[]=[
    turned([[0,-0.51],[0.11,-0.51],[0.14,-0.48],[0.14,-0.44],[0.27,-0.39],[0.30,-0.32],
      [0.32,-0.31],[0.32,-0.29],[0.22,-0.28],[0,-0.27]],sides),
    turned([[0,0.267],[0.26,0.267],[0.30,0.28],[0.30,0.307],[0.22,0.31],[0.18,0.38],
      [0.20,0.39],[0.2,0.41],[0.10,0.43],[0.06,0.475],[0.081,0.52],[0,0.61]],sides),
  ];
  for(let i=0;i<12;i++) {
    const axis=new THREE.CatmullRomCurve3([-0.86,-0.44,0,0.44,0.86].map(a=>
      new THREE.Vector3(Math.cos(a)*0.349,Math.sin(a)*0.406,0)));
    parts.push(new THREE.TubeGeometry(axis,distant?5:12,0.009,distant?3:5).rotateY(i*Math.PI/6));
    if(distant)continue;
    const bead=new THREE.SphereGeometry(0.022,8,6).translate(0.285,-0.39,0);
    parts.push(bead.rotateY(i*Math.PI/6));
  }
  return safeMerge(parts);
}

function createPalaceLanternFringe(distant=false) {
  const parts: THREE.BufferGeometry[]=[];
  for (let i=0;i<8;i++) {
    const drop=turned([[0,-0.26],[0.035,-0.26],[0.019,-0.06],[0.032,-0.02],
      [0.016,0.02],[0.012,0.16],[0,0.16]],distant?5:32);
    parts.push(drop.translate(0.28,0,0).rotateY(i*Math.PI/4));
  }
  return safeMerge(parts);
}

function createTaihuRockGeometry(distant=false): THREE.BufferGeometry {
  // Deterministic 3D SDF + Marching Tetrahedra sculpted perforated Taihu scholar rock (瘦、皺、漏、透)
  const smin = (a: number, b: number, k: number): number => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  const smax = (a: number, b: number, k: number): number => -smin(-a, -b, k);
  const sdEllipsoid = (
    px: number,
    py: number,
    pz: number,
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
  ): number => {
    const x = (px - cx) / rx;
    const y = (py - cy) / ry;
    const z = (pz - cz) / rz;
    const k0 = Math.hypot(x, y, z);
    if (k0 < 1e-6) return -Math.min(rx, ry, rz);
    const k1 = Math.hypot(x / rx, y / ry, z / rz);
    return (k0 * (k0 - 1.0)) / k1;
  };

  const sdf = (x: number, y: number, z: number): number => {
    // Slender tapered base -> sculpted waist -> overhanging crown & side buttress
    let d = sdEllipsoid(x, y, z, 0.0, 0.34, 0.0, 0.44, 0.46, 0.35);
    d = smin(d, sdEllipsoid(x, y, z, -0.05, 0.96, 0.02, 0.56, 0.62, 0.44), 0.22);
    d = smin(d, sdEllipsoid(x, y, z, 0.22, 1.56, -0.02, 0.68, 0.46, 0.44), 0.24);
    d = smin(d, sdEllipsoid(x, y, z, -0.34, 1.32, 0.05, 0.40, 0.44, 0.36), 0.20);
    d = smin(d, sdEllipsoid(x, y, z, -0.10, 1.84, 0.04, 0.34, 0.32, 0.30), 0.18);

    // Smooth organic limestone undulations (皺)
    d += 0.055 * Math.sin(x * 3.8 + y * 2.5) * Math.cos(z * 3.4 - y * 1.9);
    d += 0.030 * Math.sin((x + z) * 5.2 + y * 3.1);
    d += .032*Math.cos(19*x+7*z+Math.sin(9*y))*Math.cos(12*z+7*y);
    d += .016*Math.sin(x*34+13*y+6*z)*Math.cos(22*y-21*z);

    // Two smooth through-perforations (透孔)
    const hole1 = Math.hypot(x - 0.06, (y - 0.88) * 0.92) - 0.22;
    const hole2 = Math.hypot(x + 0.20, (y - 1.42) * 0.95) - 0.17;
    d = smax(d, -hole1, 0.09);
    d = smax(d, -hole2, 0.08);

    // Grounded flat base bevel
    d = smax(d, -y + 0.02, 0.06);
    return d;
  };

  const nx = distant?14:25;
  const ny = distant?20:34;
  const nz = distant?10:16;
  const minX = -0.92;
  const maxX = 1.08;
  const minY = -0.04;
  const maxY = 2.22;
  const minZ = -0.62;
  const maxZ = 0.62;
  const dx = (maxX - minX) / (nx - 1);
  const dy = (maxY - minY) / (ny - 1);
  const dz = (maxZ - minZ) / (nz - 1);

  const grid = new Float32Array(nx * ny * nz);
  const gridIdx = (ix: number, iy: number, iz: number) => (iz * ny + iy) * nx + ix;
  for (let iz = 0; iz < nz; iz += 1) {
    const z = minZ + iz * dz;
    for (let iy = 0; iy < ny; iy += 1) {
      const y = minY + iy * dy;
      for (let ix = 0; ix < nx; ix += 1) {
        grid[gridIdx(ix, iy, iz)] = sdf(minX + ix * dx, y, z);
      }
    }
  }

  const positions: number[] = [];
  const tets: Array<[number, number, number, number]> = [
    [0, 1, 2, 6],
    [0, 2, 3, 6],
    [0, 3, 7, 6],
    [0, 7, 4, 6],
    [0, 4, 5, 6],
    [0, 5, 1, 6],
  ];
  const cornerOff: Array<[number, number, number]> = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 1],
  ];

  type Vec3Tuple = [number, number, number];
  const lerpEdge = (
    ia: number,
    ib: number,
    va: number,
    vb: number,
    pa: Vec3Tuple,
    pb: Vec3Tuple,
  ): Vec3Tuple => {
    if (ia > ib) {
      [ia, ib] = [ib, ia];
      [va, vb] = [vb, va];
      [pa, pb] = [pb, pa];
    }
    const denom = va - vb;
    const t = Math.abs(denom) > 1e-8 ? va / denom : 0.5;
    return [
      pa[0] + t * (pb[0] - pa[0]),
      pa[1] + t * (pb[1] - pa[1]),
      pa[2] + t * (pb[2] - pa[2]),
    ];
  };

  const pushTri = (p0: Vec3Tuple, p1: Vec3Tuple, p2: Vec3Tuple) => {
    const cx = (p0[0] + p1[0] + p2[0]) / 3;
    const cy = (p0[1] + p1[1] + p2[1]) / 3;
    const cz = (p0[2] + p1[2] + p2[2]) / 3;
    const e = 0.01;
    const gx = sdf(cx + e, cy, cz) - sdf(cx - e, cy, cz);
    const gy = sdf(cx, cy + e, cz) - sdf(cx, cy - e, cz);
    const gz = sdf(cx, cy, cz + e) - sdf(cx, cy, cz - e);
    const ux = p1[0] - p0[0];
    const uy = p1[1] - p0[1];
    const uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0];
    const vy = p2[1] - p0[1];
    const vz = p2[2] - p0[2];
    const nxv = uy * vz - uz * vy;
    const nyv = uz * vx - ux * vz;
    const nzv = ux * vy - uy * vx;
    if (nxv * gx + nyv * gy + nzv * gz >= 0) {
      positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    } else {
      positions.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p1[0], p1[1], p1[2]);
    }
  };

  const cIdx = new Array<number>(8);
  const cVal = new Array<number>(8);
  const cPos = new Array<Vec3Tuple>(8);

  for (let iz = 0; iz < nz - 1; iz += 1) {
    for (let iy = 0; iy < ny - 1; iy += 1) {
      for (let ix = 0; ix < nx - 1; ix += 1) {
        let mask = 0;
        for (let c = 0; c < 8; c += 1) {
          const [ox, oy, oz] = cornerOff[c];
          const gi = gridIdx(ix + ox, iy + oy, iz + oz);
          const v = grid[gi];
          cIdx[c] = gi;
          cVal[c] = v;
          cPos[c] = [minX + (ix + ox) * dx, minY + (iy + oy) * dy, minZ + (iz + oz) * dz];
          if (v < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;

        for (const tet of tets) {
          const inside: number[] = [];
          const outside: number[] = [];
          for (const c of tet) {
            if (cVal[c] < 0) inside.push(c);
            else outside.push(c);
          }
          if (inside.length === 0 || outside.length === 0) continue;

          if (inside.length === 1) {
            const a = inside[0];
            pushTri(
              lerpEdge(cIdx[a], cIdx[outside[0]], cVal[a], cVal[outside[0]], cPos[a], cPos[outside[0]]),
              lerpEdge(cIdx[a], cIdx[outside[1]], cVal[a], cVal[outside[1]], cPos[a], cPos[outside[1]]),
              lerpEdge(cIdx[a], cIdx[outside[2]], cVal[a], cVal[outside[2]], cPos[a], cPos[outside[2]]),
            );
          } else if (outside.length === 1) {
            const a = outside[0];
            pushTri(
              lerpEdge(cIdx[a], cIdx[inside[0]], cVal[a], cVal[inside[0]], cPos[a], cPos[inside[0]]),
              lerpEdge(cIdx[a], cIdx[inside[1]], cVal[a], cVal[inside[1]], cPos[a], cPos[inside[1]]),
              lerpEdge(cIdx[a], cIdx[inside[2]], cVal[a], cVal[inside[2]], cPos[a], cPos[inside[2]]),
            );
          } else {
            const [i0, i1] = inside;
            const [o0, o1] = outside;
            const p00 = lerpEdge(cIdx[i0], cIdx[o0], cVal[i0], cVal[o0], cPos[i0], cPos[o0]);
            const p01 = lerpEdge(cIdx[i0], cIdx[o1], cVal[i0], cVal[o1], cPos[i0], cPos[o1]);
            const p10 = lerpEdge(cIdx[i1], cIdx[o0], cVal[i1], cVal[o0], cPos[i1], cPos[o0]);
            const p11 = lerpEdge(cIdx[i1], cIdx[o1], cVal[i1], cVal[o1], cPos[i1], cPos[o1]);
            pushTri(p00, p01, p11);
            pushTri(p00, p11, p10);
          }
        }
      }
    }
  }

  // Critical order: weld positions FIRST without UVs, compute smooth normals, translate minY === 0, then assign continuous UVs
  const rawGeo = new THREE.BufferGeometry();
  rawGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const welded = mergeVertices(rawGeo, 1e-4);
  rawGeo.dispose();

  welded.computeVertexNormals();
  welded.computeBoundingBox();
  if (welded.boundingBox) {
    welded.translate(0, -welded.boundingBox.min.y, 0);
  }

  const wPos = welded.getAttribute("position");
  const uvs = new Float32Array(wPos.count * 2);
  for (let i = 0; i < wPos.count; i += 1) {
    const x = wPos.getX(i);
    const y = wPos.getY(i);
    const z = wPos.getZ(i);
    uvs[i * 2] = .75+.225*(x+.327*z);
    uvs[i * 2 + 1] = .481-y*.208+z*.026;
  }
  welded.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return welded;
}

/** The marble carriageway is just above the flagstones; use its actual top
 * surface to avoid dropping walk-reactive leaves inside the pavement. */
function leafGround(x: number, z: number): number {
  if (z>=24.2 && z<=57.2 && Math.abs(x)<=3.66) {
    return Math.abs(x)<3.38 ? 0.063 : 0.125;
  }
  return sampleGroundElevation(x,z) + 0.013;
}

function createGroundLeafDriftGeometry(distant=false,season:Season="autumn"): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const offsets: Array<[number, number, number, number, number]> = [
    [0.0, 0.0, 0.0, 0.2, 1.1],
    [0.24, 0.008, 0.16, 1.3, 0.95],
    [-0.22, 0.006, 0.18, 2.4, 1.0],
    [0.14, 0.010, -0.22, 3.8, 0.9],
    [-0.18, 0.005, -0.16, 5.1, 1.05],
  ];
  for (const [ox, oy, oz, rot, sc] of offsets) {
    const lf=season==="autumn"?createGinkgoLeafGeometry(distant):windDrop(season,distant);
    lf.scale(sc * 1.25, 1, sc * 1.25);
    lf.rotateY(rot);
    lf.translate(ox, oy, oz);
    parts.push(lf);
  }
  return safeMerge(parts);
}

// ============================================================================
// Main Foliage, Botanicals, Pond Flora & Bounded Particle Pools Builder
// ============================================================================

export function buildFoliageAndProps(
  atmosphere: PainterlyAtmosphereUniforms,
): FoliageAndPropsSystem {
  const root = new THREE.Group();
  root.name = "SanctuaryFoliageAndProps";
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const sharedWaterRipples: THREE.Vector4[] = Array.from(
    { length: MAX_POND_RIPPLES },
    () => new THREE.Vector4(0, 0, -99, 0),
  );
  const rippleAges = new Float32Array(MAX_POND_RIPPLES).fill(-1);
  let rippleCursor = 0;


  // Procedural Botanical Textures
  const surfaceMap=track(embeddedArt(courtGarden));
  surfaceMap.colorSpace=THREE.SRGBColorSpace;
  surfaceMap.flipY=false;
  surfaceMap.anisotropy=4;

  const taihuRockMat = track(
    createPainterlyMaterial({
      color: "#f5f4ea",
      map: surfaceMap,
      bumpMap: surfaceMap,
      bumpScale: 0.023,
      roughness: 0.87,
      atmosphere,
      celStrength: 0.18,
    }),
  );
  const woodDeckMat = track(
    createPainterlyMaterial({
      color: SWATCHES.timberDark,
      roughness: 0.76,
      atmosphere,
    }),
  );
  const lanternBodyMat = track(
    createPainterlyMaterial({
      color: "#ffffff",
      vertexColors: true,
      emissive: "#ff2405",
      emissiveIntensity: 0.48,
      roughness: 0.44,
      atmosphere,
    }),
  );
  const goldCapMat = track(
    createPainterlyMaterial({
      color: SWATCHES.giltGold,
      roughness: 0.3,
      metalness: 0.4,
      emissive:"#ec8011",
      emissiveIntensity:0.15,
      atmosphere,
    }),
  );
  const tasselMat = track(
    createPainterlyMaterial({
      color: "#b8221c",
      roughness: 0.75,
      atmosphere,
    }),
  );

  // ============================================================================
  // 1. Batched InstancedMesh Botanical Trees, Bamboo & Contact Shadows
  // ============================================================================
  const ginkgos = WORLD_PROPS.filter((p) => p.kind === "ginkgo_golden");
  const lanterns = WORLD_PROPS.filter((p) => p.kind === "palace_lantern");

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // Contact Shadows Pool (single InstancedMesh draw call)
  const shadowPositions: Array<{ x: number; y: number; z: number; scale: number }> = [];
  for (const p of WORLD_PROPS) {
    if (p.shadowScale === 0) continue;
    const sc = (p.shadowScale ?? 1) * (p.height * 0.24 + 0.8);
    shadowPositions.push({
      x: p.x,
      y: (p.yOffset ?? sampleGroundElevation(p.x, p.z)) + 0.03,
      z: p.z,
      scale: Math.min(4.2, Math.max(0.7, sc)),
    });
  }
  const shadowTex = track(
    createSoftRadialTexture("rgba(22, 18, 16, 0.48)", "rgba(22, 18, 16, 0.16)", "rgba(22, 18, 16, 0)", 128),
  );
  const shadowGeo = track(new THREE.PlaneGeometry(1, 1));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  const shadowInst = new THREE.InstancedMesh(shadowGeo, shadowMat, shadowPositions.length);
  shadowPositions.forEach((sp, idx) => {
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sp.scale, 1, sp.scale);
    dummy.updateMatrix();
    shadowInst.setMatrixAt(idx, dummy.matrix);
  });
  shadowInst.instanceMatrix.needsUpdate = true;
  root.add(shadowInst);

  const {stir,brush,setGroveLight,grow} = plantGrove(root, atmosphere, track, surfaceMap);
  // Static Settled Golden Ginkgo Leaf Drifts (`leafDriftsInst`, >= 240 clusters)
  const driftPlacements: Array<{ x: number; z: number; rot: number; sc: number; col: string }> = [];
  const driftColors = ["#f6cf58", "#eab138", "#f4c046", "#df9a28"];
  const addDrift = (x: number, z: number, idx: number, sc = 1.0) => {
    driftPlacements.push({
      x,
      z,
      rot: (idx * 1.73) % (Math.PI * 2),
      sc,
      col: driftColors[idx % driftColors.length],
    });
  };
  // 140 along South Ginkgo Avenue curbs & flagstones
  for (let i = 0; i < 140; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const laneX = side * (4.6 + ((i * 3.7) % 9.2));
    const laneZ = 24.5 + ((i * 5.3) % 31.0);
    addDrift(laneX, laneZ, i, 0.85 + (i % 4) * 0.16);
  }
  // Loose fans gather on the inner curb and drift across the carriageway.
  for (let i=0;i<156;i++) {
    const side=i%2?1:-1;
    const inward=(i*7.343)%1;
    const x=side*(3.04-2.9*inward**3);
    const z=25.5+((i*9.792)%29.7);
    addDrift(x,z,i+3,0.52+(i%5)*0.08);
  }
  // Clusters around the tree bases
  ginkgos.forEach((g, gIdx) => {
    for (let k = 0; k < 6; k += 1) {
      const ang = (k / 6) * Math.PI * 2 + gIdx * 0.4;
      const rad = 1.2 + (k % 3) * 0.95;
      addDrift(g.x + Math.cos(ang) * rad, g.z + Math.sin(ang) * rad, gIdx * 6 + k, 1.05 + (k % 2) * 0.25);
    }
  });
  // 60 in East Tianji Garden & Bridge Approaches
  for (let i = 0; i < 60; i += 1) {
    const eastX = i < 42 ? 23.5 + ((i * 4.3) % 19.5) : -8 + ((i * 3.1) % 16);
    const eastZ = i < 42 ? -33 + ((i * 6.7) % 36) : 23.5 + ((i * 1.9) % 3.0);
    addDrift(eastX, eastZ, i + 200, 0.9 + (i % 3) * 0.15);
  }

  const driftGeo = track(createGroundLeafDriftGeometry());
  const driftMat = track(
    createPainterlyMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.72,
      side: THREE.DoubleSide,
      atmosphere,
      celStrength: 0.68,
    }),
  );
  const colourDrifts=driftMat.onBeforeCompile.bind(driftMat);
  const driftKey=driftMat.customProgramCacheKey();
  driftMat.customProgramCacheKey=()=>driftKey+"-windfall";
  driftMat.onBeforeCompile=(shader,renderer)=>{
    colourDrifts(shader,renderer);
    shader.uniforms.uSeason=atmosphere.uSeason;
    shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nuniform vec3 uSeason;")
      .replace("#include <color_vertex>",`
        #include <color_vertex>
        vec3 pink=mix(vec3(1.,.342,.273),vec3(1.39,1.32,1.12),instanceColor.g*1.55);
        vec3 green=mix(vec3(.141,.191,.052),vec3(.566,.695,.111),instanceColor.g);
        vec3 powder=vec3(.76,.906,1.)*(.74+.683*instanceColor.g);
        vColor.rgb=mix(vColor.rgb,color.rgb*(uSeason.x*pink+uSeason.y*green+uSeason.z*powder),dot(uSeason,vec3(1.)));
      `);
  };
  const leafDriftsInst = new THREE.InstancedMesh(driftGeo, driftMat, driftPlacements.length);
  leafDriftsInst.castShadow = false;
  leafDriftsInst.receiveShadow = true;
  driftPlacements.forEach((dp, idx) => {
    const gy = leafGround(dp.x,dp.z);
    dummy.position.set(dp.x, gy, dp.z);
    dummy.rotation.set(0, dp.rot, 0);
    dummy.scale.set(dp.sc, 1, dp.sc);
    dummy.updateMatrix();
    leafDriftsInst.setMatrixAt(idx, dummy.matrix);
    tmpColor.set(dp.col);
    leafDriftsInst.setColorAt(idx, tmpColor);
  });
  leafDriftsInst.instanceMatrix.needsUpdate = true;
  if (leafDriftsInst.instanceColor) leafDriftsInst.instanceColor.needsUpdate = true;
  root.add(leafDriftsInst);

  // Smooth Sculpted Taihu Scholar Rocks (`InstancedMesh`, NO flatShading)
  const rockPlacements = GARDEN_ROCKS;
  const rockGeo = track(createTaihuRockGeometry());
  const rockInst = new THREE.InstancedMesh(rockGeo, taihuRockMat, rockPlacements.length);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  rockPlacements.forEach(([rx, rz, sc, rot], idx) => {
    dummy.position.set(rx, 0, rz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    rockInst.setMatrixAt(idx, dummy.matrix);
  });
  rockInst.instanceMatrix.needsUpdate = true;
  root.add(rockInst);

  // ============================================================================
  // 2. Detailed Ribbed Palace Lanterns
  // ============================================================================
  const postProfile = [
    [0,-1.05],[0.29,-1.05],[0.29,-0.96],[0.24,-0.95],[0.24,-0.88],
    [0.18,-0.83],[0.18,-0.74],[0.14,-0.68],[0.16,-0.64],[0.16,-0.59],
    [0.102,-0.56],[0.082,0.47],[0.12,0.51],[0.12,0.55],[0.08,0.56],
    [0.084,0.62],[0.145,0.68],[0.145,0.72],[0.118,0.77],[0.102,0.98],[0,0.99],
  ];
  const lanternPostGeo=track(turned(postProfile));
  const lanternBulbGeo = track(createRibbedPalaceLanternGeometry());
  const lanternCapsGeo = track(createPalaceLanternCapsGeometry());
  const lanternTasselGeo = track(createPalaceLanternFringe());
  const lanternHaloGeo = track(new THREE.PlaneGeometry(2.5, 2.5));
  const lanternHaloMat = track(createLanternHaloMaterial("#ffbe5c"));

  for(const m of [woodDeckMat,lanternBodyMat,goldCapMat,tasselMat,lanternHaloMat])shelterLamp(m,atmosphere.uWalker);
  const lanternPosts = new THREE.InstancedMesh(lanternPostGeo, woodDeckMat, lanterns.length);
  lanternPosts.castShadow = true;
  const lanternBulbs = new THREE.InstancedMesh(lanternBulbGeo, lanternBodyMat, lanterns.length);
  const lanternCaps = new THREE.InstancedMesh(lanternCapsGeo, goldCapMat, lanterns.length);
  const lanternTassels = new THREE.InstancedMesh(lanternTasselGeo, tasselMat, lanterns.length);
  const lanternHalosInst = new THREE.InstancedMesh(lanternHaloGeo, lanternHaloMat, lanterns.length);

  lanterns.forEach((p, idx) => {
    const baseY = p.yOffset??sampleGroundElevation(p.x, p.z);
    const h = p.height;
    dummy.position.set(p.x, baseY + h * 0.42, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, h / 2.5, 1);
    dummy.updateMatrix();
    lanternPosts.setMatrixAt(idx, dummy.matrix);

    const bulbY = baseY + h * 0.88;
    dummy.position.set(p.x, bulbY, p.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lanternBulbs.setMatrixAt(idx, dummy.matrix);
    lanternCaps.setMatrixAt(idx, dummy.matrix);
    lanternHalosInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, bulbY - 0.52, p.z);
    dummy.updateMatrix();
    lanternTassels.setMatrixAt(idx, dummy.matrix);
  });
  lanternPosts.instanceMatrix.needsUpdate = true;
  lanternBulbs.instanceMatrix.needsUpdate = true;
  lanternCaps.instanceMatrix.needsUpdate = true;
  lanternTassels.instanceMatrix.needsUpdate = true;
  lanternHalosInst.instanceMatrix.needsUpdate = true;
  root.add(lanternPosts, lanternBulbs, lanternCaps, lanternTassels, lanternHalosInst);

  // Frustum tests on the bounds of an entire avenue kept every lamp and
  // rock alive even at the far end of the precinct. Clip each placement,
  // retaining a separate set for any other geometry casting shadows.
  const placements=[
    [shadowInst,"Root shadows"],
    [leafDriftsInst,"Leaf drifts"],[rockInst,"Garden stones"],[lanternPosts,"Lantern post"],
    [lanternBulbs,"Lantern silk"],[lanternCaps,"Lantern caps"],[lanternTassels,"Lantern fringe"],
    [lanternHalosInst,"Lantern haze"]
  ] as const;
  let distantLitter!:THREE.InstancedMesh;
  for(const [instance,title] of placements){
    instance.name=title;
    track(instance);
    // Keep the painted ribs, cut-outs and leaf shapes. Only the density
    // of supporting geometry changes beyond the first row of lanterns.
    const far=instance===rockInst?createTaihuRockGeometry(true):
      instance===leafDriftsInst?createGroundLeafDriftGeometry(true):
      instance===lanternBulbs?createRibbedPalaceLanternGeometry(true):
      instance===lanternPosts?turned(postProfile,10):
      instance===lanternCaps?createPalaceLanternCapsGeometry(true):
      instance===lanternTassels?createPalaceLanternFringe(true):undefined;
    if(far){
      const distance=instance===rockInst?42:
        instance===leafDriftsInst?18:24;
      if(instance.castShadow){
        const {further,shade}=gradedGrove(instance,track(far),distance);
        root.add(track(further),track(shade));
      }else{
        const remote=track(gradedBed(instance,track(far),distance));
        if(instance===leafDriftsInst)distantLitter=remote;
        root.add(remote);
      }
    }else if(instance.castShadow)root.add(track(screenGrove(instance)));
    else screenGrove(instance,false,instance===lanternHalosInst?1.44:.537);
  }

  // ============================================================================
  // 3. Bounded Particle Pools (`leaves <= MAX_LEAVES`, `smokePuffs <= 12`)
  // ============================================================================
  const leafGeo = track(createGinkgoLeafGeometry());
  const varieties:Partial<Record<Season,{loose:THREE.BufferGeometry,drift:THREE.BufferGeometry,far:THREE.BufferGeometry}>>={
    autumn:{loose:leafGeo,drift:driftGeo,far:distantLitter.geometry}
  };
  let current:Season="autumn";
  const leafMat = track(
    new THREE.MeshBasicMaterial({
      vertexColors:true,
      color: "#ffffff",
      side: THREE.DoubleSide,
    }),
  );
  const leafInstanced = new THREE.InstancedMesh(leafGeo, leafMat, MAX_LEAVES);
  leafInstanced.name="Loose ginkgo leaves on the paving";
  const leaves: LeafParticle[] = [];

  for (let i = 0; i < MAX_LEAVES; i += 1) {
    const inEast = i >= 68;
    const home=i>=airbornePool?windfallHome(i-airbornePool):null;
    const homeX = home?home.x:inEast
      ? 24 + ((i * 7.3) % 20)
      : -13 + ((i * 5.7) % 26);
    const homeZ = home?home.z:inEast
      ? -34 + ((i * 11.1) % 38)
      : 26 + ((i * 9.3) % 28);
    const settled = !!home||i % 3 !== 0;
    const y = settled ? leafGround(homeX, homeZ) : 1.5 + (i % 7) * 0.9;
    leaves.push({
      x: homeX,
      y,
      z: homeZ,
      vx: 0,
      vy: settled ? 0 : -0.45,
      vz: 0,
      rx: settled ? 0 : (i % 5) * 0.15,
      ry: (i * 1.1) % (Math.PI * 2),
      rz: 0,
      spin: ((i % 2 === 0 ? 1 : -1) * (1.2 + (i % 4) * 0.5)),
      scale: (home?.809:.64) + (i % 5) * 0.105,
      rest:0,
      settled,
      homeX,
      homeZ,
    });
    tmpColor.set(i % 4 === 0 ? "#f7d463" : i % 4 === 1 ? "#eab038" : "#f2c14e");
    leafInstanced.setColorAt(i, tmpColor);
  }
  if (leafInstanced.instanceColor) leafInstanced.instanceColor.needsUpdate = true;
  root.add(leafInstanced);

  // Smoke Puffs Pool (`<= 36`, single InstancedMesh)
  const smokeGeo = track(new THREE.PlaneGeometry(0.95, 1.5));
  const smokeMat = track(createIncenseSmokeMaterial());
  smokeMat.uniforms.uOpacity.value = 0.10;
  const smokeInst = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE_PUFFS);
  const smokePuffs: SmokePuff[] = [];
  for (let i = 0; i < MAX_SMOKE_PUFFS; i += 1) {
    const baseX=31.35,baseY=1.25,baseZ=37;
    const life = 2.6 + (i % 5) * 0.4;
    const age = (i / MAX_SMOKE_PUFFS) * life;
    smokePuffs.push({
      active: true,
      x: baseX,
      y: baseY,
      z: baseZ,
      vx: ((i % 3) - 1) * 0.08,
      vy: 0.72 + (i % 4) * 0.12,
      vz: (((i + 1) % 3) - 1) * 0.06,
      age,
      life,
      baseScale: 0.36,
    });
  }
  root.add(smokeInst);

  // Night Fireflies / Golden Lantern Motes (`<= 48`, single InstancedMesh)
  const fireflyInst=reedLights(track);
  root.add(fireflyInst);

  // Ground Ripples Pool (`<= 24`)
  const rippleGeo = track(new THREE.PlaneGeometry(1,1));
  const blossom=track(lotusLight());
  rippleGeo.rotateX(-Math.PI / 2);
  const groundRipples: GroundRipple[] = [];
  for (let i = 0; i < MAX_GROUND_RIPPLES; i += 1) {
    const rMat = track(
      new THREE.MeshBasicMaterial({
        color: "#f4cb68",map:blossom,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const m = new THREE.Mesh(rippleGeo, rMat);
    m.visible = false;
    root.add(m);
    groundRipples.push({ mesh: m, active: false, age: 0, life: 0.9, maxScale: 2.2 });
  }
  let groundRippleCursor = 0;

  // Blessing Sparks Pool (`<= 16`)
  const sparkGeo = track(new THREE.SphereGeometry(0.18, 16, 12));
  const sparkMat = track(
    new THREE.MeshBasicMaterial({ color: "#ffe388" }),
  );
  const sparkHaloGeo = track(new THREE.PlaneGeometry(1.4, 1.4));
  const sparkHaloMat = track(createLanternHaloMaterial("#ffd66b"));
  const blessingSparks: BlessingSpark[] = [];
  for (let i = 0; i < MAX_BLESSING_SPARKS; i += 1) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    const halo = new THREE.Mesh(sparkHaloGeo, sparkHaloMat);
    m.add(halo);
    m.visible = false;
    root.add(m);
    blessingSparks.push({
      mesh: m,
      active: false,
      sx: 0,
      sy: 0,
      sz: 0,
      tx: 0,
      ty: 0,
      tz: 0,
      age: 0,
      duration: 1.0,
      targetLabel: "",
    });
  }

  // ============================================================================
  // Public Control & Frame Tick Methods
  // ============================================================================
  const scatterLeavesAround=(x:number,z:number,radius:number,impulse:number)=>scatter(leaves,x,z,radius,impulse);
  const sweepLeavesAt=(from:Point,to:Point,dt:number)=>sweep(leaves,from,to,dt);

  const spawnGroundRipple = (
    x: number,
    y: number,
    z: number,
    colorHex: string,
    maxScale: number,
    life = 0.9,
  ) => {
    const slot = groundRipples[groundRippleCursor % MAX_GROUND_RIPPLES];
    groundRippleCursor += 1;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.maxScale = maxScale;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y + 0.024, z);
    slot.mesh.scale.set(0.25, 1, 0.25);
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.set(colorHex);
    mat.opacity = 0;
  };

  const spawnWaterRipple = (x: number, z: number, strength = 1.0) => {
    const idx = rippleCursor % MAX_POND_RIPPLES;
    rippleCursor += 1;
    rippleAges[idx] = 0.001;
    sharedWaterRipples[idx].set(x, z, 0.01, strength);
  };

  const spawnBlessingSpark = (
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    targetLabel: string,
    onArrive?: (label: string) => void,
  ): boolean => {
    const slot = blessingSparks.find((b) => !b.active);
    if (!slot) return false;
    slot.active = true;
    slot.sx = sx;
    slot.sy = sy;
    slot.sz = sz;
    slot.tx = tx;
    slot.ty = ty;
    slot.tz = tz;
    slot.age = 0;
    slot.duration = 0.95;
    slot.targetLabel = targetLabel;
    slot.onArrive = onArrive;
    slot.mesh.visible = true;
    slot.mesh.position.set(sx, sy, sz);
    return true;
  };

  const changeWindfall=(season:Season)=>{
    if(season===current)return;
    current=season;
    if(season!=="autumn")varieties[season]??={
      loose:track(windDrop(season,false)),drift:track(createGroundLeafDriftGeometry(false,season)),
      far:track(createGroundLeafDriftGeometry(true,season))
    };
    const patterns=varieties[season]!;
    leafInstanced.geometry=patterns.loose;
    leafDriftsInst.geometry=patterns.drift;
    distantLitter.geometry=patterns.far;
    for(let i=0;i<MAX_LEAVES;i++){
      tmpColor.set(season==="autumn"?(i%4===0?"#f7d463":i%4===1?"#eab038":"#f2c14e"):tintDrop(season,i));
      leafInstanced.setColorAt(i,tmpColor);
    }
    leafInstanced.instanceColor!.needsUpdate=true;
  };

  const setAtmosphere = (timeOfDay: TimeOfDay, weather: WeatherType,season:Season="autumn") => {
    setGroveLight(timeOfDay,weather,season);
    changeWindfall(season);

    const glow = timeOfDay === "night" ? 1.35 : timeOfDay === "dusk" ? 1.05 : timeOfDay === "dawn" ? 0.6 : 0.24;
    lanternHaloMat.uniforms.uIntensity.value = glow;
    lanternBodyMat.emissiveIntensity = 0.13 + glow * 0.68;

    const fireflyStrength = timeOfDay === "night" ? 1.0 : timeOfDay === "dusk" ? 0.72 : 0.0;
    fireflyInst.visible = fireflyStrength > 0.01 && season!=="winter" && weather!=="snow" && weather!=="rain";
    fireflyInst.material.uniforms.evening.value=fireflyStrength;

    leafMat.color.set(weather==="snow"?"#f2f6fb":"#ffffff");
  };

  const tick = (dtSec: number, elapsed: number, reduceMotion: boolean, eye:THREE.PerspectiveCamera) => {
    const dt = Math.min(0.05, Math.max(0.001, dtSec));
    smokeMat.uniforms.uTime.value = elapsed;
    lanternHaloMat.uniforms.uTime.value = elapsed;
    sparkHaloMat.uniforms.uTime.value = elapsed;
    fireflyInst.material.uniforms.moment.value=reduceMotion?0:elapsed;

    // Advance water ripples
    for (let i = 0; i < MAX_POND_RIPPLES; i += 1) {
      if (rippleAges[i] > 0) {
        rippleAges[i] += dt * 0.72;
        if (rippleAges[i] >= 1.0) {
          rippleAges[i] = -1;
          sharedWaterRipples[i].set(0, 0, -99, 0);
        } else {
          sharedWaterRipples[i].z = rippleAges[i];
        }
      }
    }

    // A recurring breeze brings the small drifts back towards the avenue.
    const leafCol = Math.min(MAX_LEAVES, leaves.length);
    for (let i = 0; i < leafCol; i += 1) {
      const l = leaves[i];
      const loose=i>=airbornePool;
      if(!reduceMotion&&loose&&l.settled){
        const x=l.homeX-l.x,z=l.homeZ-l.z;
        l.rest+=dt;
        if(l.rest>6.715+(i*3.847)%11.618&&x*x+z*z>.027){
          l.vx=2.48*x;l.vz=2.48*z;
          l.vy=1.224;
          l.spin=3.607*Math.cos(i*2.437);
          l.settled=false;
        }
      }
      if (!l.settled) {
        const float=!loose&&current==="spring";
        l.vy = Math.max(float?-.693:-1.08,l.vy-(float?1.56:3.5)*dt);
        l.vx *= Math.exp(-1.8 * dt);
        l.vz *= Math.exp(-1.8 * dt);
        l.x += l.vx * dt + (reduceMotion||loose ? 0 : (0.26 + Math.sin(elapsed * 1.8 + i) * 0.64) * dt);
        l.z+=(l.vz+(float&&!reduceMotion?.331*Math.cos(2.62*elapsed+i):0))*dt;
        l.y += l.vy * dt;
        l.ry += l.spin * dt;
        l.rx = Math.sin(elapsed * 3.2 + i) * 0.81;
        const groundY = leafGround(l.x,l.z);
        if (l.y <= groundY) {
          l.y = groundY;
          l.vx = 0;
          l.vy = 0;
          l.vz = 0;
          l.rx = 0;
          l.settled = true;
          l.rest=0;
        }
      } else if (!reduceMotion && !loose && i % 3 === 0 && Math.sin(elapsed * 0.55 + i) > 0.994) {
        l.y=current==="winter"?1.381:current==="spring"?2.7+i%3:4.5+(i%4);
        l.x = l.homeX + (Math.random() - 0.5) * 2.5;
        l.z = l.homeZ + (Math.random() - 0.5) * 2.5;
        l.vy = -0.5;
        l.settled = false;
      }

      dummy.position.set(l.x, l.y, l.z);
      dummy.rotation.set(l.rx, l.ry, l.rz);
      // A single fan-shaped leaf can fill a face when the lens travels
      // through the avenue. Taper only airborne flecks near the viewer.
      // Loose leaves being swept or kicked retain their physical size.
      let size=l.scale*(current==="summer"?.87:current==="winter"?1.08:1);
      if(!loose&&!l.settled){
        const r=eye.position.distanceTo(dummy.position);
        const projection=Math.max(1,eye.projectionMatrix.elements[5]);
        size=Math.min(size,.364*r/projection)*THREE.MathUtils.smoothstep(r,.772,2.08);
      }
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      leafInstanced.setMatrixAt(i, dummy.matrix);
    }
    leafInstanced.instanceMatrix.needsUpdate = true;

    // Update curling smoke puffs (<= 36, single InstancedMesh)
    for (let i = 0; i < smokePuffs.length; i += 1) {
      const sp = smokePuffs[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        sp.age = 0;
      }
      const p = sp.age / sp.life;
      const ox=sp.x,oy=sp.y,oz=sp.z;
      const sc = sp.baseScale * (0.66 + p * 1.28) * (1 - p**4);
      dummy.position.set(
        ox + Math.sin(elapsed * 1.2 - p * 3.7 + i%3) * 0.25 * p + sp.vx * sp.age + p*p*1.54,
        oy + sp.vy * sp.age,
        oz + sp.vz * sp.age,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      smokeInst.setMatrixAt(i, dummy.matrix);
    }
    smokeInst.instanceMatrix.needsUpdate = true;

    // Update ground ripples (<= 24)
    for (const gr of groundRipples) {
      if (!gr.active) continue;
      gr.age += dt;
      const t = gr.age / gr.life;
      if (t >= 1) {
        gr.active = false;
        gr.mesh.visible = false;
      } else {
        const {scale,opacity}=lotusProfile(t,gr.maxScale,reduceMotion);
        gr.mesh.scale.set(scale,1,scale);
        (gr.mesh.material as THREE.MeshBasicMaterial).opacity=opacity;
      }
    }

    // Update blessing sparks (<= 16)
    for (const bs of blessingSparks) {
      if (!bs.active) continue;
      bs.age += dt;
      const t = Math.min(1, bs.age / bs.duration);
      const ease = 1 - Math.pow(1 - t, 2);
      const arcY = Math.sin(t * Math.PI) * 2.4;
      bs.mesh.position.set(
        bs.sx + (bs.tx - bs.sx) * ease,
        bs.sy + (bs.ty - bs.sy) * ease + arcY,
        bs.sz + (bs.tz - bs.sz) * ease,
      );
      if (t >= 1) {
        bs.active = false;
        bs.mesh.visible = false;
        spawnGroundRipple(bs.tx, bs.ty - 1.1, bs.tz, "#ffe084", 2.2, 0.85);
        spawnWaterRipple(bs.tx, bs.tz, 1.1);
        bs.onArrive?.(bs.targetLabel);
      }
    }

  };

  return {
    root,
    sharedWaterRipples,
    scatterLeavesAround,
    stir,brush,grow,
    sweepLeavesAt,
    spawnGroundRipple,
    spawnWaterRipple,
    spawnBlessingSpark,
    setAtmosphere,
    tick,
    getPoolCounts: () => ({
      leaves: leafInstanced.count,
      smokePuffs: smokePuffs.length,
      groundRipples: groundRipples.length,
      blessingSparks: blessingSparks.length,
      pondRipples: MAX_POND_RIPPLES,
    }),
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
