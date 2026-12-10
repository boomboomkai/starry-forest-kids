/**
 * 星星森林小樂園 — 互動繪本播放器
 * 由 Claude 負責：整合 Antigravity 的 StorySceneStage 動畫舞台，
 * 自動朗讀每頁旁白、高亮學習關鍵字、點彩蛋聽台詞，讀完整本送 2 顆星星、記錄已讀並歡呼。
 * 連播模式（autoPlayChain）下自動播完最後一頁會停留 2 秒，再自動接聽下一本。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import type { StoryBook, StoryHotspot } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { StorySceneStage } from './animations/StorySceneStage';
import { CelebrationOverlay } from './animations/CelebrationOverlay';
import { UiIcon } from './UiIcon';

interface StoryBookPlayerProps {
  story: StoryBook;
  onBack: () => void;
  onGoTrace?: () => void;
  /** 接聽下一本繪本（連播模式自動呼叫；手動模式可在慶祝畫面點擊） */
  onNextStory?: () => void;
  /** 連播模式：預設自動播放，播完最後一頁停留 2 秒後自動呼叫 onNextStory */
  autoPlayChain?: boolean;
}

/** 讀完一本繪本得到的星星數 */
const STORY_STARS = 2;

/** 互動小氣泡停留時間（毫秒） */
const BUBBLE_MS = 4500;

/** 自動播放模式下，唸完旁白後停留多久自動翻頁（毫秒） */
const AUTO_ADVANCE_DELAY_MS = 1500;

/** 連播模式下，慶祝畫面停留多久後自動接聽下一本（毫秒） */
const CHAIN_NEXT_DELAY_MS = 2000;

