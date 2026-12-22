import type {SanctuaryWorldState as World,WorldCatPlacement,WorldNpcPlacement} from "../types/sanctuary";
import {WORLD_NPCS,WORLD_CATS} from "../world/worldLayout";

export type Resident=WorldNpcPlacement|WorldCatPlacement;
export const seasonNames=["春桥","夏竹","秋钟","冬灯"] as const;
export const gestures=["并肩","招手","对望","合十"] as const;
export interface Sitting{
  subject:Resident;
  place:string;
  season:number;
  words:readonly [string,string];
  about:string;
}

function sit(id:string,place:string,season:number,first:string,second:string,about:string):Sitting{
  const subject:Resident=[...WORLD_NPCS,...WORLD_CATS].find(n=>n.id===id)!;
  return {subject,place,season,words:[first,second],about};
}

export const encounters=[
  {group:"桥南",visits:[
    sit("monk_mingchen","银杏御道",2,"扫过门前一地黄","留片叶子夹在书里","明尘师父常在牌楼下扫地。风一起，石板上又铺了一层金黄。"),
    sit("pilgrim_lin_tea","松风茶亭",1,"茶还烫着","先坐下听松风","林居士往松风茶亭去。今天那壶水，刚好够两个人喝。"),
    sit("bridge_painter","金水桥",0,"小桥画完了","柳条还在长","阿沅每天来桥上写生。画匣里攒了好些小画，画的都是同一座桥。"),
    sit("pilgrim_su_willow","柳岸",0,"一张纸上","给水面留些空白","苏姑娘在柳树下调颜色。荷叶的绿，晴天和阴天各有一种。"),
  ]},
  {group:"中庭",visits:[
    sit("pilgrim_zhou_court","铜鼎旁",2,"来时是一个心愿","再来是一声谢谢","周姨常到香炉前还愿。沿着中庭西侧走，能遇见她。"),
    sit("lin_uncle","转经廊",2,"走过七只经筒","还想从头听一遍","陆伯在东廊慢慢走，手里的珠子也跟着脚步动。"),
    sit("monk_qingfeng_court","东廊西头",3,"有人送你远行","有人为你留灯","清风法师守着东廊。他听得出七只经筒里哪一只慢了下来。"),
    sit("abbot_huiming","正殿",2,"一声木鱼过后","听听自己的呼吸","慧明禅师就在正殿供案旁。听一会儿木鱼，再过去问候。"),
  ]},
  {group:"回廊",visits:[
    sit("keeper_shen","天机阁",1,"一粒珠子也有纹路","转过来看才知道","沈掌柜在天机阁前照看手串，案上还有几颗没穿起来的珠子。"),
    sit("hermit_qimen","御碑亭",1,"宣纸轻轻一揭","一枝梅开了","奇门居士守着竹林里的碑亭。天色一暗，他会收起拓包。"),
    sit("north_path","正殿东侧",0,"走慢一点","等那个人跟上来","拂晓常往后院带路。站在东边的宫墙下，能望见下一座门。"),
    sit("novice_yuan","永佑殿",3,"我数了五座小塔","你数到几座","小圆爱仰头数屋顶上的小塔。走到永佑殿前，找找那件小僧袍。"),
  ]},
  {group:"花铃",visits:[
    sit("florist_qiao","永佑殿",0,"花枝有长有短","各有好看的地方","乔师傅正理花枝。她总会把含苞的那一朵朝着窗外。"),
    sit("yongyou_guest","永佑殿内",1,"给家里人选枝花","就选他们喜欢的颜色","阿禾从家里带来一枝花，正在永佑殿里为家人祈愿。"),
    sit("falun_keeper","法轮殿",2,"一声铃响了","下一声不妨再等等","和音师父在法轮殿看守檐铃。站在门前，可以听清每一声。"),
    sit("falun_musician","法轮殿外",1,"我吹三个音","等你用铃声来答","小满常在法轮殿前练笛子。听完她吹的第一句，一起去敲铃。"),
  ]},
  {group:"飞阁",visits:[
    sit("falun_reader","法轮殿内",3,"写到最后一个字","窗纸已经亮了","闻竹常在法轮殿抄经。他停笔时，正好能看清佛像的手印。"),
    sit("wanfu_painter","万福阁前",2,"梁上那一点青","是晴天的颜色","宝珠会修梁上的彩画。到了万福阁前，她总要先抬头看看。"),
    sit("wanfu_carpenter","万福阁",1,"木头里的年轮","藏着好些春天","木师傅在万福阁边看木作。他习惯从莲座往上看那尊大佛。"),
    sit("wanfu_visitor","万福阁内",3,"抬头时落了雪","回家路上有了光","如意在万福阁里礼佛，刚从飞廊下走过。"),
  ]},
  {group:"猫影",visits:[
    sit("suyou","银杏树下",2,"你走在落叶上","我走在你影子里","听见扫帚声，酥油就会从银杏树下探出头来。"),
    sit("yinxing","金水桥畔",0,"一左一右两只耳朵","都在听鱼吐泡泡","银杏常在金水桥边晒太阳。跟着它走，就能找到许愿池。"),
    sit("xuanmo","御碑亭旁",1,"夜色落在竹林里","睁眼是两点金","玄墨喜欢躲在竹林的阴影里，听见脚步声才慢慢抬起头。"),
  ]}
];

export const guests=encounters.flatMap(row=>row.visits);

export function known(world:Pick<World,"pettedCats"|"talkedNpcs">,subject:Resident){
  return "coatKind" in subject?world.pettedCats.includes(subject.id):world.talkedNpcs.includes(subject.id);
}

export function findGuest(world:Pick<World,"pettedCats"|"talkedNpcs">,id?:string){
  const wanted=guests.findIndex(p=>p.subject.id===id);
  if(wanted>=0)return wanted;
  return Math.max(0,guests.findIndex(p=>!known(world,p.subject)));
}
