import { HALL_VERSES, WUXING_META, type FortuneVerse } from "../data/fortuneLots";
import { TRIGRAM_META, type KingWenHexagram } from "../data/hexagrams";
import { TEMPLE_STATIONS, type HallKey } from "../types/sanctuary";

export { WUXING_META, TRIGRAM_META, HALL_VERSES };
export type { FortuneVerse, KingWenHexagram };

export interface FortuneHallMeta {
  key: HallKey;
  theme: string;
  hallName: string;
  plaqueTitle: string;
  signLabel: string;
  accent: string;
}

export interface FortuneTicket {
  hallKey: HallKey;
  theme: string;
  verse: FortuneVerse;
}

export interface FortuneState {
  ticket: FortuneTicket | null;
}

export const FORTUNE_CREDIT = "雍和拾音 · 三十六首原创签诗" as const;

export type DrawPromptResult =
  | {
      mode: "offerDraw";
      hallKey: HallKey;
      heading: string;
      prompt: string;
      replaceWarning: string | null;
    }
  | {
      mode: "showTicket";
      hallKey: HallKey;
      heading: string;
      ticket: FortuneTicket;
      caption: string;
      poemText: string;
      credit: typeof FORTUNE_CREDIT;
      hint: string;
    };

export type ReadFortuneResult =
  | {
      status: "empty";
      heading: "解签";
      message: string;
    }
  | {
      status: "wrongHall";
      heading: "解签";
      drawnHallKey: HallKey;
      message: string;
    }
  | {
      status: "matched";
      heading: "解签";
      hallKey: HallKey;
      ticket: FortuneTicket;
      caption: string;
      poemText: string;
      credit: typeof FORTUNE_CREDIT;
      reflectionHeading: string;
      reading: string;
    };

export const FORTUNE_HALLS: Record<HallKey, FortuneHallMeta> = {
  career: {
    key: TEMPLE_STATIONS.halls.career.key,
    theme: TEMPLE_STATIONS.halls.career.theme,
    hallName: TEMPLE_STATIONS.halls.career.hallName,
    plaqueTitle: TEMPLE_STATIONS.halls.career.plaqueTitle,
    signLabel: TEMPLE_STATIONS.halls.career.signLabel,
    accent: TEMPLE_STATIONS.halls.career.accent,
  },
  love: {
    key: TEMPLE_STATIONS.halls.love.key,
    theme: TEMPLE_STATIONS.halls.love.theme,
    hallName: TEMPLE_STATIONS.halls.love.hallName,
    plaqueTitle: TEMPLE_STATIONS.halls.love.plaqueTitle,
    signLabel: TEMPLE_STATIONS.halls.love.signLabel,
    accent: TEMPLE_STATIONS.halls.love.accent,
  },
  luck: {
    key: TEMPLE_STATIONS.halls.luck.key,
    theme: TEMPLE_STATIONS.halls.luck.theme,
    hallName: TEMPLE_STATIONS.halls.luck.hallName,
    plaqueTitle: TEMPLE_STATIONS.halls.luck.plaqueTitle,
    signLabel: TEMPLE_STATIONS.halls.luck.signLabel,
    accent: TEMPLE_STATIONS.halls.luck.accent,
  },
};

export function createFortuneState(): FortuneState {
  return { ticket: null };
}

export function formatTicketCaption(ticket: FortuneTicket): string {
  return `${ticket.verse.number} · ${ticket.verse.grade} · ${ticket.verse.name} · ${ticket.theme}`;
}

export function openDrawPrompt(
  state: FortuneState,
  hallKey: HallKey,
): DrawPromptResult {
  const meta = FORTUNE_HALLS[hallKey];
  if (state.ticket && state.ticket.hallKey === hallKey) {
    return {
      mode: "showTicket",
      hallKey,
      heading: "手中的签",
      ticket: state.ticket,
      caption: formatTicketCaption(state.ticket),
      poemText: state.ticket.verse.poem.join("\n"),
      credit: FORTUNE_CREDIT,
      hint: "请携此黄绫灵签，移步本殿解签桌（或请驻殿师父）详参周易卦象与五行化解。",
    };
  }
  return {
    mode: "offerDraw",
    hallKey,
    heading: `${meta.hallName} · 求签`,
    prompt: `眼前这筒是${meta.theme}签（共 ${HALL_VERSES[hallKey].length} 支竹签，各有一首诗和一段故事）。`,
    replaceWarning: state.ticket ? "抽下新签，会换下手中这支签。" : null,
  };
}

export function drawFortuneTicket(
  _state: FortuneState,
  hallKey: HallKey,
  randomIndex?: () => number,
): { state: FortuneState; ticket: FortuneTicket } {
  const meta = FORTUNE_HALLS[hallKey];
  const pool = HALL_VERSES[hallKey];
  const raw = randomIndex
    ? randomIndex()
    : globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  const index = Number.isFinite(raw)
    ? ((Math.trunc(raw) % pool.length) + pool.length) % pool.length
    : 0;
  const verse = pool[index];
  const ticket: FortuneTicket = {
    hallKey,
    theme: meta.theme,
    verse,
  };
  return {
    state: { ticket },
    ticket,
  };
}

export function readFortuneTicket(
  state: FortuneState,
  hallKey: HallKey,
): ReadFortuneResult {
  if (!state.ticket) {
    return {
      status: "empty",
      heading: "解签",
      message: "你手中还没有签。先到这间殿里的签筒抽一支，再带来解读。",
    };
  }

  if (state.ticket.hallKey !== hallKey) {
    const drawnHall = FORTUNE_HALLS[state.ticket.hallKey];
    return {
      status: "wrongHall",
      heading: "解签",
      drawnHallKey: state.ticket.hallKey,
      message: `你手中是${state.ticket.theme}签。请带着它去${drawnHall.hallName}的解签桌。`,
    };
  }

  return {
    status: "matched",
    heading: "解签",
    hallKey,
    ticket: state.ticket,
    caption: formatTicketCaption(state.ticket),
    poemText: state.ticket.verse.poem.join("\n"),
    credit: FORTUNE_CREDIT,
    reflectionHeading: `古籍解意 · ${state.ticket.theme}`,
    reading: state.ticket.verse.reading,
  };
}
