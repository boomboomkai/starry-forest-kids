/**
 * 星星森林小樂園 — 首頁島嶼地圖
 * 由 Claude 負責：可愛標題、小熊波波歡迎互動、三座繪本島嶼卡片（含進度條與星星）、
 * 右上角星星總數、貼紙簿入口、音樂開關與家長設定按鈕。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookHeart, Check, Lock, Music, Settings, VolumeX } from 'lucide-react';
import type { IslandId } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { getItemsByIsland, STICKERS_DATA } from '../data';
import { MascotCompanion, type MascotMood } from './animations/MascotCompanion';
import { ExampleVisual } from './ExampleVisual';
import { EMOJI_TO_UI_ICON, UiIcon } from './UiIcon';

interface HomeMapProps {
  onSelectIsland: (island: IslandId) => void;
  onOpenStickers: () => void;
  onOpenSettings: () => void;
  onOpenStories: () => void;
  onOpenTrace: () => void;
  onOpenGames: () => void;
  onOpenBlender?: () => void;
  onStartReview?: () => void;
}

/** 三個快速入口（聽故事／練習寫／玩遊戲） */
const QUICK_ENTRIES: {
  id: 'stories' | 'trace' | 'games';
  label: string;
  hint: string;
  word?: string;
  emoji: string;
  gradient: string;
}[] = [
  {
    id: 'stories',
    label: '聽故事',
    hint: '繪本書屋',
    word: '書本',
    emoji: '📖',
    gradient: 'linear-gradient(160deg, #FFC36B 0%, #FF8A5B 100%)',
  },
  {
    id: 'trace',
    label: '練習寫',
    hint: '寫寫看',
    emoji: '✏️',
    gradient: 'linear-gradient(160deg, #C9A8FF 0%, #9B6BFF 100%)',
  },
  {
    id: 'games',
    label: '玩遊戲',
    hint: '遊樂場',
    word: '氣球',
    emoji: '🎮',
    gradient: 'linear-gradient(160deg, #7FD8FF 0%, #4D96FF 100%)',
  },
];

/** 三座島嶼的顯示資訊 */
const ISLANDS: {
  id: IslandId;
  title: string;
  subtitle: string;
  image: string;
  emoji: string;
  color: string;
  softColor: string;
  speech: string;
}[] = [
  {
    id: 'bopomofo',
    title: '注音島',
    subtitle: 'ㄅㄆㄇ 唱唱跳跳',
    image: `${import.meta.env.BASE_URL}assets/images/island-bopomofo.jpg`,
    emoji: '🐱',
    color: '#FF7EB6',
    softColor: '#FFE3EF',
    speech: '注音島，我們一起唸ㄅㄆㄇ！',
  },
  {
    id: 'alphabet',
    title: '字母島',
    subtitle: 'ABC 英文好好玩',
    image: `${import.meta.env.BASE_URL}assets/images/island-alphabet.jpg`,
    emoji: '🐶',
    color: '#4D96FF',
    softColor: '#E1EEFF',
    speech: '字母島，一起來學 ABC！',
  },
  {
    id: 'numbers',
    title: '數字島',
    subtitle: '1、2、3 數一數',
    image: `${import.meta.env.BASE_URL}assets/images/island-numbers.jpg`,
    emoji: '🐰',
    color: '#6BCB77',
    softColor: '#E3F7E6',
    speech: '數字島，我們來數數吧！',
  },
];

/** 小熊波波輪流說的歡迎話 */
const WELCOME_LINES = [
  '歡迎來到星星森林！想去哪一座島玩呢？',
  '點一點島嶼，我們一起去探險吧！',
  '你今天好棒喔！再收集更多星星吧！',
  '打開貼紙簿，看看你收集了哪些可愛貼紙！',
];

