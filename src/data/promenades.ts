import type {AvatarAction,WorldNpcPlacement} from "../types/sanctuary";

export type Stroll="home"|"willow"|"magnolia";
export type Mark=readonly [x:number,z:number,yaw:number];
export type Exchange=readonly [at:number,who:0|1,words:string,duration:number,gesture?:AvatarAction];
export interface Crossing{
  couple:readonly [Mark,Mark];
  observer:Mark;
  // Seconds spent here after both people have arrived.
  pause:number;
  lines?:readonly Exchange[];
  // Short exchanges that take place on the walk itself.
  enRoute?:readonly Exchange[];
  pace?:number;
  together?:boolean;
  // Their inside arms meet once the two separate footpaths have converged.
  armInArm?:boolean;
}
export interface Promenade{
  key:Stroll;
  cast:readonly [string,string];
  title:string;
  invite:string;
  byline:string;
  end:string;
  keepsake:string;
  region:readonly [number,number,number,number];
  stages:readonly Crossing[];
}
const west=-Math.PI/2,north=Math.PI,south=0;

// The low table fits between the main altar and the walkway. The florist
// can reach the narrow mouth without standing on the mat or the obstacle.
export const offering={x:-.796,z:-73.412,top:.47,scale:.496,grip:.88,yaw:1.706,release:2.573};
export const promenades:readonly Promenade[]=[
  {
    key:"home",cast:["pilgrim_zhou_court","lin_uncle"],title:"多走一会儿",
    invite:"陪他们过桥",byline:"钟鼓广场 · 周姨和陆伯",end:"金水桥",keepsake:"走慢些，桥就长些。",
    region:[-8,16,-21.46,-8.3],
    stages:[
      {couple:[[2.673,-16.87,2.371],[4.591,-16.7,-2.282]],observer:[3.321,-19.562,-3.032],pause:9.26,
        lines:[
          [.32,0,"怎么又多转了一圈？",2.037,"greeting"],
          [2.69,1,"去年走到这儿，就得你扶了。",2.51],
          [5.462,0,"今年呢？",1.113],
          [6.939,1,"今年我送你过桥。",2.117],
        ]},
      {couple:[[3.337,-10.61,south],[4.681,-10.61,south]],observer:[3.971,-13.146,north],pace:1.53,pause:.17,together:true},
      {couple:[[3.337,.617,south],[4.681,.617,south]],observer:[3.973,-1.884,north],pace:1.53,pause:.36,together:true,
        enRoute:[[1.772,1,"看，我能跟上你了。",2.344],[4.676,0,"你还快了半步呢。",2.13]]},
      {couple:[[-.791,4.18,south],[.684,4.18,south]],observer:[1.872,2.135,2.376],pause:.21,pace:1.515,together:true},
      {couple:[[-.588,10.5345,south],[.481,10.4895,south]],observer:[-.067,7.905,north],pause:.052,pace:1.52,together:true,armInArm:true},
      {couple:[[-.588,16.358,2.337],[.481,16.394,-2.347]],observer:[-.063,13.611,north],pause:8.679,pace:1.367,together:true,armInArm:true,
        lines:[[.372,0,"慢一点儿。",1.51],[2.078,1,"走累了？",1.371],[3.859,0,"没有。想跟你多走一会儿。",3.249]]},
    ],
  },
  {
    key:"willow",cast:["pilgrim_su_willow","bridge_painter"],title:"画里的你",
    invite:"和她们看画",byline:"柳渡 · 小苏和阿沅",end:"柳渡荷塘",keepsake:"画了一池莲，也画了你。",
    region:[-31,1,22.54,32.86],
    stages:[
      {couple:[[-10.918,25.117,1.857],[-9.615,23.592,-.312]],observer:[-8.013,26.282,.863],pause:7.48,
        lines:[[.143,1,"小苏，猜猜我画的是哪儿？",2.883],[3.327,0,"这儿？可我没看见桥呀。",2.48],[6.069,1,"跟我来。",1.27]]},
      {couple:[[-18.659,24.801,west],[-18.659,23.298,west]],observer:[-15.966,24.453,1.421],pace:1.812,pause:.233,together:true},
      {couple:[[-25.883,24.484,1.671],[-24.747,23.186,-.303]],observer:[-23.063,25.824,.853],
        pace:1.782,pause:11.991,together:true,enRoute:[[.98,1,"顺着那圈水纹看。",2.51]],
        lines:[[.14,0,"找到了！桥在水里。",2.243],[2.8,1,"柳树底下那个红衣裳的，是你。",3.147],
          [6.416,0,"你也来看看我的。",2.091],[8.989,1,"咦，桥上站着我呢。",2.608]]},
    ],
  },
  {
    key:"magnolia",cast:["florist_qiao","yongyou_guest"],title:"花要低一些",
    invite:"陪他们送花",byline:"永佑殿 · 乔师傅和阿禾",end:"永佑殿",keepsake:"不用踮起脚，就能闻到花香。",
    region:[-9.1,6.8,-73.5,-57.15],
    stages:[
      {couple:[[-2.235,-62.03,1.011],[-.413,-62.028,-1.157]],observer:[-1.381,-59.142,0],pause:10.142,
        lines:[[.339,1,"乔师傅，这枝能放低一点吗？",2.726],
          [3.384,0,"放在前头，好让你阿婆看清？",2.963],
          [6.843,1,"她看不大清了，还闻得出玉兰香。",3.093]]},
      {couple:[[-.816,-67.117,north],[.67,-67.117,north]],observer:[-.069,-64.702,0],pause:.424,pace:1.334,together:true,
        enRoute:[[.897,0,"那就用最矮的那只瓶子。",2.532]]},
      {couple:[[-1.177,-72.979,offering.yaw],[.472,-72.971,-.881]],observer:[.41,-70.304,.245],
        pause:10.508,pace:1.324,together:true,
        lines:[[.289,0,"来，试试这个高度。",2.279],[3.279,1,"正好。她不用踮脚了。",2.627],
          [6.444,1,"谢谢您。",1.811,"bowing"]]},
    ],
  },
];
export const scent=[-.536,-67.976,-1.427] as const;
// Unscheduled encounters in wet weather. A visitor who deliberately
// joins a walk still sees every stop of the original story.
export const rainVisits:Readonly<Record<Stroll,Crossing>>={
  home:{
    couple:[[11.789,-19.55,1.135],[13.524,-19.581,-1.16]],observer:[12.574,-16.428,0],pause:12.641,pace:1.775,
    lines:[[.511,0,"伞搁哪儿？",1.938],[2.876,1,"就靠我这边。",2.165],
      [5.647,0,"那边明明还空着呢。",2.714],[9.124,1,"那边听不清你说话。",2.897]]
  },
  willow:{
    couple:[[.682,8.758,-1.182],[-1.438,8.716,1.119]],observer:[-.349,12.023,0],pause:13.842,pace:1.852,
    lines:[[.321,0,"纸上怎么多了个圈？",2.81],[3.571,1,"刚才落了滴雨。",2.368],
      [6.468,0,"我替你擦掉？",2.177],[9.327,1,"别动，正好添条鱼。",3.275]]
  },
  magnolia:{
    couple:[[-1.979,-67.847,1.227],[.257,-68.076,-1.209]],observer:[-1.191,-64.739,-.075],pause:14.867,pace:1.427,
    lines:[[.637,0,"刚开的这一枝，你瞧。",2.738],[3.938,1,"还沾着雨呢。",2.439],
      [7.028,0,"凑近些，闻到了吗？",2.689],[10.771,1,"嗯，跟阿婆院里的一样。",3.284,"bowing"]]
  },
};
const eaveNotes:Record<Stroll,[string,string,string,string]>={
  home:["靠我这边","转经廊 · 周姨和陆伯","转经廊","檐下空着的那一小块，是留给你的。"],
  willow:["纸上一滴雨","昭泰门 · 小苏和阿沅","昭泰门","雨落在纸上，一条鱼有了家。"],
  magnolia:["雨里的玉兰","永佑殿 · 乔师傅和阿禾","永佑殿","隔着一场雨，又闻见了家里的花。"]
};
export function shelterStory(story:Promenade):Promenade{
  const [title,byline,end,keepsake]=eaveNotes[story.key];
  return {...story,title,byline,end,keepsake,stages:[rainVisits[story.key]]};
}
export function strollFor(id:string){return promenades.find(story=>story.cast.includes(id))}

