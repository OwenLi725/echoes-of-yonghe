import type {
  AvatarBodyType,
  AvatarExpression,
  AvatarHairColor,
  AvatarHairStyle,
  AvatarOutfitColor,
  AvatarOutfitStyle,
  AvatarPublicLook,
  AvatarSkinTone,
  BespokeCreation,
  CatId,
  EquippedKeepsakes,
  VisitorStudioState,
  WearableAuraId,
  WuXingElement,
} from "../types/sanctuary";

export type {
  AvatarBodyType,
  AvatarExpression,
  AvatarHairColor,
  AvatarHairStyle,
  AvatarOutfitColor,
  AvatarOutfitStyle,
  AvatarPublicLook,
  AvatarSkinTone,
  BespokeCreation,
  EquippedKeepsakes,
  VisitorStudioState,
  WearableAuraId,
};

export interface OptionMeta<T extends string> {
  readonly id: T;
  readonly label: string;
  readonly hex?: string;
  readonly accent?: string;
  readonly desc?: string;
}

export const BODY_OPTIONS: readonly OptionMeta<AvatarBodyType>[] = [
  { id: "balanced", label: "端方匀称", desc: "温润大方" },
  { id: "slim", label: "清逸修长", desc: "鹤骨松姿" },
  { id: "petite", label: "灵动娇小", desc: "轻盈可亲" },
  { id: "tall", label: "轩昂挺拔", desc: "英气卓然" },
];

export const HAIR_STYLE_OPTIONS: readonly OptionMeta<AvatarHairStyle>[] = [
  { id: "bun", label: "玉簪发髻" },
  { id: "ponytail", label: "飒爽马尾" },
  { id: "longFlow", label: "青丝披肩" },
  { id: "twinBuns", label: "双丫灵髻" },
  { id: "shortModern", label: "现代短发" },
  { id: "zenCrown", label: "束发道冠" },
  { id: "braids", label: "丝带双辫" },
  { id: "wave", label: "侧分短发" },
  { id: "lowCoil", label: "玉兰低髻" },
  { id: "workScarf", label: "束巾短发" },
  { id: "bob", label: "齐颊短发" },
  { id: "halfKnot", label: "半束长发" },
];

export const HAIR_COLOR_OPTIONS: readonly OptionMeta<AvatarHairColor>[] = [
  { id: "ink", label: "玄墨黑", hex: "#231E24" },
  { id: "chestnut", label: "古檀栗", hex: "#5A3928" },
  { id: "teaGold", label: "琥珀茶", hex: "#946D40" },
  { id: "silver", label: "霜月银", hex: "#CFD4DD" },
  { id: "auburn", label: "绛梅红", hex: "#6F2B2B" },
  { id: "indigo", label: "远山靛", hex: "#263954" },
];

export const OUTFIT_STYLE_OPTIONS: readonly OptionMeta<AvatarOutfitStyle>[] = [
  { id: "newChinese", label: "新中式盘扣", desc: "立领盘扣·雅致" },
  { id: "hanfuCape", label: "汉服云肩披风", desc: "广袖流风·飘逸" },
  { id: "zenRobe", label: "素雅居士禅衣", desc: "斜襟宽袍·静定" },
  { id: "trenchCoat", label: "现代轻奢风衣", desc: "俐落翻领·摩登" },
  { id: "imperialBroca", label: "宫廷织锦长袍", desc: "鎏金暗纹·华贵" },
];

export const OUTFIT_COLOR_OPTIONS: readonly OptionMeta<AvatarOutfitColor>[] = [
  { id: "cinnabar", label: "故宫朱砂", hex: "#B03226", accent: "#EFC555" },
  { id: "celadon", label: "天青汝瓷", hex: "#4D827A", accent: "#F2E6CE" },
  { id: "giltAmber", label: "明黄琥珀", hex: "#C98924", accent: "#6F251C" },
  { id: "moonIvory", label: "月白宣纸", hex: "#EAE1CE", accent: "#B54132" },
  { id: "lapis", label: "石青群青", hex: "#224273", accent: "#EBC258" },
  { id: "obsidianGold", label: "玄黑暗金", hex: "#201D26", accent: "#D9A844" },
];

