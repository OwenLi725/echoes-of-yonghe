import { createDefaultPublicLook, publicLooksEqual, type AvatarPublicLook } from "./avatarStudio";

// The host serializes first arrivals. The first valid roster therefore has
// a different size for each simultaneous newcomer. Prefer that palette and
// skip outfits already taken by returning players. No account or extra packet.
const welcome: readonly Partial<AvatarPublicLook>[] = [
  {},
  { hairStyle: "ponytail", hairColor: "chestnut", outfit: "hanfuCape", outfitColor: "cinnabar", body: "slim" },
  { hairStyle: "zenCrown", hairColor: "silver", outfit: "zenRobe", outfitColor: "lapis", body: "tall", expression: "serene" },
  { hairStyle: "twinBuns", hairColor: "ink", outfit: "imperialBroca", outfitColor: "giltAmber", body: "petite", expression: "bright" },
  { hairStyle: "longFlow", hairColor: "auburn", outfit: "hanfuCape", outfitColor: "moonIvory", expression: "serene" },
  { hairStyle: "shortModern", hairColor: "teaGold", outfit: "trenchCoat", outfitColor: "obsidianGold", body: "slim" },
  { hairStyle: "bun", hairColor: "ink", outfit: "imperialBroca", outfitColor: "cinnabar", body: "tall", expression: "aloof" },
  { hairStyle: "ponytail", hairColor: "indigo", outfit: "zenRobe", outfitColor: "celadon", body: "petite", expression: "bright" },
];

export function firstRoomLook(rows: readonly { look?: AvatarPublicLook }[]): AvatarPublicLook {
  const base = createDefaultPublicLook();
  for (let i = 0; i < welcome.length; i++) {
    const candidate = { ...base, ...welcome[(rows.length + i) % welcome.length] };
    if (!rows.some(row => publicLooksEqual(row.look, candidate))) return candidate;
  }
  return base;
}

// Anonymous, short names for the current visit. Reconstruct the same labels
// on every screen from the public ephemeral roster. No free text goes on air.
const names = [
  "听雨","临风","清和","知秋","遇安","怀山","望舒","映雪",
  "青竹","长乐","一叶","晚晴","南星","远帆","雁归","清溪",
  "寻梅","疏影","云岫","轻舟","晚照","松烟","山月","白鹭",
  "松风","小满","朝露","石泉","安之","听澜","若水","林深",
  "青禾","子衿","初阳","清圆","棠梨","寒江","见山","星野",
  "玉兰","青瓷","桐花","沉香","含章","栖云","清晖","平芜",
  "听泉","竹里","云舟","流萤","如意","春晓","照影","暮山",
  "青梧","白露","明月","雪松","云帆","长夏","秋水","繁星",
];

export function visitorNames(ids: readonly string[]): Map<string, string> {
  const roster = new Map<string, string>();
  const taken = new Set<string>();
  for (const id of [...ids].sort()) {
    const start = Number.parseInt(id.slice(0, 8), 16) % names.length;
    let offset = 0;
    let name = names[start];
    while (taken.has(name)) {
      offset++;
      name = names[(start + offset) % names.length];
      if (offset >= names.length) name += 1 + Math.floor(offset / names.length);
    }
    roster.set(id, name);
    taken.add(name);
  }
  return roster;
}
