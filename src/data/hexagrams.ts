import type { WuXingElement } from "../types/sanctuary";

export type TrigramName = "乾" | "兑" | "离" | "震" | "巽" | "坎" | "艮" | "坤";

export const TRIGRAM_META: Record<
  TrigramName,
  {
    readonly symbol: string;
    readonly nature: string;
    readonly element: WuXingElement;
    readonly direction: string;
    readonly lines: readonly [0 | 1, 0 | 1, 0 | 1];
  }
> = {
  乾: { symbol: "☰", nature: "天", element: "metal", direction: "西北", lines: [1, 1, 1] },
  兑: { symbol: "☱", nature: "泽", element: "metal", direction: "正西", lines: [1, 1, 0] },
  离: { symbol: "☲", nature: "火", element: "fire", direction: "正南", lines: [1, 0, 1] },
  震: { symbol: "☳", nature: "雷", element: "wood", direction: "正东", lines: [1, 0, 0] },
  巽: { symbol: "☴", nature: "风", element: "wood", direction: "东南", lines: [0, 1, 1] },
  坎: { symbol: "☵", nature: "水", element: "water", direction: "正北", lines: [0, 1, 0] },
  艮: { symbol: "☶", nature: "山", element: "earth", direction: "东北", lines: [0, 0, 1] },
  坤: { symbol: "☷", nature: "地", element: "earth", direction: "西南", lines: [0, 0, 0] },
};

export interface KingWenHexagram {
  readonly number: number;
  readonly name: string;
  readonly nameEn: string;
  readonly glyph: string;
  readonly upper: TrigramName;
  readonly lower: TrigramName;
  readonly lines: readonly [0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1, 0 | 1];
  readonly judgment: string;
  readonly imageText: string;
}

function hx(
  number: number,
  name: string,
  nameEn: string,
  glyph: string,
  upper: TrigramName,
  lower: TrigramName,
  judgment: string,
  imageText: string,
): KingWenHexagram {
  const l = TRIGRAM_META[lower].lines;
  const u = TRIGRAM_META[upper].lines;
  return {
    number,
    name,
    nameEn,
    glyph,
    upper,
    lower,
    lines: [l[0], l[1], l[2], u[0], u[1], u[2]],
    judgment,
    imageText,
  };
}

