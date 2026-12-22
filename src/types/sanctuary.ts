export type QualityTier = "high" | "balanced" | "mobile";
export type QualitySetting = "auto" | QualityTier;
export type AtmosphereMode = "sunlit" | "live" | "custom";
export type Season = "spring" | "summer" | "autumn" | "winter";
export type ScenerySet = "warm" | "snow";
export type OilPaper = "vermilion" | "pine" | "honey";
export type WeatherType = "sunny" | "breeze" | "rain" | "snow" | "mist";
export type TimeOfDay = "dawn" | "noon" | "dusk" | "night";
export type CameraMode = "third" | "first";
export type RitualStage = "empty" | "unlit" | "lit";
export type FootstepSurface = "stone" | "wet" | "snow" | "wood" | "grass";
export type Footstep = {side:number;pan:number;speed:number;brush:number};

export type ZoneId =
  | "south_ginkgo_avenue"
  | "southeast_pine_tea"
  | "southwest_willow_lotus"
  | "jade_river_bridge"
  | "courtyard_cloister"
  | "east_tianji_garden"
  | "main_hall_sutra"
  | "northwest_stele_bamboo"
  | "yongyou_hall"
  | "falun_hall"
  | "wanfu_pavilion";

export type AvatarAction =
  | "still"
  | "walking"
  | "taking"
  | "lighting"
  | "offering"
  | "bowing"
  | "greeting"
  | "petting"
  | "releasing"
  | "spinning"
  | "chanting"
  | "woodfish"
  | "sitting";

export type HallKey = "career" | "love" | "luck";
export type CatId = "suyou" | "yinxing" | "xuanmo";
export type WuXingElement = "metal" | "wood" | "water" | "fire" | "earth";
export type FortuneGrade = "上上签" | "大吉" | "中吉" | "中平" | "下签";
export type KeepsakeCategory =
  | "bracelet"
  | "pouch"
  | "talisman"
  | "bespoke"
  | "hidden"
  | "xiexiu";

export type CoPresenceMode = "sparse" | "festive" | "solo";
export type BeadMaterialId = "sandalwood" | "incenseAsh" | "jade" | "obsidianGold";
export type FocusDurationMin = 10 | 25 | 45;
export type JournalTab = "discoveries" | "wishes" | "keepsakes" | "avatar";

export type ArchPropKind =
  | "archway_gate"
  | "tea_pavilion"
  | "zhaotai_gate"
  | "bell_tower"
  | "drum_tower"
  | "tianji_pavilion"
  | "main_hall_exterior"
  | "buddha_altar"
  | "moon_gate_wall"
  | "stele_pavilion"
  | "incense_censer"
  | "curio_basin"
  | "palace_lantern"
  | "lotus_lantern"
  | "fortune_cylinder"
  | "bead_desk"
  | "wooden_fish_set";

export type FoliageKind =
  | "ginkgo_golden"
  | "ancient_pine"
  | "weeping_willow"
  | "emerald_bamboo"
  | "lotus_clump"
  | "lotus_bloom"
  | "lotus_bud";

export type DiscoveryCategory = "realm" | "ritual" | "pond" | "wonder";

export type DiscoveryId =
  | "realm_archway"
  | "realm_bridge"
  | "realm_courtyard"
  | "realm_main_hall"
  | "realm_tianji"
  | "realm_stele"
  | "realm_yongyou"
  | "realm_falun"
  | "realm_wanfu"
  | import("../rituals/northernArts").NorthernSeal
  | "seven_wheels"
  | "four_strings"
  | "dipper"
  | "sky_north" | "sky_river" | "sky_folds" | "sky_belt"
  | "three_incense"
  | "morning_bell"
  | "evening_drum"
  | "sutra_harmony"
  | "seven_lamps"
  | "stele_rubbing"
  | "garden_blocks" | "three_teas" | "listening" | "strand"
  | "leaf_whirl"
  | "pond_visit"
  | "pond_bowl_hit"
  | "pond_lantern"
  | "fortune_drawn"
  | "cat_suyou"
  | "cat_ginkgo"
  | "cat_xuanmo"
  | "pilgrim_bond"
  | "dusk_lanterns"
  | "first_snow_crane";

export interface DiscoveryDef {
  readonly id: DiscoveryId;
  readonly index: number;
  readonly category: DiscoveryCategory;
  readonly title: string;
  readonly sealText: string;
  readonly meritReward: number;
  readonly hint: string;
  readonly lore: string;
  readonly unlockNote?: string;
}