export const EXPRESSION_OPTIONS: readonly OptionMeta<AvatarExpression>[] = [
  { id: "warmSmile", label: "温润含笑" },
  { id: "serene", label: "眉目舒朗" },
  { id: "bright", label: "星眸灵动" },
  { id: "aloof", label: "清冷淡然" },
  { id: "bold", label: "剑眉英气" },
  { id: "crescent", label: "弯弯笑眼" },
  { id: "dimple", label: "梨涡浅笑" },
  { id: "intent", label: "低眉凝思" },
];

export const SKIN_TONE_OPTIONS: readonly OptionMeta<AvatarSkinTone>[] = [
  { id: "porcelain", label: "凝脂白", hex: "#F7E1D0" },
  { id: "ivory", label: "暖象牙", hex: "#EFCBA8" },
  { id: "warmPeach", label: "杏仁暖", hex: "#E2B58D" },
  { id: "wheat", label: "健康麦", hex: "#C9936C" },
];

const BODY_SET = new Set<string>(BODY_OPTIONS.map((o) => o.id));
const HAIR_STYLE_SET = new Set<string>(HAIR_STYLE_OPTIONS.map((o) => o.id));
const HAIR_COLOR_SET = new Set<string>(HAIR_COLOR_OPTIONS.map((o) => o.id));
const OUTFIT_STYLE_SET = new Set<string>(OUTFIT_STYLE_OPTIONS.map((o) => o.id));
const OUTFIT_COLOR_SET = new Set<string>(OUTFIT_COLOR_OPTIONS.map((o) => o.id));
const EXPRESSION_SET = new Set<string>(EXPRESSION_OPTIONS.map((o) => o.id));
const SKIN_TONE_SET = new Set<string>(SKIN_TONE_OPTIONS.map((o) => o.id));
const AURA_SET = new Set<string>([
  "",
  "hidden-gold",
  "hidden-cat",
  "hidden-dragon",
  "xiexiu-crimson",
  "xiexiu-void",
]);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const PUBLIC_LOOK_KEYS = [
  "body",
  "hairStyle",
  "hairColor",
  "outfit",
  "outfitColor",
  "expression",
  "skinTone",
  "braceletColor",
  "pouchColor",
  "talismanColor",
  "aura",
] as const;

export function getHairColorHex(id: AvatarHairColor): string {
  return HAIR_COLOR_OPTIONS.find((o) => o.id === id)?.hex ?? "#231E24";
}

export function getOutfitPalette(id: AvatarOutfitColor): {
  primary: string;
  accent: string;
} {
  const found = OUTFIT_COLOR_OPTIONS.find((o) => o.id === id);
  return {
    primary: found?.hex ?? "#4D827A",
    accent: found?.accent ?? "#EFC555",
  };
}

export function getSkinToneHex(id: AvatarSkinTone): string {
  return SKIN_TONE_OPTIONS.find((o) => o.id === id)?.hex ?? "#EFCBA8";
}

export function createDefaultPublicLook(variant: "local" | "peer" = "local"): AvatarPublicLook {
  if (variant === "peer") {
    return {
      body: "slim",
      hairStyle: "ponytail",
      hairColor: "chestnut",
      outfit: "hanfuCape",
      outfitColor: "cinnabar",
      expression: "bright",
      skinTone: "porcelain",
      braceletColor: "",
      pouchColor: "",
      talismanColor: "",
      aura: "",
    };
  }
  return {
    body: "balanced",
    hairStyle: "bun",
    hairColor: "ink",
    outfit: "newChinese",
    outfitColor: "celadon",
    expression: "warmSmile",
    skinTone: "ivory",
    braceletColor: "",
    pouchColor: "",
    talismanColor: "",
    aura: "",
  };
}