/** 把旁白依關鍵字切成片段，方便逐段高亮（較長的關鍵字優先比對） */
function splitByHighlights(text: string, words: string[]): { text: string; highlight: boolean }[] {
  const keys = [...new Set(words.filter((w) => w.length > 0))].sort((a, b) => b.length - a.length);
  if (keys.length === 0) return [{ text, highlight: false }];
  const escaped = keys.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(${escaped.join('|')})`, 'g');
  return text
    .split(pattern)
    .filter((part) => part.length > 0)
    .map((part) => ({ text: part, highlight: keys.includes(part) }));
}

export const StoryBookPlayer: React.FC<StoryBookPlayerProps> = ({
  story,
  onBack,
  onGoTrace,
  onNextStory,
  autoPlayChain = false,
}) => {
  const { progress, addStars, markStoryRead } = useGameProgress();
  const rate = progress.settings.speechRate;
  const rateRef = useRef(rate);
  rateRef.current = rate;
  // 以 ref 保存最新的回呼，避免計時器觸發時拿到過期的函式
  const onNextStoryRef = useRef(onNextStory);
  onNextStoryRef.current = onNextStory;
  const autoPlayChainRef = useRef(autoPlayChain);
  autoPlayChainRef.current = autoPlayChain;

  const [pageIndex, setPageIndex] = useState(0);
  // 播放模式：true = 自動朗讀並自動翻頁；false = 手動翻頁（一般與連播模式皆預設自動播放）
  const [autoPlay, setAutoPlay] = useState(true);
  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;
  const autoTimerRef = useRef<number | null>(null);
  const chainTimerRef = useRef<number | null>(null);
  // 重新從頭閱讀的次數（確保只有一頁的繪本也能重新朗讀）
  const [readRound, setReadRound] = useState(0);
  const [bubble, setBubble] = useState<{ label: string; text: string; stamp: number } | null>(null);
  const [celebration, setCelebration] = useState<{ sticker: { emoji: string; name: string } | null } | null>(null);

  // 連播時父層可能直接換一本新故事（元件不重新掛載）：換書時從第一頁重新開始
  const [shownStoryId, setShownStoryId] = useState(story.id);
  if (shownStoryId !== story.id) {
    setShownStoryId(story.id);
    setPageIndex(0);
    setBubble(null);
    setCelebration(null);
  }

  const clearAutoTimer = () => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  };

  const clearChainTimer = () => {
    if (chainTimerRef.current !== null) {
      window.clearTimeout(chainTimerRef.current);
      chainTimerRef.current = null;
    }
  };

  /** 讀完整本：送星星、記錄已讀（同時勾選今日聽故事任務）並開啟慶祝畫面 */
  const finishStory = () => {
    const starResult = addStars(STORY_STARS);
    const readResult = markStoryRead(story.id);
    const unlockedSticker = starResult.unlockedSticker ?? readResult.unlockedSticker;
    soundEngine.playStarCollect();
    setCelebration({
      sticker: unlockedSticker ? { emoji: unlockedSticker.emoji, name: unlockedSticker.name } : null,
    });
  };

  /** 接聽下一本：收起慶祝畫面並交給父層切換故事 */
  const goNextStory = () => {
    clearAutoTimer();
    clearChainTimer();
    speechEngine.stop();
    setCelebration(null);
    onNextStoryRef.current?.();
  };

  // 離開播放器時清掉連播計時器
  useEffect(
    () => () => {
      if (chainTimerRef.current !== null) window.clearTimeout(chainTimerRef.current);
    },
    []
  );

  const totalPages = story.pages.length;
  const page = story.pages[Math.min(pageIndex, totalPages - 1)];
  const isFirst = pageIndex === 0;
  const isLast = pageIndex >= totalPages - 1;

  const narrationParts = useMemo(
    () => (page ? splitByHighlights(page.narration, page.highlightWords) : []),
    [page]
  );

  // 進入繪本：切換成溫柔的故事音樂盒（離開後由 App 依畫面切回島嶼音樂）
  useEffect(() => {
    soundEngine.startBgm('story');
  }, []);

  // 每翻到新的一頁：收起小氣泡並朗讀旁白；若為自動播放模式，唸完後溫柔停頓並自動翻頁
  useEffect(() => {
    if (!page) return;
    let cancelled = false;
    clearAutoTimer();
    setBubble(null);

    const run = async () => {
      await speechEngine.speak(page.narration, 'zh-TW', rateRef.current);
      if (cancelled || !autoPlayRef.current) return;
      autoTimerRef.current = window.setTimeout(() => {
        if (cancelled || !autoPlayRef.current) return;
        if (pageIndex < totalPages - 1) {
          soundEngine.playPageTurn();
          setPageIndex((i) => Math.min(totalPages - 1, i + 1));
        } else {
          finishStory();
          // 連播模式：慶祝畫面停留 2 秒後自動接聽下一本
          if (autoPlayChainRef.current && onNextStoryRef.current) {
            clearChainTimer();
            chainTimerRef.current = window.setTimeout(() => {
              chainTimerRef.current = null;
              if (!autoPlayRef.current) return;
              goNextStory();
            }, CHAIN_NEXT_DELAY_MS);
          }
        }
      }, AUTO_ADVANCE_DELAY_MS);
    };

    run();
    return () => {
      cancelled = true;
      clearAutoTimer();
      speechEngine.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.id, pageIndex, readRound]);

  // 互動小氣泡停留幾秒後自動收起
  useEffect(() => {
    if (!bubble) return;
    const timer = window.setTimeout(() => setBubble(null), BUBBLE_MS);
    return () => window.clearTimeout(timer);
  }, [bubble]);

  if (!page) return null;

  const handleToggleAutoPlay = () => {
    soundEngine.playClick();
    clearAutoTimer();
    clearChainTimer();
    setAutoPlay((prev) => {
      const next = !prev;
      // 從手動切回自動時，立即重新唸本頁並接著自動翻頁
      if (next) {
        setReadRound((r) => r + 1);
      }
      return next;
    });
  };

  const handleBack = () => {
    clearAutoTimer();
    clearChainTimer();
    soundEngine.playClick();
    speechEngine.stop();
    onBack();
  };

  const handlePrev = () => {
    if (isFirst) return;
    clearAutoTimer();
    soundEngine.playPageTurn();
    setPageIndex((i) => Math.max(0, i - 1));
  };

  /** 下一頁；在最後一頁則是「讀完囉！」：送星星並歡呼 */
  const handleNext = () => {
    clearAutoTimer();
    if (!isLast) {
      soundEngine.playPageTurn();
      setPageIndex((i) => Math.min(totalPages - 1, i + 1));
      return;
    }
    speechEngine.stop();
    finishStory();
  };

  const handleReplayNarration = () => {
    clearAutoTimer();
    soundEngine.playClick();
    if (autoPlay) {
      setReadRound((r) => r + 1);
    } else {
      speechEngine.speak(page.narration, 'zh-TW', rate);
    }
  };

  /** 點彩蛋：舞台負責彈跳與風鈴音，這裡朗讀台詞並顯示小氣泡（暫停本頁自動翻頁以免打斷互動） */
  const handleHotspotTap = (spot: StoryHotspot) => {
    clearAutoTimer();
    setBubble({ label: spot.label, text: spot.speechText, stamp: Date.now() });
    speechEngine.speak(spot.speechText, 'zh-TW', rate);
  };

  /** 歡呼畫面的「再聽一次」：整本從第一頁重新開始 */
  const handleReadAgain = () => {
    clearAutoTimer();
    clearChainTimer();
    setCelebration(null);
    soundEngine.playPageTurn();
    setPageIndex(0);
    setReadRound((n) => n + 1);
  };

  const handleGoTrace = () => {
    clearAutoTimer();
    clearChainTimer();
    speechEngine.stop();
    setCelebration(null);
    onGoTrace?.();
  };

  return (
    <div
      className="w-full"
      style={
        progress.settings.themeMode === 'dark'
          ? undefined
          : { background: `linear-gradient(180deg, ${story.accentColor}33 0%, #FFF9EC 60%)` }
      }
    >
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-2 px-3 pb-4 safe-pt safe-pb sm:gap-3 sm:px-5 sm:pb-6 sm:[padding-bottom:max(1.5rem,env(safe-area-inset-bottom,0px))]! lg:px-8 xl:max-w-6xl [&>*]:lg:mx-auto [&>*]:lg:w-full [&>*]:lg:max-w-5xl">
        {/* ───── 頂部：返回、書名與播放模式切換 ───── */}
        <header className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleBack}
            aria-label="回到學習卡"
            className="btn-candy flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#FFD166] text-[#6B4A1E] lg:h-14 lg:w-14"
          >
            <ArrowLeft className="h-7 w-7 sm:h-9 sm:w-9" strokeWidth={3} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-black text-[#4A3728] sm:text-3xl"><UiIcon name="book" className="h-7 w-7 sm:h-10 sm:w-10" /> {story.title}</h1>
            <p className="truncate text-xs font-bold text-[#8A6A4F] sm:text-base">{story.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleToggleAutoPlay}
            aria-pressed={autoPlay}
            aria-label={autoPlay ? '目前為自動播放，點我切換為手動翻頁' : '目前為手動翻頁，點我切換為自動播放'}
            className={`btn-candy flex h-11 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-3 border-white px-3 text-xs font-black shadow sm:h-14 sm:gap-1.5 sm:border-4 sm:px-4 sm:text-base ${
              autoPlay ? 'bg-[#6BCB77] text-white' : 'bg-white text-[#6B4A1E]'
            }`}
          >
            {autoPlay ? <Play className="h-5 w-5 shrink-0" aria-hidden="true" /> : <UiIcon name="wand" className="h-5 w-5" />}
            <span>{autoPlay ? '自動播放' : '手動翻頁'}</span>
          </button>
          <span
            className="hidden shrink-0 whitespace-nowrap rounded-full border-4 border-white px-3 py-1 text-sm font-black text-white shadow sm:inline-flex sm:px-4 sm:text-lg"
            style={{ backgroundColor: story.accentColor }}
            aria-label={`第 ${pageIndex + 1} 頁，共 ${totalPages} 頁`}
          >
            {pageIndex + 1} / {totalPages}
          </span>
        </header>

        {/* ───── 動畫舞台（Antigravity） ───── */}
        <StorySceneStage
          key={`${story.id}-${page.pageNumber}-${readRound}`}
          page={page}
          accentColor={story.accentColor}
          onHotspotTap={handleHotspotTap}
        />

        {/* ───── 互動小氣泡（固定保留高度，避免版面跳動） ───── */}
        <div className="flex min-h-8 items-center justify-center sm:min-h-10" aria-live="polite">
          {bubble ? (
            <div
              key={bubble.stamp}
              className="animate-pop-in flex max-w-full items-center gap-2 rounded-3xl border-4 border-[#FFD166] bg-white px-3 py-1.5 shadow-lg sm:px-5 sm:py-2"
            >
              <span
                className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-black text-white sm:text-base"
                style={{ backgroundColor: story.accentColor }}
              >
                {bubble.label}
              </span>
              <span className="text-base font-extrabold leading-snug text-[#4A3728] sm:text-xl">{bubble.text}</span>
            </div>
          ) : (
            <p className="theme-surface-subtext text-center text-sm font-bold text-[#8A6A4F] sm:text-lg"><UiIcon name="wand" className="h-5 w-5" /> {page.interactionHint}</p>
          )}
        </div>

        {/* ───── 旁白卡：小標題與高亮關鍵字 ───── */}
        <section className="storybook-card flex flex-col gap-1 rounded-3xl px-3 py-2 sm:gap-2 sm:px-5 sm:py-3 lg:px-6">
          <h2 className="text-base font-black sm:text-xl" style={{ color: story.accentColor }}>
            第 {page.pageNumber} 頁・{page.title}
          </h2>
          <p
            key={`${page.pageNumber}-${readRound}`}
            className="animate-pop-in text-xl font-extrabold leading-snug text-[#4A3728] sm:text-2xl lg:text-3xl lg:leading-snug"
          >
            {narrationParts.map((part, i) =>
              part.highlight ? (
                <mark
                  key={i}
                  className="mx-0.5 rounded-xl px-1.5 py-0.5 font-black text-[#D9480F]"
                  style={{ backgroundColor: '#FFE9A8' }}
                >
                  {part.text}
                </mark>
              ) : (
                <span key={i}>{part.text}</span>
              )
            )}
          </p>
        </section>

        {/* ───── 翻頁點點 ───── */}
        <div className="flex items-center justify-center gap-2" aria-hidden="true">
          {story.pages.map((p, i) => (
            <span
              key={p.pageNumber}
              className="h-2 rounded-full transition-all sm:h-3"
              style={{
                width: i === pageIndex ? '2rem' : '0.75rem',
                backgroundColor: i <= pageIndex ? story.accentColor : '#E9D5B8',
              }}
            />
          ))}
        </div>

        {/* ───── 大按鈕列：上一頁／再聽一次／下一頁（窄螢幕不換字、不擠壓） ───── */}
        <div className="grid grid-cols-3 items-stretch gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handlePrev}
            disabled={isFirst}
            className="btn-candy flex h-12 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border-4 border-white bg-white px-2.5 text-base font-black text-[#8A6A4F] disabled:pointer-events-none disabled:opacity-35 sm:h-14 sm:gap-2 sm:px-3 sm:text-xl lg:h-16 lg:text-2xl"
          >
            <ChevronLeft className="hidden h-6 w-6 shrink-0 min-[400px]:block sm:h-8 sm:w-8" strokeWidth={3} />
            上一頁
          </button>

          <button
            type="button"
            onClick={handleReplayNarration}
            className="btn-candy flex h-12 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border-4 border-white bg-[#FFD166] px-2.5 text-base font-black text-[#6B4A1E] sm:h-14 sm:gap-2 sm:px-3 sm:text-xl lg:h-16 lg:text-2xl"
          >
            <UiIcon name="speaker" className="h-5 w-5" />
            再聽一次
          </button>

          <button
            type="button"
            onClick={handleNext}
            className={`btn-candy flex h-12 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border-4 border-white px-2.5 text-base font-black text-white sm:h-14 sm:gap-2 sm:px-3 sm:text-xl lg:h-16 lg:text-2xl ${
              isLast ? 'bg-gradient-to-r from-[#FFB347] to-[#FF7EB6]' : 'bg-[#6BCB77]'
            }`}
          >
            {isLast ? '讀完囉！' : '下一頁'}
            {isLast ? (
              <UiIcon name="party" className="h-5 w-5" />
            ) : (
              <ChevronRight className="hidden h-6 w-6 shrink-0 min-[400px]:block sm:h-8 sm:w-8" strokeWidth={3} />
            )}
          </button>
        </div>
      </div>

      {/* ───── 讀完歡呼：再聽一次／接聽下一本（或去描紅寫寫看） ───── */}
      {/* 按鈕文字中的符號由 CelebrationOverlay 自動轉換為水彩 UiIcon，不會顯示系統 Emoji */}
      <CelebrationOverlay
        visible={!!celebration}
        title={`讀完「${story.symbol}」的故事了！`}
        subtitle={
          autoPlayChain && onNextStory && autoPlay
            ? '小熊波波說：你聽得好專心！下一本故事馬上開始囉～'
            : '小熊波波說：你聽得好專心，送你兩顆星星！'
        }
        starsEarned={STORY_STARS}
        stickerUnlocked={celebration?.sticker ?? null}
        onReplay={handleReadAgain}
        replayLabel="🔊 再聽一次"
        onNext={onNextStory ? goNextStory : onGoTrace ? handleGoTrace : undefined}
        nextLabel={onNextStory ? '📖 接著聽下一本' : '✏️ 去描紅寫寫看'}
        onClose={() => {
          clearChainTimer();
          setCelebration(null);
        }}
      />
    </div>
  );
};

export default StoryBookPlayer;