export interface WorldCoords {
  x: number;
  y: number;
  z: number;
}

export interface PlanarCoords {
  x: number;
  z: number;
}

export interface ShichenInfo {
  readonly index: number;
  readonly name: string;
  readonly alias: string;
  readonly label: string;
}

export interface BeijingClockSnapshot {
  nowMs: number;
  dateKey: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  fractionalHour: number;
  shichen: ShichenInfo;
  season: Season;
  timeOfDay: TimeOfDay;
  lunarPhase: number;
  lunarDay: number;
  isFullMoonWindow: boolean;
  isChuyiOrShiwu: boolean;
  quarterHourKey: string;
  formattedDate: string;
}

// ============================================================================
// Avatar & Keepsake Types
// ============================================================================

export type AvatarBodyType = "slim" | "balanced" | "petite" | "tall";
export type AvatarHairStyle =
  | "bun"
  | "ponytail"
  | "longFlow"
  | "twinBuns"
  | "shortModern"
  | "zenCrown"
  | "braids"
  | "wave"
  | "lowCoil"
  | "workScarf"
  | "bob"
  | "halfKnot";
export type AvatarHairColor =
  | "ink"
  | "chestnut"
  | "teaGold"
  | "silver"
  | "auburn"
  | "indigo";
export type AvatarOutfitStyle =
  | "newChinese"
  | "hanfuCape"
  | "zenRobe"
  | "trenchCoat"
  | "imperialBroca";
export type AvatarOutfitColor =
  | "cinnabar"
  | "celadon"
  | "giltAmber"
  | "moonIvory"
  | "lapis"
  | "obsidianGold";
export type AvatarExpression =
  | "serene"
  | "warmSmile"
  | "bright"
  | "aloof"
  | "bold"
  | "crescent"
  | "dimple"
  | "intent";
export type AvatarSkinTone = "porcelain" | "ivory" | "warmPeach" | "wheat";

export type WearableAuraId =
  | ""
  | "hidden-gold"
  | "hidden-cat"
  | "hidden-dragon"
  | "xiexiu-crimson"
  | "xiexiu-void";

export interface EquippedKeepsakes {
  bracelet: string;
  pouch: string;
  talisman: string;
  aura: WearableAuraId;
}

// Private rendering instructions. These are never included in a public look.
export type KeepsakeMount="bracelet"|"pouch"|"talisman"|"aura";
export interface CabinetPiece {
  slot:KeepsakeMount;
  color:string;
  accent?:string;
  legend:string;
  engraved?:boolean;
}
export interface PortraitPose {
  action:"still"|"walking"|"greeting"|"chanting";
  close:boolean;
  jewel?:CabinetPiece;
  tilt?:number;
  wearing?:KeepsakeMount;
}

export interface AvatarPublicLook {
  body: AvatarBodyType;
  hairStyle: AvatarHairStyle;
  hairColor: AvatarHairColor;
  outfit: AvatarOutfitStyle;
  outfitColor: AvatarOutfitColor;
  expression: AvatarExpression;
  skinTone: AvatarSkinTone;
  braceletColor: string;
  pouchColor: string;
  talismanColor: string;
  aura: WearableAuraId;
}

export interface BespokeCreation {
  id: string;
  createdAt: string;
  titleZh: string;
  titleEn: string;
  ganzhiLabel: string;
  favorableElement: WuXingElement;
  lackingElement: WuXingElement;
  themeLabel: string;
  beadMaterialLabel: string;
  spacerLabel: string;
  engraving: string;
  primaryHex: string;
  accentHex: string;
  elementScores: Record<WuXingElement, number>;
  enSpecSummary: string;
}

export interface BespokeKeepsakeInput {
  year: number;
  month: number;
  shichenIndex: number;
  materialId: string;
  spacerId: string;
  themeId: string;
  engraving: string;
}

export interface VisitorStudioState {
  studioCompleted: boolean;
  look: AvatarPublicLook;
  equipped: EquippedKeepsakes;
  claimedIds: string[];
  bespokeItems: BespokeCreation[];
  pettedCats: CatId[];
  hiddenUnlocked: boolean;
  hiddenUnlockReason: string;
  xiexiuUnlocked: boolean;
  xiexiuUnlockReason: string;
  wheelSpins: number;
  ribbonsTied: number;
}

// ============================================================================
// World Layout, Stations, NPCs, Cats & Prayer Wheels
// ============================================================================

