import {SCOPE} from "./overlookPlan";
import {EAST_BELL,WEST_DRUM} from "./towerPlan";
import {LIGHT_HALL} from "./lightHall";
import {CARVED_HILL,NORTH,NORTH_ENTRY,northernZone} from "./northPlan";
import type {
  PrayerWheelDef,
  WorldCatPlacement,
  WorldNpcPlacement,
  WorldPropDef,
  WorldStationDef,
  WorldZoneDef,
  ZoneId,
} from "../types/sanctuary";

export const GARDEN_ROCKS = [
  [26.65,34.55,1.16,.46],
  [36.04,34.72,1.10,1.89],
  [37.79,-14.24,1.19,.81],
  [28.15,-16.77,1.22,2.11],
  [-28.23,-36.62,1.26,1.08],
] as const;

export const SIDE_ARCH_X = 17.55;
export const SIDE_ARCH_Z = 46.0;
export const ARCH_POSTS = [-5.80, -2.40, 2.40, 5.80] as const;
export const WORLD_MIN_X = -48;
export const WORLD_MAX_X = 48;
export const WORLD_MIN_Z = -178;
export const WORLD_MAX_Z = 60;
export const WORLD_W = WORLD_MAX_X - WORLD_MIN_X; // 96
export const WORLD_D = WORLD_MAX_Z - WORLD_MIN_Z;

export const WALK_MIN_X = -43.5;
export const WALK_MAX_X = 43.5;
export const WALK_MIN_Z = -172.56;
export const WALK_MAX_Z = 54.5;

export const CAMERA_PITCH_DEG = 32;
export const CAMERA_PITCH_RAD = (CAMERA_PITCH_DEG * Math.PI) / 180;

export const RIVER_MIN_Z = 11.5;
export const RIVER_MAX_Z = 22.5;
export const RIVER_CENTER_Z = 17.0;

/** Central Jinshui Marble Bridge bounds (north-south crossing over the Jade River). */
export const BRIDGE_BOUNDS = {
  minX: -3.6,
  maxX: 3.6,
  minZ: 9.8,
  maxZ: 24.2,
  peakY: 1.65,
} as const;

/** East Stepping-Stone Crossing linking Southeast Pine Tea Grove to East Tianji Garden. */
export const STEPPING_STONES_BOUNDS = {
  minX: 27.2,
  maxX: 31.6,
  minZ: 10.2,
  maxZ: 23.8,
  peakY: 0.342,
} as const;

/** West Wishing Pond Cove marble bank & water basin. */
export const WISHPOND_COVE = {
  centerX: -20.5,
  centerZ: 15.8,
  radiusX: 7.4,
  radiusZ: 5.2,
  standX: -20.5,
  standZ: 9.4,
  landing: 5.515,
  sideRun: .875,
  cameraPos: { x: -20.5, y: 2.55, z: 8.6 },
  cameraLookAt: { x: -20.5, y: 0.25, z: 16.2 },
} as const;

// The three landward edges of the willow landing are dressed with a
// sloping granite apron. All dimensions are measured at the teak boards.
export const WILLOW_DECK={x:-30,z:24,halfWidth:1.8,back:-2.409,front:1.597,rise:.28,ramp:1.55} as const;

/** Elevated marble terrace & seamless live-cutaway trigger for 雍和正殿. */
// The continuous fitted surface carries the silk runner as well as the
// brushed slate. Its height is measured above the masonry terrace.
export const HALL_SLAB={width:24.4,depth:18.1,z:-37.95,rise:.008} as const;

export const MAIN_HALL_TERRACE = {
  minX: -14.2,
  maxX: 14.2,
  minZ: -48.2,
  maxZ: -28.0,
  stepMinX: -5.6,
  stepMaxX: 5.6,
  stepSouthZ: -24.2,
  elevation: 1.15,
  cutawayMinX: -14.8,
  cutawayMaxX: 14.8,
  cutawayMinZ: -50.0,
  cutawayMaxZ: -26.8,
} as const;

/** Centres of the three desks, distinct from where their visitors stand. */
export const LOT_TABLES={
  love:{x:-8.6,z:-15.5,y:0},
  career:{x:8.6,z:-12.2,y:0},
  luck:{x:-10.4,z:-34,y:MAIN_HALL_TERRACE.elevation}
} as const;

export const COUNTING_DESK={x:10.4,y:MAIN_HALL_TERRACE.elevation,z:-34,top:.986} as const;

/** Central crimson-walled courtyard perimeter. */
export const COURTYARD_WALLS = {
  westX: -21.5,
  eastX: 21.5,
  southZ: 7.5,
  northZ: -50.8,
  southGateMinX: -8.265,
  southGateMaxX: 8.265,
  eastGateMinZ: -24.2,
  eastGateMaxZ: -17.6,
  westMoonGateMinZ: -31.0,
  westMoonGateMaxZ: -24.0,
} as const;

// Centre lines of uninterrupted masonry, shared by the painted walls
// and the view through their openings. Each list ends with the height.
const wall=COURTYARD_WALLS;
export const CORNER_HALF=.625;
export const COMPOUND_CORNERS=[
  [wall.westX,wall.southZ],[wall.eastX,wall.southZ],
  [wall.westX,wall.northZ],[wall.eastX,wall.northZ],
] as const;
export const COMPOUND_PANELS=[
  [wall.westX,wall.southZ,wall.southGateMinX-.66,wall.southZ,3.5],
  [wall.southGateMaxX+.66,wall.southZ,wall.eastX,wall.southZ,3.5],
  [-14.96,wall.northZ,14.96,wall.northZ,3.8],
  [-20.48,wall.northZ,-21.62,wall.northZ,3.8],
  [20.48,wall.northZ,21.62,wall.northZ,3.8],
  [wall.eastX,wall.southZ,wall.eastX,wall.eastGateMaxZ,3.5],
  [wall.eastX,wall.eastGateMinZ,wall.eastX,wall.northZ,3.5],
  [wall.westX,wall.southZ,wall.westX,wall.westMoonGateMaxZ,3.5],
  [wall.westX,wall.westMoonGateMinZ,wall.westX,wall.northZ,3.5],
] as const;

export const ZONE_ORDER: readonly ZoneId[] = [
  "south_ginkgo_avenue",
  "southeast_pine_tea",
  "southwest_willow_lotus",
  "jade_river_bridge",
  "courtyard_cloister",
  "east_tianji_garden",
  "main_hall_sutra",
  "northwest_stele_bamboo",
  "yongyou_hall", "falun_hall", "wanfu_pavilion",
];