export const KING_WEN_HEXAGRAMS: readonly KingWenHexagram[] = [
  hx(1, "乾为天", "Qian · The Creative", "䷀", "乾", "乾", "元，亨，利，贞。", "天行健，君子以自强不息。"),
  hx(2, "坤为地", "Kun · The Receptive", "䷁", "坤", "坤", "元亨，利牝马之贞。", "地势坤，君子以厚德载物。"),
  hx(3, "水雷屯", "Zhun · Difficulty at the Beginning", "䷂", "坎", "震", "元亨，利贞，勿用有攸往。", "云雷，屯；君子以经纶。"),
  hx(4, "山水蒙", "Meng · Youthful Folly", "䷃", "艮", "坎", "亨，匪我求童蒙，童蒙求我。", "山下出泉，蒙；君子以果行育德。"),
  hx(5, "水天需", "Xu · Waiting", "䷄", "坎", "乾", "有孚，光亨，贞吉，利涉大川。", "云上于天，需；君子以饮食宴乐。"),
  hx(6, "天水讼", "Song · Conflict", "䷅", "乾", "坎", "有孚窒，惕中吉，终凶。", "天与水违行，讼；君子以作事谋始。"),
  hx(7, "地水师", "Shi · The Army", "䷆", "坤", "坎", "贞，丈人吉，无咎。", "地中有水，师；君子以容民畜众。"),
  hx(8, "水地比", "Bi · Holding Together", "䷇", "坎", "坤", "吉，原筮元永贞，无咎。", "地上有水，比；先王以建万国，亲诸侯。"),
  hx(9, "风天小畜", "Xiao Chu · Small Taming", "䷈", "巽", "乾", "亨，密云不雨，自我西郊。", "风行天上，小畜；君子以懿文德。"),
  hx(10, "天泽履", "Lu · Treading", "䷉", "乾", "兑", "履虎尾，不咥人，亨。", "上天下泽，履；君子以辨上下，定民志。"),
  hx(11, "地天泰", "Tai · Peace", "䷊", "坤", "乾", "小往大来，吉亨。", "天地交，泰；后以财成天地之道，辅相天地之宜。"),
  hx(12, "天地否", "Pi · Standstill", "䷋", "乾", "坤", "否之匪人，不利君子贞。", "天地不交，否；君子以俭德辟难。"),
  hx(13, "天火同人", "Tong Ren · Fellowship", "䷌", "乾", "离", "同人于野，亨，利涉大川。", "天与火，同人；君子以类族辨物。"),
  hx(14, "火天大有", "Da You · Great Possession", "䷍", "离", "乾", "元亨。", "火在天上，大有；君子以遏恶扬善，顺天休命。"),
  hx(15, "地山谦", "Qian · Modesty", "䷎", "坤", "艮", "亨，君子有终。", "地中有山，谦；君子以裒多益寡，称物平施。"),
  hx(16, "雷地豫", "Yu · Enthusiasm", "䷏", "震", "坤", "利建侯行师。", "雷出地奋，豫；先王以作乐崇德。"),
  hx(17, "泽雷随", "Sui · Following", "䷐", "兑", "震", "元亨，利贞，无咎。", "泽中有雷，随；君子以向晦入宴息。"),
  hx(18, "山风蛊", "Gu · Repair & Renewal", "䷑", "艮", "巽", "元亨，利涉大川。", "山下有风，蛊；君子以振民育德。"),
  hx(19, "地泽临", "Lin · Approach", "䷒", "坤", "兑", "元亨，利贞。", "泽上有地，临；君子以教思无穷。"),
  hx(20, "风地观", "Guan · Contemplation", "䷓", "巽", "坤", "盥而不荐，有孚颙若。", "风行地上，观；先王以省方观民设教。"),
  hx(21, "火雷噬嗑", "Shi He · Biting Through", "䷔", "离", "震", "亨，利用狱。", "雷电，噬嗑；先王以明罚敕法。"),
  hx(22, "山火贲", "Bi · Grace", "䷕", "艮", "离", "亨，小利有攸往。", "山下有火，贲；君子以明庶政，无敢折狱。"),
  hx(23, "山地剥", "Bo · Splitting Apart", "䷖", "艮", "坤", "不利有攸往。", "山附于地，剥；上以厚下安宅。"),
  hx(24, "地雷复", "Fu · Return", "䷗", "坤", "震", "亨，出入无疾，朋来无咎。", "雷在地中，复；先王以至日闭关。"),
  hx(25, "天雷无妄", "Wu Wang · Innocence", "䷘", "乾", "震", "元亨，利贞，其匪正有眚。", "天下雷行，物与无妄。"),
  hx(26, "山天大畜", "Da Chu · Great Taming", "䷙", "艮", "乾", "利贞，不家食吉，利涉大川。", "天在山中，大畜；君子以多识前言往行。"),
  hx(27, "山雷颐", "Yi · Nourishment", "䷚", "艮", "震", "贞吉，观颐，自求口实。", "山下有雷，颐；君子以慎言语，节饮食。"),
  hx(28, "泽风大过", "Da Guo · Great Exceeding", "䷛", "兑", "巽", "栋桡，利有攸往，亨。", "泽灭木，大过；君子以独立不惧。"),
  hx(29, "坎为水", "Kan · The Abysmal Water", "䷜", "坎", "坎", "习坎，有孚，维心亨，行有尚。", "水洊至，习坎；君子以常德行，习教事。"),
  hx(30, "离为火", "Li · The Clinging Fire", "䷝", "离", "离", "利贞，亨，畜牝牛吉。", "明两作，离；大人以继明照于四方。"),
  hx(31, "泽山咸", "Xian · Influence", "䷞", "兑", "艮", "亨，利贞，取女吉。", "山上有泽，咸；君子以虚受人。"),
  hx(32, "雷风恒", "Heng · Duration", "䷟", "震", "巽", "亨，无咎，利贞，利有攸往。", "雷风，恒；君子以立不易方。"),
  hx(33, "天山遁", "Dun · Retreat", "䷠", "乾", "艮", "亨，小利贞。", "天下有山，遁；君子以远小人，不恶而严。"),
  hx(34, "雷天大壮", "Da Zhuang · Great Power", "䷡", "震", "乾", "利贞。", "雷在天上，大壮；君子以非礼弗履。"),
  hx(35, "火地晋", "Jin · Progress", "䷢", "离", "坤", "康侯用锡马蕃庶，昼日三接。", "明出地上，晋；君子以自昭明德。"),
  hx(36, "地火明夷", "Ming Yi · Hidden Brightness", "䷣", "坤", "离", "利艰贞。", "明入地中，明夷；君子以莅众，用晦而明。"),
  hx(37, "风火家人", "Jia Ren · The Family", "䷤", "巽", "离", "利女贞。", "风自火出，家人；君子以言有物而行有恒。"),
  hx(38, "火泽睽", "Kui · Opposition", "䷥", "离", "兑", "小事吉。", "上火下泽，睽；君子以同而异。"),
  hx(39, "水山蹇", "Jian · Obstruction", "䷦", "坎", "艮", "利西南，不利东北，利见大人，贞吉。", "山上有水，蹇；君子以反身修德。"),
  hx(40, "雷水解", "Jie · Deliverance", "䷧", "震", "坎", "利西南，无所往，其来复吉。", "雷雨作，解；君子以赦过宥罪。"),
  hx(41, "山泽损", "Sun · Decrease", "䷨", "艮", "兑", "有孚，元吉，无咎，可贞。", "山下有泽，损；君子以惩忿窒欲。"),
  hx(42, "风雷益", "Yi · Increase", "䷩", "巽", "震", "利有攸往，利涉大川。", "风雷，益；君子以见善则迁，有过则改。"),
  hx(43, "泽天夬", "Guai · Breakthrough", "䷪", "兑", "乾", "扬于王庭，孚号有厉。", "泽上于天，夬；君子以施禄及下。"),
  hx(44, "天风姤", "Gou · Coming to Meet", "䷫", "乾", "巽", "女壮，勿用取女。", "天下有风，姤；后以施命诰四方。"),
  hx(45, "泽地萃", "Cui · Gathering Together", "䷬", "兑", "坤", "亨，王假有庙，利见大人，亨，利贞。", "泽上于地，萃；君子以除戎器，戒不虞。"),
  hx(46, "地风升", "Sheng · Pushing Upward", "䷭", "坤", "巽", "元亨，用见大人，勿恤，南征吉。", "地中生木，升；君子以顺德，积小以高大。"),
  hx(47, "泽水困", "Kun · Oppression", "䷮", "兑", "坎", "亨，贞大人吉，无咎，有言不信。", "泽无水，困；君子以致命遂志。"),
  hx(48, "水风井", "Jing · The Well", "䷯", "坎", "巽", "改邑不改井，无丧无得，往来井井。", "木上有水，井；君子以劳民劝相。"),
  hx(49, "泽火革", "Ge · Revolution", "䷰", "兑", "离", "巳日乃孚，元亨利贞，悔亡。", "泽中有火，革；君子以治历明时。"),
  hx(50, "火风鼎", "Ding · The Cauldron", "䷱", "离", "巽", "元吉，亨。", "木上有火，鼎；君子以正位凝命。"),
  hx(51, "震为雷", "Zhen · The Arousing Thunder", "䷲", "震", "震", "亨，震来虩虩，笑言哑哑。", "洊雷，震；君子以恐惧修省。"),
  hx(52, "艮为山", "Gen · Keeping Still", "䷳", "艮", "艮", "艮其背，不获其身，行其庭，不见其人，无咎。", "兼山，艮；君子以思不出其位。"),
  hx(53, "风山渐", "Jian · Gradual Development", "䷴", "巽", "艮", "女归吉，利贞。", "山上有木，渐；君子以居贤德善俗。"),
  hx(54, "雷泽归妹", "Gui Mei · The Marrying Maiden", "䷵", "震", "兑", "征凶，无攸利。", "泽上有雷，归妹；君子以永终知敝。"),
  hx(55, "雷火丰", "Feng · Abundance", "䷶", "震", "离", "亨，王假之，勿忧，宜日中。", "雷电皆至，丰；君子以折狱致刑。"),
  hx(56, "火山旅", "Lu · The Wanderer", "䷷", "离", "艮", "小亨，旅贞吉。", "山上有火，旅；君子以明慎用刑，而不留狱。"),
  hx(57, "巽为风", "Xun · The Gentle Wind", "䷸", "巽", "巽", "小亨，利有攸往，利见大人。", "随风，巽；君子以申命行事。"),
  hx(58, "兑为泽", "Dui · The Joyous Lake", "䷹", "兑", "兑", "亨，利贞。", "丽泽，兑；君子以朋友讲习。"),
  hx(59, "风水涣", "Huan · Dispersion", "䷺", "巽", "坎", "亨，王假有庙，利涉大川，利贞。", "风行水上，涣；先王以享于帝立庙。"),
  hx(60, "水泽节", "Jie · Limitation", "䷻", "坎", "兑", "亨，苦节不可贞。", "泽上有水，节；君子以制数度，议德行。"),
  hx(61, "风泽中孚", "Zhong Fu · Inner Truth", "䷼", "巽", "兑", "豚鱼吉，利涉大川，利贞。", "泽上有风，中孚；君子以议狱缓死。"),
  hx(62, "雷山小过", "Xiao Guo · Small Exceeding", "䷽", "震", "艮", "亨，利贞，可小事，不可大事。", "山上有雷，小过；君子以行过乎恭。"),
  hx(63, "水火既济", "Ji Ji · After Completion", "䷾", "坎", "离", "亨小，利贞，初吉终乱。", "水在火上，既济；君子以思患而预防之。"),
  hx(64, "火水未济", "Wei Ji · Before Completion", "䷿", "离", "坎", "亨，小狐汔济，濡其尾，无攸利。", "火在水上，未济；君子以慎辨物居方。"),
];

export const HEXAGRAM_BY_NUMBER: Record<number, KingWenHexagram> =
  Object.fromEntries(KING_WEN_HEXAGRAMS.map((h) => [h.number, h])) as Record<
    number,
    KingWenHexagram
  >;

export function getHexagramByNumber(num: number): KingWenHexagram {
  return HEXAGRAM_BY_NUMBER[num] ?? KING_WEN_HEXAGRAMS[0];
}
