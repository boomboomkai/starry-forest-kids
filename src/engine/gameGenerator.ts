/**
 * 星星森林小樂園 — 動態隨機遊戲關卡生成器
 * 讓所有小遊戲（數字大冒險、泡泡找一找、配對小火車、記憶翻翻牌）每局都有高度隨機性與多元題型，
 * 透過近期題目簽章記憶避免連續重複，並以預錄短句組合確保 100% 有語音。
 */

import type { LearningItem, NumberChallenge } from '../types/game';

/** 隨機打亂陣列（Fisher-Yates） */
export function shuffleArray<T>(list: readonly T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const pickOne = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

const ZH_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const zhNum = (n: number) => ZH_NUM[n] ?? String(n);

interface FoodMeta {
  emoji: string;
  name: string;
  unit: string;
}

/** 全部皆已擁有對應水彩插畫的多元食材與小物品池 */
const FOODS: FoodMeta[] = [
  { emoji: '🍎', name: '蘋果', unit: '顆' },
  { emoji: '🍓', name: '草莓', unit: '顆' },
  { emoji: '🍇', name: '葡萄', unit: '顆' },
  { emoji: '🍌', name: '香蕉', unit: '根' },
  { emoji: '🥕', name: '紅蘿蔔', unit: '根' },
  { emoji: '🍊', name: '橘子', unit: '顆' },
  { emoji: '🐟', name: '小魚', unit: '條' },
  { emoji: '🍯', name: '蜂蜜', unit: '罐' },
  { emoji: '🌸', name: '小花', unit: '朵' },
  { emoji: '⭐', name: '星星', unit: '顆' },
];

const ANIMALS: { id: NumberChallenge['animal']; name: string }[] = [
  { id: 'bear', name: '小熊' },
  { id: 'bunny', name: '小兔子' },
  { id: 'fox', name: '小狐狸' },
  { id: 'owl', name: '貓頭鷹' },
];

/** 產生不重複的 3 個數字選項（必含正確答案，範圍 1..10） */
function makeNumberOptions(answer: number, maxVal = 10): number[] {
  const set = new Set<number>([answer]);
  const deltas = shuffleArray([-2, -1, 1, 2, -3, 3]);
  for (const d of deltas) {
    if (set.size >= 3) break;
    const cand = answer + d;
    if (cand >= 1 && cand <= maxVal) set.add(cand);
  }
  while (set.size < 3) {
    set.add(1 + Math.floor(Math.random() * maxVal));
  }
  return shuffleArray([...set]);
}

export interface DynamicNumberRoundResult {
  challenges: NumberChallenge[];
  signatures: string[];
}

/**
 * 動態產生一輪 5 題不重複的數字概念大冒險（每輪涵蓋全部 5 種多元題型！）
 * - count-feed（數一數餵食）
 * - compare-more（左右籃子比多少）
 * - simple-add（水果圖像加法）
 * - find-missing（小火車找缺少號碼）
 * - count-select（新題型：數一數有幾個並選數字）
 */
export function generateDynamicNumberRound(
  recentSignatures: ReadonlySet<string> = new Set(),
  roundSize = 5
): DynamicNumberRoundResult {
  const allTypes: NumberChallenge['type'][] = [
    'count-feed',
    'compare-more',
    'simple-add',
    'find-missing',
    'count-select',
  ];
  const types = shuffleArray(allTypes).slice(0, roundSize);
  const usedThisRound = new Set<string>();
  const usedFoods = new Set<string>();
  const challenges: NumberChallenge[] = [];
  const signatures: string[] = [];

  const pickFreshFood = (): FoodMeta => {
    const fresh = FOODS.filter((f) => !usedFoods.has(f.emoji));
    const chosen = fresh.length > 0 ? pickOne(fresh) : pickOne(FOODS);
    usedFoods.add(chosen.emoji);
    return chosen;
  };

  types.forEach((type, idx) => {
    let challenge: NumberChallenge | null = null;
    let sig = '';

    for (let attempt = 0; attempt < 20; attempt++) {
      const food = attempt === 0 ? pickFreshFood() : pickOne(FOODS);
      const animal = pickOne(ANIMALS);

      if (type === 'count-feed') {
        const target = 1 + Math.floor(Math.random() * 6); // 1~6
        sig = `feed-${target}-${food.emoji}`;
        challenge = {
          id: `dyn-num-feed-${idx}-${target}`,
          type,
          prompt: `${animal.name}想吃 ${target} ${food.unit}${food.name}！`,
          speechPrompt: `請餵小動物吃${zhNum(target)}個點心！`,
          speechParts: ['請餵小動物', zhNum(target), '個'],
          emoji: food.emoji,
          targetNumber: target,
          options: makeNumberOptions(target, 7),
          animal: animal.id,
        };
      } else if (type === 'compare-more') {
        const a = 1 + Math.floor(Math.random() * 6);
        let b = 1 + Math.floor(Math.random() * 6);
        while (b === a) b = 1 + Math.floor(Math.random() * 6);
        const maxVal = Math.max(a, b);
        sig = `cmp-${a}-${b}-${food.emoji}`;
        challenge = {
          id: `dyn-num-cmp-${idx}-${a}-${b}`,
          type,
          prompt: `哪一邊的${food.name}比較多？`,
          speechPrompt: '哪一邊比較多呢？點一下比較多的籃子！',
          speechParts: ['哪一邊比較多呢？點一下比較多的籃子！'],
          emoji: food.emoji,
          targetNumber: maxVal,
          leftCount: a,
          rightCount: b,
          options: [a, b],
          animal: animal.id,
        };
      } else if (type === 'simple-add') {
        const left = 1 + Math.floor(Math.random() * 4); // 1~4
        const right = 1 + Math.floor(Math.random() * Math.min(4, 7 - left)); // sum <= 7
        const sum = left + right;
        sig = `add-${left}-${right}-${food.emoji}`;
        challenge = {
          id: `dyn-num-add-${idx}-${left}-${right}`,
          type,
          prompt: `${left} ${food.unit}加上 ${right} ${food.unit}${food.name}，合起來有幾個？`,
          speechPrompt: '合起來有幾個呢？點點看一起數！',
          speechParts: ['合起來有幾個呢？點點看一起數！'],
          emoji: food.emoji,
          targetNumber: sum,
          leftCount: left,
          rightCount: right,
          options: makeNumberOptions(sum, 8),
          animal: animal.id,
        };
      } else if (type === 'find-missing') {
        const mid = 2 + Math.floor(Math.random() * 8); // 2~9
        sig = `miss-${mid}`;
        challenge = {
          id: `dyn-num-miss-${idx}-${mid}`,
          type,
          prompt: `小火車 ${mid - 1}、？、${mid + 1}，中間少了哪一個數字？`,
          speechPrompt: '小火車中間少了哪一個數字呢？',
          speechParts: ['小火車中間少了哪一個數字呢？'],
          emoji: '🚂',
          targetNumber: mid,
          leftCount: mid - 1,
          rightCount: mid + 1,
          options: makeNumberOptions(mid, 10),
          animal: animal.id,
        };
      } else {
        // 全新題型：count-select（點一點數一數，選出正確數字）
        const count = 1 + Math.floor(Math.random() * 7); // 1~7
        sig = `cnt-${count}-${food.emoji}`;
        challenge = {
          id: `dyn-num-cnt-${idx}-${count}`,
          type: 'count-select',
          prompt: `數一數，畫面上有幾${food.unit}${food.name}？`,
          speechPrompt: '數一數，一共有幾個呢？點出正確的數字！',
          speechParts: ['數一數，一共有幾個呢？點出正確的數字！'],
          emoji: food.emoji,
          targetNumber: count,
          options: makeNumberOptions(count, 9),
          animal: animal.id,
        };
      }

      if (!usedThisRound.has(sig) && (!recentSignatures.has(sig) || attempt >= 12)) {
        break;
      }
    }

    if (challenge) {
      usedThisRound.add(sig);
      signatures.push(sig);
      challenges.push(challenge);
    }
  });

  return { challenges, signatures };
}

/** 泡泡找一找的隨機題目（混合「聽發音找泡泡」與「聽詞彙找首音泡泡」） */
export interface BubbleQuestion {
  target: LearningItem;
  mode: 'symbol' | 'example';
  exampleIndex: number;
  choices: LearningItem[];
}

export function generateDynamicBubbleRound(
  pool: readonly LearningItem[],
  recentIds: ReadonlySet<string> = new Set(),
  roundSize = 5
): BubbleQuestion[] {
  if (pool.length === 0) return [];
  const fresh = shuffleArray(pool.filter((it) => !recentIds.has(it.id)));
  const fallback = shuffleArray(pool.filter((it) => recentIds.has(it.id)));
  const targets = [...fresh, ...fallback].slice(0, Math.min(roundSize, pool.length));

  return targets.map((target, idx) => {
    const hasExamples = target.examples.length > 0 && target.island !== 'numbers';
    // 每輪隨機穿插「聽詞彙找開頭符號」模式（約 40% 機率，讓關卡更有變化）
    const mode: 'symbol' | 'example' = hasExamples && (idx % 2 === 1 || Math.random() < 0.35) ? 'example' : 'symbol';
    const exampleIndex = hasExamples ? Math.floor(Math.random() * target.examples.length) : 0;
    const bubbleCount = Math.min(pool.length, idx >= 3 ? 5 : 4);
    const distractors = shuffleArray(pool.filter((it) => it.id !== target.id)).slice(0, bubbleCount - 1);
    return {
      target,
      mode,
      exampleIndex,
      choices: shuffleArray([target, ...distractors]),
    };
  });
}

/** 配對小火車的隨機題目（隨機雙向：看符號找水彩圖 / 看水彩圖找符號） */
export interface TrainQuestion {
  target: LearningItem;
  direction: 'symbol-to-word' | 'word-to-symbol';
  exampleIndex: number;
  choices: { item: LearningItem; exampleIndex: number }[];
}

export function generateDynamicTrainRound(
  pool: readonly LearningItem[],
  recentIds: ReadonlySet<string> = new Set(),
  roundSize = 5
): TrainQuestion[] {
  const valid = pool.filter((it) => it.examples.length > 0);
  if (valid.length === 0) return [];
  const fresh = shuffleArray(valid.filter((it) => !recentIds.has(it.id)));
  const fallback = shuffleArray(valid.filter((it) => recentIds.has(it.id)));
  const targets = [...fresh, ...fallback].slice(0, Math.min(roundSize, valid.length));

  return targets.map((target, idx) => {
    // 隨機交替正向（看符號選圖片）與反向（看圖片選符號）
    const direction: 'symbol-to-word' | 'word-to-symbol' =
      idx % 2 === 1 ? 'word-to-symbol' : 'symbol-to-word';
    const exampleIndex = Math.floor(Math.random() * target.examples.length);
    const distractors = shuffleArray(valid.filter((it) => it.id !== target.id))
      .slice(0, 2)
      .map((item) => ({ item, exampleIndex: Math.floor(Math.random() * item.examples.length) }));
    return {
      target,
      direction,
      exampleIndex,
      choices: shuffleArray([{ item: target, exampleIndex }, ...distractors]),
    };
  });
}

/** 記憶翻翻牌的隨機牌組（從 73 項目中依島嶼隨機抽出 3 或 4 組「符號 ↔ 水彩例詞圖」） */
export interface MemoryCardData {
  uid: string;
  pairId: string;
  kind: 'symbol' | 'image';
  item: LearningItem;
  exampleIndex: number;
}

export function generateMemoryDeck(
  pool: readonly LearningItem[],
  pairCount = 4,
  recentIds: ReadonlySet<string> = new Set()
): MemoryCardData[] {
  const valid = pool.filter((it) => it.examples.length > 0);
  const fresh = shuffleArray(valid.filter((it) => !recentIds.has(it.id)));
  const fallback = shuffleArray(valid.filter((it) => recentIds.has(it.id)));
  const chosen = [...fresh, ...fallback].slice(0, Math.min(pairCount, valid.length));

  const cards: MemoryCardData[] = [];
  for (const item of chosen) {
    const exampleIndex = Math.floor(Math.random() * item.examples.length);
    cards.push({ uid: `${item.id}-sym`, pairId: item.id, kind: 'symbol', item, exampleIndex });
    cards.push({ uid: `${item.id}-img`, pairId: item.id, kind: 'image', item, exampleIndex });
  }
  return shuffleArray(cards);
}

/** 收集動態遊戲引擎新增的語音短句，供語音補錄腳本自動生成 MP3 */
export const GAME_GENERATOR_SPEECH_TEXTS: string[] = [
  '請餵小動物',
  '哪一邊比較多呢？點一下比較多的籃子！',
  '合起來有幾個呢？點點看一起數！',
  '小火車中間少了哪一個數字呢？',
  '數一數，一共有幾個呢？點出正確的數字！',
  '哪一個泡泡是這個詞的開頭呢？',
  '看一看這張圖，找出對的符號車廂！',
  '翻開兩張卡片，幫符號找到好朋友！',
  '配對成功！你好棒！',
  '再翻翻看別張卡片喔！',
];