export function isValidPublicLook(data: unknown): data is AvatarPublicLook {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  const cand = data as Record<string, unknown>;
  if (
    Object.hasOwn(cand, "__proto__") ||
    Object.hasOwn(cand, "constructor") ||
    Object.hasOwn(cand, "prototype")
  ) {
    return false;
  }
  const keys = Object.keys(cand);
  if (keys.length !== PUBLIC_LOOK_KEYS.length) return false;
  for (const k of PUBLIC_LOOK_KEYS) {
    if (!Object.hasOwn(cand, k)) return false;
  }
  const safeColor = (v: unknown): boolean =>
    typeof v === "string" && (v === "" || HEX_COLOR_RE.test(v));
  return (
    typeof cand.body === "string" &&
    BODY_SET.has(cand.body) &&
    typeof cand.hairStyle === "string" &&
    HAIR_STYLE_SET.has(cand.hairStyle) &&
    typeof cand.hairColor === "string" &&
    HAIR_COLOR_SET.has(cand.hairColor) &&
    typeof cand.outfit === "string" &&
    OUTFIT_STYLE_SET.has(cand.outfit) &&
    typeof cand.outfitColor === "string" &&
    OUTFIT_COLOR_SET.has(cand.outfitColor) &&
    typeof cand.expression === "string" &&
    EXPRESSION_SET.has(cand.expression) &&
    typeof cand.skinTone === "string" &&
    SKIN_TONE_SET.has(cand.skinTone) &&
    safeColor(cand.braceletColor) &&
    safeColor(cand.pouchColor) &&
    safeColor(cand.talismanColor) &&
    typeof cand.aura === "string" &&
    AURA_SET.has(cand.aura)
  );
}

export function sanitizePublicLook(
  input?: Partial<AvatarPublicLook> | null,
  variant: "local" | "peer" = "local",
): AvatarPublicLook {
  const fb = createDefaultPublicLook(variant);
  if (!input || typeof input !== "object") return fb;
  const pickColor = (v: unknown): string =>
    typeof v === "string" && HEX_COLOR_RE.test(v) ? v.toUpperCase() : "";
  return {
    body: typeof input.body === "string" && BODY_SET.has(input.body) ? (input.body as AvatarBodyType) : fb.body,
    hairStyle:
      typeof input.hairStyle === "string" && HAIR_STYLE_SET.has(input.hairStyle)
        ? (input.hairStyle as AvatarHairStyle)
        : fb.hairStyle,
    hairColor:
      typeof input.hairColor === "string" && HAIR_COLOR_SET.has(input.hairColor)
        ? (input.hairColor as AvatarHairColor)
        : fb.hairColor,
    outfit:
      typeof input.outfit === "string" && OUTFIT_STYLE_SET.has(input.outfit)
        ? (input.outfit as AvatarOutfitStyle)
        : fb.outfit,
    outfitColor:
      typeof input.outfitColor === "string" && OUTFIT_COLOR_SET.has(input.outfitColor)
        ? (input.outfitColor as AvatarOutfitColor)
        : fb.outfitColor,
    expression:
      typeof input.expression === "string" && EXPRESSION_SET.has(input.expression)
        ? (input.expression as AvatarExpression)
        : fb.expression,
    skinTone:
      typeof input.skinTone === "string" && SKIN_TONE_SET.has(input.skinTone)
        ? (input.skinTone as AvatarSkinTone)
        : fb.skinTone,
    braceletColor: pickColor(input.braceletColor),
    pouchColor: pickColor(input.pouchColor),
    talismanColor: pickColor(input.talismanColor),
    aura:
      typeof input.aura === "string" && AURA_SET.has(input.aura)
        ? (input.aura as WearableAuraId)
        : "",
  };
}