export type StationActionKind =
  | import("../rituals/northernArts").NorthStation
  | "plaque"
  | "wood_hill"
  | "cloud_light"
  | "welcoming"
  | "tea_ritual"
  | "wish_lantern"
  | "enter_pond"
  | "incense"
  | "bell"
  | "drum"
  | "fortune"
  | "prayer_wheel"
  | "rain_music"
  | "keepsake"
  | "keepsake_xiexiu"
  | "stargazing"
  | "beads"
  | "butter_lamp"
  | "stele"
  | "focus";

export interface WorldZoneDef {
  readonly id: ZoneId;
  readonly name: string;
  readonly shortName: string;
  readonly plaque: string;
  readonly subtitle: string;
  readonly rumor: string;
  readonly discoveryId?: DiscoveryId;
  readonly spawnX: number;
  readonly spawnZ: number;
  readonly mapPos: { readonly x: number; readonly y: number };
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
}

export interface WorldPropDef {
  readonly id?: string;
  readonly kind: ArchPropKind | FoliageKind;
  readonly x: number;
  readonly z: number;
  readonly yOffset?: number;
  readonly height: number;
  readonly sortZ?: number;
  readonly flipX?: boolean;
  readonly tint?: number;
  readonly blockRadius?: number;
  readonly blockBox?: { readonly hw: number; readonly hd: number; readonly dz?: number };
  readonly shadowScale?: number;
  readonly swayAmp?: number;
  readonly swayPhase?: number;
  readonly isMainHallExterior?: boolean;
  readonly isInterior?: boolean;
}

export interface WorldStationDef {
  /** A phrase just heard in the courtyard, for an immediate reply on the bells. */
  readonly phrase?:number;
  readonly gateView?:import("../rituals/lute").GateDetail;
  readonly view?:import("../rituals/northernArts").NorthStudy;
  readonly id: string;
  readonly label: string;
  readonly kind: StationActionKind;
  readonly x: number;
  readonly z: number;
  readonly yOffset?: number;
  readonly labelYOffset?: number;
  readonly radius: number;
  readonly zone: ZoneId;
  readonly accent?: "gold" | "cinnabar" | "jade";
  readonly plaqueTitle?: string;
  readonly plaqueText?: string;
  readonly discoveryId?: DiscoveryId;
  readonly hallKey?: HallKey | "main";
}

export type NpcRigKind =
  | "sweeping_monk"
  | "pilgrim_lady"
  | "pilgrim_gentleman"
  | "abbot_master"
  | "player_scholar";

export type ResidentRole = "florist" | "scribe" | "keeper" | "gardener" | "pilgrim" | "guide" |
  "server" | "teaGuest" | "lotusArtist" | "bridgeArtist" | "printer" | "beadMaker" |
  "neighbour" | "flute" | "joiner";

export interface WorldNpcPlacement {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly rigKind: NpcRigKind;
  readonly role?: ResidentRole;
  readonly look?: Partial<AvatarPublicLook>;
  readonly face?: number;
  readonly task?: "prayer"|"greeting";
  readonly pace?: number;
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly tint?: number;
  readonly flipDefault?: boolean;
  readonly patrol?: readonly {
    readonly x: number;
    readonly z: number;
    readonly pauseSec: number;
    readonly bow?: boolean;
    readonly face?: number;
  }[];
  readonly ambientLines: readonly string[];
  readonly view?:import("../rituals/northernArts").NorthStudy;
  readonly destination?:readonly [number,number];
  readonly greeting: string;
  readonly loreLines: readonly string[];
  readonly rumorLine?: string;
  readonly actionLabel?: string;
  readonly actionKind?: "incense" | "fortune" | "keepsake" | "pond" | "stele" | "chant" | "focus" | "tea" | import("../rituals/northernArts").NorthStation;
}

export interface WorldCatPlacement {
  readonly id: CatId;
  readonly name: string;
  readonly coat: string;
  readonly coatKind: "calico" | "ginger" | "obsidian";
  readonly discoveryId: DiscoveryId;
  readonly x: number;
  readonly z: number;
  readonly companionSpot:readonly [number,number];
  readonly guideX: number;
  readonly guideZ: number;
  readonly tint?: number;
  readonly height: number;
  readonly lines: readonly string[];
  readonly secretHint: string;
}

export interface PrayerWheelDef {
  readonly index: number;
  readonly x: number;
  readonly z: number;
  readonly syllable: string;
}

// ============================================================================
// Pond, Koi, Fortune, Ranks, Chanting, Focus & Audio Types
// ============================================================================

export type KoiVariety = "kohaku" | "sanke" | "ogon" | "showa";