export const SCENIC_ZONES: Record<ZoneId, WorldZoneDef> = {
  south_ginkgo_avenue: {
    id: "south_ginkgo_avenue",
    name: "南境 · 十里银杏御道",
    shortName: "银杏御道",
    plaque: "寰海尊亲",
    subtitle: "琉璃牌楼 · 金扇漫步",
    rumor: "十里古银杏夹道，步履拂过落叶翻飞，北行即达汉白玉金水桥。",
    discoveryId: "realm_archway",
    spawnX: 0,
    spawnZ: 47.5,
    mapPos: { x: 50, y: 76 },
    bounds: { minX: -16, maxX: 16, minZ: 23.5, maxZ: 60 },
  },
  southeast_pine_tea: {
    id: "southeast_pine_tea",
    name: "东南 · 苍松奇石茶寮",
    shortName: "松风茶寮",
    plaque: "松风茶亭",
    subtitle: "古松太湖石 · 品茗调息",
    rumor: "银杏道东隅藏有松风茶亭，可煮茶调息、静坐观松，再踏东侧汀步石直通天机阁。",
    spawnX: 30.25,
    spawnZ: 41.08,
    mapPos: { x: 81, y: 86 },
    bounds: { minX: 16, maxX: 48, minZ: 23.5, maxZ: 60 },
  },
  southwest_willow_lotus: {
    id: "southwest_willow_lotus",
    name: "西南 · 垂柳红荷古渡",
    shortName: "柳岸荷塘",
    plaque: "翠柳荷渡",
    subtitle: "依依垂柳 · 莲叶观鹤",
    rumor: "玉河南岸垂柳拂水、红荷点点，常有白鹤与锦鲤嬉戏。",
    spawnX: -30.5,
    spawnZ: 36.0,
    mapPos: { x: 18, y: 84 },
    bounds: { minX: -48, maxX: -16, minZ: 23.5, maxZ: 60 },
  },
  jade_river_bridge: {
    id: "jade_river_bridge",
    name: "玉河 · 金水桥与许愿池",
    shortName: "金水桥",
    plaque: "慈光普照",
    subtitle: "碧玉御河 · 游鲤莲池",
    rumor: "站在桥上找一找金色的锦鲤，沿北岸往西走，可以喂鱼、投钱、放灯。",
    discoveryId: "realm_bridge",
    spawnX: 0,
    spawnZ: 17.0,
    mapPos: { x: 50, y: 62 },
    bounds: { minX: -48, maxX: 48, minZ: 8.2, maxZ: 23.5 },
  },
  courtyard_cloister: {
    id: "courtyard_cloister",
    name: "中轴 · 昭泰钟鼓广庭",
    shortName: "钟鼓广庭",
    plaque: "雍和宫",
    subtitle: "雍和门前 · 七轮听风",
    rumor: "进昭泰门，钟鼓楼之间是雍和门。穿过两侧的门洞，就能看到铜鼎和转经廊。",
    discoveryId: "realm_courtyard",
    spawnX: 0,
    spawnZ: 3.416,
    mapPos: { x: 50, y: 34 },
    bounds: { minX: -21.5, maxX: 21.5, minZ: -26.8, maxZ: 8.2 },
  },
  east_tianji_garden: {
    id: "east_tianji_garden",
    name: "东厢 · 金秋银杏天机阁",
    shortName: "东厢天机阁",
    plaque: "天机阁",
    subtitle: "满院金扇 · 行者仪容坊",
    rumor: "东角门后是天机阁。柜台上能试戴饰物，庭前的星盘里还藏着北斗七星。",
    discoveryId: "realm_tianji",
    spawnX: 33.0,
    spawnZ: -11.5,
    mapPos: { x: 85, y: 46 },
    bounds: { minX: 21.5, maxX: 48, minZ: NORTH_ENTRY, maxZ: 8.2 },
  },
  main_hall_sutra: {
    id: "main_hall_sutra",
    name: "北殿 · 雍和正殿课诵堂",
    shortName: "雍和正殿",
    plaque: "福慧双修",
    subtitle: "三世佛 · 长明灯",
    rumor: "拾级入殿，听六位僧人课诵。轻点佛像细看三世佛，也可以在案前点一盏酥油灯。",
    discoveryId: "realm_main_hall",
    spawnX: 2.5,
    spawnZ: -31.4,
    mapPos: { x: 50, y: 19 },
    bounds: { minX: -21.5, maxX: 21.5, minZ: NORTH_ENTRY, maxZ: -26.8 },
  },
  northwest_stele_bamboo: {
    id: "northwest_stele_bamboo",
    name: "西北 · 翠竹月洞御碑苑",
    shortName: "御碑秘苑",
    plaque: "御碑亭",
    subtitle: "修竹古柏 · 青绿望山台",
    rumor: "穿过月洞门，去御碑亭前拓一张花笺。再往北走，云台上能看见远山。",
    discoveryId: "realm_stele",
    spawnX: -32.0,
    spawnZ: -28.0,
    mapPos: { x: 16, y: 12 },
    bounds: { minX: -48, maxX: -21.5, minZ: NORTH_ENTRY, maxZ: 8.2 },
  },
  yongyou_hall:{
    id:"yongyou_hall",name:"北院 · 永佑殿",shortName:"永佑殿",plaque:"永佑殿",
    subtitle:"五间重室 · 窗前献花",rumor:"在供案上挑几枝花，插成一瓶清供。",
    discoveryId:"realm_yongyou",spawnX:0,spawnZ:NORTH[0].forecourt,mapPos:{x:50,y:78},
    bounds:{minX:-48,maxX:48,minZ:-89.43,maxZ:NORTH_ENTRY},
  },
  falun_hall:{
    id:"falun_hall",name:"北院 · 法轮殿",shortName:"法轮殿",plaque:"法轮殿",
    subtitle:"五塔金顶 · 梵音入律",rumor:"走到五座金塔下，辨一辨檐铃的高低。",
    discoveryId:"realm_falun",spawnX:0,spawnZ:NORTH[1].forecourt,mapPos:{x:50,y:48},
    bounds:{minX:-48,maxX:48,minZ:-126.1,maxZ:-89.43},
  },
  wanfu_pavilion:{
    id:"wanfu_pavilion",name:"北院 · 万福阁",shortName:"万福阁",plaque:"万福阁",
    subtitle:"三重飞檐 · 仰观大佛",rumor:"从飞廊下走进阁内，沿莲座向上看，白檀大佛立在重重楼阁间。",
    discoveryId:"realm_wanfu",spawnX:0,spawnZ:NORTH[2].forecourt,mapPos:{x:50,y:18},
    bounds:{minX:-48,maxX:48,minZ:WORLD_MIN_Z,maxZ:-126.1},
  },
};

