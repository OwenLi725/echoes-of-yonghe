import { WUXING_META, type FortuneVerse } from "../data/fortuneLots";
import { getHexagramByNumber, type KingWenHexagram } from "../data/hexagrams";
import { privateDesignLimit, sanitizeBespokeCreation } from "../state/avatarStudio";
import type {
  BespokeCreation,
  BespokeKeepsakeInput,
  FortuneGrade,
  KeepsakeCategory,
  VisitorStudioState,
  WearableAuraId,
  WuXingElement,
} from "../types/sanctuary";

export { sanitizeBespokeCreation };

export type WearableSlot = "bracelet" | "pouch" | "talisman" | "aura";

export type XiexiuSubType = "斩小人" | "夺偏财" | "断孽缘" | "破困局";

export const XIEXIU_SUBTYPE_EN: Record<XiexiuSubType, string> = {
  斩小人: "Shield",
  夺偏财: "Windfall",
  断孽缘: "Sever Ties",
  破困局: "Breakthrough",
};

export const FORTUNE_GRADE_EN: Record<FortuneGrade, string> = {
  上上签: "Supreme Lot",
  大吉: "Great Fortune",
  中吉: "Good Fortune",
  中平: "Steady Fortune",
  下签: "Low Lot",
};

const CJK_DIGITS: Readonly<Record<string, number>> = {
  零: 0,
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

function parseChineseNumeral(token: string): number | null {
  if (/^\d+$/.test(token)) {
    const n = Number.parseInt(token, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  if (token === "百" || token === "一百") return 100;
  let total = 0;
  let rest = token;
  if (rest.includes("百")) {
    const [hPart, tail] = rest.split("百");
    const h = hPart ? CJK_DIGITS[hPart] : 1;
    if (h === undefined) return null;
    total += h * 100;
    rest = tail.replace(/^零/, "");
    if (!rest) return total;
  }
  if (rest.includes("十")) {
    const [tPart, oPart] = rest.split("十");
    const t = tPart ? CJK_DIGITS[tPart] : 1;
    if (t === undefined) return null;
    total += t * 10;
    if (oPart) {
      const o = CJK_DIGITS[oPart];
      if (o === undefined) return null;
      total += o;
    }
    return total > 0 ? total : null;
  }
  if (rest.length === 1 && CJK_DIGITS[rest] !== undefined) {
    total += CJK_DIGITS[rest];
    return total > 0 ? total : null;
  }
  return null;
}

export function formatLotNumberEn(lotNumberZh: string): string {
  const match = /第([零一二三四五六七八九十百\d]+)[签\u7b7e]/.exec(lotNumberZh);
  if (match) {
    const num = parseChineseNumeral(match[1]);
    if (num !== null) return `Lot #${num}`;
  }
  const digits = /\d+/.exec(lotNumberZh);
  if (digits) return `Lot #${Number.parseInt(digits[0], 10)}`;
  return "Sacred Lot";
}

export function formatHexagramEn(hex: Pick<KingWenHexagram, "number">): string {
  const full = getHexagramByNumber(hex.number);
  return `Hexagram #${full.number} ${full.nameEn}`;
}

const HAS_CJK_OR_FULLWIDTH_RE = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;

export function formatUnlockReason(
  kind: "hidden" | "xiexiu",
  rawReason: string,
  isEn: boolean,
): string {
  const clean = rawReason.trim();
  if (!isEn) {
    if (clean) return clean;
    return kind === "hidden"
      ? "天机隐藏款已为您开放免费结缘！"
      : "暗金破局秘宝已开放免费结缘！";
  }

  const hasLotNum = /第[零一二三四五六七八九十百\d]+[签\u7b7e]/.test(clean);

  if (kind === "hidden") {
    if (clean.includes("七星"))return "Lit all seven lamps";
    if (clean.includes("灵猫") || clean.includes("\u7075\u732b")) {
      return "All 3 temple cats blessed (Suyou · Yinxing · Xuanmo)";
    }
    if (clean.includes("上上签") || clean.includes("\u4e0a\u4e0a\u7b7e")) {
      return hasLotNum
        ? `Drew ${formatLotNumberEn(clean)} (Supreme Lot)`
        : "Drew a Supreme Lot";
    }
    if (clean && !HAS_CJK_OR_FULLWIDTH_RE.test(clean)) return clean;
    return "Secret editions ready to wear";
  }

  if(clean.includes("北斗"))return "Aligned the seven stars of the Dipper";
  if (clean.includes("暮夜")||clean.includes("暮色") || clean.includes("入夜")) {
    return "Visited the Qimen Hermit at dusk/night";
  }
  if (clean.includes("奇门") || clean.includes("\u5947\u95e8")) {
    return hasLotNum
      ? `Met the Qimen Hermit after drawing ${formatLotNumberEn(clean)} (Low Lot)`
      : "Met the Qimen Hermit after drawing a Low Lot";
  }
  if (clean.includes("下签") || clean.includes("\u4e0b\u7b7e")) {
    return hasLotNum
      ? `Drew ${formatLotNumberEn(clean)} (Low Lot)`
      : "Drew a Low Lot";
  }
  if (clean && !HAS_CJK_OR_FULLWIDTH_RE.test(clean)) return clean;
  return "Shadow-gold vault ready to wear";
}

export interface KeepsakeItem {
  readonly id: string;
  readonly sku: string;
  readonly category: Exclude<KeepsakeCategory, "bespoke">;
  readonly slot: WearableSlot;
  readonly theme: "orthodox" | "xiexiu";
  readonly element: WuXingElement;
  readonly nameZh: string;
  readonly nameEn: string;
  readonly storyZh: string;
  readonly storyEn: string;
  readonly craftZh: string;
  readonly craftEn: string;
  readonly blessingSeal: string;
  readonly primaryHex: string;
  readonly accentHex: string;
  readonly auraId?: WearableAuraId;
  readonly requiresHiddenUnlock?: boolean;
  readonly requiresXiexiuUnlock?: boolean;
  readonly xiexiuSubType?: XiexiuSubType;
}

export const CATEGORY_LABELS: Record<KeepsakeCategory, {zh:string;en:string}> = {
  bracelet:{zh:"手串",en:"Beads"},
  pouch:{zh:"锦囊",en:"Silk"},
  talisman:{zh:"佩牌",en:"Charms"},
  hidden:{zh:"珍藏",en:"Rare"},
  xiexiu:{zh:"夜色",en:"Dusk"},
  bespoke:{zh:"自制",en:"Make"},
};

export const KEEPSAKE_ITEMS: readonly KeepsakeItem[] = [
  {
    id: "br-metal",
    sku: "YH-BR-M01",
    category: "bracelet",
    slot: "bracelet",
    theme: "orthodox",
    element: "metal",
    nameZh: "白瓷映月手串",
    nameEn: "Moon in Porcelain",
    storyZh: "夜过石桥时，月亮在栏杆上走。把那一小段白光绕在腕上。",
    storyEn: "On the stone bridge the moon follows the rail. Take a little of that white light with you.",
    craftZh: "白瓷釉珠 · 错金莲花",
    craftEn: "Porcelain and a gilt lotus",
    blessingSeal: "月白",
    primaryHex: "#EDE6D4",
    accentHex: "#E3B84F",
  },
  {
    id: "br-wood",
    sku: "YH-BR-W02",
    category: "bracelet",
    slot: "bracelet",
    theme: "orthodox",
    element: "wood",
    nameZh: "松烟紫檀手串",
    nameEn: "Pine & Sandalwood",
    storyZh: "古柏投下深浅两重影子。深的是木，浅的是刚醒的绿。",
    storyEn: "Two shades of shadow fall from the cypress. One is old wood, the other the first green of spring.",
    craftZh: "紫檀 · 青釉 · 如意云纹",
    craftEn: "Sandalwood, celadon and cloud scrolls",
    blessingSeal: "青松",
    primaryHex: "#367D5D",
    accentHex: "#6D432E",
  },
  {
    id: "br-water",
    sku: "YH-BR-A03",
    category: "bracelet",
    slot: "bracelet",
    theme: "orthodox",
    element: "water",
    nameZh: "池上晴蓝手串",
    nameEn: "Sky in the Pond",
    storyZh: "桥头一点蓝，分不清是天还是水。锦鲤一摆尾，蓝就碎成了珠子。",
    storyEn: "At the bridge, sky and water share one blue. A flick of a carp’s tail breaks it into beads.",
    craftZh: "海蓝宝 · 白瓷 · 莲花",
    craftEn: "Aquamarine, porcelain and lotus petals",
    blessingSeal: "水天",
    primaryHex: "#2F75A8",
    accentHex: "#B5DCF0",
  },
  {
    id: "br-fire",
    sku: "YH-BR-F04",
    category: "bracelet",
    slot: "bracelet",
    theme: "orthodox",
    element: "fire",
    nameZh: "宫墙南红手串",
    nameEn: "Sun on Vermilion",
    storyZh: "午后走过红墙，背阴处的红沉下来，檐外那一截还亮着。",
    storyEn: "In the afternoon the wall darkens under the eaves. The last stretch of vermilion still holds the sun.",
    craftZh: "南红 · 朱漆 · 金轮",
    craftEn: "Red agate, cinnabar lacquer and gilt",
    blessingSeal: "照日",
    primaryHex: "#B93126",
    accentHex: "#F2C556",
  },
  {
    id: "br-earth",
    sku: "YH-BR-E05",
    category: "bracelet",
    slot: "bracelet",
    theme: "orthodox",
    element: "earth",
    nameZh: "琉璃映金手串",
    nameEn: "Honeyed Eaves",
    storyZh: "雨收得很快，檐角还在往下滴金色的水。留一滴，等天阴了再看。",
    storyEn: "The shower has passed. Gold is still falling from the eaves. Keep a drop for a cloudy day.",
    craftZh: "蜜蜡 · 茶晶 · 莲瓣",
    craftEn: "Honey amber, smoky quartz and gilt",
    blessingSeal: "暖阳",
    primaryHex: "#D19129",
    accentHex: "#FCE18A",
  },
  {
    id: "pc-peace",
    sku: "YH-PC-01",
    category: "pouch",
    slot: "pouch",
    theme: "orthodox",
    element: "metal",
    nameZh: "八宝莲心锦囊",
    nameEn: "Eight Treasures",
    storyZh: "一朵莲花坐在八件宝物当中。小小一方蓝，容得下满池清凉。",
    storyEn: "A lotus rests among eight treasures. There is room in this small square of blue for a whole pond.",
    craftZh: "藏蓝织锦 · 玉扣 · 双穗",
    craftEn: "Midnight brocade, jade ties and twin tassels",
    blessingSeal: "平安",
    primaryHex: "#234678",
    accentHex: "#ECC256",
  },
  {
    id: "pc-wealth",
    sku: "YH-PC-02",
    category: "pouch",
    slot: "pouch",
    theme: "orthodox",
    element: "earth",
    nameZh: "金狮戏球锦囊",
    nameEn: "Lion at Play",
    storyZh: "檐下的石狮一整天都端端正正。到了锦缎上，终于可以追着绣球跑了。",
    storyEn: "The stone lion stands guard all day. On a scrap of silk it can finally chase the ball.",
    craftZh: "织金缎 · 朱红盘结 · 铜铃",
    craftEn: "Golden satin, red knots and a brass bell",
    blessingSeal: "纳福",
    primaryHex: "#C98B22",
    accentHex: "#B52D22",
  },
  {
    id: "pc-love",
    sku: "YH-PC-03",
    category: "pouch",
    slot: "pouch",
    theme: "orthodox",
    element: "fire",
    nameZh: "桃枝双雀锦囊",
    nameEn: "Two on a Branch",
    storyZh: "两只小鸟各衔着半句春天。在枝头碰了面，才凑成一首。",
    storyEn: "Each bird carries half a line of spring. When they meet on the branch, the verse is complete.",
    craftZh: "胭脂红绣缎 · 霞粉珠 · 双穗",
    craftEn: "Rose satin, pink quartz and twin tassels",
    blessingSeal: "相逢",
    primaryHex: "#B83B44",
    accentHex: "#F7C5CF",
  },
  {
    id: "pc-calm",
    sku: "YH-PC-04",
    category: "pouch",
    slot: "pouch",
    theme: "orthodox",
    element: "wood",
    nameZh: "青艾栖蝶锦囊",
    nameEn: "A Moth at Rest",
    storyZh: "庭里一阵风，艾叶翻出银白的背面。蝶在这时落下来。",
    storyEn: "A breeze turns the leaves of the mugwort silver side up. A moth comes to rest.",
    craftZh: "松青提花 · 木扣 · 金穗",
    craftEn: "Teal damask, wooden clasps and gold silk",
    blessingSeal: "安然",
    primaryHex: "#4E827A",
    accentHex: "#EADEC6",
  },
  {
    id: "tl-peace",
    sku: "YH-TL-01",
    category: "talisman",
    slot: "talisman",
    theme: "orthodox",
    element: "fire",
    nameZh: "星斗照门佩",
    nameEn: "Seven Stars",
    storyZh: "回头再看一眼山门。天上的七颗星，和檐下的灯一样亮。",
    storyEn: "Looking back at the gate, seven stars shine as brightly as the lanterns beneath the roof.",
    craftZh: "鎏金云纹 · 朱门 · 斗宿",
    craftEn: "Gilt clouds, vermilion gates and the Dipper",
    blessingSeal: "安宅",
    primaryHex: "#D9A434",
    accentHex: "#B52B21",
  },
  {
    id: "tl-wisdom",
    sku: "YH-TL-02",
    category: "talisman",
    slot: "talisman",
    theme: "orthodox",
    element: "wood",
    nameZh: "竹影文昌佩",
    nameEn: "Brush & Bamboo",
    storyZh: "一枝笔斜搁在竹影里。纸上还空着，风已经写了第一行。",
    storyEn: "A brush lies in the shadow of bamboo. Across the empty page the wind writes the first line.",
    craftZh: "青绿珐琅 · 金竹 · 毛笔",
    craftEn: "Green enamel, bamboo and brush",
    blessingSeal: "文昌",
    primaryHex: "#2E755B",
    accentHex: "#F0CB63",
  },
  {
    id: "tl-wealth",
    sku: "YH-TL-03",
    category: "talisman",
    slot: "talisman",
    theme: "orthodox",
    element: "metal",
    nameZh: "如意金钱佩",
    nameEn: "A Knot of Gold",
    storyZh: "方孔里穿过一根红绳，绕了几圈，又回到手边。",
    storyEn: "A red thread slips through the square in a round coin, loops back and returns to your hand.",
    craftZh: "锤纹金地 · 盘绳 · 绿松石",
    craftEn: "Hammered gold, braided cord and turquoise",
    blessingSeal: "丰足",
    primaryHex: "#C99628",
    accentHex: "#FFF0B3",
  },
  {
    id: "tl-calm",
    sku: "YH-TL-04",
    category: "talisman",
    slot: "talisman",
    theme: "orthodox",
    element: "water",
    nameZh: "松鹤清宵佩",
    nameEn: "Evening Crane",
    storyZh: "白鹤从暮色里飞过。一抬头，晚霞刚好露出圆圆的一角。",
    storyEn: "A white crane crosses the evening sky and the clouds part around a circle of light.",
    craftZh: "靛蓝珐琅 · 白鹤 · 落日",
    craftEn: "Blue enamel, a crane and the setting sun",
    blessingSeal: "清心",
    primaryHex: "#204A7A",
    accentHex: "#D14132",
  },
  {
    id: "hd-bagua",
    sku: "YH-HD-X01",
    category: "hidden",
    slot: "bracelet",
    theme: "orthodox",
    element: "metal",
    nameZh: "五色星轮手串",
    nameEn: "Wheel of Five Hues",
    storyZh: "从东院走到西院，从早走到晚。把一路遇见的颜色拢在一根线上。",
    storyEn: "From the eastern court to the west, from dawn to dusk. A day’s colours meet on one cord.",
    craftZh: "五色珠 · 八卦金轮 · 金色光纹",
    craftEn: "Five stones, a gilt wheel and golden light",
    blessingSeal: "天机",
    primaryHex: "#F0C44C",
    accentHex: "#FFF5C8",
    auraId: "hidden-gold",
    requiresHiddenUnlock: true,
  },
  {
    id: "hd-cats",
    sku: "YH-HD-X02",
    category: "hidden",
    slot: "pouch",
    theme: "orthodox",
    element: "earth",
    nameZh: "三猫银杏锦囊",
    nameEn: "Under the Ginkgo",
    storyZh: "玄墨靠左，酥油挤在中间，银杏守着最外头的叶子。翻到背面，再数一数铃铛。",
    storyEn: "Xuanmo on the left, Suyou in the middle and Yinxing by the last leaf. Turn it around to count their bells.",
    craftZh: "橙黄云锦 · 三枚猫铃 · 莲花光纹",
    craftEn: "Ginkgo silk, three bells and petal light",
    blessingSeal: "同游",
    primaryHex: "#E8A23C",
    accentHex: "#FCE3A0",
    auraId: "hidden-cat",
    requiresHiddenUnlock: true,
  },
  {
    id: "hd-dragon",
    sku: "YH-HD-X03",
    category: "hidden",
    slot: "talisman",
    theme: "orthodox",
    element: "wood",
    nameZh: "乾元游龙佩",
    nameEn: "Dragon in the Clouds",
    storyZh: "龙尾没入云里，龙首又从另一边探出来。掌心转半圈，便见到那颗明珠。",
    storyEn: "The tail slips into one cloud and the head emerges from another. Roll the pendant to catch the pearl.",
    craftZh: "青玉色釉 · 金龙 · 青金光纹",
    craftEn: "Jade glaze, gold dragon and turquoise light",
    blessingSeal: "乾元",
    primaryHex: "#3F9B7C",
    accentHex: "#F5D26B",
    auraId: "hidden-dragon",
    requiresHiddenUnlock: true,
  },
  {
    id: "xx-xiaoren",
    sku: "YH-XX-D01",
    category: "xiexiu",
    slot: "bracelet",
    theme: "xiexiu",
    element: "metal",
    xiexiuSubType: "斩小人",
    nameZh: "黑曜流火手串",
    nameEn: "An Ember in Stone",
    storyZh: "暮色在碑亭边沉下来。一点朱红藏在石头之间，转过手腕才看得见。",
    storyEn: "Dusk settles over the tablet pavilion. A turn of the wrist uncovers an ember among dark stones.",
    craftZh: "金曜石 · 朱漆 · 乌金",
    craftEn: "Obsidian, vermilion and dark gilt",
    blessingSeal: "守心",
    primaryHex: "#1E1B24",
    accentHex: "#D6342A",
    requiresXiexiuUnlock: true,
  },
  {
    id: "xx-piancai",
    sku: "YH-XX-D02",
    category: "xiexiu",
    slot: "talisman",
    theme: "xiexiu",
    element: "fire",
    xiexiuSubType: "夺偏财",
    nameZh: "玄金卧虎佩",
    nameEn: "Tiger at Night",
    storyZh: "林子里先亮起一双眼睛。等看清它额前的纹路，远处才传来钟声。",
    storyEn: "Two eyes shine among the trees. Just as the stripes come into focus, a bell sounds far away.",
    craftZh: "玄黑底 · 虎纹错金 · 红扣",
    craftEn: "Inlaid gold stripes, black ground and red cord",
    blessingSeal: "无畏",
    primaryHex: "#19151C",
    accentHex: "#E3B248",
    requiresXiexiuUnlock: true,
  },
  {
    id: "xx-nieyuan",
    sku: "YH-XX-D03",
    category: "xiexiu",
    slot: "pouch",
    theme: "xiexiu",
    element: "water",
    xiexiuSubType: "断孽缘",
    nameZh: "红花夜锦囊",
    nameEn: "Lilies at Midnight",
    storyZh: "花丝绕过几道弯，在暗处舒展开。再长的夜，也有花开的时辰。",
    storyEn: "Curving threads open into flowers in the dark. Even the longest night has its hour of bloom.",
    craftZh: "黑金织花 · 绯红穗 · 金丝滚边",
    craftEn: "Black silk, scarlet tassels and gold piping",
    blessingSeal: "自在",
    primaryHex: "#21161C",
    accentHex: "#D92B2B",
    requiresXiexiuUnlock: true,
  },
  {
    id: "xx-poju",
    sku: "YH-XX-D04",
    category: "xiexiu",
    slot: "aura",
    theme: "xiexiu",
    element: "earth",
    xiexiuSubType: "破困局",
    nameZh: "星盘流光",
    nameEn: "The Turning Sky",
    storyZh: "守碑人用灯在地上画了一个圈。你走出几步，那圈光也跟着走了。",
    storyEn: "The keeper traces a circle with his lamp. Take a few steps and the light comes with you.",
    craftZh: "随步转动的八卦纹 · 朱砂光晕",
    craftEn: "A moving circle of eight trigrams in red and gold",
    blessingSeal: "破晓",
    primaryHex: "#151118",
    accentHex: "#DF3B2E",
    auraId: "xiexiu-crimson",
    requiresXiexiuUnlock: true,
  },
];

export function getKeepsakeById(id: string): KeepsakeItem | undefined {
  return KEEPSAKE_ITEMS.find((item) => item.id === id);
}

export function claimAndEquipKeepsake(
  studio: VisitorStudioState,
  id: string,
): { ok: boolean; state: VisitorStudioState; reason?: string } {
  const bespoke = studio.bespokeItems.find((b) => b.id === id);
  if (bespoke) {
    const claimedIds = studio.claimedIds.includes(id)
      ? studio.claimedIds
      : [...studio.claimedIds, id];
    return {
      ok: true,
      state: {
        ...studio,
        claimedIds,
        equipped: { ...studio.equipped, bracelet: id },
        look: { ...studio.look, braceletColor: bespoke.primaryHex },
      },
    };
  }

  const item = getKeepsakeById(id);
  if (!item) {
    return { ok: false, state: studio, reason: "未找到对应结缘物" };
  }
  if (item.requiresHiddenUnlock && !studio.hiddenUnlocked) {
    return {
      ok: false,
      state: studio,
      reason: "抽到上上签、集齐三只灵猫的祝福或点亮正殿七盏灯，任选一项就能试戴",
    };
  }
  if (item.requiresXiexiuUnlock && !studio.xiexiuUnlocked) {
    return {
      ok: false,
      state: studio,
      reason: "转动星盘拼出北斗，入夜去见奇门居士，或抽到下签，都能打开夜色小匣。",
    };
  }

  const claimedIds = studio.claimedIds.includes(id)
    ? studio.claimedIds
    : [...studio.claimedIds, id];
  const nextEquipped = { ...studio.equipped };
  const nextLook = { ...studio.look };

  if (item.slot === "bracelet") {
    nextEquipped.bracelet = id;
    nextLook.braceletColor = item.primaryHex;
  } else if (item.slot === "pouch") {
    nextEquipped.pouch = id;
    nextLook.pouchColor = item.primaryHex;
  } else if (item.slot === "talisman") {
    nextEquipped.talisman = id;
    nextLook.talismanColor = item.primaryHex;
  }
  if (item.auraId) {
    nextEquipped.aura = item.auraId;
    nextLook.aura = item.auraId;
  }

  return {
    ok: true,
    state: {
      ...studio,
      claimedIds,
      equipped: nextEquipped,
      look: nextLook,
    },
  };
}

export function recommendKeepsakesForVerse(verse: FortuneVerse): {
  reasonZh: string;
  reasonEn: string;
  primary: KeepsakeItem[];
  special: KeepsakeItem | null;
} {
  const { lacking, favorable } = verse.wuxing;
  const lackMeta = WUXING_META[lacking];
  const favMeta = WUXING_META[favorable];

  const bracelet =
    KEEPSAKE_ITEMS.find((i) => i.category === "bracelet" && i.element === lacking) ??
    KEEPSAKE_ITEMS.find((i) => i.category === "bracelet" && i.element === favorable) ??
    KEEPSAKE_ITEMS[0];

  const pouch =
    KEEPSAKE_ITEMS.find((i) => i.category === "pouch" && i.element === favorable) ??
    KEEPSAKE_ITEMS.find((i) => i.category === "pouch" && i.element === lacking) ??
    KEEPSAKE_ITEMS.find((i) => i.category === "pouch")!;

  const talisman =
    KEEPSAKE_ITEMS.find((i) => i.category === "talisman" && i.element === lacking) ??
    KEEPSAKE_ITEMS.find((i) => i.category === "talisman" && i.element === favorable) ??
    KEEPSAKE_ITEMS.find((i) => i.category === "talisman")!;

  let special: KeepsakeItem | null = null;
  if (verse.grade === "上上签") {
    special = KEEPSAKE_ITEMS.find((i) => i.id === "hd-bagua") ?? null;
  } else if (verse.grade === "下签") {
    special =
      verse.id.startsWith("l-")
        ? KEEPSAKE_ITEMS.find((i) => i.id === "xx-nieyuan") ?? null
        : verse.id.startsWith("c-")
          ? KEEPSAKE_ITEMS.find((i) => i.id === "xx-xiaoren") ?? null
          : KEEPSAKE_ITEMS.find((i) => i.id === "xx-poju") ?? null;
  }

  const reasonZh =
    verse.grade === "上上签"
      ? `此签得「${verse.hexagram.name}」上上吉象，五行缺${lackMeta.label}、喜${favMeta.label}；已自动为您启封「天机隐藏款」结缘资格！`
      : verse.grade === "下签"
        ? `此签值「${verse.hexagram.name}」困局，五行缺${lackMeta.label}、喜${favMeta.label}；除正统补气法物外，已触发西北古柏「奇门居士 · 邪修破局款」秘门！`
        : `依「${verse.hexagram.name}」卦象推演：本局五行所缺在「${lackMeta.label}」、喜用神为「${favMeta.label}」，宜采${lackMeta.colorName}之物调和生克。`;

  const hexEn = formatHexagramEn(verse.hexagram);
  const reasonEn =
    verse.grade === "上上签"
      ? `Supreme Lot (${hexEn}): Low ${lackMeta.enLabel}, favors ${favMeta.enLabel}. Secret Celestial Editions unlocked!`
      : verse.grade === "下签"
        ? `Low Lot (${hexEn}): Low ${lackMeta.enLabel}, favors ${favMeta.enLabel}. Shadow-Gold Maverick breakers unlocked!`
        : `Derived from I Ching ${hexEn}: replenishing ${lackMeta.enLabel} & supporting ${favMeta.enLabel} restores equilibrium.`;

  return {
    reasonZh,
    reasonEn,
    primary: [bracelet, pouch, talisman],
    special,
  };
}

const HEAVENLY_STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
const HEAVENLY_STEMS_EN = ["Jia", "Yi", "Bing", "Ding", "Wu", "Ji", "Geng", "Xin", "Ren", "Gui"] as const;
const STEM_ELEMENTS: readonly WuXingElement[] = [
  "wood", "wood", "fire", "fire", "earth", "earth", "metal", "metal", "water", "water",
];

const EARTHLY_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
const EARTHLY_BRANCHES_EN = ["Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai"] as const;
const BRANCH_ELEMENTS: readonly WuXingElement[] = [
  "water", "earth", "wood", "wood", "earth", "fire", "fire", "earth", "metal", "metal", "earth", "water",
];

export const SHICHEN_OPTIONS: ReadonlyArray<{
  readonly index: number;
  readonly label: string;
  readonly labelEn: string;
  readonly range: string;
  readonly branch: string;
}> = [
  { index: 0, label: "子时", labelEn: "Zi Hour", range: "23:00–01:00", branch: "子" },
  { index: 1, label: "丑时", labelEn: "Chou Hour", range: "01:00–03:00", branch: "丑" },
  { index: 2, label: "寅时", labelEn: "Yin Hour", range: "03:00–05:00", branch: "寅" },
  { index: 3, label: "卯时", labelEn: "Mao Hour", range: "05:00–07:00", branch: "卯" },
  { index: 4, label: "辰时", labelEn: "Chen Hour", range: "07:00–09:00", branch: "辰" },
  { index: 5, label: "巳时", labelEn: "Si Hour", range: "09:00–11:00", branch: "巳" },
  { index: 6, label: "午时", labelEn: "Wu Hour", range: "11:00–13:00", branch: "午" },
  { index: 7, label: "未时", labelEn: "Wei Hour", range: "13:00–15:00", branch: "未" },
  { index: 8, label: "申时", labelEn: "Shen Hour", range: "15:00–17:00", branch: "申" },
  { index: 9, label: "酉时", labelEn: "You Hour", range: "17:00–19:00", branch: "酉" },
  { index: 10, label: "戌时", labelEn: "Xu Hour", range: "19:00–21:00", branch: "戌" },
  { index: 11, label: "亥时", labelEn: "Hai Hour", range: "21:00–23:00", branch: "亥" },
];

export const BESPOKE_MATERIALS: ReadonlyArray<{
  readonly id: string;
  readonly element: WuXingElement;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly hex: string;
}> = [
  { id: "mat-metal", element: "metal", labelZh: "月白瓷", labelEn: "Moon porcelain", hex: "#EFE8D6" },
  { id: "mat-wood", element: "wood", labelZh: "松青紫檀", labelEn: "Sandalwood & jade", hex: "#2F7D5B" },
  { id: "mat-water", element: "water", labelZh: "冰透海蓝宝", labelEn: "Translucent Aquamarine", hex: "#2E74A6" },
  { id: "mat-fire", element: "fire", labelZh: "南红玛瑙", labelEn: "Red agate", hex: "#BA3226" },
  { id: "mat-earth", element: "earth", labelZh: "暖金蜜蜡", labelEn: "Honey amber", hex: "#D19128" },
  { id: "mat-obsidian", element: "water", labelZh: "玄黑金曜石", labelEn: "Matte Golden Obsidian", hex: "#23202A" },
];

export const BESPOKE_SPACERS: ReadonlyArray<{
  readonly id: string;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly hex: string;
}> = [
  { id: "sp-lotus", labelZh: "鎏金莲花隔珠", labelEn: "Gilt Lotus Bead", hex: "#EFC453" },
  { id: "sp-bagua", labelZh: "八卦金轮", labelEn: "Gilt trigrams", hex: "#D8A63C" },
  { id: "sp-ruyi", labelZh: "景泰蓝如意云", labelEn: "Cloisonne Ruyi Cloud", hex: "#357B8C" },
  { id: "sp-vajra", labelZh: "朱漆花星", labelEn: "Lacquer star", hex: "#B93228" },
];

export const BESPOKE_THEMES: ReadonlyArray<{
  readonly id: string;
  readonly labelZh: string;
  readonly labelEn: string;
}> = [
  { id: "career", labelZh: "事业晋升", labelEn: "Work" },
  { id: "wealth", labelZh: "财禄丰盈", labelEn: "Abundance" },
  { id: "love", labelZh: "良缘和合", labelEn: "Love" },
  { id: "calm", labelZh: "心静如水", labelEn: "Stillness" },
  { id: "wisdom", labelZh: "学业开慧", labelEn: "Learning" },
];

export interface BirthChartAnalysis {
  readonly ganzhiLabel: string;
  readonly ganzhiLabelEn: string;
  readonly yearPillar: string;
  readonly monthPillar: string;
  readonly hourPillar: string;
  readonly scores: Record<WuXingElement, number>;
  readonly lacking: WuXingElement;
  readonly favorable: WuXingElement;
  readonly strongest: WuXingElement;
  readonly adviceZh: string;
  readonly adviceEn: string;
}

export function analyzeBirthChart(
  year: number,
  month: number,
  shichenIndex: number,
): BirthChartAnalysis {
  const safeYear = Number.isFinite(year)
    ? Math.max(1920, Math.min(2030, Math.trunc(year)))
    : 1996;
  const safeMonth = Number.isFinite(month)
    ? Math.max(1, Math.min(12, Math.trunc(month)))
    : 9;
  const safeHour = Number.isFinite(shichenIndex)
    ? ((Math.trunc(shichenIndex) % 12) + 12) % 12
    : 6;

  const yStemIdx = ((safeYear - 4) % 10 + 10) % 10;
  const yBranchIdx = ((safeYear - 4) % 12 + 12) % 12;
  const mBranchIdx = safeMonth % 12;
  const mStemIdx = ((yStemIdx % 5) * 2 + 2 + ((safeMonth + 10) % 12)) % 10;
  const hBranchIdx = safeHour;
  const hStemIdx = ((mStemIdx % 5) * 2 + hBranchIdx) % 10;

  const raw: Record<WuXingElement, number> = {
    metal: 12,
    wood: 12,
    water: 12,
    fire: 12,
    earth: 12,
  };
  raw[STEM_ELEMENTS[yStemIdx]] += 16;
  raw[BRANCH_ELEMENTS[yBranchIdx]] += 14;
  raw[STEM_ELEMENTS[mStemIdx]] += 18;
  raw[BRANCH_ELEMENTS[mBranchIdx]] += 22;
  raw[STEM_ELEMENTS[hStemIdx]] += 12;
  raw[BRANCH_ELEMENTS[hBranchIdx]] += 14;

  const order: readonly WuXingElement[] = ["metal", "wood", "water", "fire", "earth"];
  const total = raw.metal + raw.wood + raw.water + raw.fire + raw.earth;
  const exact = order.map((el) => {
    const val = (raw[el] / total) * 100;
    const flo = Math.floor(val);
    return { el, flo, rem: val - flo };
  });
  const remaining = 100 - exact.reduce((acc, e) => acc + e.flo, 0);
  const byRem = [...exact].sort((a, b) => b.rem - a.rem);
  const scores: Record<WuXingElement, number> = {
    metal: 0,
    wood: 0,
    water: 0,
    fire: 0,
    earth: 0,
  };
  for (const e of exact) scores[e.el] = e.flo;
  for (let i = 0; i < remaining; i++) {
    scores[byRem[i % byRem.length].el] += 1;
  }

  let lacking: WuXingElement = order[0];
  let strongest: WuXingElement = order[0];
  for (const el of order) {
    if (raw[el] < raw[lacking]) lacking = el;
    if (raw[el] > raw[strongest]) strongest = el;
  }

  const favorable = lacking;
  const yearPillar = `${HEAVENLY_STEMS[yStemIdx]}${EARTHLY_BRANCHES[yBranchIdx]}年`;
  const monthPillar = `${HEAVENLY_STEMS[mStemIdx]}${EARTHLY_BRANCHES[mBranchIdx]}月`;
  const hourPillar = `${HEAVENLY_STEMS[hStemIdx]}${EARTHLY_BRANCHES[hBranchIdx]}时`;
  const ganzhiLabel = `${yearPillar} · ${monthPillar} · ${hourPillar}`;
  const ganzhiLabelEn = `${HEAVENLY_STEMS_EN[yStemIdx]}-${EARTHLY_BRANCHES_EN[yBranchIdx]} Year · ${HEAVENLY_STEMS_EN[mStemIdx]}-${EARTHLY_BRANCHES_EN[mBranchIdx]} Month · ${HEAVENLY_STEMS_EN[hStemIdx]}-${EARTHLY_BRANCHES_EN[hBranchIdx]} Hour`;

  const lm = WUXING_META[lacking];
  const sm = WUXING_META[strongest];
  const adviceZh = `这组颜色里，${sm.label}色最多，${lm.label}色最少。试试${lm.colorName}主珠。`;
  const adviceEn = `This palette has most ${sm.enLabel} and least ${lm.enLabel}. Try a ${lm.enLabel} shade for the beads.`;

  return {
    ganzhiLabel,
    ganzhiLabelEn,
    yearPillar,
    monthPillar,
    hourPillar,
    scores,
    lacking,
    favorable,
    strongest,
    adviceZh,
    adviceEn,
  };
}

export const analyzeBirthWuXing = analyzeBirthChart;

export function sanitizeEngraving(raw: string): string {
  const noTags = raw.replace(/<[^>]*>/g, "");
  return Array.from(noTags.replace(/[\p{Cc}\p{Cf}<>]/gu, "").trim())
    .slice(0, 4)
    .join("")
    .trim();
}

export function createBespokeKeepsake(opts: BespokeKeepsakeInput): BespokeCreation {
  const analysis = analyzeBirthChart(opts.year, opts.month, opts.shichenIndex);
  const mat =
    BESPOKE_MATERIALS.find((m) => m.id === opts.materialId) ??
    BESPOKE_MATERIALS.find((m) => m.element === analysis.lacking) ??
    BESPOKE_MATERIALS[0];
  const spacer =
    BESPOKE_SPACERS.find((s) => s.id === opts.spacerId) ?? BESPOKE_SPACERS[0];
  const theme =
    BESPOKE_THEMES.find((t) => t.id === opts.themeId) ?? BESPOKE_THEMES[0];
  const engraving = sanitizeEngraving(opts.engraving);
  const id = `bespoke-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
  const stampText = engraving ? ` · ${engraving}` : "";
  const titleZh = `${mat.labelZh}手串${stampText}`;
  const titleEn = `${mat.labelEn}${stampText}`;
  const enSpecSummary = [mat.labelEn,spacer.labelEn,theme.labelEn].join(" · ");

  return {
    id,
    createdAt: new Date().toISOString(),
    titleZh,
    titleEn,
    ganzhiLabel: analysis.ganzhiLabel,
    favorableElement: analysis.favorable,
    lackingElement: analysis.lacking,
    themeLabel: theme.labelZh,
    beadMaterialLabel: mat.labelZh,
    spacerLabel: spacer.labelZh,
    engraving,
    primaryHex: mat.hex,
    accentHex: spacer.hex,
    elementScores: analysis.scores,
    enSpecSummary,
  };
}

export const buildBespokeCreation = createBespokeKeepsake;

// Keep ownership, including private designs, when a piece is put away. A
// paired light may be changed independently at the dressing mirror.
export function putAway(studio:VisitorStudioState, slot:WearableSlot):VisitorStudioState {
  const equipped={...studio.equipped},look={...studio.look};
  if(slot!=="aura"){
    const piece=getKeepsakeById(equipped[slot]);
    if(piece?.auraId&&piece.auraId===equipped.aura)look.aura=equipped.aura="";
    look[`${slot}Color`]="";
  }else look.aura="";
  equipped[slot]="";
  return {...studio,equipped,look};
}

export function pairedPiece(
  studio:VisitorStudioState,id:string,
): {slot:WearableSlot;on:boolean;locked:boolean;preview:VisitorStudioState} {
  const item=getKeepsakeById(id),slot=item?.slot??"bracelet";
  const on=studio.equipped[slot]===(slot==="aura"?item?.auraId:id);
  const next=claimAndEquipKeepsake(studio,id);
  return {slot,on,locked:!next.ok,preview:on?studio:next.state};
}

export function keepDesign(studio:VisitorStudioState, design:BespokeCreation){
  if(studio.bespokeItems.length>=privateDesignLimit)return studio;
  const items=[design,...studio.bespokeItems.filter(i=>i.id!==design.id)];
  const claimedIds=studio.claimedIds.filter(id=>!id.startsWith("bespoke-")||items.some(i=>i.id===id));
  return claimAndEquipKeepsake({...studio,bespokeItems:items,claimedIds},design.id).state;
}
