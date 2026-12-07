/**
 * 星星森林小樂園 — 互動繪本資料
 * 由 Claude 負責：每個學習項目可擁有一本專屬互動繪本（嚴格遵守 StoryBook / StoryPage / StoryHotspot 契約）。
 * 本檔保留第一本手工示範繪本 'bpmf-b'，並合併 storiesBopomofo（注音）與
 * storiesAlphabetNumbers（字母、數字）的繪本，統一由此匯出給全站使用。
 *
 * 彩蛋座標守則：x 介於 22..78、y 介於 30..72，同一頁的彩蛋左右至少相隔 28，
 * 高低交錯擺放，確保手機窄螢幕上圓形角色卡不會互相重疊。
 */

import type { IslandId, StoryBook } from '../types/game';
import { getItemById, getItemsByIsland } from './index';
import { BOPOMOFO_STORIES } from './storiesBopomofo';
import { ALPHABET_STORIES, NUMBER_STORIES } from './storiesAlphabetNumbers';

/** 第一本手工示範繪本（已有完整預錄語音，合併時優先保留） */
const HANDCRAFTED_STORIES: Record<string, StoryBook> = {
  'bpmf-b': {
    id: 'bpmf-b',
    itemId: 'bpmf-b',
    symbol: 'ㄅ',
    title: 'ㄅ！爸爸的冰淇淋野餐',
    subtitle: '跟著爸爸和小熊波波，一起找找ㄅ的聲音',
    accentColor: '#FF8FA3',
    pages: [
      {
        pageNumber: 1,
        sceneId: 'sunny-park',
        title: '公園的好天氣',
        narration: '太陽公公笑咪咪，爸爸牽著寶寶的小手，帶著小熊波波，一起到公園野餐去！',
        interactionHint: '點點太陽、爸爸和蝴蝶，聽聽他們說什麼！',
        highlightWords: ['爸爸', '寶寶', '波波'],
        hotspots: [
          {
            id: 'p1-sun',
            visualKey: 'sun',
            x: 22,
            y: 46,
            label: '太陽公公',
            speechText: '太陽公公暖呼呼，照得大家笑哈哈！',
          },
          {
            id: 'p1-dad',
            visualKey: 'dad',
            x: 50,
            y: 60,
            label: '爸爸',
            speechText: '爸爸說：寶貝，我們出發囉！',
          },
          {
            id: 'p1-butterfly',
            visualKey: 'butterfly',
            x: 78,
            y: 48,
            label: '小蝴蝶',
            speechText: '蝴蝶拍拍翅膀，飛呀飛，跟著我們去野餐！',
          },
        ],
      },
      {
        pageNumber: 2,
        sceneId: 'picnic-cup',
        title: '杯子乾杯',
        narration: '鋪好野餐墊，爸爸拿出小杯子，倒滿冰冰涼涼的果汁。乾杯！ㄅ、ㄅ、ㄅ，杯子的ㄅ！',
        interactionHint: '點點杯子，跟爸爸和波波一起乾杯！',
        highlightWords: ['爸爸', '杯子', '冰冰', 'ㄅ'],
        hotspots: [
          {
            id: 'p2-cup',
            visualKey: 'cup',
            x: 22,
            y: 60,
            label: '杯子',
            speechText: '杯子碰杯子，叮叮叮，乾杯！',
          },
          {
            id: 'p2-dad',
            visualKey: 'dad',
            x: 50,
            y: 44,
            label: '爸爸',
            speechText: '爸爸說：慢慢喝，不要灑出來喔！',
          },
          {
            id: 'p2-bear',
            visualKey: 'bear',
            x: 78,
            y: 60,
            label: '小熊波波',
            speechText: '小熊波波說：我也要喝一杯！',
          },
        ],
      },
      {
        pageNumber: 3,
        sceneId: 'icecream-magic',
        title: '冰淇淋魔法',
        narration: '爸爸變魔法！一、二、三，變出白白胖胖的冰淇淋。舔一口，冰冰的，甜甜的，好好吃！',
        interactionHint: '點點冰淇淋，看看誰也想吃一口？',
        highlightWords: ['爸爸', '白白', '冰淇淋', '冰冰'],
        hotspots: [
          {
            id: 'p3-bear',
            visualKey: 'bear',
            x: 22,
            y: 60,
            label: '小熊波波',
            speechText: '小熊波波舔舔嘴巴：我要草莓口味的！',
          },
          {
            id: 'p3-icecream',
            visualKey: 'icecream',
            x: 50,
            y: 46,
            label: '冰淇淋',
            speechText: '冰淇淋冰冰涼涼，舔一口，哇，好甜喔！',
          },
          {
            id: 'p3-butterfly',
            visualKey: 'butterfly',
            x: 78,
            y: 58,
            label: '小蝴蝶',
            speechText: '蝴蝶也聞到香香甜甜的味道囉！',
          },
        ],
      },
      {
        pageNumber: 4,
        sceneId: 'b-hug-ending',
        title: 'ㄅ的大抱抱',
        narration: '吃飽飽，爸爸張開手臂，給寶寶一個大大的抱抱。爸爸、杯子、冰淇淋，都有ㄅ的聲音喔！',
        interactionHint: '點點魔法ㄅ，大聲跟著唸：ㄅ、ㄅ、ㄅ！',
        highlightWords: ['爸爸', '寶寶', '抱抱', '飽飽', '杯子', '冰淇淋', 'ㄅ'],
        hotspots: [
          {
            id: 'p4-dad',
            visualKey: 'dad',
            x: 22,
            y: 60,
            label: '爸爸抱抱',
            // 沿用學習卡小口訣（已有預錄語音）
            speechText: 'ㄅㄅㄅ，爸爸張開手臂抱抱你，暖暖的好舒服！',
          },
          {
            id: 'p4-b',
            visualKey: 'bopomofo-b',
            x: 50,
            y: 46,
            label: '魔法ㄅ',
            speechText: 'ㄅ、ㄅ、ㄅ，跟我一起唸，ㄅ！',
          },
          {
            id: 'p4-bear',
            visualKey: 'bear',
            x: 78,
            y: 60,
            label: '小熊波波',
            speechText: '小熊波波說：下次再一起野餐，掰掰！',
          },
        ],
      },
    ],
  },
};

