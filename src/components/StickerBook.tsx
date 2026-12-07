/**
 * 星星森林小樂園 — 我的貼紙簿
 * 由 Claude 負責：展示全部 18 張貼紙，支援分類篩選；
 * 已解鎖的貼紙彩色發亮、點一下會跳動並朗讀歡呼，未解鎖的顯示剪影與取得提示。
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { StickerItem } from '../types/game';
import { useGameProgress } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../engine/speechEngine';
import { ExampleVisual } from './ExampleVisual';
import { STICKERS_DATA } from '../data';
import { getExampleImageUrl } from '../data/exampleImages';
import { EMOJI_TO_UI_ICON, UiIcon } from './UiIcon';

interface StickerBookProps {
  onBack: () => void;
}

type FilterId = 'all' | StickerItem['category'];

/** 分類頁籤 */
const FILTERS: { id: FilterId; label: string; emoji: string; color: string }[] = [
  { id: 'all', label: '全部', emoji: '📒', color: '#FF9F45' },
  { id: 'bopomofo', label: '注音島', emoji: '🐱', color: '#FF7EB6' },
  { id: 'alphabet', label: '字母島', emoji: '🐶', color: '#4D96FF' },
  { id: 'numbers', label: '數字島', emoji: '🐰', color: '#6BCB77' },
  { id: 'special', label: '特別', emoji: '🌟', color: '#B388FF' },
];

/** 各分類貼紙底色 */
const CATEGORY_BG: Record<StickerItem['category'], string> = {
  bopomofo: '#FFE3EF',
  alphabet: '#E1EEFF',
  numbers: '#E3F7E6',
  special: '#F1E6FF',
};

/** 歡呼語輪替 */
const CHEERS = ['哇！', '好可愛！', '耶～', '太棒了！'];

