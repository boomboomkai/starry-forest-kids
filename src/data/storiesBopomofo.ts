/**
 * 注音符號島全部 36 本繪本匯總（ㄆ–ㄦ，搭配 stories.ts 內的 ㄅ 共 37 本）
 */
import type { StoryBook } from '../types/game';
import { BOPOMOFO_STORIES_1 } from './storiesBopomofo1';
import { BOPOMOFO_STORIES_2 } from './storiesBopomofo2';

export const BOPOMOFO_STORIES: Record<string, StoryBook> = {
  ...BOPOMOFO_STORIES_1,
  ...BOPOMOFO_STORIES_2,
};
