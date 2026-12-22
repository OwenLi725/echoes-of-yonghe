import type { RankDef, ScenerySet } from "../types/sanctuary";

export const RANKS: readonly RankDef[] = [
  {
    level: 1,
    title: "初入山门",
    minMerit: 0,
    unlockSummary: "三尾锦鲤相伴，初见雍和静水",
    sealChar: "初",
  },
  {
    level: 2,
    title: "结缘居士",
    minMerit: 25,
    unlockSummary: "池中添第四尾锦鲤，初生含苞红莲",
    sealChar: "缘",
  },
  {
    level: 3,
    title: "池畔常客",
    minMerit: 70,
    unlockSummary: "新绽数朵粉荷，水面更添生机",
    sealChar: "荷",
  },
  {
    level: 4,
    title: "莲心居士",
    minMerit: 140,
    unlockSummary: "解锁「鎏金宫灯」河灯样式，添第五尾锦鲤",
    sealChar: "灯",
  },
  {
    level: 5,
    title: "锦鲤知音",
    minMerit: 240,
    unlockSummary: "金鳞现世几率提升，添第六尾锦鲤",
    sealChar: "鲤",
  },
  {
    level: 6,
    title: "福泽深厚",
    minMerit: 380,
    unlockSummary: "四季入夜皆有流萤微光，添第七尾锦鲤",
    sealChar: "萤",
  },
  {
    level: 7,
    title: "心光普照",
    minMerit: 560,
    unlockSummary: "远岸汉白玉栏夜亮暖灯，添第八尾锦鲤",
    sealChar: "明",
  },
  {
    level: 8,
    title: "雍和福星",
    minMerit: 800,
    unlockSummary: "九鲤圆满，解锁至珍祥瑞「佛光普照」",
    sealChar: "福",
  },
] as const;

export function getRankForMerit(merit: number): RankDef {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (merit >= r.minMerit) current = r;
    else break;
  }
  return current;
}

export function getNextRank(merit: number): RankDef | null {
  for (const r of RANKS) {
    if (merit < r.minMerit) return r;
  }
  return null;
}

export function getSeasonalUnlockSummary(rank: RankDef, scenery: ScenerySet): string {
  if (scenery === "snow") {
    if (rank.level === 2) return "池中添第四尾锦鲤，暖季将绽含苞红莲";
    if (rank.level === 3) return "池畔瑞气渐浓，暖季新绽数朵粉荷";
  }
  return rank.unlockSummary;
}

export function getRankProgress(merit: number): number {
  const cur = getRankForMerit(merit);
  const next = getNextRank(merit);
  if (!next) return 1;
  const span = Math.max(1, next.minMerit - cur.minMerit);
  return Math.max(0, Math.min(1, (merit - cur.minMerit) / span));
}
