/**
 * 星星森林小樂園 — 課綱資料統一出口
 * 集中匯出三座島的學習項目、數字應用題與貼紙圖鑑，並提供查詢小工具
 */

import type { IslandId, LearningItem } from '../types/game';
import { BOPOMOFO_DATA } from './bopomofo';
import { ALPHABET_DATA } from './alphabet';
import { NUMBERS_DATA, NUMBER_CHALLENGES } from './numbers';
import { STICKERS_DATA } from './stickers';

export { BOPOMOFO_DATA, ALPHABET_DATA, NUMBERS_DATA, NUMBER_CHALLENGES, STICKERS_DATA };

/** 全部學習項目（注音 → 字母 → 數字） */
export const ALL_LEARNING_ITEMS: LearningItem[] = [
  ...BOPOMOFO_DATA,
  ...ALPHABET_DATA,
  ...NUMBERS_DATA,
];

// 各島資料對照表
const ISLAND_DATA: Record<IslandId, LearningItem[]> = {
  bopomofo: BOPOMOFO_DATA,
  alphabet: ALPHABET_DATA,
  numbers: NUMBERS_DATA,
};

// 以 id 建立索引，加速查詢
const ITEM_INDEX: Map<string, LearningItem> = new Map(
  ALL_LEARNING_ITEMS.map((item) => [item.id, item])
);

/** 取得指定島嶼的所有學習項目 */
export function getItemsByIsland(island: IslandId): LearningItem[] {
  return ISLAND_DATA[island] ?? [];
}

/** 依 id 取得學習項目，找不到時回傳 undefined */
export function getItemById(id: string): LearningItem | undefined {
  return ITEM_INDEX.get(id);
}