export function resolveZoneAt(x: number, z: number): ZoneId {
  if(z<NORTH_ENTRY)return northernZone(z);
  if (z >= 23.5) {
    if (x < -16) return "southwest_willow_lotus";
    if (x > 16) return "southeast_pine_tea";
    return "south_ginkgo_avenue";
  }
  if (z >= 8.2) {
    return "jade_river_bridge";
  }
  if (x > 21.5) return "east_tianji_garden";
  if (x < -21.5) return "northwest_stele_bamboo";
  if (z <= -26.8) return "main_hall_sutra";
  return "courtyard_cloister";
}

// Half extents of the arcade including the covered southern walk.
export const WHEEL_ROOF={x:11.2,z:-21.2,dx:6.735,dz:2.128,shift:.802} as const;

// Outer corners include the piers at both ends of the wheel rack.
export const WHEEL_BASE={west:5.296,east:17.21,north:-22.16,south:-20.11} as const;
export const WORLD_PRAYER_WHEELS: readonly PrayerWheelDef[] = [
  { index: 0, x: 6.4, z: -21.2, syllable: "嗡" },
  { index: 1, x: 8.0, z: -21.2, syllable: "嘛" },
  { index: 2, x: 9.6, z: -21.2, syllable: "呢" },
  { index: 3, x: 11.2, z: -21.2, syllable: "叭" },
  { index: 4, x: 12.8, z: -21.2, syllable: "咪" },
  { index: 5, x: 14.4, z: -21.2, syllable: "吽" },
  { index: 6, x: 16.0, z: -21.2, syllable: "莲" },
];

export const WORLD_BUTTER_LAMPS: readonly { readonly index: number; readonly x: number; readonly z: number }[] = [
  { index: 0, x: -4.8, z: -41.3 },
  { index: 1, x: -3.2, z: -41.3 },
  { index: 2, x: -1.6, z: -41.3 },
  { index: 3, x: 0.0, z: -41.3 },
  { index: 4, x: 1.6, z: -41.3 },
  { index: 5, x: 3.2, z: -41.3 },
  { index: 6, x: 4.8, z: -41.3 },
];

// Rendering, collision and camera clearance use the same column centres.
export const PILLAR={height:6.45,top:.28,foot:.32,socle:.28,lip:.46,base:.56} as const;
export const HALL_COLUMNS: readonly (readonly [number,number])[]=[
  [-9.8,-30.5],[-5.42,-30.5],[5.42,-30.5],[9.8,-30.5],
  [-9.8,-38.2],[9.8,-38.2],
  [-9.8,-45.6],[-4.8,-46.03],[4.8,-46.03],[9.8,-45.6]
];

// Parallel seats sit inside the column bays, clear of the processional
// carpet and the passage for visitors behind the reciters.
export const WORLD_SEATED_MONKS=[
  {x:-5.32,z:-38.49,phase:0,   body:"tall",    skin:"wheat",     dye:"cinnabar"},
  {x:-5.32,z:-35.85,phase:1.1, body:"balanced",skin:"ivory",     dye:"lapis"},
  {x:-5.32,z:-33.21,phase:2.2, body:"petite",  skin:"warmPeach", dye:"giltAmber"},
  {x: 5.32,z:-38.49,phase:.6,  body:"slim",    skin:"warmPeach", dye:"lapis"},
  {x: 5.32,z:-35.85,phase:1.68,body:"tall",    skin:"wheat",     dye:"giltAmber"},
  {x: 5.32,z:-33.21,phase:2.73,body:"balanced",skin:"ivory",     dye:"cinnabar"},
] as const;

// Each landing owns its seven marks, even when it shares a floor plan.
const courtSpots=()=>[[-1.76,-.493],[1.8,-.636],[-3.05,-.83],[3.23,-.97],[-2.647,-2.513],[.37,-2.13],[2.387,-2.381]] as const;

// Render-only spacing when several players arrive at an identical spawn.
// Each offset has a clear footprint. The room always receives true positions.
export const VISITOR_ARRIVALS = [
  ...NORTH.map(h=>({x:0,z:h.forecourt,spots:courtSpots()})),
  {x:0,z:47.5,spots:[[-1.68,-.6],[1.94,-.38],[-3.28,-.72],[3.08,-.68],[-3.12,-2.55],[-.98,-2.18],[1.22,-2.84]]},
  {x:0,z:-36,spots:[[-1.65,-.6],[2.16,-.6],[-3.51,-.54],[3.42,-.54],[-3.05,-2.62],[-.99,-2.62],[1.16,-2.48]]},
  {x:2.5,z:-31.4,spots:[[-1.42,-.603],[.653,-1.272],[-2.701,-.663],[-3.763,.331],[-1.208,1.477],[.746,-2.68],[-2.547,1.657]]},
  {x:30.25,z:41.08,spots:[[-1.327,-.231],[1.267,-.35],[-2.508,-1.265],[2.312,-1.447],[-3.852,-.553],[3.673,-.539],[-2.029,1.274]]},
  {x:-30.5,z:36,spots:courtSpots()},
  {x:0,z:17,spots:[[-1.28,-1.328],[1.226,-1.364],[-2.538,-1.87],[2.511,-1.72],[-2.496,1.889],[.029,-2.458],[2.46,1.84]]},
  {x:0,z:3.416,spots:courtSpots()},
  {x:33,z:-11.5,spots:[[-1.551,-.421],[1.726,-.687],[-3.114,-.845],[3.043,-.543],[-2.775,-2.393],[-.568,-2.114],[1.299,-2.4]]},
  {x:-32,z:-28,spots:courtSpots()},
  {x:WISHPOND_COVE.standX,z:WISHPOND_COVE.standZ,spots:[[-1.171,-0.209],[1.195,-0.219],[-2.348,-0.204],[2.375,-0.171],[-3.502,-0.219],[3.541,-0.197],[-4.202,.772]]},
] as const;

export const COURT_DING={x:0,z:-12.6,top:4.48} as const;
export const OFFERING_TABLE={x:COURT_DING.x,z:COURT_DING.z+1.46,hw:.7265,hd:.4135} as const;
export const WORLD_WOODFISH = { x: 0, z: -34.2 } as const;
export const WORLD_MAIN_HALL_CENTER = { x: 0, z: -38.5 } as const;


