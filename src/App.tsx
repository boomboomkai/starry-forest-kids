/**
 * 星星森林小樂園 — 應用程式主殼
 * 由 Claude 負責：以簡單的畫面狀態機串起地圖、島嶼、學習卡、描紅、三種應用小遊戲、貼紙簿與家長設定，
 * 以及首頁三個快速入口專區（繪本故事書屋、練習寫寫看、歡樂遊樂場）。
 * - 首次使用者互動時啟動音效引擎（瀏覽器自動播放政策要求）
 * - 依目前所在島嶼切換背景音樂與背景場景
 */

import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type { IslandId, LearningItem, StoryBook } from './types/game';
import { GameProgressProvider, useGameProgress } from './store/gameStore';
import { NUMBER_CHALLENGES, getItemById, getItemsByIsland } from './data';
import { getStoriesByIsland, getStoryByItemId } from './data/stories';
import { soundEngine } from './audio/soundEngine';
import { speechEngine } from './engine/speechEngine';
import { FloatingScenery } from './components/animations/FloatingScenery';
import { HomeMap } from './components/HomeMap';
import { IslandHub } from './components/IslandHub';
import { LearnCard } from './components/LearnCard';
import { EyeRestOverlay } from './components/EyeRestOverlay';

// 次要畫面採延遲載入，大幅縮小首頁初次載入的 JS 體積
const TracePracticeView = lazy(() => import('./components/TracePracticeView'));
const StoryBookPlayer = lazy(() => import('./components/StoryBookPlayer'));
const StickerBook = lazy(() => import('./components/StickerBook'));
const StoryLibraryHub = lazy(() => import('./components/StoryLibraryHub'));
const TraceHub = lazy(() => import('./components/TraceHub'));
const GameArcadeHub = lazy(() => import('./components/GameArcadeHub'));
const ParentModal = lazy(() => import('./components/ParentModal'));
const BubblePopGame = lazy(() => import('./components/games/BubblePopGame'));
const NumberApplyGame = lazy(() => import('./components/games/NumberApplyGame'));
const MatchTrainGame = lazy(() => import('./components/games/MatchTrainGame'));
const MemoryMatchGame = lazy(() => import('./components/games/MemoryMatchGame'));
const PhonicsBlender = lazy(() => import('./components/PhonicsBlender'));

/** 從哪個專區進來的（返回時回到該專區；未設定代表走一般的島嶼流程） */
type HubOrigin = 'story-hub' | 'trace-hub' | 'game-hub';

/** 畫面狀態 */
type View =
  | { name: 'home' }
  | { name: 'island'; island: IslandId }
  | { name: 'learn'; item: LearningItem }
  | { name: 'trace'; item: LearningItem; origin?: 'story-hub' | 'trace-hub' }
  | { name: 'story'; item: LearningItem; story: StoryBook; origin?: 'story-hub'; autoPlayChain?: boolean }
  | { name: 'bubble'; island: IslandId; group?: number; origin?: 'game-hub'; customItems?: LearningItem[] }
  | { name: 'apply'; island: IslandId; group?: number; origin?: 'game-hub' }
  | { name: 'memory'; island: IslandId; origin?: 'game-hub' }
  | { name: 'blender' }
  | { name: 'stickers' }
  | { name: 'story-hub'; island?: IslandId }
  | { name: 'trace-hub'; island?: IslandId }
  | { name: 'game-hub' };

