import { describe, expect, it } from 'vitest';
import { ALL_LEARNING_ITEMS } from '../index';
import { collectStorySpeechTexts, getStoriesByIsland, getStoryByItemId, STORY_BOOKS } from '../stories';

const storyBooks = Object.values(STORY_BOOKS);
const sceneIds = [
  'sunny-park',
  'picnic-cup',
  'icecream-magic',
  'b-hug-ending',
  'starry-night',
  'ocean-breeze',
  'rainbow-garden',
  'train-meadow',
];

describe('互動繪本', () => {
  it('73 個學習項目各有一本繪本，繪本與學習項目的識別碼皆不重複', () => {
    expect(ALL_LEARNING_ITEMS).toHaveLength(73);
    expect(storyBooks).toHaveLength(73);

    const itemIds = storyBooks.map(({ itemId }) => itemId);
    expect(new Set(storyBooks.map(({ id }) => id)).size).toBe(storyBooks.length);
    expect(new Set(itemIds).size).toBe(storyBooks.length);
    expect(itemIds.sort()).toEqual(ALL_LEARNING_ITEMS.map(({ id }) => id).sort());
  });

  it.each([
    ['bopomofo', 37],
    ['alphabet', 26],
    ['numbers', 10],
  ] as const)('%s 島有 %i 本對應學習項目的繪本', (island, count) => {
    const stories = getStoriesByIsland(island);
    const expectedItemIds = ALL_LEARNING_ITEMS.filter((item) => item.island === island).map(({ id }) => id);

    expect(stories).toHaveLength(count);
    expect(stories.map(({ itemId }) => itemId).sort()).toEqual(expectedItemIds.sort());
  });

  it.each(ALL_LEARNING_ITEMS)('$id 可查到對應的繪本，且每頁內容符合規格', ({ id }) => {
    const story = getStoryByItemId(id);
    if (!story) throw new Error(`找不到學習項目 ${id} 的繪本`);

    expect(story.itemId).toBe(id);
    expect(storyBooks).toContain(story);

    if (id === 'bpmf-b') {
      expect(story).toMatchObject({ symbol: 'ㄅ', title: 'ㄅ！爸爸的冰淇淋野餐' });
      expect(story.pages).toHaveLength(4);
    } else {
      expect(story.pages.length).toBeGreaterThanOrEqual(3);
    }

    story.pages.forEach((page, index) => {
      const pageLabel = `第 ${index + 1} 頁`;
      expect(page.pageNumber, `${pageLabel}的頁碼`).toBe(index + 1);
      expect(sceneIds, `${pageLabel}的場景`).toContain(page.sceneId);
      expect(page.narration.trim(), `${pageLabel}的旁白`).not.toBe('');
      expect(page.interactionHint.trim(), `${pageLabel}的互動提示`).not.toBe('');
      expect(page.hotspots.length, `${pageLabel}的彩蛋數量`).toBeGreaterThanOrEqual(2);
      expect(new Set(page.hotspots.map(({ id }) => id)).size, `${pageLabel}的彩蛋識別碼`).toBe(
        page.hotspots.length,
      );

      for (const { id: hotspotId, x, y, label, speechText } of page.hotspots) {
        const hotspotLabel = `${pageLabel}彩蛋 ${hotspotId}`;
        expect(x, `${hotspotLabel}的 x 座標`).toBeGreaterThanOrEqual(15);
        expect(x, `${hotspotLabel}的 x 座標`).toBeLessThanOrEqual(85);
        expect(y, `${hotspotLabel}的 y 座標`).toBeGreaterThanOrEqual(15);
        expect(y, `${hotspotLabel}的 y 座標`).toBeLessThanOrEqual(85);
        expect(label.trim(), `${hotspotLabel}的標籤`).not.toBe('');
        expect(speechText.trim(), `${hotspotLabel}的台詞`).not.toBe('');
      }
    });
  });
});

describe('繪本語音清單', () => {
  it('收錄所有繪本的旁白與彩蛋台詞，且沒有重複或空白項目', () => {
    const texts = collectStorySpeechTexts();
    const expectedTexts = storyBooks.flatMap(({ pages }) =>
      pages.flatMap(({ narration, hotspots }) => [narration, ...hotspots.map(({ speechText }) => speechText)]),
    );

    // 以集合比對語音內容，允許清單順序變動。
    expect(new Set(texts)).toEqual(new Set(expectedTexts));
    const trimmedTexts = texts.map((line) => line.trim());
    expect(trimmedTexts).not.toContain('');
    expect(new Set(trimmedTexts).size).toBe(texts.length);
  });
});