// Values are individual tree positions in the playable courtyard. The same
// trees are used by the walk grid and by the foreground suppression shader.
const northGrove:WorldPropDef[]=[];
for(const s of [-1,1]){
  const places=[
    [23.22,-55.56,9.22,0],[s<0?25.316:31.88,-63.57,s<0?8.945:9.77,1],[39.08,-68.24,11.84,0],
    [20.892,-68.56,10.71,2],[23.29,-76.26,11.7,0],[37.28,-80.3,11.9,1],
    [13.79,-86.61,9.36,0],[20.19,-89.61,9.78,1],[s<0?28.62:31.98,-86.25,11.33,0],
    [12.38,-94.02,8.518,1],[22.98,-99.41,9.756,0],[34.023,-100.36,10.5,2],
    [39.889,-110.21,8.065,0],[38.382,-119.24,10.42,1],[22.75,-123.66,11.74,0],
    [s>0?32.312:30.81,s>0?-123.942:-127.1,s>0?8.944:11.4,2],[9.52,-129.291,8.747,0],[16.28,-128.592,10.36,1],
    [s>0?39.673:36.11,s>0?-136.371:-134.231,s>0?9.17:11.238,0],[s>0?37.858:23.891,s>0?-128.14:-138.693,11.405,0],[s>0?36.924:34.521,-144.822,9.758,1],
    [14.383,-143.26,9.67,2],[39.229,-154.219,11.27,0],[36.79,-164.734,12.67,1],
    [23.675,-169.9,10.8,1],[16.398,-170.944,9.161,0],[3.38,-171.607,11.523,1],
  ] as const;
  for(const [j,[x,z,height,tone]] of places.entries()){
    const u=s*(x+.767*Math.sin(j*2.641+s*.89)),v=z+Math.sin(7.317*j+s*2.14)*.855;
    northGrove.push({kind:tone?"ginkgo_golden":"ancient_pine",x:u,z:v,height:height+Math.cos(j+s)*.821,
      tint:tone===2?0xf57944:tone===1?(s>0?0xffefcd:0xffdda1):0xd9f6ee,blockRadius:1.05});
  }
}

