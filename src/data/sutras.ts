import type { SutraVerse } from "../types/sanctuary";

export const SUTRA_VERSES: readonly SutraVerse[] = [
  {
    id: "heart-1",
    title: "般若波罗蜜多心经",
    line: "观自在菩萨，行深般若波罗蜜多时",
    pinyinHint: "guān zì zài pú sà · xíng shēn bō rě bō luó mì duō shí",
    source: "《心经》",
  },
  {
    id: "heart-2",
    title: "般若波罗蜜多心经",
    line: "照见五蕴皆空，度一切苦厄",
    pinyinHint: "zhào jiàn wǔ yùn jiē kōng · dù yī qiè kǔ è",
    source: "《心经》",
  },
  {
    id: "amitabha-1",
    title: "净土念佛号",
    line: "南无阿弥陀佛",
    pinyinHint: "ná mó ā mí tuó fó",
    source: "净土早晚课",
  },
  {
    id: "merit-dedication",
    title: "回向偈",
    line: "愿以此功德，庄严佛净土",
    pinyinHint: "yuàn yǐ cǐ gōng dé · zhuāng yán fó jìng tǔ",
    source: "《普贤行愿品》",
  },
  {
    id: "mani-mantra",
    title: "六字大明咒",
    line: "嗡嘛呢叭咪吽",
    pinyinHint: "ōng ma nī bēi měi hōng",
    source: "藏传格鲁派课诵",
  },
  {
    id: "merit-2",
    title: "回向偈",
    line: "上报四重恩，下济三途苦",
    pinyinHint: "shàng bào sì chóng ēn · xià jì sān tú kǔ",
    source: "《普贤行愿品》",
  },
  {
    id: "heart-3",
    title: "般若波罗蜜多心经",
    line: "心无挂碍，无挂碍故，无有恐怖",
    pinyinHint: "xīn wú guà ài · wú guà ài gù · wú yǒu kǒng bù",
    source: "《心经》",
  },
  {
    id: "diamond-1",
    title: "金刚经四句偈",
    line: "应无所住而生其心",
    pinyinHint: "yīng wú suǒ zhù ér shēng qí xīn",
    source: "《金刚经》",
  },
] as const;

export function getSutraVerseForBeat(beatIndex: number): SutraVerse {
  const phraseIdx = Math.floor(Math.max(0, beatIndex) / 4) % SUTRA_VERSES.length;
  return SUTRA_VERSES[phraseIdx];
}