export function randomizeAvatarLook(
  current?: AvatarPublicLook,
  rng: () => number = () => Math.random(),
): AvatarPublicLook {
  const pick = <T extends string>(arr: readonly OptionMeta<T>[]): T => {
    const r = rng();
    const idx = Math.floor((Number.isFinite(r) ? Math.abs(r) % 1 : 0) * arr.length);
    return arr[idx % arr.length].id;
  };
  return {
    body: pick(BODY_OPTIONS),
    hairStyle: pick(HAIR_STYLE_OPTIONS),
    hairColor: pick(HAIR_COLOR_OPTIONS),
    outfit: pick(OUTFIT_STYLE_OPTIONS),
    outfitColor: pick(OUTFIT_COLOR_OPTIONS),
    expression: pick(EXPRESSION_OPTIONS),
    skinTone: pick(SKIN_TONE_OPTIONS),
    braceletColor: current?.braceletColor ?? "",
    pouchColor: current?.pouchColor ?? "",
    talismanColor: current?.talismanColor ?? "",
    aura: current?.aura ?? "",
  };
}

export function publicLooksEqual(
  a?: AvatarPublicLook | null,
  b?: AvatarPublicLook | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  for (const k of PUBLIC_LOOK_KEYS) {
    if (a[k] !== b[k]) return false;
  }
  return true;
}

export function createInitialStudioState(): VisitorStudioState {
  return {
    studioCompleted: false,
    look: createDefaultPublicLook("local"),
    equipped: {
      bracelet: "",
      pouch: "",
      talisman: "",
      aura: "",
    },
    claimedIds: [],
    bespokeItems: [],
    pettedCats: [],
    hiddenUnlocked: false,
    hiddenUnlockReason: "",
    xiexiuUnlocked: false,
    xiexiuUnlockReason: "",
    wheelSpins: 0,
    ribbonsTied: 0,
  };
}

const VALID_CAT_SET = new Set<string>(["suyou", "yinxing", "xuanmo"]);
const VALID_WUXING_SET = new Set<string>(["metal", "wood", "water", "fire", "earth"]);

export const privateDesignLimit=108;
export function sanitizeBespokeCreation(raw: unknown): BespokeCreation | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const cand = raw as Record<string, unknown>;
  if (typeof cand.id !== "string" || cand.id.length === 0 || cand.id.length > 64) {
    return null;
  }
  const safeEl = (v: unknown, fallback: WuXingElement): WuXingElement =>
    typeof v === "string" && VALID_WUXING_SET.has(v) ? (v as WuXingElement) : fallback;
  const safeHex = (v: unknown, fallback: string): string =>
    typeof v === "string" && HEX_COLOR_RE.test(v) ? v.toUpperCase() : fallback;
  const safeStr = (v: unknown, fallback: string, maxLen: number): string =>
    typeof v === "string" && v.length > 0 ? v.slice(0, maxLen) : fallback;

  const lackingElement = safeEl(cand.lackingElement, "metal");
  const favorableElement = safeEl(cand.favorableElement, lackingElement);
  const rawScores = (cand.elementScores && typeof cand.elementScores === "object"
    ? cand.elementScores
    : {}) as Record<string, unknown>;
  const safeScore = (v: unknown): number =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.max(0, Math.min(100, Math.round(v)))
      : 20;

  return {
    id: cand.id,
    createdAt: safeStr(cand.createdAt, new Date(0).toISOString(), 40),
    titleZh: safeStr(cand.titleZh, "订制五行手串", 80),
    titleEn: safeStr(cand.titleEn, "Bespoke Wu Xing Bracelet", 120),
    ganzhiLabel: safeStr(cand.ganzhiLabel, "三柱五行推演", 48),
    favorableElement,
    lackingElement,
    themeLabel: safeStr(cand.themeLabel, "平安顺遂", 24),
    beadMaterialLabel: safeStr(cand.beadMaterialLabel, "香灰琉璃", 32),
    spacerLabel: safeStr(cand.spacerLabel, "鎏金隔珠", 32),
    engraving:
      typeof cand.engraving === "string"
        ? Array.from(cand.engraving.replace(/[\p{Cc}\p{Cf}<>]/gu, "").trim())
            .slice(0, 4)
            .join("")
        : "",
    primaryHex: safeHex(cand.primaryHex, "#EFE8D6"),
    accentHex: safeHex(cand.accentHex, "#EFC453"),
    elementScores: {
      metal: safeScore(rawScores.metal),
      wood: safeScore(rawScores.wood),
      water: safeScore(rawScores.water),
      fire: safeScore(rawScores.fire),
      earth: safeScore(rawScores.earth),
    },
    enSpecSummary: safeStr(cand.enSpecSummary, "Free Demo Keepsake", 260),
  };
}

