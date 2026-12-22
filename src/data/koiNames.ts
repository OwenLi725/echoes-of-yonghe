import type { KoiVariety } from "../types/sanctuary";

export const KOI_DEFAULT_NAMES: readonly string[] = [
  "朱砂",
  "雪团",
  "金鳞",
  "墨玉",
  "胭脂",
  "琥珀",
  "青岚",
  "银霜",
  "赤焰",
] as const;

export const KOI_VARIETY_ORDER: readonly KoiVariety[] = [
  "kohaku",
  "sanke",
  "ogon",
  "showa",
  "kohaku",
  "ogon",
  "sanke",
  "showa",
  "ogon",
] as const;

export const KOI_VARIETY_META: Record<
  KoiVariety,
  { readonly label: string; readonly subtitle: string; readonly swatch: string }
> = {
  kohaku: {
    label: "红白锦鲤",
    subtitle: "白质如雪，朱纹似印",
    swatch: "#c93f32",
  },
  sanke: {
    label: "大正三色",
    subtitle: "素底丹斑，点墨含韵",
    swatch: "#b84b36",
  },
  ogon: {
    label: "山吹黄金",
    subtitle: "碎金浮水，招财纳祥",
    swatch: "#d8a846",
  },
  showa: {
    label: "昭和三色",
    subtitle: "玄墨披霞，沉稳镇池",
    swatch: "#2a2726",
  },
};

export const KOI_HATCH_THRESHOLDS: readonly number[] = [
  0, 0, 0, 18, 42, 75, 120, 175, 240,
] as const;
