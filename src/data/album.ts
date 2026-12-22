import type {DiscoveryId as Id,ZoneId,SanctuaryWorldState as World} from "../types/sanctuary";
import {WORLD_STATIONS,WORLD_CATS,SCENIC_ZONES} from "../world/worldLayout";

export const sections=[
  {title:"重门深院",short:"宫院",key:"壹",line:"过玉桥，沿中路看屋脊一重重向北。",list:[
    "realm_archway","realm_bridge","realm_courtyard","realm_main_hall",
    "realm_yongyou","realm_falun","realm_wanfu","sandalwood"
  ]},
  {title:"檐下听音",short:"听音",key:"贰",line:"听一声钟，等它落到最远的屋檐。",list:[
    "four_strings","five_tones","morning_bell","evening_drum",
    "seven_wheels","sutra_harmony","strand","listening"
  ]},
  {title:"松窗清供",short:"清供",key:"叁",line:"留一点空白，盛下窗外的松影。",list:[
    "three_incense","seven_lamps","fortune_drawn","vase_arranged",
    "realm_stele","stele_rubbing","garden_blocks","three_teas"
  ]},
  {title:"柳岸相逢",short:"相逢",key:"肆",line:"有人来桥下看鱼，有猫在等人。",list:[
    "pond_visit","pond_bowl_hit","pond_lantern","leaf_whirl",
    "cat_suyou","cat_ginkgo","cat_xuanmo","pilgrim_bond"
  ]},
  {title:"四时星河",short:"星河",key:"伍",line:"从第一盏灯亮起，等一场初雪。",list:[
    "realm_tianji","dipper","dusk_lanterns","first_snow_crane",
    "sky_north","sky_river","sky_folds","sky_belt"
  ]}
] as const satisfies ReadonlyArray<{title:string;short:string;key:string;line:string;list:readonly Id[]}>;
export type Clue={
  label:string;
  x:number;z:number;zone:ZoneId;
  station?:string;
  cat?:string;
  open?:"weather"|"echo"|"beads"|"chant";
};
const place=(zone:ZoneId,label?:string):Clue=>{
  const p=SCENIC_ZONES[zone];
  return {zone,label:label??p.shortName,x:p.spawnX,z:p.spawnZ};
};
const stop=(name:string,label:string):Clue=>{
  const site=WORLD_STATIONS.find(v=>v.id==="st_"+name)!;
  return {label,x:site.x,z:site.z,zone:site.zone,station:site.id};
};
const cats=(i:number):Clue=>{
  const cat=WORLD_CATS[i];
  return {label:"找"+cat.name,cat:cat.id,x:cat.x,z:cat.z,
    zone:(["south_ginkgo_avenue","jade_river_bridge","northwest_stele_bamboo"] as const)[i]};
};
const stars=stop("sky","望山云台");
const koi=stop("wishpond_entry","许愿池");
const stele=stop("stele_rubbing","御碑亭");
const bead=stop("main_hall_beads","正殿东窗");

export const journeys:Record<Id,Clue>={
  realm_archway:place("south_ginkgo_avenue"),realm_bridge:place("jade_river_bridge"),
  realm_courtyard:place("courtyard_cloister"),realm_main_hall:place("main_hall_sutra"),
  realm_yongyou:place("yongyou_hall"),realm_falun:place("falun_hall"),realm_wanfu:place("wanfu_pavilion"),
  sandalwood:stop("maitreya","万福阁内"),
  four_strings:stop("gate_music","雍和门内"),five_tones:stop("overtones","法轮殿内"),
  morning_bell:stop("bell_tower","钟楼"),evening_drum:stop("drum_tower","鼓楼"),
  seven_wheels:stop("prayer_wheels","转经廊"),sutra_harmony:{...place("main_hall_sutra","正殿木鱼"),open:"chant"},
  strand:{...bead,open:"beads"},listening:{...place("south_ginkgo_avenue","听音起点"),open:"echo"},
  three_incense:stop("courtyard_incense","铜鼎前"),seven_lamps:stop("main_hall_lamps","正殿灯台"),
  fortune_drawn:stop("main_hall_fortune","正殿签案"),vase_arranged:stop("blossoms","永佑殿内"),
  realm_stele:place("northwest_stele_bamboo"),stele_rubbing:stele,garden_blocks:stele,
  three_teas:stop("tea_pavilion","松风茶亭"),
  pond_visit:koi,pond_bowl_hit:koi,pond_lantern:koi,leaf_whirl:place("south_ginkgo_avenue"),
  cat_suyou:cats(0),cat_ginkgo:cats(1),cat_xuanmo:cats(2),pilgrim_bond:place("courtyard_cloister"),
  realm_tianji:place("east_tianji_garden"),dipper:stop("tianji_xiexiu","北斗星盘"),
  dusk_lanterns:{...place("courtyard_cloister"),open:"weather"},
  first_snow_crane:{...place("south_ginkgo_avenue"),open:"weather"},
  sky_north:stars,sky_river:stars,sky_folds:stars,sky_belt:stars,
};

export function activeSeal(earned:World["discoveries"]){
  const order=sections.flatMap(s=>s.list);
  const latest=order.reduce((winner,id)=>(earned[id]??0)>(earned[winner]??0)?id:winner,order[0]);
  return {seal:latest,page:sections.findIndex(s=>(s.list as readonly Id[]).includes(latest))};
}

export function trailNote(id:Id,state:World){
  if(state.discoveries[id])return "";
  switch(id){
    case "three_teas":return "茶笺 "+(state.teaLeaves?.filter(Boolean).length??0)+" / 3";
    case "strand":return "念珠 "+state.beadCount+" / 108";
    case "listening":return "拾音 "+(state.echoScore?.length??0)+" / 4";
    case "seven_lamps":return "已点 "+state.litLamps.filter(Boolean).length+" / 7";
    case "pilgrim_bond":return "已交谈 "+Math.min(state.talkedNpcs.length,3)+" / 3";
    default:return "";
  }
}
