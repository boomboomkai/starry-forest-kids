/**
 * 星星森林小樂園 — 應用程式主殼
 * 由 Claude 負責：以簡單的畫面狀態機串起地圖、島嶼、學習卡、描紅、三種應用小遊戲、貼紙簿與家長設定。
 * - 首次使用者互動時啟動音效引擎（瀏覽器自動播放政策要求）
 * - 依目前所在島嶼切換背景音樂與背景場景
 */

import { useCallback, useEffect, useState } from 'react';
import type { IslandId, LearningItem, StoryBook } from './types/game';
import { GameProgressProvider } from './store/gameStore';
import { NUMBER_CHALLENGES, getItemsByIsland } from './data';
import { getStoryByItemId } from './data/stories';
import { soundEngine } from './audio/soundEngine';
import { speechEngine } from './engine/speechEngine';
import { FloatingScenery } from './components/animations/FloatingScenery';
import { HomeMap } from './components/HomeMap';
import { IslandHub } from './components/IslandHub';
import { LearnCard } from './components/LearnCard';
import { TracePracticeView } from './components/TracePracticeView';
import { StoryBookPlayer } from './components/StoryBookPlayer';
import { StickerBook } from './components/StickerBook';
import { ParentModal } from './components/ParentModal';
import { BubblePopGame } from './components/games/BubblePopGame';
import { NumberApplyGame } from './components/games/NumberApplyGame';
import { MatchTrainGame } from './components/games/MatchTrainGame';

/** 畫面狀態 */
type View =
  | { name: 'home' }
  | { name: 'island'; island: IslandId }
  | { name: 'learn'; item: LearningItem }
  | { name: 'trace'; item: LearningItem }
  | { name: 'story'; item: LearningItem; story: StoryBook }
  | { name: 'bubble'; island: IslandId; group?: number }
  | { name: 'apply'; island: IslandId; group?: number }
  | { name: 'stickers' };

/** 取得畫面所屬的島嶼（決定背景場景；繪本畫面的背景音樂另外切換為故事音樂盒） */
function islandOfView(view: View): IslandId | null {
  switch (view.name) {
    case 'island':
    case 'bubble':
    case 'apply':
      return view.island;
    case 'learn':
    case 'trace':
    case 'story':
      return view.item.island;
    default:
      return null;
  }
}

/** 找出同一座島的前一個／下一個學習項目 */
function neighborItemsOf(item: LearningItem): { prev?: LearningItem; next?: LearningItem } {
  const list = getItemsByIsland(item.island);
  const idx = list.findIndex((it) => it.id === item.id);
  return {
    prev: idx > 0 ? list[idx - 1] : undefined,
    next: idx >= 0 ? list[idx + 1] : undefined,
  };
}

/** 依選取群組優先挑選遊戲題目池（若該組不足 5 項則補齊同島項目） */
function pickItemsForGroup(island: IslandId, group?: number): LearningItem[] {
  const all = getItemsByIsland(island);
  if (!group) return all;
  const inGroup = all.filter((it) => it.group === group);
  if (inGroup.length >= 5) return inGroup;
  const extras = all.filter((it) => it.group !== group).slice(0, 6 - inGroup.length);
  return [...inGroup, ...extras];
}

function AppContent() {
  const [view, setView] = useState<View>({ name: 'home' });
  const [parentOpen, setParentOpen] = useState(false);
  const [audioReady, setAudioReady] = useState(false);

  const theme: 'home' | IslandId = islandOfView(view) ?? 'home';

  // 首次使用者互動時啟動音效引擎
  useEffect(() => {
    if (audioReady) return;
    const unlock = () => {
      soundEngine.init();
      setAudioReady(true);
    };
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, unlock, { once: true, passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, unlock));
  }, [audioReady]);

  // 依所在島嶼切換背景音樂；繪本畫面改播溫柔的故事音樂盒
  const bgmTheme: 'home' | 'story' | IslandId = view.name === 'story' ? 'story' : theme;
  useEffect(() => {
    if (audioReady) soundEngine.startBgm(bgmTheme);
  }, [audioReady, bgmTheme]);

  // 換畫面時停止上一頁的朗讀並捲回頂端
  const go = useCallback((next: View) => {
    speechEngine.stop();
    setView(next);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  }, []);

  const goHome = useCallback(() => go({ name: 'home' }), [go]);
  const goIsland = useCallback((island: IslandId) => go({ name: 'island', island }), [go]);

  const renderView = () => {
    switch (view.name) {
      case 'home':
        return (
          <HomeMap
            onSelectIsland={goIsland}
            onOpenStickers={() => go({ name: 'stickers' })}
            onOpenSettings={() => setParentOpen(true)}
          />
        );

      case 'island':
        return (
          <IslandHub
            island={view.island}
            onBack={goHome}
            onSelectItem={(item, mode) => go({ name: mode, item })}
            onStartBubbleGame={(group) => go({ name: 'bubble', island: view.island, group })}
            onStartApplyGame={(group) => go({ name: 'apply', island: view.island, group })}
          />
        );

      case 'learn': {
        const { prev, next } = neighborItemsOf(view.item);
        // 只有準備好專屬繪本的項目才顯示「聽繪本故事」按鈕
        const story = getStoryByItemId(view.item.id);
        return (
          <LearnCard
            key={view.item.id}
            item={view.item}
            onBack={() => goIsland(view.item.island)}
            onGoTrace={() => go({ name: 'trace', item: view.item })}
            onPrev={prev ? () => go({ name: 'learn', item: prev }) : undefined}
            onNext={next ? () => go({ name: 'learn', item: next }) : undefined}
            onOpenStory={story ? () => go({ name: 'story', item: view.item, story }) : undefined}
          />
        );
      }

      case 'story':
        return (
          <StoryBookPlayer
            key={view.story.id}
            story={view.story}
            onBack={() => go({ name: 'learn', item: view.item })}
            onGoTrace={() => go({ name: 'trace', item: view.item })}
          />
        );

      case 'trace': {
        const { next } = neighborItemsOf(view.item);
        return (
          <TracePracticeView
            key={view.item.id}
            item={view.item}
            onBack={() => goIsland(view.item.island)}
            onGoLearn={() => go({ name: 'learn', item: view.item })}
            onNext={next ? () => go({ name: 'trace', item: next }) : undefined}
          />
        );
      }

      case 'bubble':
        return (
          <BubblePopGame
            key={`${view.island}-${view.group ?? 'all'}`}
            island={view.island}
            items={pickItemsForGroup(view.island, view.group)}
            onBack={() => goIsland(view.island)}
          />
        );

      case 'apply':
        // 數字島玩數字大冒險，注音／字母島玩配對小火車
        return view.island === 'numbers' ? (
          <NumberApplyGame challenges={NUMBER_CHALLENGES} onBack={() => goIsland('numbers')} />
        ) : (
          <MatchTrainGame
            key={`${view.island}-${view.group ?? 'all'}`}
            island={view.island}
            items={pickItemsForGroup(view.island, view.group)}
            onBack={() => goIsland(view.island)}
          />
        );

      case 'stickers':
        return <StickerBook onBack={goHome} />;
    }
  };

  return (
    <div className="relative min-h-screen select-none">
      <FloatingScenery variant={theme} />
      {renderView()}
      <ParentModal isOpen={parentOpen} onClose={() => setParentOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <GameProgressProvider>
      <AppContent />
    </GameProgressProvider>
  );
}