/** All procedural 3D architectural & botanical landmarks across the palace. */
export const WORLD_PROPS: readonly WorldPropDef[] = [
  // ===== ZONE 1: SOUTH GINKGO ARCHWAY AVENUE =====
  {
    id: "archway_gate",
    kind: "archway_gate",
    x: 0,
    z: 37.5,
    sortZ: 37.5,
    height: 11.4,
    shadowScale: 1.15,
  },
  { kind: "palace_lantern", x: -6.2, z: 42.6, height: 2.8, blockRadius: 0.8, shadowScale: 0.75, swayAmp: 0.015, swayPhase: 0.2 },
  { kind: "palace_lantern", x: 6.2, z: 42.6, height: 2.8, blockRadius: 0.8, shadowScale: 0.75, swayAmp: 0.015, swayPhase: 1.4 },
  { kind: "ginkgo_golden", x: -11.5, z: 50.5, height: 10.6, blockRadius: 1.1, swayAmp: 0.014, swayPhase: 0.2, tint: 0xfff7e2 },
  { kind: "ginkgo_golden", x: 11.8, z: 51.0, height: 11.2, flipX: true, blockRadius: 1.1, swayAmp: 0.013, swayPhase: 1.4, tint: 0xffefc9 },
  { kind: "ginkgo_golden", x: -13.0, z: 41.2, height: 11.6, flipX: true, blockRadius: 1.2, swayAmp: 0.012, swayPhase: 2.3, tint: 0xfff8e6 },
  { kind: "ginkgo_golden", x: 13.0, z: 41.8, height: 10.4, blockRadius: 1.1, swayAmp: 0.015, swayPhase: 0.8, tint: 0xffe9ba },
  { kind: "ginkgo_golden", x: -10.8, z: 29.8, height: 9.8, blockRadius: 1.0, swayAmp: 0.014, swayPhase: 3.1, tint: 0xfff2d2 },
  { kind: "ginkgo_golden", x: 11.0, z: 30.2, height: 10.2, flipX: true, blockRadius: 1.0, swayAmp: 0.013, swayPhase: 4.0, tint: 0xfff7e0 },

  // ===== ZONE 2: SOUTHEAST PINE & TEA PAVILION GROVE =====
  {
    id: "tea_pavilion",
    kind: "tea_pavilion",
    x: 31.5,
    z: 37.0,
    sortZ: 36.2,
    height: 10.2,
    blockBox: { hw: 3.05, hd: 2.15, dz: -0.32 },
    shadowScale: 1.1,
  },
  { kind: "ancient_pine", x: 22.8, z: 47.0, height: 9.8, blockRadius: 1.1, swayAmp: 0.008, swayPhase: 0.5 },
  { kind: "ancient_pine", x: 39.5, z: 47.5, height: 10.8, flipX: true, blockRadius: 1.2, swayAmp: 0.009, swayPhase: 1.9, tint: 0xf4fbf2 },
  { kind: "ancient_pine", x: 41.5, z: 36.0, height: 11.0, blockRadius: 1.2, swayAmp: 0.008, swayPhase: 2.7 },
  { kind: "ancient_pine", x: 23.0, z: 30.8, height: 9.2, flipX: true, blockRadius: 1.0, swayAmp: 0.010, swayPhase: 3.5, tint: 0xeff8ed },
  { kind: "ancient_pine", x: 38.2, z: 26.8, height: 9.8, blockRadius: 1.1, swayAmp: 0.009, swayPhase: 4.2 },
  { kind: "ginkgo_golden", x: 24.0, z: 39.8, height: 8.6, flipX: true, blockRadius: 0.9, swayAmp: 0.013, swayPhase: 1.1, tint: 0xffe8b5 },
  { kind: "emerald_bamboo", x: 43.0, z: 42.2, height: 7.4, blockRadius: 0.8, swayAmp: 0.018, swayPhase: 0.9 },

  // ===== ZONE 3: SOUTHWEST WILLOW & PINK LOTUS MARSH =====
  { kind: "weeping_willow", x: -21.2, z: 27.2, height: 10.6, blockRadius: 1.0, swayAmp: 0.020, swayPhase: 0.4 },
  { kind: "weeping_willow", x: -33.8, z: 26.5, height: 11.4, flipX: true, blockRadius: 1.1, swayAmp: 0.022, swayPhase: 1.8, tint: 0xf6fbf0 },
  { kind: "weeping_willow", x: -41.0, z: 35.5, height: 10.8, blockRadius: 1.0, swayAmp: 0.019, swayPhase: 3.0 },
  { kind: "weeping_willow", x: -24.5, z: 44.5, height: 9.6, flipX: true, blockRadius: 1.0, swayAmp: 0.021, swayPhase: 2.4, tint: 0xf0f7ea },
  { kind: "ancient_pine", x: -38.5, z: 48.0, height: 10.2, blockRadius: 1.1, swayAmp: 0.009, swayPhase: 1.2 },
  { kind: "ginkgo_golden", x: -22.9, z: 52.7, height: 9.2, blockRadius: 0.9, swayAmp: 0.014, swayPhase: 2.9 },
  { kind: "weeping_willow", x: 18.2, z: 25.4, height: 9.2, flipX: true, blockRadius: 0.9, swayAmp: 0.018, swayPhase: 4.1 },

  // ===== ZONE 4: JADE RIVER BANKS & LOTUS CLUMPS =====
  { kind: "lotus_clump", x: -36.5, z: 19.6, height: 2.8, shadowScale: 0, swayAmp: 0.01, swayPhase: 0.3 },
  { kind: "lotus_clump", x: -11.5, z: 20.4, height: 2.5, flipX: true, shadowScale: 0, swayAmp: 0.01, swayPhase: 1.5 },
  { kind: "lotus_clump", x: 10.8, z: 18.2, height: 2.6, shadowScale: 0, swayAmp: 0.01, swayPhase: 2.2 },
  { kind: "lotus_clump", x: 19.6, z: 20.6, height: 2.7, flipX: true, shadowScale: 0, swayAmp: 0.01, swayPhase: 3.1 },
  { kind: "lotus_clump", x: 37.8, z: 15.8, height: 2.9, shadowScale: 0, swayAmp: 0.01, swayPhase: 0.8 },
  { kind: "lotus_bloom", x: -25.8, z: 15.0, height: 1.6, shadowScale: 0 },
  { kind: "lotus_bloom", x: -15.4, z: 17.8, height: 1.7, shadowScale: 0 },
  { kind: "lotus_bud", x: -31.2, z: 14.2, height: 1.5, shadowScale: 0 },
  { kind: "lotus_bloom", x: 14.5, z: 18.4, height: 1.6, shadowScale: 0 },
  { kind: "lotus_bud", x: 35.0, z: 19.6, height: 1.5, shadowScale: 0 },
  { kind: "lotus_lantern", x: -18.2, z: 13.8, height: 1.35, shadowScale: 0 },
  { kind: "lotus_lantern", x: -23.0, z: 18.2, height: 1.25, shadowScale: 0 },
  { kind: "weeping_willow", x: -33.2, z: 7.5, height: 10.2, blockRadius: 1.0, swayAmp: 0.020, swayPhase: 0.7 },
  { kind: "weeping_willow", x: -41.8, z: 8.8, height: 9.8, flipX: true, blockRadius: 1.0, swayAmp: 0.019, swayPhase: 2.6 },

  // ===== ZONE 5: ZHAOTAI GATE & BELL/DRUM COURTYARD =====
  {
    id: "zhaotai_gate",
    kind: "zhaotai_gate",
    x: 0,
    z: 7.4,
    sortZ: 7.4,
    height: 11.2,
    shadowScale: 1.1,
  },
  { kind: "palace_lantern", x: -4.449, z: 11.304, yOffset: .352, height: 2.357, blockRadius: 0.676, shadowScale: 0.65, swayAmp: 0.015, swayPhase: 0.5 },
  { kind: "palace_lantern", x: 4.449, z: 11.304, yOffset: .352, height: 2.357, blockRadius: 0.676, shadowScale: 0.65, swayAmp: 0.015, swayPhase: 1.8 },
  {
    id: "bell_tower",
    kind: "bell_tower",
    x: EAST_BELL.x,
    z: EAST_BELL.z,
    sortZ: EAST_BELL.z,
    height: 10.806,
    blockBox: EAST_BELL.bounds,
    shadowScale: 1.15,
  },
  {
    id: "drum_tower",
    kind: "drum_tower",
    x: WEST_DRUM.x,
    z: WEST_DRUM.z,
    sortZ: WEST_DRUM.z,
    height: 10.806,
    flipX: true,
    tint: 0xfbeee2,
    blockBox: WEST_DRUM.bounds,
    shadowScale: 1.15,
  },
  {
    id: "courtyard_censer",
    kind: "incense_censer",
    x: COURT_DING.x,
    z: COURT_DING.z,
    sortZ: COURT_DING.z,
    height: COURT_DING.top,
    blockRadius: 1.55,
    // The front edge of the small stand extends beyond the bronze feet.
    blockBox:{hw:OFFERING_TABLE.hw+.245,hd:OFFERING_TABLE.hd+.245,dz:OFFERING_TABLE.z-COURT_DING.z},
    shadowScale: 0.9,
  },
  { kind: "ancient_pine", x: -9.855, z: 5.242, height: 6.37, blockRadius: 0.85, swayAmp: 0.008, swayPhase: 0.3 },
  { kind: "ginkgo_golden", x: -16.0, z: -18.8, height: 9.2, flipX: true, blockRadius: 1.0, swayAmp: 0.013, swayPhase: 2.0 },
  { kind: "ancient_pine", x: 9.855, z: 5.242, height: 6.37, flipX: true, blockRadius: 0.85, swayAmp: 0.009, swayPhase: 3.4 },
  { kind: "fortune_cylinder", x: LOT_TABLES.love.x, z: LOT_TABLES.love.z, height: 1.88, blockBox: {hw:.814,hd:.56}, shadowScale: 0.6 },
  { kind: "fortune_cylinder", x: LOT_TABLES.career.x, z: LOT_TABLES.career.z, height: 1.88, blockBox: {hw:.814,hd:.56}, shadowScale: 0.6 },
  { kind: "palace_lantern", x: -6.2, z: -23.0, height: 2.1, blockRadius: 0.615, shadowScale: .596, swayAmp: 0.04, swayPhase: 0.1 },
  { kind: "palace_lantern", x: 6.2, z: -23.0, height: 2.1, blockRadius: 0.615, shadowScale: .596, swayAmp: 0.04, swayPhase: 1.2 },

  // ===== ZONE 6: EAST GOLDEN GINKGO TIANJI PAVILION GARDEN =====
  {
    id: "tianji_pavilion",
    kind: "tianji_pavilion",
    x: 34.0,
    z: -19.5,
    sortZ: -19.5,
    height: 13.6,
    blockBox: { hw: 4.4, hd: 4.08, dz: -0.32 },
    shadowScale: 1.25,
  },
  { kind: "ginkgo_golden", x: 26.2, z: -2.0, height: 10.6, blockRadius: 1.0, swayAmp: 0.014, swayPhase: 0.6, tint: 0xfff2cc },
  { kind: "ginkgo_golden", x: 43.2, z: -2.2, height: 9.8, flipX: true, blockRadius: 1.1, swayAmp: 0.015, swayPhase: 1.7, tint: 0xffe6a8 },
  { kind: "ginkgo_golden", x: 43.4, z: -16.8, height: 11.4, blockRadius: 1.2, swayAmp: 0.012, swayPhase: 2.9, tint: 0xfff5d8 },
  { kind: "curio_basin", x: 38.6, z: -10.6, height: 1.72, blockRadius: 1.769, shadowScale: 0.7 },
  { kind: "palace_lantern", x: 40.2, z: -11.4, height: 2.5, blockRadius: 1.069, shadowScale: 0.65, swayAmp: 0.015, swayPhase: 0.9 },
  { kind: "ginkgo_golden", x: 26.8, z: -29.8, height: 11.2, flipX: true, blockRadius: 1.1, swayAmp: 0.013, swayPhase: 3.8, tint: 0xffebb8 },
  { kind: "ginkgo_golden", x: 39.6, z: -31.8, height: 10.8, blockRadius: 1.1, swayAmp: 0.014, swayPhase: 4.5, tint: 0xfff6dc },
  { kind: "ancient_pine", x: 32.5, z: -42.0, height: 10.6, blockRadius: 1.1, swayAmp: 0.008, swayPhase: 1.3 },
  { kind: "ancient_pine", x: 41.2, z: -45.2, height: 11.2, flipX: true, blockRadius: 1.1, swayAmp: 0.009, swayPhase: 2.4 },
  { kind: "ginkgo_golden", x: 27.9, z: 5.8, height: 8.8, flipX: true, blockRadius: 0.9, swayAmp: 0.015, swayPhase: 0.1 },

  // ===== ZONE 7: NORTH MAIN HALL (LIVE CUTAWAY SANCTUARY!) =====
  {
    id: "main_hall_buddha_altar",
    kind: "buddha_altar",
    x: 0,
    z: -44.2,
    yOffset: MAIN_HALL_TERRACE.elevation,
    sortZ: -44.2,
    height: 10.4,
    blockBox: { hw: 4.8, hd: 2.0, dz: -0.5 },
    shadowScale: 1.0,
    isInterior: true,
  },
  {
    id: "main_hall_woodfish",
    kind: "wooden_fish_set",
    x: WORLD_WOODFISH.x,
    z: WORLD_WOODFISH.z,
    yOffset: MAIN_HALL_TERRACE.elevation,
    sortZ: WORLD_WOODFISH.z,
    height: 1.56,
    blockBox:{hw:1.168,hd:.722},
    shadowScale: 0.7,
    isInterior: true,
  },
  {
    id: "main_hall_fortune_cyl",
    kind: "fortune_cylinder",
    x: LOT_TABLES.luck.x,
    z: LOT_TABLES.luck.z,
    yOffset: LOT_TABLES.luck.y,
    sortZ: LOT_TABLES.luck.z,
    height: 1.88,
    blockBox: {hw:.814,hd:.56},
    shadowScale: 0.55,
    isInterior: true,
  },
  {
    id: "main_hall_beads",
    kind: "bead_desk", isInterior:true, height:1.23,
    x:COUNTING_DESK.x, yOffset:COUNTING_DESK.y, z:COUNTING_DESK.z, sortZ:COUNTING_DESK.z,
    blockBox:{hw:.81,hd:.55}, shadowScale:.54
  },
  {
    id: "main_hall_exterior",
    kind: "main_hall_exterior",
    x: 0,
    z: -29.2,
    yOffset: 0.35,
    sortZ: -29.2,
    height: 18.2,
    shadowScale: 1.35,
    isMainHallExterior: true,
  },
  { kind: "ancient_pine", x: -19.36, z: -42.35, height: 11.6, blockRadius: 1.1, swayAmp: 0.008, swayPhase: 0.6 },
  { kind: "ancient_pine", x: 19.36, z: -42.35, height: 11.8, flipX: true, blockRadius: 1.1, swayAmp: 0.008, swayPhase: 2.1 },
  { kind: "ancient_pine", x: -9.5, z: -53.14, height: 9.48, flipX: true, blockRadius: 1.1, swayAmp: 0.007, swayPhase: 3.0 },
  { kind: "ancient_pine", x: 9.5, z: -53.14, height: 9.48, blockRadius: 1.1, swayAmp: 0.007, swayPhase: 1.1 },

  // ===== ZONE 8: NORTHWEST BAMBOO MOON-GATE, STELE PAVILION & MOUNTAIN OVERLOOK =====
  {
    id: "moon_gate_wall",
    kind: "moon_gate_wall",
    x: COURTYARD_WALLS.westX,
    z: -27.5,
    sortZ: -27.5,
    height: 5.68,
    shadowScale: 0.9,
  },
  {
    id: "stele_pavilion",
    kind: "stele_pavilion",
    x: -34.5,
    z: -38.8,
    sortZ: -38.8,
    height: 11.8,
    blockBox: { hw: 3.58, hd: 3.35, dz: -0.15 },
    shadowScale: 1.15,
  },
  { kind: "emerald_bamboo", x: -27.5, z: -17.5, height: 9.4, blockRadius: 0.9, swayAmp: 0.022, swayPhase: 0.2 },
  { kind: "emerald_bamboo", x: -42.6, z: -16.2, height: 10.2, flipX: true, blockRadius: 0.9, swayAmp: 0.020, swayPhase: 1.4, tint: 0xf4fbf6 },
  { kind: "emerald_bamboo", x: -42.5, z: -24.2, height: 10.6, blockRadius: 1.0, swayAmp: 0.023, swayPhase: 2.6 },
  { kind: "emerald_bamboo", x: -42.8, z: -34.8, height: 10.8, flipX: true, blockRadius: 1.0, swayAmp: 0.021, swayPhase: 3.4, tint: 0xecf8ef },
  { kind: "emerald_bamboo", x: -26.2, z: -38.0, height: 9.2, blockRadius: 0.9, swayAmp: 0.019, swayPhase: 0.9 },
  { kind: "emerald_bamboo", x: -42.2, z: -45.0, height: 9.8, blockRadius: 0.9, swayAmp: 0.020, swayPhase: 2.1 },
  { kind: "ancient_pine", x: -25.8, z: -48.5, height: 10.8, flipX: true, blockRadius: 1.1, swayAmp: 0.008, swayPhase: 1.8 },
  { kind: "ancient_pine", x: -40.8, z: -53.2, height: 11.4, blockRadius: 1.1, swayAmp: 0.008, swayPhase: 3.9 },
  { kind: "emerald_bamboo", x: -29.0, z: -6.2, height: 8.6, flipX: true, blockRadius: 0.9, swayAmp: 0.020, swayPhase: 1.5 },
  ...northGrove,
  { kind: "ancient_pine", x: -39.5, z: -9.5, height: 9.8, blockRadius: 1.0, swayAmp: 0.009, swayPhase: 2.7 },
];