export interface KoiRecord {
  id: string;
  variety: KoiVariety;
  name: string;
  size: number;
  feedCount: number;
  birthdayDateKey: string;
  createdAtMs: number;
}

export interface FortuneRecord {
  id: string;
  hallKey: HallKey;
  lotId: string;
  lotNumber: string;
  grade: string;
  title: string;
  hexagramNumber: number;
  drawnAtMs: number;
}

export interface RankDef {
  readonly level: number;
  readonly title: string;
  readonly minMerit: number;
  readonly unlockSummary: string;
  readonly sealChar: string;
}

export interface FocusTimerRecord {
  durationMin: FocusDurationMin;
  startedAtMs: number;
  endsAtMs: number;
  label: string;
  kind: "incense" | "tea";
}

export interface FocusState {
  active: boolean;
  durationMin: FocusDurationMin;
  startedAtMs: number;
  endAtMs: number;
  remainingMs: number;
  progress: number;
  kind: "incense" | "tea";
  label: string;
}

export interface SutraVerse {
  readonly id: string;
  readonly title: string;
  readonly line: string;
  readonly pinyinHint: string;
  readonly source: string;
}

export interface ChantingState {
  active: boolean;
  joined: boolean;
  beatIndex: number;
  beatPhase: number;
  beatPeriodMs: number;
  toleranceMs: number;
  resonanceStreak: number;
  bestStreak: number;
  totalBeatsTapped: number;
  onBeatCount: number;
  bowlStrikes: number;
  currentVerse: SutraVerse;
  cushionIndex: number | null;
}

export interface ChantBeatInfo {
  beatIndex: number;
  onBeat: boolean;
  deltaMs: number;
  meritEarned: number;
  streak: number;
  instrument: "woodfish" | "bowl";
  verse: SutraVerse;
}

export interface AudioSettings {
  muted: boolean;
  master: number;
  ambience: number;
  music: number;
  chanting: number;
  sfx: number;
}

export interface AudioEngineState {
  unlocked: boolean;
  contextState: "uninitialized" | "suspended" | "running" | "closed" | "interrupted";
  muted: boolean;
  chantingActive: boolean;
  chantingGain: number;
  focusSoftened: boolean;
  settings: AudioSettings;
}

export interface UserSettings {
  atmosphereMode: AtmosphereMode;
  season: Season;
  weather: WeatherType;
  paper: OilPaper;
  umbrella: boolean;
  timeOfDay: TimeOfDay;
  quality: QualitySetting;
  reduceMotion: boolean;
  audio: AudioSettings;
}

// ============================================================================
// Co-Presence, Persistent World State & E2E Snapshot
// ============================================================================

export interface CoPresenceTraveler {
  id: string;
  source: "sim" | "broadcast";
  label: string;
  statusTag: string;
  x: number;
  z: number;
  yaw: number;
  action: AvatarAction;
  look: AvatarPublicLook;
  lastBlessingAtMs: number;
}

export interface SanctuaryWishRecord {
  id: string;
  text: string;
  style: "pink" | "gold" | "ivory" | "jade";
  createdAtMs: number;
  expiresAtMs: number;
  fulfilledAtMs: number | null;
  ascendedAtMs: number | null;
  fulfilledNote: string;
  zoneOrigin: ZoneId;
}

export interface SanctuaryWorldState {
  schemaVersion: number;
  createdAtMs: number;
  lastActiveAtMs: number;
  lastVisitDateKey: string;
  streak: number;
  merit: number;
  coins: number;
  visibleRegenMs: number;
  combo: number;
  bestCombo: number;
  currentZone: ZoneId;
  visitedZones: ZoneId[];
  discoveries: Partial<Record<DiscoveryId, number>>;
  talkedNpcs: string[];
  pettedCats: string[];
  litLamps: boolean[];
  incenseLitCount: number;
  incenseActiveUntilMs: number;
  sevenWheelsCount: number;
  bellRings: number;
  drumBeats: number;
  chantOnBeatTotal: number;
  chantBestStreak: number;
  steleRubProgress: number;
  steleCompletedCount: number;
  printBook?: import("../rituals/gardenPress").PrintBook;
  // One bit per vignette lit on the reverse of the teaching seat.
  hillLights?: number;
  cloudLight?: number;
  sharedWalks?: import("../data/promenades").Stroll[];
  vase?: import("../rituals/northernArts").Display;
  steleImpression?: import("../rituals/tactileRituals").SteleImpression;
  leavesScattered: number;
  teaBrewCount: number;
  lanternGame?:import("../rituals/nineLanterns").LanternGame;
  teaLeaves?: number[];
  echoScore?: number[];
  beadCount: number;
  beadRounds: number;
  beadMaterial: BeadMaterialId;
  blessingsSent: number;
  coPresenceMode: CoPresenceMode;
  studio: VisitorStudioState;
  todayFortunes: Partial<Record<HallKey, FortuneRecord>>;
  fortuneHistory: FortuneRecord[];
  koi: KoiRecord[];
  focus: FocusTimerRecord | null;
  settings: UserSettings;
  stats: {
    coinsThrown: number;
    bowlHits: number;
    wishesMade: number;
    wishesFulfilled: number;
    feedCount: number;
    skyLanterns: number;
    beadsTotal: number;
    greetingsSent: number;
    bowsSent: number;
  };
}

