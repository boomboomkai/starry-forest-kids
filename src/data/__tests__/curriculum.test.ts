import { describe, expect, it } from 'vitest';
import {
  ALL_LEARNING_ITEMS,
  ALPHABET_DATA,
  BOPOMOFO_DATA,
  NUMBER_CHALLENGES,
  NUMBERS_DATA,
  STICKERS_DATA,
} from '../index';

describe('注音課綱', () => {
  it('完整收錄 37 個不重複的注音符號', () => {
    const expected = [...'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ'];
    expect(BOPOMOFO_DATA.map(({ symbol }) => symbol).sort()).toEqual(expected.sort());
  });

  it('分組涵蓋第 1 至第 6 組', () => {
    expect(new Set(BOPOMOFO_DATA.map(({ group }) => group))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
  });
});

describe('英文字母課綱', () => {
  it('完整收錄 A 至 Z 共 26 個不重複的字母', () => {
    expect(ALPHABET_DATA.map(({ symbol }) => symbol).sort()).toEqual([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
  });

  it.each(ALPHABET_DATA)('$symbol 有大寫和小寫筆畫', ({ strokes, secondaryStrokes }) => {
    expect(strokes.length).toBeGreaterThan(0);
    expect(secondaryStrokes?.length).toBeGreaterThan(0);
  });
});

describe('數字課綱', () => {
  it('完整收錄 1 至 10', () => {
    const expected = Array.from({ length: 10 }, (_, index) => String(index + 1));
    expect(NUMBERS_DATA.map(({ symbol }) => symbol).sort()).toEqual(expected.sort());
  });

  it('至少有 16 題數字挑戰', () => {
    expect(NUMBER_CHALLENGES.length).toBeGreaterThanOrEqual(16);
  });

  it.each(NUMBER_CHALLENGES)('$id 的選項包含目標數字', ({ options, targetNumber }) => {
    expect(options).toContain(targetNumber);
  });
});

describe('貼紙', () => {
  it('至少有 18 張貼紙且識別碼不重複', () => {
    const ids = STICKERS_DATA.map(({ id }) => id);
    expect(ids.length).toBeGreaterThanOrEqual(18);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('所有學習項目', () => {
  it('彙整注音、英文字母及數字的全部項目', () => {
    expect(ALL_LEARNING_ITEMS).toEqual([...BOPOMOFO_DATA, ...ALPHABET_DATA, ...NUMBERS_DATA]);
  });

  it.each(ALL_LEARNING_ITEMS)('$id 的每個筆畫至少有兩點且座標嚴格介於 0 與 100', (item) => {
    expect(item.strokes.length).toBeGreaterThan(0);
    const strokes = [...item.strokes, ...(item.secondaryStrokes ?? [])];
    for (const [strokeIndex, { points }] of strokes.entries()) {
      const strokeLabel = `第 ${strokeIndex + 1} 個筆畫`;
      expect(points.length, strokeLabel).toBeGreaterThanOrEqual(2);

      for (const [pointIndex, { x, y }] of points.entries()) {
        const pointLabel = `${strokeLabel}的第 ${pointIndex + 1} 個點`;
        expect(x, `${pointLabel}的 x 座標`).toBeGreaterThan(0);
        expect(x, `${pointLabel}的 x 座標`).toBeLessThan(100);
        expect(y, `${pointLabel}的 y 座標`).toBeGreaterThan(0);
        expect(y, `${pointLabel}的 y 座標`).toBeLessThan(100);
      }
    }
  });

  it.each(ALL_LEARNING_ITEMS)('$id 至少有兩個範例', ({ examples }) => {
    expect(examples.length).toBeGreaterThanOrEqual(2);
  });
});