export const StickerBook: React.FC<StickerBookProps> = ({ onBack }) => {
  const { progress } = useGameProgress();
  const rate = progress.settings.speechRate;
  const [filter, setFilter] = useState<FilterId>('all');
  const [tapped, setTapped] = useState<{ id: string; stamp: number } | null>(null);

  const owned = useMemo(() => new Set(progress.unlockedStickers), [progress.unlockedStickers]);
  const visible = useMemo(
    () => (filter === 'all' ? STICKERS_DATA : STICKERS_DATA.filter((s) => s.category === filter)),
    [filter]
  );
  const ownedCount = STICKERS_DATA.filter((s) => owned.has(s.id)).length;

  // 離開貼紙簿時停止朗讀
  useEffect(() => () => speechEngine.stop(), []);

  const handleFilter = (f: (typeof FILTERS)[number]) => {
    soundEngine.playClick();
    setFilter(f.id);
    speechEngine.speak(f.label, 'zh-TW', rate);
  };

  const handleSticker = (sticker: StickerItem) => {
    soundEngine.init();
    setTapped((prev) => ({ id: sticker.id, stamp: (prev?.stamp ?? 0) + 1 }));
    if (owned.has(sticker.id)) {
      soundEngine.playStarCollect();
      const cheer = CHEERS[Math.floor(Math.random() * CHEERS.length)];
      speechEngine.speak(`${cheer}${sticker.name}！${sticker.description}`, 'zh-TW', rate);
    } else {
      soundEngine.playGentleOops();
      speechEngine.speak(`這張貼紙還沒拿到喔，${sticker.unlockRequirement}，就可以得到它！`, 'zh-TW', rate);
    }
  };

  const handleBack = () => {
    soundEngine.playClick();
    onBack();
  };

  return (
    <div
      className={`min-h-[100dvh] w-full ${
        progress.settings.themeMode === 'dark' ? '' : 'bg-gradient-to-b from-[#FFF0D9] to-[#FFF9EC]'
      }`}
    >
      <div className="safe-pt safe-pb mx-auto flex w-full max-w-6xl flex-col gap-3.5 px-3 sm:gap-5 sm:px-5 lg:px-8 xl:max-w-7xl">
        {/* ───── 頂部 ───── */}
        <header className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={handleBack}
              aria-label="回到地圖"
              className="btn-candy flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#FFD166] text-[#6B4A1E] sm:h-16 sm:w-16"
            >
              <ArrowLeft className="h-7 w-7 sm:h-9 sm:w-9" strokeWidth={3} />
            </button>
            <h1 className="truncate text-2xl font-extrabold text-[#E0731B] sm:text-5xl"><UiIcon name="notebook" className="h-7 w-7 sm:h-10 sm:w-10" /> 我的貼紙簿</h1>
          </div>
          <div className="flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-4 border-[#FFE08A] bg-white px-3.5 text-lg font-extrabold text-[#E8A317] shadow-md sm:h-16 sm:gap-2 sm:px-5 sm:text-2xl">
            <UiIcon name="sparkle" className="animate-twinkle h-5 w-5 sm:h-7 sm:w-7" />
            {ownedCount}/{STICKERS_DATA.length}
          </div>
        </header>

        {/* ───── 分類篩選 ───── */}
        <nav className="flex gap-2.5 overflow-x-auto pb-3 pt-1 sm:gap-3" aria-label="貼紙分類">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilter(f)}
                aria-pressed={active}
                className={`btn-candy flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-4 border-white px-4 text-base font-extrabold sm:h-16 sm:gap-2 sm:px-5 sm:text-xl ${
                  active ? 'text-white' : 'bg-white/90 text-[#8A6A4F]'
                }`}
                style={active ? { backgroundColor: f.color } : undefined}
              >
                {f.id === 'all' || f.id === 'special' ? (
                  <UiIcon name={f.id === 'all' ? 'notebook' : 'star'} className="h-6 w-6 sm:h-7 sm:w-7" />
                ) : (
                  <ExampleVisual emoji={f.emoji} shape="circle" sizeClass="h-6 w-6 sm:h-7 sm:w-7" />
                )}
                {f.label}
              </button>
            );
          })}
        </nav>

        {/* ───── 貼紙格 ───── */}
        <section key={filter} className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {visible.map((sticker, idx) => {
            const isOwned = owned.has(sticker.id);
            const isTapped = tapped?.id === sticker.id;
            const stickerIcon = EMOJI_TO_UI_ICON[sticker.emoji];
            const visualKey = isTapped ? `tap-${tapped?.stamp}` : 'idle';
            return (
              <div key={sticker.id} className="animate-pop-in" style={{ animationDelay: `${idx * 0.04}s`, opacity: 0 }}>
                <button
                  type="button"
                  onClick={() => handleSticker(sticker)}
                  aria-label={isOwned ? sticker.name : `還沒得到的貼紙：${sticker.unlockRequirement}`}
                  className={`btn-candy flex h-full w-full flex-col items-center gap-2 rounded-[2rem] border-4 p-4 text-center ${
                    isOwned ? 'storybook-card' : 'border-dashed border-[#E2D3BE] bg-white/60'
                  }`}
                  style={isOwned ? { backgroundColor: CATEGORY_BG[sticker.category] } : undefined}
                >
                  <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
                    {isOwned && (
                      <UiIcon name="sparkle" className="animate-twinkle absolute -right-1 -top-1 h-6 w-6" />
                    )}
                    {!stickerIcon && getExampleImageUrl(undefined, sticker.emoji) ? (
                      <ExampleVisual
                        emoji={sticker.emoji}
                        alt={sticker.name}
                        shape="circle"
                        sizeClass="h-20 w-20 sm:h-24 sm:w-24"
                        animKey={visualKey}
                        animatePop={isTapped}
                        silhouette={!isOwned}
                      />
                    ) : (
                      <UiIcon
                        key={visualKey}
                        name={stickerIcon ?? 'star'}
                        className={`h-20 w-20 sm:h-24 sm:w-24 ${isTapped ? 'animate-pop-in' : ''} ${isOwned ? '' : 'opacity-20 brightness-0'}`}
                      />
                    )}
                    {!isOwned && (
                      <span className="absolute text-4xl font-extrabold text-[#B9A089]" aria-hidden>
                        ?
                      </span>
                    )}
                  </div>

                  {isOwned ? (
                    <>
                      <span className="text-xl font-extrabold text-[#4A3728]">{sticker.name}</span>
                      <span className="text-sm font-bold text-[#8A6A4F]">{sticker.description}</span>
                    </>
                  ) : (
                    <>
                      <span className="text-xl font-extrabold text-[#B9A089]"><UiIcon name="lock" className="h-5 w-5" /> 神秘貼紙</span>
                      <span className="rounded-2xl bg-[#FFF3D6] px-3 py-1 text-sm font-bold text-[#B9771E]">
                        <UiIcon name="bulb" className="h-4 w-4" /> {sticker.unlockRequirement}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
};

export default StickerBook;