/** Interactive diegetic world stations across the scenic zones. */
export const WORLD_STATIONS: readonly WorldStationDef[] = [
  {
    id: "st_archway_plaque",
    label: "赏牌楼 · 寰海尊亲",
    kind: "plaque",
    x: 0,
    z: 36.8,
    labelYOffset: 10.8,
    radius: 5.5,
    zone: "south_ginkgo_avenue",
    accent: "gold",
    plaqueTitle: "寰海尊亲 · 雍和宫南琉璃牌楼",
    plaqueText: "这里取景于北京雍和宫，院落与故事为游园而创作。沿着银杏树间的石道过桥，往东可去松风茶亭，往西可到柳岸放一盏莲灯。",
  },
  {
    id: "st_tea_pavilion",
    label: "松风茶亭 · 品茗调息",
    kind: "tea_ritual",
    x: 31.5,
    z: 39.8,
    labelYOffset: 6.2,
    radius: 5.2,
    zone: "southeast_pine_tea",
    accent: "jade",
    plaqueTitle: "松风茶亭 · 东林煮茶调息",
    plaqueText: "古松苍劲、清茶生烟。在此可亲手煮沸松针清茶、随茶烟进行三息调息，亦可开启专注静坐并踏东侧汀步石直通天机阁。",
  },
  {
    id: "st_willow_jetty",
    label: "柳岸古渡 · 放流莲灯",
    kind: "wish_lantern",
    x: -30.0,
    z: 24.4,
    labelYOffset: 3.4,
    radius: 5.0,
    zone: "southwest_willow_lotus",
    accent: "cinnabar",
  },
  {
    id: "st_wishpond_entry",
    label: "许愿池 · 观鱼放灯",
    kind: "enter_pond",
    x: WISHPOND_COVE.standX,
    z: WISHPOND_COVE.standZ,
    labelYOffset: 3.8,
    radius: 6.2,
    zone: "jade_river_bridge",
    accent: "gold",
    discoveryId: "pond_visit",
  },
  {
    id: "st_bridge_lantern",
    label: "金水桥 · 写愿放莲灯",
    kind: "wish_lantern",
    x: 0,
    z: 17.0,
    yOffset: BRIDGE_BOUNDS.peakY,
    labelYOffset: 3.8,
    radius: 5.2,
    zone: "jade_river_bridge",
    accent: "cinnabar",
  },
  {
    id:"st_welcome_gate",label:"雍和门 · 观像听弦",kind:"welcoming",gateView:"smile",
    x:0,z:.655,labelYOffset:2.854,radius:4.379,zone:"courtyard_cloister",accent:"cinnabar",
  },
  {
    id:"st_gate_music",label:"持国天王 · 拨琵琶",kind:"welcoming",gateView:"pegs",
    x:-4.43,z:-4.49,labelYOffset:2.286,radius:2.83,zone:"courtyard_cloister",accent:"cinnabar",
  },
  {
    id:"st_gate_paintings",label:"四大天王 · 赏绢画",kind:"welcoming",gateView:"westKing",
    x:4.43,z:-4.49,labelYOffset:2.286,radius:2.83,zone:"courtyard_cloister",accent:"cinnabar",
  },
  {
    id: "st_courtyard_incense",
    label: "敬香 · 观铜鼎",
    kind: "incense",
    x: 0,
    z: OFFERING_TABLE.z+1.271,
    labelYOffset: 3.8,
    radius: 5.0,
    zone: "courtyard_cloister",
    accent: "cinnabar",
  },
  {
    id: "st_bell_tower",
    label: "钟楼 · 叩响晨钟",
    kind: "bell",
    ...EAST_BELL.doorstep,
    labelYOffset: 3.613,
    radius: 4.37,
    zone: "courtyard_cloister",
    accent: "gold",
  },
  {
    id: "st_drum_tower",
    label: "鼓楼 · 擂动暮鼓",
    kind: "drum",
    ...WEST_DRUM.doorstep,
    labelYOffset: 3.613,
    radius: 4.37,
    zone: "courtyard_cloister",
    accent: "gold",
  },
  {
    id: "st_fortune_love",
    label: "西配殿 · 姻缘签",
    kind: "fortune",
    hallKey: "love",
    x: LOT_TABLES.love.x,
    z: -13.822,
    labelYOffset: 3.2,
    radius: 4.2,
    zone: "courtyard_cloister",
    accent: "cinnabar",
  },
  {
    id: "st_fortune_career",
    label: "东配殿 · 事业签",
    kind: "fortune",
    hallKey: "career",
    x: LOT_TABLES.career.x,
    z: -10.697,
    labelYOffset: 3.2,
    radius: 4.2,
    zone: "courtyard_cloister",
    accent: "gold",
  },
  {
    id: "st_prayer_wheels",
    label: "七轮听风 · 转经廊",
    kind: "prayer_wheel",
    x: 11.2,
    z: -19.36,
    labelYOffset: 3.5,
    radius: 5.2,
    zone: "courtyard_cloister",
    accent: "gold",
  },
  {
    id: "st_tianji_keepsakes",
    label: "天机阁 · 挑件随身物",
    kind: "keepsake",
    x: 34.0,
    z: -14.8,
    labelYOffset: 6.4,
    radius: 5.8,
    zone: "east_tianji_garden",
    accent: "gold",
  },
  {
    id: "st_tianji_xiexiu",
    label: "天机阁 · 转动北斗星盘",
    kind: "keepsake_xiexiu",
    x: 38.8,
    z: -8.576,
    labelYOffset: 3.1,
    radius: 4.2,
    zone: "east_tianji_garden",
    accent: "cinnabar",
  },
  {
    id: "st_main_hall_fortune",
    label: "正殿签案 · 摇筒求签",
    kind: "fortune",
    hallKey: "main",
    x: -10.4,
    z: -32.8,
    yOffset: MAIN_HALL_TERRACE.elevation,
    labelYOffset: 3.6,
    radius: 4.4,
    zone: "main_hall_sutra",
    accent: "gold",
  },
  {
    id:"st_main_hall_beads",kind:"beads",label:"东窗下 · 拨念珠",
    x:COUNTING_DESK.x, z:COUNTING_DESK.z+1.2,
    zone:"main_hall_sutra",yOffset:COUNTING_DESK.y,labelYOffset:2.69,radius:3.561,accent:"jade"
  },
  {
    id: "st_main_hall_lamps",
    label: "点亮七盏酥油长明灯",
    kind: "butter_lamp",
    x: 3.4,
    z: -38.55,
    yOffset: MAIN_HALL_TERRACE.elevation,
    labelYOffset: 3.1,
    radius: 5.5,
    zone: "main_hall_sutra",
    accent: "gold",
  },
  {
    id: "st_stele_rubbing",
    label: "御碑亭 · 四时拓印",
    kind: "stele",
    x: -34.5,
    z: -34.8,
    labelYOffset: 5.4,
    radius: 5.5,
    zone: "northwest_stele_bamboo",
    accent: "jade",
  },
  {
    id:"st_sky",label:"望远镜 · 四时观星",kind:"stargazing",x:SCOPE.x,z:SCOPE.z,
    labelYOffset:2.736,radius:3.046,zone:"northwest_stele_bamboo",accent:"jade",
  },
  {
    id: "st_overlook_focus",
    label: "望山云台 · 一炷香专注",
    kind: "focus",
    x: -33.2,
    z: -51.2,
    labelYOffset: 3.6,
    radius: 5.0,
    zone: "northwest_stele_bamboo",
    accent: "jade",
  },
  {
    id:"st_blossoms",kind:"flower_offering",label:"永佑殿 · 瓶花清供",
    x:0,z:NORTH[0].z+2.65,zone:"yongyou_hall",labelYOffset:2.438,radius:4.92,accent:"jade"
  },
  {
    id:"st_overtones",kind:"roof_bells",label:"法轮殿 · 听铃和鸣",
    x:0,z:NORTH[1].z+4.23,zone:"falun_hall",labelYOffset:2.706,radius:5.363,accent:"gold"
  },
  {
    id:"st_luohan",kind:"wood_hill",label:"五百罗汉山 · 借灯看山",
    x:0,z:CARVED_HILL.stop,zone:"falun_hall",labelYOffset:2.177,radius:3.899,accent:"gold"
  },
  {
    id:"st_maitreya",kind:"great_image",label:"万福阁 · 仰观大佛",
    x:0,z:NORTH[2].z+5.21,zone:"wanfu_pavilion",labelYOffset:2.956,radius:5.187,accent:"gold"
  },
  {
    id:"st_yunlong",kind:"cloud_light",label:"照佛楼 · 引光寻龙",
    x:LIGHT_HALL.stand,z:LIGHT_HALL.z,zone:"wanfu_pavilion",labelYOffset:2.345,radius:5.721,accent:"gold"
  },
];