export interface SanctuarySnapshot {
  entered: boolean;
  zone: ZoneId;
  visitedZones: ZoneId[];
  inPondMode: boolean;
  playerWorldPos: { x: number; y: number; z: number };
  cameraState: { yaw: number; pitch: number; distance: number; detached: boolean };
  mainHallRoofOpacity: number;
  drawCalls: number;
  flatShadedMeshCount: number;
  fps: number;
  merit: number;
  coins: number;
  combo: number;
  discoveryCount: number;
  discoveries: string[];
  litLampsCount: number;
  incenseLitCount: number;
  incenseSmouldering: boolean;
  sevenWheelsCount: number;
  bellRings: number;
  drumBeats: number;
  chantOnBeatTotal: number;
  chant: ChantingState;
  bowlHits: number;
  steleRubProgress: number;
  leavesScattered: number;
  teaBrewCount: number;
  wishCount: number;
  koiCount: number;
  beadCount: number;
  beadRounds: number;
  beadMaterial: BeadMaterialId;
  blessingsSent: number;
  coPresenceMode: CoPresenceMode;
  peerCount: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  season: Season;
  equipped: VisitorStudioState["equipped"];
  focusActive: boolean;
  localStorageLength: number;
  unobstructedRatio: number;
}

// ============================================================================
// Visual Palette, Architectural Plaques & Spatial Constants
// ============================================================================

export const SWATCHES = {
  wallRed: "#B93D2C",
  tileAmber: "#E49E28",
  malachiteGreen: "#2F8B78",
  azuriteBlue: "#2A5B84",
  bluestone: "#B8B1A4",
  marbleWhite: "#F2ECE2",
  xuanPaper: "#F6EFE1",
  inkContour: "#241A14",
  creaseInk: "#2A1F18",
  giltGold: "#EFC555",
  cinnabarSeal: "#B22B22",
  obsidianBg: "#110E13",
  timberDark: "#5A3A27",
  bronzePatina: "#4D7263",
} as const;

export const ARCHITECTURAL_PLAQUES = {
  paifang: "寰海尊親",
  teaPavilion: "松風茶亭",
  zhaotaiGate: "昭泰門",
  drumTower: "鼓樓",
  bellTower: "鐘樓",
  yongheGate: "雍和門",
  mainHall: "雍和宮",
  mainHallBlessing: "福慧雙修",
  eastHall: "東配殿",
  westHall: "西配殿",
  tianjiPavilion: "天機閣",
  qimenAlcove: "奇門居",
  prayerWheelCorridor: "藏式鎏金轉經長廊",
  stelePavilion: "御碑亭",
  blessings: ["慈光普照", "福慧雙修", "萬善同歸"] as const,
} as const;

export const WORLD_BOUNDS = {
  minX: -48,
  maxX: 48,
  minZ: -178,
  maxZ: 60,
} as const;

export const TEMPLE_STATIONS = {
  halls: {
    career: {
      key: "career" as HallKey,
      theme: "事业",
      hallName: "东配殿",
      plaqueTitle: "东配殿",
      signLabel: "东配殿（求事业）",
      accent: "#2F6B56",
    },
    love: {
      key: "love" as HallKey,
      theme: "感情",
      hallName: "西配殿",
      plaqueTitle: "西配殿",
      signLabel: "西配殿（求感情）",
      accent: "#A4463D",
    },
    luck: {
      key: "luck" as HallKey,
      theme: "运势",
      hallName: "雍和宫大殿",
      plaqueTitle: "雍和宫",
      signLabel: "雍和宫大殿（求综合运势）",
      accent: "#9E7024",
    },
  },
} as const;