/** 取得畫面所屬的島嶼（決定背景場景；繪本畫面的背景音樂另外切換為故事音樂盒） */
function islandOfView(view: View): IslandId | null {
  switch (view.name) {
    case 'island':
    case 'bubble':
    case 'apply':
    case 'memory':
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
  const { progress } = useGameProgress();
  const themeMode = progress.settings.themeMode;
  const eyeRestMinutes = progress.settings.eyeRestMinutes;
  const [view, setView] = useState<View>({ name: 'home' });
  const [parentOpen, setParentOpen] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [eyeRestVisible, setEyeRestVisible] = useState(false);
  const [eyeTimerEpoch, setEyeTimerEpoch] = useState(0);

  // 護眼定時提醒（依家長設定 15 / 20 / 30 分鐘觸發）
  useEffect(() => {
    if (!eyeRestMinutes || eyeRestVisible) return;
    const timer = window.setTimeout(() => {
      setEyeRestVisible(true);
    }, eyeRestMinutes * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [eyeRestMinutes, eyeRestVisible, eyeTimerEpoch]);

  const theme: 'home' | IslandId = islandOfView(view) ?? 'home';

  // 同步深色／淺色背景主題到 <html> 與行動裝置瀏覽器工具列主題色
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = themeMode;
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', themeMode === 'dark' ? '#181D38' : '#FFF9EC');
      }
    }
  }, [themeMode]);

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

  /** 返回：從專區進來的回到該專區（並停在原本那座島的頁籤），否則回到島嶼大廳 */
  const goBackFrom = useCallback(
    (origin: HubOrigin | undefined, island: IslandId) => {
      if (origin === 'game-hub') go({ name: 'game-hub' });
      else if (origin) go({ name: origin, island });
      else goIsland(island);
    },
    [go, goIsland],
  );

  const renderView = () => {
    switch (view.name) {
      case 'home':
        return (
          <HomeMap
            onSelectIsland={goIsland}
            onOpenStickers={() => go({ name: 'stickers' })}
            onOpenSettings={() => setParentOpen(true)}
            onOpenStories={() => go({ name: 'story-hub' })}
            onOpenTrace={() => go({ name: 'trace-hub' })}
            onOpenGames={() => go({ name: 'game-hub' })}
            onOpenBlender={() => go({ name: 'blender' })}
            onStartReview={() => {
              const reviewItems = progress.reviewIds
                .map((id) => getItemById(id))
                .filter((it): it is LearningItem => Boolean(it));
              if (reviewItems.length > 0) {
                const firstIsland = reviewItems[0].island;
                const extras = getItemsByIsland(firstIsland).filter(
                  (it) => !reviewItems.some((r) => r.id === it.id)
                );
                const pool = [...reviewItems, ...extras].slice(0, Math.max(5, reviewItems.length));
                go({ name: 'bubble', island: firstIsland, customItems: pool });
              }
            }}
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

      case 'story': {
        const islandStories = getStoriesByIsland(view.item.island);
        const curIdx = islandStories.findIndex((s) => s.id === view.story.id);
        const nextStoryObj =
          curIdx >= 0 && curIdx + 1 < islandStories.length ? islandStories[curIdx + 1] : undefined;
        const nextItemObj = nextStoryObj ? getItemById(nextStoryObj.itemId) : undefined;
        return (
          <StoryBookPlayer
            key={view.story.id}
            story={view.story}
            autoPlayChain={view.autoPlayChain}
            onNextStory={
              nextStoryObj && nextItemObj
                ? () =>
                    go({
                      name: 'story',
                      item: nextItemObj,
                      story: nextStoryObj,
                      origin: view.origin,
                      autoPlayChain: view.autoPlayChain,
                    })
                : undefined
            }
            onBack={() =>
              view.origin
                ? go({ name: 'story-hub', island: view.item.island })
                : go({ name: 'learn', item: view.item })
            }
            onGoTrace={() => go({ name: 'trace', item: view.item, origin: view.origin })}
          />
        );
      }

      case 'trace': {
        const { next } = neighborItemsOf(view.item);
        return (
          <TracePracticeView
            key={view.item.id}
            item={view.item}
            onBack={() => goBackFrom(view.origin, view.item.island)}
            onGoLearn={() => go({ name: 'learn', item: view.item })}
            onNext={next ? () => go({ name: 'trace', item: next, origin: view.origin }) : undefined}
          />
        );
      }

      case 'bubble':
        return (
          <BubblePopGame
            key={`${view.island}-${view.group ?? 'all'}-${view.customItems ? 'review' : 'std'}`}
            island={view.island}
            items={view.customItems ?? pickItemsForGroup(view.island, view.group)}
            onBack={() => (view.customItems ? goHome() : goBackFrom(view.origin, view.island))}
          />
        );

      case 'apply':
        // 數字島玩數字大冒險，注音／字母島玩配對小火車
        return view.island === 'numbers' ? (
          <NumberApplyGame challenges={NUMBER_CHALLENGES} onBack={() => goBackFrom(view.origin, 'numbers')} />
        ) : (
          <MatchTrainGame
            key={`${view.island}-${view.group ?? 'all'}`}
            island={view.island}
            items={pickItemsForGroup(view.island, view.group)}
            onBack={() => goBackFrom(view.origin, view.island)}
          />
        );

      case 'memory':
        return (
          <MemoryMatchGame
            key={`memory-${view.island}`}
            island={view.island}
            items={getItemsByIsland(view.island)}
            onBack={() => goBackFrom(view.origin, view.island)}
          />
        );

      case 'blender':
        return <PhonicsBlender onBack={goHome} />;

      case 'stickers':
        return <StickerBook onBack={goHome} />;

      case 'story-hub':
        return (
          <StoryLibraryHub
            initialIsland={view.island}
            onBack={goHome}
            onSelectStory={(item, story) => go({ name: 'story', item, story, origin: 'story-hub' })}
            onPlayAllStories={(island) => {
              const list = getStoriesByIsland(island);
              const first = list[0];
              const firstItem = first ? getItemById(first.itemId) : undefined;
              if (first && firstItem) {
                go({
                  name: 'story',
                  item: firstItem,
                  story: first,
                  origin: 'story-hub',
                  autoPlayChain: true,
                });
              }
            }}
          />
        );

      case 'trace-hub':
        return (
          <TraceHub
            initialIsland={view.island}
            onBack={goHome}
            onSelectItem={(item) => go({ name: 'trace', item, origin: 'trace-hub' })}
          />
        );

      case 'game-hub':
        return (
          <GameArcadeHub
            onBack={goHome}
            onStartBubble={(island) => go({ name: 'bubble', island, origin: 'game-hub' })}
            onStartApply={(island) => go({ name: 'apply', island, origin: 'game-hub' })}
            onStartMemory={(island) => go({ name: 'memory', island, origin: 'game-hub' })}
            onStartBlender={() => go({ name: 'blender' })}
          />
        );
    }
  };

  return (
    <div className="relative min-h-screen select-none">
      <FloatingScenery variant={theme} themeMode={themeMode} />
      <Suspense
        fallback={
          <div className="flex min-h-[100dvh] items-center justify-center">
            <div className="storybook-card animate-pop-in rounded-full px-6 py-3 text-lg font-extrabold text-[#6B4A1E]">
              小樂園準備中…
            </div>
          </div>
        }
      >
        {renderView()}
        {parentOpen && <ParentModal isOpen={parentOpen} onClose={() => setParentOpen(false)} />}
        <EyeRestOverlay
          visible={eyeRestVisible}
          minutes={eyeRestMinutes}
          speechRate={progress.settings.speechRate}
          onContinue={() => {
            setEyeRestVisible(false);
            setEyeTimerEpoch((n) => n + 1);
          }}
        />
      </Suspense>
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
