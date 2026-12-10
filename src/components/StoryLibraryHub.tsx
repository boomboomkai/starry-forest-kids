/**
 * 星星森林小樂園 — 繪本故事書屋
 * 由 Claude 負責：集中展示三座島的全部互動繪本，以繪本封面卡片（水彩插畫＋符號徽章＋書名）排列，
 * 點一本就直接進入聽故事；已讀過的繪本顯示已讀星星徽章，並可一鍵連續播放整座島的故事。
 */

import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import type { IslandId, LearningItem, StoryBook } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { getItemById } from '../data';
import { getStoriesByIsland } from '../data/stories';
import { ExampleVisual } from './ExampleVisual';
import { HubShell, ISLAND_ORDER, ISLAND_THEME, IslandTabs } from './HubShell';
import { UiIcon } from './UiIcon';

interface StoryLibraryHubProps {
  onBack: () => void;
  onSelectStory: (item: LearningItem, story: StoryBook) => void;
  /** 一進來要顯示哪座島的書櫃（從故事返回時回到原本的頁籤） */
  initialIsland?: IslandId;
  /** 連續播放整座島的全部故事（睡前／坐車模式）；有傳入才顯示按鈕 */
  onPlayAllStories?: (island: IslandId) => void;
}

const TAB_LABEL: Record<IslandId, string> = {
  bopomofo: '注音故事',
  alphabet: '字母故事',
  numbers: '數字故事',
};

interface ShelfBook {
  story: StoryBook;
  item: LearningItem;
}