// Greeting, follow-up, and the words they use if stopped on the way.
// Keep the original invitation and destination attached to each person.
const recognition:Record<string,readonly [string,string,string]>={
  pilgrim_zhou_court:[
    "上回在桥上，他还嫌我走得慢呢。",
    "这两天老伴又在练脚力。等他走累了，我就陪他坐坐。",
    "你也来啦。咱们一块儿走，慢慢走。",
  ],
  lin_uncle:[
    "现在呀，走过桥还能再绕一圈。",
    "那天走到桥心，她突然叫我慢点儿。我后来才想明白。",
    "瞧，我这脚力，陪她走到桥头没问题。",
  ],
  pilgrim_su_willow:[
    "你来得正好。阿沅说，画里的我比平常坐得住。",
    "扇子翻过来还能看见她。她站在桥上，低着头，认认真真地画我呢。",
    "我和阿沅去柳树底下看画，一起吗？",
  ],
  bridge_painter:[
    "你猜小苏后来画了什么？画里多了个看画的人。",
    "她说那就是你。正打算把那一页夹进册子里。",
    "我带着画册呢。一会儿咱们去水边瞧。",
  ],
  florist_qiao:[
    "那枝玉兰，开到第三天还香。",
    "矮几上的青花瓶是阿禾挑的。正中的位置给你留着呢。",
    "这瓶花可有讲究。咱们跟阿禾去看看。",
  ],
  yongyou_guest:[
    "阿婆一闻就笑了，说院里该是春天了。",
    "我问她以前也种过玉兰吗？她说，你刚会走路的时候，就爱捡树下的花瓣。",
    "劳烦乔师傅陪我挑一只小花瓶。你也来吧。",
  ],
};
export function conversation(who:WorldNpcPlacement,met:boolean,walking:boolean){
  if(!Object.hasOwn(recognition,who.id)||!met&&!walking)return who;
  const [after,more,now]=recognition[who.id];
  return {...who,greeting:walking?now:after,loreLines:walking?[]:[more]};
}