/**
 * 合併全部繪本（以繪本 id 為鍵值）。
 * 同一個學習項目只保留一本：手工示範繪本優先，其餘依注音 → 字母 → 數字的順序收錄。
 */
function mergeStoryBooks(...sources: Record<string, StoryBook>[]): Record<string, StoryBook> {
  const merged: Record<string, StoryBook> = {};
  const usedItemIds = new Set<string>();
  for (const source of sources) {
    for (const story of Object.values(source)) {
      if (usedItemIds.has(story.itemId) || merged[story.id]) continue;
      usedItemIds.add(story.itemId);
      merged[story.id] = story;
    }
  }
  return merged;
}

/** 全部繪本（注音 + 字母 + 數字） */
export const STORY_BOOKS: Record<string, StoryBook> = mergeStoryBooks(
  HANDCRAFTED_STORIES,
  BOPOMOFO_STORIES,
  ALPHABET_STORIES,
  NUMBER_STORIES,
);

// 以學習項目 id 建立索引，加速查詢
const STORY_BY_ITEM_ID: Map<string, StoryBook> = new Map(
  Object.values(STORY_BOOKS).map((story) => [story.itemId, story]),
);

/** 依學習項目 id 找出專屬繪本，沒有時回傳 undefined */
export function getStoryByItemId(id: string): StoryBook | undefined {
  return STORY_BY_ITEM_ID.get(id);
}

/** 取得指定島嶼的全部繪本（依課綱學習順序排列，只收錄找得到學習項目的繪本） */
export function getStoriesByIsland(island: IslandId): StoryBook[] {
  const order = new Map(getItemsByIsland(island).map((item, index) => [item.id, index]));
  return Object.values(STORY_BOOKS)
    .filter((story) => getItemById(story.itemId)?.island === island)
    .sort((a, b) => (order.get(a.itemId) ?? 0) - (order.get(b.itemId) ?? 0));
}

/**
 * 收集全部繪本會朗讀到的台詞（旁白 + 彩蛋台詞，已去除重複）。
 * 語音引擎只播放預錄的 Neural MP3，新增繪本後請用這份清單補錄語音並更新 audioManifest。
 */
export function collectStorySpeechTexts(): string[] {
  const texts = new Set<string>();
  Object.values(STORY_BOOKS).forEach((story) => {
    story.pages.forEach((page) => {
      texts.add(page.narration);
      page.hotspots.forEach((spot) => texts.add(spot.speechText));
    });
  });
  return [...texts];
}