export const StoryLibraryHub: React.FC<StoryLibraryHubProps> = ({
  onBack,
  onSelectStory,
  initialIsland = 'bopomofo',
  onPlayAllStories,
}) => {
  const { progress } = useGameProgress();
  const [island, setIsland] = useState<IslandId>(initialIsland);
  /** 已讀過的繪本（封面右上角顯示已讀星星徽章） */
  const readSet = useMemo(() => new Set(progress.readStoryIds), [progress.readStoryIds]);

  /** 三座島的書櫃（只收錄找得到對應學習項目的繪本） */
  const shelves = useMemo(() => {
    const result = {} as Record<IslandId, ShelfBook[]>;
    for (const id of ISLAND_ORDER) {
      result[id] = getStoriesByIsland(id).flatMap((story) => {
        const item = getItemById(story.itemId);
        return item ? [{ story, item }] : [];
      });
    }
    return result;
  }, []);

  const labels = useMemo(() => {
    const result = {} as Record<IslandId, { label: string; sub: string }>;
    for (const id of ISLAND_ORDER) result[id] = { label: TAB_LABEL[id], sub: `${shelves[id].length} 本` };
    return result;
  }, [shelves]);

  const books = shelves[island];
  const theme = ISLAND_THEME[island];

  const handleBack = () => {
    soundEngine.playClick();
    speechEngine.stop();
    onBack();
  };

  const handleTab = (next: IslandId) => {
    soundEngine.playClick();
    setIsland(next);
  };

  const handleBook = ({ item, story }: ShelfBook) => {
    soundEngine.init();
    soundEngine.playPageTurn();
    onSelectStory(item, story);
  };

  const handlePlayAll = () => {
    if (!onPlayAllStories) return;
    soundEngine.init();
    soundEngine.playPageTurn();
    onPlayAllStories(island);
  };

  return (
    <HubShell
      title="繪本故事書屋"
      subtitle="選一本喜歡的書，聽故事囉！"
      iconWord="書本"
      iconEmoji="📖"
      color="#E0731B"
      background="linear-gradient(180deg, #FFEBD2 0%, #FFF9EC 55%)"
      onBack={handleBack}
    >
      <IslandTabs active={island} labels={labels} onChange={handleTab} />

      {/* 連續播放：睡前／坐車時一本接一本自動聽完整座島的故事 */}
      {onPlayAllStories && books.length > 0 && (
        <button
          type="button"
          onClick={handlePlayAll}
          aria-label={`連續播放全部${TAB_LABEL[island]}（睡前／坐車模式）`}
          className="btn-candy flex min-h-14 w-full items-center justify-center gap-2 rounded-full border-4 border-white px-5 py-2 text-base font-black text-white shadow-md sm:min-h-16 sm:gap-3 sm:text-xl"
          style={{ background: 'linear-gradient(90deg, #8E9BFF 0%, #B388FF 55%, #FF9EC7 100%)' }}
        >
          <UiIcon name="moon" className="h-7 w-7 sm:h-8 sm:w-8" />
          <span className="min-w-0">連續播放全部故事（睡前／坐車模式）</span>
          <Play className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" fill="currentColor" aria-hidden="true" />
        </button>
      )}

      {books.length > 0 ? (
        <section key={island} className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5 xl:grid-cols-5">
          {books.map((book, idx) => {
            const { item, story } = book;
            const isRead = readSet.has(story.id);
            return (
              <div
                key={story.id}
                className="animate-pop-in"
                style={{ animationDelay: `${Math.min(idx, 12) * 0.04}s`, opacity: 0 }}
              >
                <button
                  type="button"
                  onClick={() => handleBook(book)}
                  aria-label={`聽故事：${story.title}${isRead ? '（已讀）' : ''}`}
                  className="storybook-card btn-candy relative flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] text-left sm:rounded-[2rem]"
                  style={{ borderColor: theme.soft }}
                >
                  {/* 封面：水彩插畫 */}
                  <div
                    className="relative flex aspect-[4/3] w-full items-center justify-center"
                    style={{ background: `linear-gradient(160deg, ${story.accentColor}55 0%, ${theme.soft} 100%)` }}
                  >
                    <ExampleVisual
                      word={item.examples[0]?.word}
                      emoji={item.emoji}
                      alt={story.title}
                      sizeClass="h-20 w-20 sm:h-32 sm:w-32"
                      emojiClass="text-6xl sm:text-8xl"
                      className="shadow-md"
                    />
                    {/* 符號徽章 */}
                    <span
                      className="absolute left-2 top-2 flex h-10 min-w-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full border-4 border-white px-1.5 text-xl font-extrabold leading-none text-white shadow-md sm:h-14 sm:min-w-14 sm:text-3xl"
                      style={{ backgroundColor: item.color }}
                    >
                      {story.symbol}
                    </span>
                    {/* 已讀星星徽章 */}
                    {isRead && (
                      <span className="absolute right-2 top-2 flex items-center gap-0.5 whitespace-nowrap rounded-full border-3 border-white bg-[#FFF3C4] py-0.5 pl-1 pr-2 text-xs font-black text-[#C97A00] shadow-md sm:gap-1 sm:pr-2.5 sm:text-sm">
                        <UiIcon name="star" className="h-5 w-5 sm:h-6 sm:w-6" />
                        已讀
                      </span>
                    )}
                    <UiIcon name="book" className="absolute bottom-1.5 right-2 h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  {/* 書名 */}
                  <div className="flex flex-1 flex-col gap-0.5 px-3 py-2.5 sm:px-4 sm:py-3">
                    <h2 className="line-clamp-2 text-base font-extrabold leading-snug text-[#5A4030] sm:text-xl">
                      {story.title}
                    </h2>
                    <p className="hidden truncate text-sm font-bold text-[#B9A089] sm:block">{story.subtitle}</p>
                  </div>
                </button>
              </div>
            );
          })}
        </section>
      ) : (
        <div className="storybook-card rounded-[2rem] p-8 text-center text-xl font-bold text-[#8A6A4F] sm:text-2xl">
          {theme.name}故事還在準備中，等等再來聽喔！ <UiIcon name="sprout" className="h-6 w-6" />
        </div>
      )}
    </HubShell>
  );
};

export default StoryLibraryHub;
