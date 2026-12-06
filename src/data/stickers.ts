/**
 * 星星森林小樂園 — 貼紙獎勵圖鑑
 * 由 Claude 負責：18 張可愛動物與成就貼紙
 *
 * 實際解鎖判定邏輯位於 src/store/gameStore.ts（依貼紙 id 對應條件），
 * 此處的 unlockRequirement 為顯示給小朋友與家長看的文字說明。
 */

import type { StickerItem } from '../types/game';

export const STICKERS_DATA: StickerItem[] = [
  // ───────── 注音島（5 張）─────────
  {
    id: 'stk-bpmf-first',
    name: '注音小貓咪',
    emoji: '🐱',
    category: 'bopomofo',
    description: '喵～你認識了第一個注音符號！',
    unlockRequirement: '認識 1 個注音符號',
  },
  {
    id: 'stk-bpmf-learn10',
    name: '愛唱歌的小鳥',
    emoji: '🐦',
    category: 'bopomofo',
    description: '啾啾啾，你已經會唸好多注音了！',
    unlockRequirement: '認識 10 個注音符號',
  },
  {
    id: 'stk-bpmf-trace10',
    name: '畫畫小松鼠',
    emoji: '🐿️',
    category: 'bopomofo',
    description: '小松鼠拿著畫筆，誇你寫得好漂亮！',
    unlockRequirement: '完成 10 個注音描紅',
  },
  {
    id: 'stk-bpmf-apply10',
    name: '泡泡小金魚',
    emoji: '🐠',
    category: 'bopomofo',
    description: '咕嚕咕嚕，你是注音遊戲高手！',
    unlockRequirement: '在注音遊戲中通關 10 個符號',
  },
  {
    id: 'stk-bpmf-all',
    name: '注音小熊貓',
    emoji: '🐼',
    category: 'bopomofo',
    description: '哇！所有注音符號你都認識了！',
    unlockRequirement: '認識全部注音符號',
  },

  // ───────── 字母島（5 張）─────────
  {
    id: 'stk-abc-first',
    name: 'Hello 小狗狗',
    emoji: '🐶',
    category: 'alphabet',
    description: '汪汪！Hello！你認識了第一個英文字母！',
    unlockRequirement: '認識 1 個英文字母',
  },
  {
    id: 'stk-abc-learn10',
    name: '跳跳小青蛙',
    emoji: '🐸',
    category: 'alphabet',
    description: '呱呱！你已經會唸 10 個字母囉！',
    unlockRequirement: '認識 10 個英文字母',
  },
  {
    id: 'stk-abc-trace10',
    name: '彩色小蝴蝶',
    emoji: '🦋',
    category: 'alphabet',
    description: '小蝴蝶跟著你的筆尖跳舞！',
    unlockRequirement: '完成 10 個英文字母描紅',
  },
  {
    id: 'stk-abc-apply10',
    name: '字母小火車',
    emoji: '🚂',
    category: 'alphabet',
    description: '嘟嘟！字母列車開動囉！',
    unlockRequirement: '在字母遊戲中通關 10 個字母',
  },
  {
    id: 'stk-abc-all',
    name: 'ABC 小獅子',
    emoji: '🦁',
    category: 'alphabet',
    description: '吼～26 個字母你全部都認識了！',
    unlockRequirement: '認識全部英文字母',
  },

  // ───────── 數字島（5 張）─────────
  {
    id: 'stk-num-first',
    name: '數數小兔子',
    emoji: '🐰',
    category: 'numbers',
    description: '蹦蹦跳！你認識了第一個數字！',
    unlockRequirement: '認識 1 個數字',
  },
  {
    id: 'stk-num-group1',
    name: '小樹林刺蝟',
    emoji: '🦔',
    category: 'numbers',
    description: '1、2、3、4，你全部都會了！',
    unlockRequirement: '認識數字 1 到 4',
  },
  {
    id: 'stk-num-trace5',
    name: '彩筆小企鵝',
    emoji: '🐧',
    category: 'numbers',
    description: '搖搖擺擺，你寫數字寫得好棒！',
    unlockRequirement: '完成 5 個數字描紅',
  },
  {
    id: 'stk-num-apply5',
    name: '貪吃小熊',
    emoji: '🐻',
    category: 'numbers',
    description: '謝謝你餵我吃好多東西，肚子飽飽！',
    unlockRequirement: '完成 5 題數字應用遊戲',
  },
  {
    id: 'stk-num-all',
    name: '星空小貓頭鷹',
    emoji: '🦉',
    category: 'numbers',
    description: '咕咕！1 到 10 你全部都認識了！',
    unlockRequirement: '認識數字 1 到 10',
  },

  // ───────── 特別成就（3 張）─────────
  {
    id: 'stk-star-10',
    name: '閃亮小星星',
    emoji: '🌟',
    category: 'special',
    description: '你收集了 10 顆星星，好亮喔！',
    unlockRequirement: '累積 10 顆星星',
  },
  {
    id: 'stk-explorer',
    name: '三島小探險家',
    emoji: '🗺️',
    category: 'special',
    description: '注音島、字母島、數字島，你都去玩過了！',
    unlockRequirement: '在三座島都至少認識 1 個項目',
  },
  {
    id: 'stk-star-50',
    name: '彩虹獨角獸',
    emoji: '🦄',
    category: 'special',
    description: '50 顆星星！你是星星森林的大明星！',
    unlockRequirement: '累積 50 顆星星',
  },
];
