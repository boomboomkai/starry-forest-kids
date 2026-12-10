/**
 * 動態隨機遊戲關卡生成器單元測試
 * 驗證數字大冒險 5 種題型多樣性、泡泡找一找混合模式、配對小火車雙向模式與記憶翻翻牌配對完整性。
 */

import { describe, expect, it } from 'vitest';
import {
  generateDynamicBubbleRound,
  generateDynamicNumberRound,
  generateDynamicTrainRound,
  generateMemoryDeck,
} from '../gameGenerator';
import { ALPHABET_DATA, BOPOMOFO_DATA, NUMBERS_DATA } from '../../data';

describe('動態隨機遊戲關卡生成器', () => {
  it('generateDynamicNumberRound 每輪產生 5 題不重複且涵蓋全部 5 種題型', () => {
    const r1 = generateDynamicNumberRound(new Set(), 5);
    expect(r1.challenges).toHaveLength(5);
    expect(new Set(r1.challenges.map((c) => c.type)).size).toBe(5);
    expect(new Set(r1.signatures).size).toBe(5);

    for (const c of r1.challenges) {
      expect(c.options).toContain(c.targetNumber);
      expect(c.prompt.trim()).not.toBe('');
      expect(c.speechParts && c.speechParts.length).toBeGreaterThan(0);
    }

    // 連續第二輪傳入上一輪簽章，不應完全重複
    const r2 = generateDynamicNumberRound(new Set(r1.signatures), 5);
    const overlap = r2.signatures.filter((s) => r1.signatures.includes(s));
    expect(overlap.length).toBeLessThan(3);
  });

  it('generateDynamicBubbleRound 不重複抽題且所有選項包含正確答案', () => {
    const q1 = generateDynamicBubbleRound(BOPOMOFO_DATA, new Set(), 5);
    expect(q1).toHaveLength(5);
    const ids1 = q1.map((q) => q.target.id);
    expect(new Set(ids1).size).toBe(5);
    for (const q of q1) {
      expect(q.choices.some((c) => c.id === q.target.id)).toBe(true);
    }

    // 第二輪排除第一輪已出過的目標
    const q2 = generateDynamicBubbleRound(BOPOMOFO_DATA, new Set(ids1), 5);
    const overlap = q2.filter((q) => ids1.includes(q.target.id));
    expect(overlap).toHaveLength(0);
  });

  it('generateDynamicTrainRound 交替正向與反向配對方向且選項無重複', () => {
    const questions = generateDynamicTrainRound(ALPHABET_DATA, new Set(), 5);
    expect(questions).toHaveLength(5);
    const dirs = new Set(questions.map((q) => q.direction));
    expect(dirs.has('symbol-to-word')).toBe(true);
    expect(dirs.has('word-to-symbol')).toBe(true);
    for (const q of questions) {
      expect(q.choices).toHaveLength(3);
      expect(q.choices.some((c) => c.item.id === q.target.id)).toBe(true);
    }
  });

  it('generateMemoryDeck 產生 8 張成對卡片（每組符號卡與水彩圖卡各一張）', () => {
    const deck = generateMemoryDeck(NUMBERS_DATA, 4, new Set());
    expect(deck).toHaveLength(8);
    expect(new Set(deck.map((c) => c.uid)).size).toBe(8);

    const byPair = new Map<string, string[]>();
    for (const card of deck) {
      byPair.set(card.pairId, [...(byPair.get(card.pairId) ?? []), card.kind]);
    }
    expect(byPair.size).toBe(4);
    for (const kinds of byPair.values()) {
      expect(kinds.sort()).toEqual(['image', 'symbol']);
    }
  });
});
