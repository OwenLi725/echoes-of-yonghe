import type {TimeOfDay,WeatherType,ZoneId} from "../types/sanctuary";

// A picture is composed by two points in the world and the physical
// height and minimum width of the subject at that distance. The same
// camera move works for a wide display or a phone held upright.
export type Shot=[x:number,y:number,z:number,atX:number,atY:number,atZ:number,height:number,width:number];
export interface Take{
  id:string;
  seconds:number;
  a:Shot;
  b:Shot;
  focus?:number;
}
export interface Passage {
  name:string;
  place:string;
  caption:string;
  light:TimeOfDay;
  sky:WeatherType;
  zone:ZoneId;
  landing:[x:number,z:number,yaw:number];
  distance?:number;
  takes:Take[];
}

export const airNotes=[{at:.986,note:0,end:1.819},{at:2.022,note:2,end:2.85},{at:3.143,note:3,end:4.677}] as const;

export const journey:Passage[]=[
  {
    name:"晨扫",place:"银杏御道",caption:"明尘师父扫过的地方，又落了一片。",
    light:"dawn",sky:"breeze",zone:"south_ginkgo_avenue",landing:[0,47.5,0],
    takes:[
      {id:"gate",seconds:5.6,a:[-1.521,1.108,55.172,0,3.562,36.11,14.978,16.65],
        b:[-.08,1.512,52.753,0,3.424,36.11,13.839,15.541]},
      {id:"sweep",seconds:5.7,focus:1.06,a:[-4.536,.749,46.958,-1.768,.682,44.44,3.295,2.248],
        b:[-2.424,1.235,47.36,-1.769,.768,44.37,2.823,1.974]}
    ]
  },
  {
    name:"松风入盏",place:"松风茶寮",caption:"松针上的露水，滴进了第一碗茶。",
    light:"noon",sky:"breeze",zone:"southeast_pine_tea",landing:[30.25,41.08,-.15],
    takes:[
      {id:"pine",seconds:4.3,a:[25.546,2.423,44.033,31.5,2.412,37,7.364,8.373],
        b:[29.318,1.53,43.678,31.426,2.481,37,6.53,7.524]},
      {id:"tea",seconds:4.8,focus:.99,a:[29.876,1.231,42.724,28.214,1.204,41.263,2.653,1.778],
        b:[29.063,1.443,43.036,28.086,1.378,41.213,1.931,1.468]}
    ]
  },
  {
    name:"过水",place:"白石桥",caption:"池里一声轻响，涟漪碰了碰荷叶。",
    light:"noon",sky:"sunny",zone:"jade_river_bridge",landing:[0,17,0],
    takes:[
      {id:"water",seconds:4.6,a:[-24.865,3.687,12.129,-23.841,.087,15.821,4.078,3.376],
        b:[-23.641,1.139,11.887,-23.772,.134,16.43,2.878,2.471]},
      {id:"bridge",seconds:5.2,a:[-1.076,2.934,23.857,.314,3.58,7.238,13.74,13.448],
        b:[.322,3.135,22.551,.052,3.237,7.18,12.489,12.627]}
    ]
  },
  {
    name:"雨歇在廊下",place:"转经廊",caption:"檐下空着的那一小块，是留给你的。",
    light:"noon",sky:"rain",zone:"courtyard_cloister",landing:[12.574,-16.428,0],
    takes:[
      {id:"rain",seconds:5.2,focus:.962,a:[12.068,1.343,-14.945,12.57,.851,-19.44,3.619,3.986],
        b:[13.021,1.287,-16.35,12.61,.926,-19.548,3.147,3.763]},
      {id:"turn",seconds:4.7,focus:.949,a:[10.375,1.278,-19.554,12.85,1.46,-21.2,1.923,2.318],
        b:[11.413,1.716,-19.619,12.81,1.501,-21.104,1.723,1.7]}
    ]
  },
  {
    name:"坐听",place:"雍和正殿",caption:"木鱼一响，连檐上的雨都轻了。",
    light:"noon",sky:"rain",zone:"main_hall_sutra",landing:[0,-30.64,0],distance:7.112,
    takes:[
      {id:"song",seconds:5.3,focus:.956,a:[-2.77,2.443,-32.91,-5.289,2.11,-36.345,2.764,3.293],
        b:[-3.046,2.276,-33.785,-5.29,2.001,-36.413,2.47,3.348]},
      {id:"buddha",seconds:6.2,a:[.132,3.792,-32.656,0,4.124,-43.658,7.391,9.261],
        b:[-.357,5.393,-38.424,0,5.519,-43.68,3.24,2.991]}
    ]
  },
  {
    name:"一枝玉兰",place:"永佑殿",caption:"阿禾说，这一枝有阿婆院子里的香气。",
    light:"dusk",sky:"rain",zone:"yongyou_hall",landing:[-1.191,-64.739,-.075],
    takes:[
      {id:"spray",seconds:3.9,a:[2.146,2.54,-57.812,-.386,4.265,-69.851,10.354,11.12],
        b:[-.233,2.136,-61.715,-.581,3.122,-69.448,7.342,8.914]},
      {id:"scent",seconds:5.4,focus:.948,a:[-.939,2.17,-64.368,-1.274,1.893,-67.906,3.224,3.526],
        b:[-1.346,2.31,-65.126,-1.27,2.152,-67.873,2.553,3.082]}
    ]
  },
  {
    name:"风把笛声带走",place:"法轮殿",caption:"小满吹了三声。檐下的铃，接住最后一声。",
    light:"dusk",sky:"breeze",zone:"falun_hall",landing:[0,-94.68,-.128],
    takes:[
      {id:"flute",seconds:6.5,focus:1.023,a:[3.826,1.249,-93.085,6.298,1.03,-96.18,2.84,1.811],
        b:[6.764,1.546,-93.513,6.435,1.24,-96.183,1.778,1.789]},
      {id:"teacher",seconds:4.7,a:[1.146,5.601,-106.162,0,5.973,-115.09,7.717,6.158],
        b:[-.665,6.834,-108.462,0,6.457,-114.413,5.893,4.284]}
    ]
  },
  {
    name:"木里藏龙",place:"照佛楼",caption:"灯影沿着金丝楠木，爬过一片片龙鳞。",
    light:"dusk",sky:"sunny",zone:"wanfu_pavilion",landing:[24.717,-136.823,-1.571],distance:4.8,
    takes:[
      {id:"carving",seconds:6.5,a:[24.721,2.82,-137.177,29.194,3.783,-136.823,5.525,6.251],
        b:[26.263,4.275,-136.241,29.194,4.779,-136.823,3.966,4.356]}
    ]
  },
  {
    name:"阁中仰望",place:"万福阁",caption:"从一瓣莲花抬头，目光要走很远。",
    light:"night",sky:"sunny",zone:"wanfu_pavilion",landing:[0,-135.24,0],
    takes:[
      {id:"pavilion",seconds:4.9,a:[2.917,4.628,-128.338,.158,8.926,-154.853,36.108,30.244],
        b:[-.171,6.269,-131.584,0,9.687,-155.541,35.817,24.836]},
      {id:"lotus",seconds:9.3,a:[-1.038,4.967,-154.305,0,4.193,-161.296,6.128,6.817],
        b:[.864,18.132,-153.845,0,17.934,-161.178,7.109,5.717]}
    ]
  },
  {
    name:"灯火照归途",place:"银杏御道",caption:"路还是来时那条路。灯都亮了。",
    light:"night",sky:"sunny",zone:"south_ginkgo_avenue",landing:[0,47.5,0],
    takes:[
      {id:"sky",seconds:6.7,a:[-.015,1.444,52.759,0,2.88,36.207,13.954,14.521],
        b:[1.143,3.147,55.036,0,3.757,36.207,16.824,17.281]}
    ]
  }
];

export const cuts=journey.flatMap((chapter,index)=>chapter.takes.map(take=>({chapter,index,take})));
export const starts:number[]=[];
let duration=0;
for(const {take} of cuts){
  starts.push(duration);
  duration=Math.round(10*(duration+take.seconds))/10;
}
export const daySeconds=duration;
