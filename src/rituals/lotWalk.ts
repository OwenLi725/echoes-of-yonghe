import type {FortuneRecord,HallKey} from "../types/sanctuary";
import {HALL_VERSES,type FortuneVerse} from "../data/fortuneLots";

export const subjects:Record<HallKey,string>={love:"姻缘",career:"事业",luck:"福运"};
const invitations={
  gate_music:"雍和门听弦",
  willow_jetty:"柳岸放灯",
  tea_pavilion:"松风茶亭",
  drum_tower:"鼓楼击鼓",
  wishpond_entry:"池边观鱼",
  bell_tower:"钟楼听钟",
  gate_paintings:"雍和门赏画",
  bridge_lantern:"金水桥写愿",
  stele_rubbing:"御碑亭拓印",
  blossoms:"永佑殿插花",
  overtones:"法轮殿听铃",
  prayer_wheels:"转经廊",
  courtyard_incense:"铜炉前上香",
  maitreya:"万福阁观像"
} as const;
// The image in each poem continues somewhere that the player can
// actually walk to. A verse is not a diagnosis or a forecast.
const intentions:Record<string,[string,keyof typeof invitations]>={
  "c-01":["有件事你已经准备很久了。若今天有人愿意听，你最想先说哪一句？","bell_tower"],
  "c-02":["凤凰落在梧桐上，先有一片能落脚的树荫。想做的事里，哪一小步今天就能开始？","blossoms"],
  "c-03":["春水解冻时，河面先开一道细缝。想想那位给过你机会的人，近来还有联系吗？","willow_jetty"],
  "c-04":["树是一圈圈长粗的。把眼前这件小事留个底稿，等到来年，再回头看一眼。","stele_rubbing"],
  "c-05":["雨停了，台阶上的水还没有干。眼下哪一件事能先放慢半步，让你踏稳了再走？","tea_pavilion"],
  "c-06":["井口看上去日日一样，井底却一天比一天近。你手上哪件事，值得再试一回？","wishpond_entry"],
  "c-07":["同一锅水，换个时辰落茶，滋味便不同。下一次重做时，你想只改哪一个细节？","tea_pavilion"],
  "c-08":["弦与弦之间有空，余音才能出来。替今天留一小段不用赶路的时间吧。","gate_music"],
  "c-09":["水还在涨，船可以先靠岸。要等到哪个信号出现，你才愿意再往前走？","wishpond_entry"],
  "c-10":["纸贴上刻板，一点点拍过，细纹才出来。回看一次最近的成品，找找被忽略的那一笔。","stele_rubbing"],
  "c-11":["水浅时，大鱼也会搁住。先让自己歇一会儿。有没有一件事，可以请人分担？","tea_pavilion"],
  "c-12":["争执过后，最难留住的是自己起初想说的话。把它写下来，明天再读。","bridge_lantern"],

  "l-01":["有时一声回应，就让人知道对方在听。上一次让你觉得被理解的，是哪句话？","gate_music"],
  "l-02":["鹊桥一年一度，灯下却可以常常相见。想和谁约下一件寻常的小事？","bridge_lantern"],
  "l-03":["杯子摆好，热水沏上，便有了一处等人回来的地方。今天也给自己留一杯。","tea_pavilion"],
  "l-04":["松树四季常青。想一想，谁在那些平淡无事的日子里，依然记得你的喜好？","blossoms"],
  "l-05":["一盏灯只能照亮几步路，也足够让人认出家门。有一句想说的话，可以从问候开始。","willow_jetty"],
  "l-06":["两枝花都需要伸展的空处。你最珍惜的相处里，各自独处的时间够吗？","blossoms"],
  "l-07":["桥上重逢，一句近来可好，胜过许多预先想好的开场。想给谁捎个平安？","bridge_lantern"],
  "l-08":["落雨有回声，人说话也有。回想上次交谈，哪一句你想再听清楚一点？","overtones"],
  "l-09":["波纹还在动，水里的月亮也随之摇曳。哪些是你亲耳听见的，哪些只是猜测？","wishpond_entry"],
  "l-10":["舟过浅滩，岸上的景物会慢慢远去。有一段旧时光，你想怎样同它道别？","willow_jetty"],
  "l-11":["各有方向的时候，可以先停一停。若把自己的需要说得简单一些，会是哪几个字？","courtyard_incense"],
  "l-12":["风吹落叶，枝头还留着来年的芽。此刻，做哪件小事能让自己好过一点？","blossoms"],

  "u-01":["抬头看看阳光落在哪一层屋檐。今天有什么小小的好事，值得你多看一会儿？","maitreya"],
  "u-02":["猫会找一块暖和的石头慢慢晒太阳。今天也给自己挑一处喜欢的风景。","tea_pavilion"],
  "u-03":["树荫落到路人肩上，树并不知道他是谁。你收到过什么不留姓名的善意？","courtyard_incense"],
  "u-04":["新芽最先长在不起眼的地方。搁下很久的心愿里，有哪一个又冒出了头？","blossoms"],
  "u-05":["一片叶子落在衣袖上，也能让人记起一整个秋天。想留住今天的哪一刻？","bridge_lantern"],
  "u-06":["溪水遇石，绕出一片安静的小湾。最近的一次绕路，有没有让你看见新的东西？","wishpond_entry"],
  "u-07":["松影移过半级石阶，云就散了。听一遍檐下的铃声，等最后一点余音也落下。","overtones"],
  "u-08":["一日有晨昏，一曲有停顿。选一件每天都做的小事，给它留个舒服的节奏。","drum_tower"],
  "u-09":["行囊放在脚边，茶就可以慢慢喝了。今天走了这么远，最想和谁说说路上见到的事？","tea_pavilion"],
  "u-10":["钟声传得远，近处的雨声也听得见。静下来时，你最先听见的是什么？","bell_tower"],
  "u-11":["雾里的渡口暂时看不清。先把脚下这一步站稳，再找一位熟悉这条路的人问问。","prayer_wheels"],
  "u-12":["逆风的时候，船也可以停进港湾。若明日重新起程，行囊里最想带上的是什么？","willow_jetty"]
};
export function poemWalk(verse:FortuneVerse){
  const [line,key]=intentions[verse.id];
  return {line,place:invitations[key],station:"st_"+key};
}
export function recallLot(record:FortuneRecord){
  const hall=record.hallKey;
  const verse=HALL_VERSES[hall]?.find(v=>v.id===record.lotId);
  const date=new Date(record.drawnAtMs);
  if(!verse||!Number.isFinite(date.getTime()))return null;
  return {hall,verse,date};
}
export type SavedLot=NonNullable<ReturnType<typeof recallLot>>;