export const HomeMap: React.FC<HomeMapProps> = ({
  onSelectIsland,
  onOpenStickers,
  onOpenSettings,
  onOpenStories,
  onOpenTrace,
  onOpenGames,
  onOpenBlender,
  onStartReview,
}) => {
  const { progress, activeProfile, updateSettings } = useGameProgress();
  const { stars, learnedIds, tracedIds, unlockedStickers, settings, dailyQuest, reviewIds } = progress;
  const [lineIndex, setLineIndex] = useState(0);
  const [mood, setMood] = useState<MascotMood>('idle');
  // 家長鎖：長按 1.8 秒才開啟家長設定，避免幼兒誤觸
  const [holdingParent, setHoldingParent] = useState(false);
  const [parentLockHint, setParentLockHint] = useState(false);
  const parentHoldTimer = useRef<number | null>(null);
  const parentHintTimer = useRef<number | null>(null);

  // 進入首頁播放首頁背景音樂（離開時不中斷朗讀，讓「前往某島」的語音能唸完）
  useEffect(() => {
    soundEngine.startBgm('home');
  }, []);

  // 開心動作維持一下就回到待機
  useEffect(() => {
    if (mood === 'idle') return;
    const timer = window.setTimeout(() => setMood('idle'), 1800);
    return () => window.clearTimeout(timer);
  }, [mood]);

  /** 計算每座島的學習進度與星星（0~3 顆） */
  const islandStats = useMemo(() => {
    const learned = new Set(learnedIds);
    const traced = new Set(tracedIds);
    const result = {} as Record<IslandId, { total: number; learned: number; traced: number; percent: number; stars: number }>;
    for (const island of ISLANDS) {
      const items = getItemsByIsland(island.id);
      const total = items.length;
      const l = items.filter((i) => learned.has(i.id)).length;
      const t = items.filter((i) => traced.has(i.id)).length;
      const percent = total === 0 ? 0 : Math.round(((l + t) / (total * 2)) * 100);
      const islandStars = percent >= 100 ? 3 : percent >= 60 ? 2 : percent >= 20 ? 1 : 0;
      result[island.id] = { total, learned: l, traced: t, percent, stars: islandStars };
    }
    return result;
  }, [learnedIds, tracedIds]);

  const handleMascotTap = () => {
    soundEngine.init();
    const next = (lineIndex + 1) % WELCOME_LINES.length;
    setLineIndex(next);
    setMood('happy');
    speechEngine.speak(WELCOME_LINES[next], 'zh-TW', settings.speechRate);
  };

  const handleIsland = (island: (typeof ISLANDS)[number]) => {
    soundEngine.init();
    soundEngine.playClick();
    speechEngine.speak(island.speech, 'zh-TW', settings.speechRate);
    onSelectIsland(island.id);
  };

  const handleToggleMusic = () => {
    soundEngine.init();
    soundEngine.playClick();
    const enabled = !settings.bgmEnabled;
    updateSettings({ bgmEnabled: enabled });
    if (enabled) soundEngine.startBgm('home');
  };

  const handleStickers = () => {
    soundEngine.init();
    soundEngine.playClick();
    onOpenStickers();
  };

  const handleQuickEntry = (id: (typeof QUICK_ENTRIES)[number]['id']) => {
    soundEngine.init();
    soundEngine.playClick();
    if (id === 'stories') onOpenStories();
    else if (id === 'trace') onOpenTrace();
    else onOpenGames();
  };

  const cancelParentHold = () => {
    if (parentHoldTimer.current) {
      window.clearTimeout(parentHoldTimer.current);
      parentHoldTimer.current = null;
    }
    setHoldingParent(false);
  };

  const startParentHold = () => {
    soundEngine.init();
    setHoldingParent(true);
    parentHoldTimer.current = window.setTimeout(() => {
      parentHoldTimer.current = null;
      setHoldingParent(false);
      soundEngine.playClick();
      onOpenSettings();
    }, 1800);
  };

  const handleParentTapHint = () => {
    setParentLockHint(true);
    if (parentHintTimer.current) window.clearTimeout(parentHintTimer.current);
    parentHintTimer.current = window.setTimeout(() => setParentLockHint(false), 2400);
  };

  useEffect(
    () => () => {
      if (parentHoldTimer.current) window.clearTimeout(parentHoldTimer.current);
      if (parentHintTimer.current) window.clearTimeout(parentHintTimer.current);
    },
    []
  );

  const isDark = settings.themeMode === 'dark';
  const handleToggleTheme = () => {
    soundEngine.init();
    soundEngine.playClick();
    updateSettings({ themeMode: isDark ? 'light' : 'dark' });
  };

  return (
    // 外層負責安全區域與整頁高度，內層容器依螢幕寬度放大（筆電／桌機充分運用橫向空間）
    <div className="safe-pt safe-pb min-h-[100dvh] w-full">
    <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 pb-20 pt-2 sm:gap-5 sm:px-5 sm:pb-10 sm:pt-3 lg:gap-4 lg:px-8 lg:pb-4 xl:max-w-7xl 2xl:gap-6">
      {/* ───── 頂部工具列：音樂、家長設定、貼紙簿、星星總數 ───── */}
      <header className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleToggleMusic}
            aria-label={settings.bgmEnabled ? '關閉音樂' : '打開音樂'}
            className={`btn-candy flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-white text-white sm:h-16 sm:w-16 lg:h-14 lg:w-14 2xl:h-16 2xl:w-16 ${
              settings.bgmEnabled ? 'bg-[#B388FF]' : 'bg-[#C9BFB5]'
            }`}
          >
            {settings.bgmEnabled ? (
              <Music className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={2.6} />
            ) : (
              <VolumeX className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={2.6} />
            )}
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={isDark ? '切換為淺色背景' : '切換為深色背景'}
            className={`btn-candy flex h-12 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-4 border-white px-2.5 text-sm font-extrabold sm:h-16 sm:px-4 sm:text-lg lg:h-14 2xl:h-16 ${
              isDark ? 'bg-[#35407A] text-[#FFE8A3]' : 'bg-[#FFF3C4] text-[#8A5A00]'
            }`}
          >
            <UiIcon name={isDark ? 'moon' : 'sun'} className="h-6 w-6 sm:h-7 sm:w-7" />
            <span className="hidden sm:inline">{isDark ? '深色' : '淺色'}</span>
          </button>
          <button
            type="button"
            onPointerDown={startParentHold}
            onPointerUp={() => {
              if (parentHoldTimer.current) {
                cancelParentHold();
                handleParentTapHint();
              }
            }}
            onPointerLeave={cancelParentHold}
            onPointerCancel={cancelParentHold}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="長按兩秒進入家長設定"
            className={`btn-candy relative flex h-12 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-4 border-white px-2.5 text-sm font-bold text-[#6B4A1E] transition-transform sm:h-16 sm:px-4 sm:text-lg lg:h-14 2xl:h-16 ${
              holdingParent ? 'scale-95 bg-[#FFB347] text-white ring-4 ring-[#FFD166]' : 'bg-[#FFD166]'
            }`}
          >
            {holdingParent ? (
              <Lock className="h-5 w-5 animate-bounce sm:h-6 sm:w-6" strokeWidth={2.8} />
            ) : (
              <Settings className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={2.6} />
            )}
            <span className="hidden sm:inline">{holdingParent ? '解鎖中…' : '家長'}</span>
          </button>
          {parentLockHint && (
            <span className="animate-pop-in rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#B9771E] shadow">
              長按 2 秒進入家長設定
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleStickers}
            aria-label="貼紙簿"
            className="btn-candy flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-4 border-white bg-[#FF9F45] px-3 text-sm font-bold text-white sm:h-16 sm:gap-2 sm:px-5 sm:text-lg lg:h-14 2xl:h-16"
          >
            <BookHeart className="h-5 w-5 shrink-0 sm:h-8 sm:w-8" strokeWidth={2.6} />
            <span>貼紙簿</span>
            <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-xs font-extrabold text-[#E0731B] sm:px-2 sm:text-sm">
              {unlockedStickers.length}/{STICKERS_DATA.length}
            </span>
          </button>
          <div
            className="flex h-12 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-4 border-[#FFE08A] bg-white px-3 text-lg font-extrabold text-[#E8A317] shadow-md sm:h-16 sm:gap-2 sm:px-5 sm:text-2xl lg:h-14 2xl:h-16"
            aria-label={`星星總數 ${stars} 顆`}
          >
            <UiIcon name="star" className="animate-twinkle h-6 w-6 sm:h-8 sm:w-8" />
            <span>{stars}</span>
          </div>
        </div>
      </header>

      {/* ───── 標題＋小熊波波：手機／平板上下堆疊，筆電以上左右並排以節省垂直空間 ───── */}
      <div className="flex flex-col items-center gap-4 sm:gap-5 lg:flex-row lg:justify-center lg:gap-10 xl:gap-16">
      {/* ───── 可愛標題 ───── */}
      <div className="flex flex-col items-center gap-1.5 text-center sm:gap-2 lg:items-start lg:text-left">
        <h1 className="animate-pop-in whitespace-nowrap text-4xl font-extrabold tracking-wide sm:text-6xl lg:text-5xl xl:text-6xl">
          <span className="text-[#FF7EB6] drop-shadow-[0_4px_0_rgba(255,255,255,1)]">星星</span>
          <span className="text-[#6BCB77] drop-shadow-[0_4px_0_rgba(255,255,255,1)]">森林</span>
          <span className="text-[#4D96FF] drop-shadow-[0_4px_0_rgba(255,255,255,1)]">小樂園</span>
          <UiIcon name="star" className="animate-twinkle ml-2 h-7 w-7 sm:h-10 sm:w-10" />
        </h1>
        <p className="theme-surface-subtext text-base font-bold text-[#8A6A4F] sm:text-xl">
          嗨，{activeProfile.name}！選一座小島，開始今天的探險吧！
        </p>
      </div>

      {/* ───── 小熊波波歡迎互動 ───── */}
      <div className="flex max-w-full justify-center">
        <MascotCompanion character="bear" mood={mood} size="lg" message={WELCOME_LINES[lineIndex]} onTap={handleMascotTap} />
      </div>
      </div>

      {/* ───── 三欄快速入口：聽故事／練習寫／玩遊戲（內距與字級依 sm/md/lg 漸進放大） ───── */}
      <nav className="grid grid-cols-3 gap-2.5 sm:gap-4 lg:gap-5 xl:gap-6" aria-label="快速入口">
        {QUICK_ENTRIES.map((entry, idx) => (
          <div key={entry.id} className="animate-pop-in min-w-0" style={{ animationDelay: `${idx * 0.08}s`, opacity: 0 }}>
            <button
              type="button"
              onClick={() => handleQuickEntry(entry.id)}
              aria-label={`${entry.label}：${entry.hint}`}
              className="btn-candy flex min-h-28 w-full shrink-0 flex-col items-center justify-center gap-1.5 whitespace-nowrap rounded-[1.75rem] border-4 border-white px-1 py-2.5 text-white sm:min-h-32 sm:gap-2 sm:rounded-[2.25rem] sm:px-3 sm:py-3.5 md:min-h-36 md:py-4 lg:min-h-24 lg:flex-row lg:gap-4 lg:px-5 lg:py-3 2xl:min-h-28 2xl:gap-5"
              style={{ background: entry.gradient }}
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white shadow-md sm:h-16 sm:w-16 md:h-20 md:w-20 lg:h-16 lg:w-16 2xl:h-20 2xl:w-20">
                <UiIcon name={EMOJI_TO_UI_ICON[entry.emoji]} className="h-full w-full p-1" />
              </span>
              <span className="flex flex-col items-center lg:items-start">
                <span className="text-xl font-extrabold leading-tight drop-shadow-[0_2px_0_rgba(0,0,0,0.15)] sm:text-2xl md:text-3xl 2xl:text-4xl">
                  {entry.label}
                </span>
                <span className="text-xs font-bold text-white/90 sm:text-sm md:text-base 2xl:text-lg">{entry.hint}</span>
              </span>
            </button>
          </div>
        ))}
      </nav>

      {/* ───── 每日小花園任務 ＋ 拼讀工坊／錯題溫柔複習快捷列 ───── */}
      <section className="storybook-card flex flex-col gap-2.5 rounded-[1.75rem] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:rounded-[2rem] sm:px-5 sm:py-3.5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-black text-[#4A3728] sm:text-base">
            <UiIcon name="daisy" className="h-5 w-5 sm:h-6 sm:w-6" />
            今日小花園
            <span className="rounded-full bg-[#FFF3C4] px-2 py-0.5 text-xs font-black text-[#C97A00]">
              {dailyQuest.flowers} 朵花
            </span>
            {dailyQuest.streak > 0 && (
              <span className="rounded-full bg-[#E8F5E9] px-2 py-0.5 text-xs font-black text-[#2E7D32]">
                連續 {dailyQuest.streak} 天
              </span>
            )}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'story', label: '聽故事', done: dailyQuest.storyDone, action: onOpenStories },
                { key: 'trace', label: '練習寫', done: dailyQuest.traceDone, action: onOpenTrace },
                { key: 'game', label: '玩遊戲', done: dailyQuest.gameDone, action: onOpenGames },
              ] as const
            ).map((task) => (
              <button
                key={task.key}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  task.action();
                }}
                className={`inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-extrabold transition-transform active:scale-95 sm:text-sm ${
                  task.done
                    ? 'border-[#6BCB77] bg-[#E8F5E9] text-[#2E7D32]'
                    : 'border-[#FFE4B5] bg-white text-[#8A6A4F]'
                }`}
              >
                {task.done ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
                ) : (
                  <UiIcon name="sprout" className="h-3.5 w-3.5" />
                )}
                {task.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenBlender && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onOpenBlender();
              }}
              className="btn-candy inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-white bg-gradient-to-r from-[#A29BFE] to-[#6C5CE7] px-3.5 py-1.5 text-xs font-black text-white sm:text-sm"
            >
              <UiIcon name="blocks" className="h-4 w-4 sm:h-5 sm:w-5" />
              拼一拼小工坊
            </button>
          )}
          {onStartReview && reviewIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onStartReview();
              }}
              className="btn-candy inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-white bg-gradient-to-r from-[#FF9F45] to-[#FF6B9D] px-3.5 py-1.5 text-xs font-black text-white sm:text-sm"
            >
              <UiIcon name="heart" className="h-4 w-4 sm:h-5 sm:w-5" />
              溫柔複習 ({reviewIds.length})
            </button>
          )}
        </div>
      </section>

      {/* ───── 三座島嶼卡片 ───── */}
      <main className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3 md:gap-4 lg:grid-cols-3 lg:gap-5 xl:gap-6">
        {ISLANDS.map((island, idx) => {
          const stat = islandStats[island.id];
          return (
            // 外層負責進場動畫，內層按鈕負責糖果按壓效果（避免 animation fill 覆蓋 hover transform）
            <div key={island.id} className="animate-pop-in" style={{ animationDelay: `${idx * 0.12}s`, opacity: 0 }}>
            <button
              type="button"
              onClick={() => handleIsland(island)}
              aria-label={`前往${island.title}`}
              className="storybook-card btn-candy group flex h-full w-full flex-col overflow-hidden rounded-[2rem] text-left"
              style={{ borderColor: island.softColor }}
            >
              {/* 島嶼插圖 */}
              <div className="relative aspect-[4/3] w-full overflow-hidden" style={{ backgroundColor: island.softColor }}>
                <img
                  src={island.image}
                  alt={island.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    // 圖片載入失敗時隱藏，保留柔和底色與 Emoji
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <ExampleVisual
                  emoji={island.emoji}
                  alt={island.title}
                  shape="circle"
                  sizeClass="h-14 w-14 sm:h-16 sm:w-16"
                  emojiClass="text-5xl"
                  className="animate-float-slow absolute bottom-2 right-3 shadow-md"
                />
                {/* 三顆星評等 */}
                <div className="absolute left-3 top-3 flex gap-1 rounded-full bg-white/90 px-3 py-1 shadow">
                  {[0, 1, 2].map((s) => (
                    <span key={s} className={`text-2xl ${s < stat.stars ? '' : 'opacity-25 grayscale'}`}>
                      <UiIcon name="star" className="h-6 w-6" />
                    </span>
                  ))}
                </div>
              </div>

              {/* 島嶼名稱與進度 */}
              <div className="flex flex-col gap-3 p-5">
                <div>
                  <h2 className="text-3xl font-extrabold" style={{ color: island.color }}>
                    {island.title}
                  </h2>
                  <p className="text-lg font-bold text-[#8A6A4F]">{island.subtitle}</p>
                </div>

                <div className="h-6 w-full overflow-hidden rounded-full border-2 border-white bg-[#F3E7D6] shadow-inner">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${stat.percent}%`, backgroundColor: island.color, minWidth: stat.percent > 0 ? '1.5rem' : 0 }}
                  />
                </div>

                <div className="flex flex-wrap gap-2 text-base font-bold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3 py-1 text-[#B9771E]">
                    <UiIcon name="eyes" className="h-4 w-4" /> 認識 {stat.learned}/{stat.total}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3 py-1 text-[#B9771E]">
                    <UiIcon name="pencil" className="h-4 w-4" /> 寫過 {stat.traced}/{stat.total}
                  </span>
                </div>
              </div>
            </button>
            </div>
          );
        })}
      </main>
    </div>
    </div>
  );
};

export default HomeMap;