import {residents} from "./residents";
export const WORLD_NPCS:readonly WorldNpcPlacement[]=residents;

export const WORLD_CATS: readonly WorldCatPlacement[] = [
  {
    id: "suyou",
    name: "酥油",
    coat: "三花福猫",
    coatKind: "calico",
    discoveryId: "cat_suyou",
    x: 1.466,
    z: 46.519,
    companionSpot:[.73,34.41],
    guideX: 2.2,
    guideZ: 34.0,
    height: 0.52,
    lines:["酥油蹭了蹭你的袍角。","一片银杏叶粘在它的背上。它走了两步，回头看看你。"],
    secretHint:"它想带你穿过牌楼。",
  },
  {
    id: "yinxing",
    name: "银杏",
    coat: "金橘招财猫",
    coatKind: "ginger",
    discoveryId: "cat_ginkgo",
    x: -12.6,
    z: 9.8,
    companionSpot:[-19.843,9.529],
    guideX: WISHPOND_COVE.standX-.931,
    guideZ: WISHPOND_COVE.standZ,
    tint: 0xffe4b3,
    height: 0.5,
    lines:["银杏的耳朵忽然竖了起来。","水面扑通一声。它盯着水里一条红白相间的鱼，尾巴尖也跟着摆。"],
    secretHint:"它知道哪儿的鱼最多。",
  },
  {
    id: "xuanmo",
    name: "玄墨",
    coat: "金瞳墨猫",
    coatKind: "obsidian",
    discoveryId: "cat_xuanmo",
    x: -35.4,
    z: -31.2,
    companionSpot:[-34.359,-33.983],
    guideX: -35.591,
    guideZ: -34.891,
    height: 0.56,
    lines:["玄墨慢吞吞地眨了眨眼。","从竹影里走出来，这才看清那一身乌亮的毛。伸手一摸，呼噜声就响了。"],
    secretHint:"它正望着碑亭里的石案。",
  },
];