export function sanitizeStudioState(
  raw?: Partial<VisitorStudioState> | null,
): VisitorStudioState {
  const base = createInitialStudioState();
  if (!raw || typeof raw !== "object") return base;
  const equippedRaw = (raw.equipped ?? {}) as Partial<EquippedKeepsakes>;
  const claimedIds = Array.isArray(raw.claimedIds)
    ? Array.from(
        new Set(
          raw.claimedIds.filter(
            (x): x is string => typeof x === "string" && x.length > 0 && x.length <= 48,
          ),
        ),
      )
    : [];
  const pettedCats = Array.isArray(raw.pettedCats)
    ? Array.from(
        new Set(
          raw.pettedCats.filter(
            (x): x is CatId => typeof x === "string" && VALID_CAT_SET.has(x),
          ),
        ),
      )
    : [];
  const bespokeItems = Array.isArray(raw.bespokeItems)
    ? raw.bespokeItems
        .map((b) => sanitizeBespokeCreation(b))
        .filter((b): b is BespokeCreation => b !== null)
        .slice(0, privateDesignLimit)
    : [];
  return {
    studioCompleted: Boolean(raw.studioCompleted),
    look: sanitizePublicLook(raw.look, "local"),
    equipped: {
      bracelet: typeof equippedRaw.bracelet === "string" ? equippedRaw.bracelet.slice(0, 48) : "",
      pouch: typeof equippedRaw.pouch === "string" ? equippedRaw.pouch.slice(0, 48) : "",
      talisman: typeof equippedRaw.talisman === "string" ? equippedRaw.talisman.slice(0, 48) : "",
      aura:
        typeof equippedRaw.aura === "string" && AURA_SET.has(equippedRaw.aura)
          ? (equippedRaw.aura as WearableAuraId)
          : "",
    },
    claimedIds,
    bespokeItems,
    pettedCats,
    hiddenUnlocked: Boolean(raw.hiddenUnlocked) || pettedCats.length >= 3,
    hiddenUnlockReason:
      typeof raw.hiddenUnlockReason === "string" && raw.hiddenUnlockReason.length > 0
        ? raw.hiddenUnlockReason
            .replace(/\u7b7e/g, "签")
            .replace(/\u9f50/g, "齐")
            .replace(/\u53ea/g, "只")
            .replace(/\u7075/g, "灵")
            .replace(/\u732b/g, "猫")
            .slice(0, 80)
        : pettedCats.length >= 3
          ? "已集齐三只灵猫祝福"
          : "",
    xiexiuUnlocked: Boolean(raw.xiexiuUnlocked),
    xiexiuUnlockReason:
      typeof raw.xiexiuUnlockReason === "string"
        ? raw.xiexiuUnlockReason
            .replace(/\u7b7e/g, "签")
            .replace(/\u5947\u95e8/g, "奇门")
            .slice(0, 80)
        : "",
    wheelSpins:
      typeof raw.wheelSpins === "number" && Number.isFinite(raw.wheelSpins) && raw.wheelSpins >= 0
        ? Math.min(9999, Math.floor(raw.wheelSpins))
        : 0,
    ribbonsTied:
      typeof raw.ribbonsTied === "number" && Number.isFinite(raw.ribbonsTied) && raw.ribbonsTied >= 0
        ? Math.min(9999, Math.floor(raw.ribbonsTied))
        : 0,
  };
}
