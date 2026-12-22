// These are original fictional conversations. Several details pass from
// one visitor to another. Their voices never borrow a player's own words.
export type Beat="smile"|"recall"|"show"|"listen";
export type Foley="sweep"|"sip"|"pour"|"ring"|"click"|"knock"|"ripple"|"purr"|"paws"|"ink"|"lamp"|"turn"|"breeze";
export type Line=readonly [question:string,answer:string,beat:Beat,sound?:Foley];
export type Aside=readonly [Line,Line];

const chats:Record<string,Aside>={
  monk_mingchen:[
    ["谁最早进门？","我总以为是我。天还没亮就来开门，门里头先伸出一只白爪子。","smile","purr"],
    ["酥油睡哪儿？","那要看我今天往哪儿扫。墙根晒得到太阳，我就给它多留一小堆叶子。","show","sweep"]
  ],
  pilgrim_lin_tea:[
    ["第一泡呢？","第一泡我就闻个香。等杯沿不烫了，坐在对面的人也该到了。","show","pour"],
    ["您在等谁？","从前等我爸。如今我一个人来，也爱把对面的杯子温一温。来，这杯给你。","recall","sip"]
  ],
  pilgrim_su_willow:[
    ["鱼也入画吗？","只画了半条尾巴。它一拐弯，剩下半条就藏进荷叶底下了。","show","ripple"],
    ["桥上的人呢？","阿沅？她不让我画她。我在柳枝底下点了两笔白，你替我保密。","smile"]
  ],
  pilgrim_zhou_court:[
    ["怎么认出他？","戴圆眼镜，白头发，手里那串珠子是我穿的。绕到最后，少了一颗红的。","recall","click"],
    ["后来找着了？","在他大衣口袋里呢。他舍不得用，说是留着给我配个坠子。","smile"]
  ],
  monk_qingfeng_court:[
    ["要用多大力？","你听，手放开了，它还肯再走一小段。这样就够了。","show","turn"],
    ["最轻的声音呢？","铜声停了，廊下还剩脚步声。常有两个人，一前一后走着走着，就走齐了。","listen"]
  ],
  abbot_huiming:[
    ["您听见什么？","这一声短，落得实。再听，殿里有人换了一口气。","listen","knock"],
    ["跟不上怎么办？","那就听上一阵。下一声来的时候，手若想跟着动，再敲下去。","smile"]
  ],
  keeper_shen:[
    ["线头藏哪儿了？","拇指压住这个结，往大珠子里轻轻一送。你再找找看。","show","click"],
    ["您失过手吗？","上回断了线，满地都是响声。玄墨帮我追到柜底，按住一颗，怎么也不松爪。","smile","paws"]
  ],
  hermit_qimen:[
    ["第一张还在吗？","在呢。那一大片黑里，只剩一小片花瓣，白得像刚下过雪。","show","ink"],
    ["刻的什么花？","梅花。后来我又添了兰、竹、菊。你要试，先从最靠近手边的那一角拍起。","recall"]
  ],
  bridge_painter:[
    ["她看见你了吗？","她刚才拿团扇遮着脸，露出半只眼睛。我就当没看见。","smile"],
    ["画里留了谁？","你瞧，柳丝底下这点红是她。旁边我空了一段，等她走过来，让她自己添。","show","ink"]
  ],
  lin_uncle:[
    ["珠子谁穿的？","我爱人穿的。她说少了一颗。我没敢告诉她，在我口袋里呢。","smile","click"],
    ["打算送给她？","我问过沈掌柜了，打一对结就能做个坠子。你瞧她今天那身蓝，配点红正好。","recall"]
  ],
  north_path:[
    ["灯是给谁的？","刚开始给自己。上回天一黑，有人跟着我这点光，一直走到正殿门口。","show","lamp"],
    ["后来呢？","他走到门口先站住了，替我扶着门。你说有意思吧，我在前头给他照路，倒是他在等我。","smile"]
  ],
  florist_qiao:[
    ["为什么留一枝低的？","阿禾的阿婆坐着看花。都插在高处，香气到了，花却瞧不见。","show"],
    ["偏左一点呢？","好，这样从门口看，花影落在瓶肩上。等阿禾来了，你也帮我问问他。","smile","breeze"]
  ],
  yongyou_guest:[
    ["阿婆爱什么花？","家门口那棵玉兰。小时候我踮着脚也够不着，她就把最低的那枝拉给我闻。","recall"],
    ["今天挑哪一枝？","最矮的那一枝。乔师傅连瓶子都给我挑好了，也是矮矮的。","smile","breeze"]
  ],
  novice_yuan:[
    ["数清了吗？","我退一步，多看见一座。再退一步，差点踩着师父的鞋。","smile"],
    ["师父怎么说？","他没说话，往旁边让了半步。我们俩就站在那儿，一起数到了五。","show"]
  ],
  falun_keeper:[
    ["铃还在响吗？","你先听这一下。再听，后头还跟着一层细细的声音。","listen","ring"],
    ["小满也来听？","她常在廊外练笛子。有时我这边刚敲了第一声，她就把下一声接过去了。","smile"]
  ],
  falun_musician:[
    ["跟谁学的？","和音师父教我听。他一敲铃，我就找笛子上哪一个孔，能把那一声接住。","show","ring"],
    ["会吹错吗？","当然会。有一回我吹高了，他也跟着敲高了。等我回头看，他在笑。","smile"]
  ],
  falun_reader:[
    ["在看哪只手？","右手。刚才我一直攥着笔，看到那几根弯着的手指，才想起来松一松。","show"],
    ["纸上这点墨呢？","抬头看得太久，笔尖在这儿歇了半天。干脆留着它吧。","smile","ink"]
  ],
  wanfu_painter:[
    ["借了哪种绿？","你站到檐下，看看背着光的那片瓦。最暗的地方还透一点蓝。","show"],
    ["怎么知道调好了？","我请木师傅从桥那头走过来。他平时只看木头，那天却问我，昨晚是不是下了雨。","smile"]
  ],
  wanfu_carpenter:[
    ["这把尺用了多久？","尺角圆了两回。头一回是我师父磨的，第二回是我自己用圆的。","show","knock"],
    ["您最爱看哪里？","莲瓣往上翻的那一道弯。明明是木头，薄的地方却像能让风吹动。","recall","breeze"]
  ],
  wanfu_visitor:[
    ["您怎么数的？","先从中间看，往左两尊，再往右两尊。刚才数着数着，把中间那尊算了两遍。","smile"],
    ["下楼还看得见吗？","又变成几点金光了。可这回我知道，哪一点是中间那一尊。","recall"]
  ]
};
const atNight:Aside=[
  ["金光在哪儿？","珠子先别动。你往灯这边挪一点，看，刚刚掠过去的那道细光。","show","click"],
  ["您怎么发现的？","那晚玄墨在案边打盹，一尾巴扫过来。珠子滚到灯底下，我才看见。","smile","paws"]
];
const lastWheel:Aside=[
  ["谁给您留过灯？","小时候贪看廊下的热闹，回去晚了。拐过街角，家里那扇窗还是亮的。","recall"],
  ["您也会留一盏吗？","你看东廊尽头。人都走远了，我常让那盏灯多亮一会儿。","show","lamp"]
];
export function conversation(id:string,evening=false,completed=false):Aside|undefined{
  if(id==="hermit_qimen"&&evening)return atNight;
  if(id==="monk_qingfeng_court"&&completed)return lastWheel;
  return Object.hasOwn(chats,id)?chats[id]:undefined;
}