export const WORLD_NPCS_V2 = WORLD_NPCS;
export const WORLD_CATS_V2 = WORLD_CATS;

// The painted bird's-eye view shortens the middle courtyard and widens
// the water. Landmarks along its axis are the steps, censer, bridge and gate.
// Use one continuous projection for route segments and all visitors.
const MAP_DEPTHS = [
  [-68, 6], [-43, 16], [-31.4, 27], [-4, 42], [11.5, 50],
  [RIVER_CENTER_Z, 54], [22.5, 62.5], [36, 74], [47.5, 86], [WORLD_MAX_Z, 96],
] as const;

const NORTHERN_DEPTHS=[
  [WORLD_MIN_Z,4],[-164,15],[-149.16,27],[-135.24,33],[-112,51],[-104,58],
  [-94.68,64],[-74.5,77],[-67.6,85],[-58.82,90],[NORTH_ENTRY,96]
] as const;

export function worldToMapPct(x: number,z:number,back=z<NORTH_ENTRY):{x:number;y:number}{
  const table=back?NORTHERN_DEPTHS:MAP_DEPTHS;
  const depth=back?Math.min(NORTH_ENTRY,Math.max(WORLD_MIN_Z,z)):Math.min(WORLD_MAX_Z,Math.max(-68,z));
  let i = 1;
  while (i < table.length - 1 && depth > table[i][0]) i++;
  const [z1, a] = table[i-1], [z2, b] = table[i];
  return {
    x: Math.max(5, Math.min(95, 50 + x * (back?1.047:1.035))),
    y: a + (b-a)*(depth-z1)/(z2-z1),
  };
}

export const worldToScrollMapPct = worldToMapPct;
