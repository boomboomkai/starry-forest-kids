import { describe, expect, it } from 'vitest';
import { collectStorySpeechTexts, getStoryByItemId, STORY_BOOKS } from '../stories';

describe('ㄅ！爸爸的冰淇淋野餐', () => {
  const story = getStoryByItemId('bpmf-b');

  it('依學習項目識別碼取得正確的四頁繪本', () => {
    expect(story).toMatchObject({
      itemId: 'bpmf-b',
      symbol: 'ㄅ',
      title: 'ㄅ！爸爸的冰淇淋野餐',
    });
    expect(story?.pages).toHaveLength(4);
  });

  it('頁碼依序為 1 至 4，每頁都有旁白、互動提示和至少兩個彩蛋', () => {
    expect(story?.pages.map(({ pageNumber }) => pageNumber)).toEqual([1, 2, 3, 4]);

    // 去除首尾空白後再檢查，避免只有空白的文字通過測試。
    for (const page of story?.pages ?? []) {
      const label = `第 ${page.pageNumber} 頁`;
      expect(page.narration.trim(), `${label}的旁白`).not.toBe('');
      expect(page.interactionHint.trim(), `${label}的互動提示`).not.toBe('');
      expect(page.hotspots.length, `${label}的彩蛋數量`).toBeGreaterThanOrEqual(2);
    }
  });

  it('每個彩蛋的座標嚴格介於 15 與 85，且同頁識別碼不重複', () => {
    expect(story?.pages).toHaveLength(4);

    for (const { pageNumber, hotspots } of story?.pages ?? []) {
      // 每頁各自檢查識別碼，座標的兩個邊界值都不納入安全區。
      expect(new Set(hotspots.map(({ id }) => id)).size, `第 ${pageNumber} 頁`).toBe(hotspots.length);

      for (const { id, x, y } of hotspots) {
        const label = `第 ${pageNumber} 頁彩蛋 ${id}`;
        expect(x, `${label}的 x 座標`).toBeGreaterThan(15);
        expect(x, `${label}的 x 座標`).toBeLessThan(85);
        expect(y, `${label}的 y 座標`).toBeGreaterThan(15);
        expect(y, `${label}的 y 座標`).toBeLessThan(85);
      }
    }
  });
});

describe('繪本語音清單', () => {
  it('收錄所有繪本的旁白與彩蛋台詞，且沒有重複或空白項目', () => {
    const texts = collectStorySpeechTexts();
    const expectedTexts = Object.values(STORY_BOOKS).flatMap(({ pages }) =>
      pages.flatMap(({ narration, hotspots }) => [narration, ...hotspots.map(({ speechText }) => speechText)]),
    );

    // 比對內容集合，不限制語音清單的排列方式。
    expect(new Set(texts)).toEqual(new Set(expectedTexts));
    const trimmedTexts = texts.map((line) => line.trim());
    expect(trimmedTexts).not.toContain('');
    expect(new Set(trimmedTexts).size).toBe(texts.length);
  });
});
